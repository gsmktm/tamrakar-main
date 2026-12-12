/** Isolated PostgreSQL tests. Never connects to Supabase or reuses an existing database. */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import ts from "typescript";

const bin = process.env.TEST_PG_BIN || "/usr/local/opt/postgresql@16/bin";
const port = process.env.TEST_PG_PORT || "55439";
if (!/^\d{4,5}$/.test(port) || port === "5432")
  throw new Error(
    "Use the isolated PostgreSQL server port, not the default database.",
  );
const name = `tamrakar_lifecycle_${Date.now()}`;
const args = ["-h", "127.0.0.1", "-p", port, "-v", "ON_ERROR_STOP=1", "-X"];
const run = (sql, db = name) =>
  execFileSync(`${bin}/psql`, [...args, "-d", db], {
    input: sql,
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  });
mkdirSync(".tmp/database-validation", { recursive: true });

// A minimal fixture built from the checked-in schema snapshot plus documented legacy commerce tables.
// This exercises migration functions/permissions; it is not a full historical migration replay.
const source = ts.createSourceFile(
  "types.ts",
  readFileSync("src/integrations/supabase/types.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
);
const db = source.statements.find(
  (node) => ts.isTypeAliasDeclaration(node) && node.name.text === "Database",
).type;
const member = (node, name) =>
  node.members.find(
    (item) => item.name?.getText(source).replaceAll('"', "") === name,
  ).type;
const tables = member(member(db, "public"), "Tables");
const selected = [
  "stores",
  "store_admins",
  "store_packages",
  "packages",
  "store_subscriptions",
  "subscription_payments",
  "store_applications",
  "audit_logs",
  "user_roles",
  "staff_permissions",
  "repair_requests",
  "repair_diagnostics",
  "repair_status_history",
  "repair_categories",
  "repair_devices",
  "repair_guides",
  "repair_tools",
  "repair_parts",
  "repair_steps",
  "repair_guide_tools",
  "repair_guide_parts",
  "exchange_requests",
  "sell_phone_leads",
  "leads_quotes",
  "orders",
  "order_items",
  "store_order_fulfillments",
  "store_products",
  "products",
  "product_reviews",
  "sell_listings",
  "emi_plans",
  "unlock_requests",
];
let fixture = `CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),email text,email_confirmed_at timestamptz,created_at timestamptz DEFAULT now());
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF; IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF; END $$;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT coalesce(nullif(current_setting('request.jwt.claim.role',true),''),CASE WHEN current_setting('role',true) IN ('anon','authenticated','service_role') THEN current_setting('role',true) WHEN auth.uid() IS NOT NULL THEN 'authenticated' ELSE 'service_role' END) $$;
GRANT USAGE ON SCHEMA auth,public TO anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated,service_role;
`;
for (const table of selected) {
  let row;
  try {
    row = member(member(tables, table), "Row");
  } catch {
    throw new Error(`Fixture schema is missing ${table}`);
  }
  const columns = row.members.map((property) => {
    const key = property.name.getText(source),
      type = property.type.getText(source);
    let sqlType = type.includes("Json")
      ? "jsonb"
      : /boolean/.test(type)
        ? "boolean"
        : /number/.test(type)
          ? "numeric"
          : /string\[\]/.test(type)
            ? "text[]"
            : "text";
    if (
      key === "id" ||
      key.endsWith("_by") ||
      (key.endsWith("_id") &&
        !["tracking_id", "transaction_id", "provider_transaction_id"].includes(
          key,
        ))
    )
      sqlType = "uuid";
    if (/_at$|_date$/.test(key) && /string/.test(type)) sqlType = "timestamptz";
    if (["stock", "stock_quantity", "quantity"].includes(key))
      sqlType = "integer";
    let defaultValue =
      key === "id"
        ? " PRIMARY KEY DEFAULT gen_random_uuid()"
        : ["created_at", "updated_at", "changed_at"].includes(key)
          ? " DEFAULT now()"
          : "";
    if (key === "metadata") defaultValue = " DEFAULT '{}'::jsonb";
    return `"${key}" ${sqlType}${defaultValue}`;
  });
  fixture += `CREATE TABLE public.${table}(${columns.join(",")});\n`;
}
fixture += readFileSync("supabase/tests/lifecycle-fixture.sql", "utf8");
fixture += `CREATE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$ SELECT public.is_super_admin() OR public.is_staff_admin() $$;`;
function functionDefinition(file, name) {
  const sql = readFileSync(file, "utf8");
  const start = sql
    .toLowerCase()
    .indexOf(`create or replace function public.${name.toLowerCase()}(`);
  if (start < 0) throw new Error(`Missing prerequisite ${name}`);
  const bodyEnd = sql.indexOf("$$", sql.indexOf("$$", start) + 2);
  const end = sql.indexOf(";", bodyEnd + 2);
  if (bodyEnd < 0 || end < 0) throw new Error(`Unterminated prerequisite ${name}`);
  return sql.slice(start, end + 1);
}
for (const name of [
  "is_valid_repair_transition",
  "enforce_repair_status_transition",
  "log_repair_status_transition",
  "transition_repair_status",
])
  fixture +=
    functionDefinition(
      "supabase/migrations/20260826100000_repair_state_machine_and_safe_tracking.sql",
      name,
    ) + "\n";
fixture +=
  functionDefinition(
    "supabase/migrations/20260827000000_phase6_admin_rbac_audit.sql",
    "update_repair_admin_fields",
  ) + "\n";
for (const name of [
  "ensure_store_order_fulfillment",
  "release_cancelled_order_inventory",
])
  fixture +=
    functionDefinition(
      "supabase/migrations/20260802150000_marketplace_purchase_lifecycle.sql",
      name,
    ) + "\n";
fixture += `ALTER TABLE public.store_order_fulfillments ADD UNIQUE(order_id,store_id);
CREATE UNIQUE INDEX order_idempotency ON public.orders(user_id,checkout_idempotency_key);
CREATE TRIGGER ensure_fulfillment AFTER INSERT ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.ensure_store_order_fulfillment();
CREATE TRIGGER release_inventory BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.release_cancelled_order_inventory();`;
fixture += `CREATE TRIGGER repair_state BEFORE UPDATE OF status ON public.repair_requests FOR EACH ROW EXECUTE FUNCTION public.enforce_repair_status_transition();
CREATE TRIGGER repair_history AFTER INSERT OR UPDATE OF status ON public.repair_requests FOR EACH ROW EXECUTE FUNCTION public.log_repair_status_transition();`;

try {
  run(`CREATE DATABASE ${name}`, "postgres");
  run(fixture);
  for (const file of [
    "20261021085000_admin_authorization_hardening.sql",
    "20261021090000_subscription_lifecycle_hardening.sql",
    "20261021091000_repair_exchange_lifecycle_hardening.sql",
    "20261021091500_exchange_offer_workflow.sql",
    "20261021092000_marketplace_commerce_hardening.sql",
    "20261021093000_store_team_access.sql",
    "20261021094000_store_profile_permissions.sql",
    "20261021095000_repair_catalog_contract.sql",
    "20261021100000_sell_intake_integrity.sql",
    "20261022000000_festival_offers.sql",
    "20261023090000_festival_integrity.sql",
    "20261023091000_emi_workflow_integrity.sql",
    "20261029090000_unlock_inquiry_integrity.sql",
    "20261030015907_imei_device_checks.sql",
  ]) {
    if (file === "20261023091000_emi_workflow_integrity.sql") {
      // Supabase projects can grant browser roles table-wide privileges by default.
      run("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon,authenticated;");
    }
    run(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  const output = run(
    readFileSync("supabase/tests/lifecycle-assertions.sql", "utf8") + "\n" + readFileSync("supabase/tests/unlock-inquiry-assertions.sql", "utf8") + "\n" + readFileSync("supabase/tests/imei-check-assertions.sql", "utf8"),
  );
  // Include legacy triggers so the new guard is tested against customer-driven writes.
  run(functionDefinition("supabase/migrations/20260506020000_full_stack_logic_triggers.sql", "update_product_rating") +
    functionDefinition("supabase/migrations/20260506020000_full_stack_logic_triggers.sql", "deduct_stock_on_order") + `
    ALTER TABLE public.products ALTER COLUMN rating TYPE numeric(2,1);
    CREATE TRIGGER trg_update_product_rating AFTER INSERT OR UPDATE OR DELETE ON public.product_reviews
      FOR EACH ROW EXECUTE FUNCTION public.update_product_rating();
    CREATE TRIGGER trg_deduct_stock_on_order AFTER INSERT ON public.order_items
      FOR EACH ROW EXECUTE FUNCTION public.deduct_stock_on_order();`);
  run(readFileSync("supabase/migrations/20261114164952_product_management_integrity.sql", "utf8"));
  const catalogOutput = run(readFileSync("supabase/tests/product-management-assertions.sql", "utf8"));
  run(readFileSync("supabase/tests/store-directory-fixture.sql", "utf8"));
  run(readFileSync("supabase/migrations/20261116152842_real_store_directory.sql", "utf8"));
  const storeOutput = run(readFileSync("supabase/tests/store-directory-assertions.sql", "utf8"));
  writeFileSync(".tmp/database-validation/results.txt", output + catalogOutput + storeOutput);
  console.log((output + catalogOutput + storeOutput).trim());
} finally {
  run(`DROP DATABASE IF EXISTS ${name}`, "postgres");
}
