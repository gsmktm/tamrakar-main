/** Browser integration checks with fully intercepted backend traffic. No external writes. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const base = process.env.MARKETPLACE_BASE_URL || "http://localhost:8080";
const output = ".tmp/marketplace-management-validation";
await mkdir(output, { recursive: true });
const browser = await chromium
  .launch({ channel: "chrome", headless: true })
  .catch(() => chromium.launch({ headless: true }));
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const user = {
  id: id(1),
  email: "owner@example.test",
  role: "authenticated",
  aud: "authenticated",
  email_confirmed_at: "2026-10-01T00:00:00Z",
  app_metadata: { provider: "email" },
  user_metadata: { full_name: "Test owner" },
  created_at: "2026-10-01T00:00:00Z",
};
const token = `${Buffer.from('{"alg":"HS256"}').toString("base64url")}.${Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 7200, role: "authenticated" })).toString("base64url")}.test-signature`;
const packages = [
  { id: id(10), name: "Free", slug: "free", price: 0, yearly_price: 0 },
  {
    id: id(11),
    name: "Silver",
    slug: "silver",
    price: 1000,
    yearly_price: 10000,
  },
].map((p) => ({
  ...p,
  is_active: true,
  product_limit: 30,
  accessory_limit: 20,
  staff_limit: 3,
  exchange_enabled: true,
  repair_enabled: true,
  analytics_level: "basic",
  billing_cycle: "monthly",
  sort_order: 1,
}));
const stores = [101, 102].map((n) => ({
  id: id(n),
  name: `Fixture Store ${n}`,
  slug: `fixture-${n}`,
  owner_id: user.id,
  owner_user_id: user.id,
  status: "active",
  public_status: "published",
  package_id: id(11),
  package_slug: "silver",
  subscription_status: "active",
  subscription_end_date: "2099-01-01",
  package: packages[1],
  store_subscriptions: {
    id: id(n + 100),
    is_enabled: true,
    status: "active",
    billing_cycle: "monthly",
    end_date: "2099-01-01",
  },
}));
let invoices = [
  {
    id: id(301),
    invoice_no: "TEST-REJECT",
    amount: 1000,
    status: "pending",
    payment_method: "bank_transfer",
    provider_transaction_id: "TEST-REF-1",
    store: { name: stores[0].name },
    package: packages[1],
  },
  {
    id: id(302),
    invoice_no: "TEST-VERIFY",
    amount: 1000,
    status: "pending",
    payment_method: "bank_transfer",
    provider_transaction_id: "TEST-REF-2",
    store: { name: stores[0].name },
    package: packages[1],
  },
];
const order = {
  id: id(401),
  user_id: user.id,
  total_amount: 5000,
  payment_method: "esewa",
  payment_status: "paid",
  order_status: "paid",
  contact_info: { name: "Test customer", phone: "9800000001" },
  shipping_address: { city: "Kathmandu" },
  created_at: "2026-10-01T00:00:00Z",
  order_items: [
    {
      id: id(500),
      store_id: id(101),
      product_name: "Test phone",
      quantity: 1,
      total_price: 5000,
    },
  ],
  store_order_fulfillments: [
    {
      id: id(601),
      store_id: id(101),
      status: "pending",
      tracking_reference: null,
    },
    {
      id: id(602),
      store_id: id(102),
      status: "pending",
      tracking_reference: null,
    },
  ],
};
let teamMembers = [],
  rejectTeam = true;
const repair = {
  tracking_id: "REP-TEST",
  status: "quote_pending",
  device_model: "Test phone",
  device_brand: "Test",
  issue_type: "Screen",
  estimated_cost: 1000,
  final_cost: 1200,
  warranty_days: 30,
  created_at: "2026-10-01T00:00:00Z",
  assigned_store: null,
  repair_device: null,
};
let rejectRepair = true;
let rejectSettings = true;
const catalogTool = {
  id: id(801),
  name: "Precision driver",
  seo_title: "Driver SEO",
};
const catalogPart = {
  id: id(802),
  name: "Test battery",
  estimated_price: 2500,
};
const catalogDevice = {
  id: id(803),
  name: "Test repair phone",
  slug: "test-repair-phone",
  brand: "Test",
};
const catalogGuide = {
  id: id(804),
  title: "Battery guide",
  slug: "battery-guide",
  device_id: id(803),
  difficulty: "easy",
  guide_type: "repair",
  published: false,
  seo_title: "Original SEO",
  repair_devices: catalogDevice,
  repair_steps: [],
  repair_guide_tools: [{ tool_id: id(801), repair_tools: catalogTool }],
  repair_guide_parts: [{ part_id: id(802), repair_parts: catalogPart }],
};
let diagnosticGuides = [
  {
    id: id(805),
    symptom_id: "battery",
    title: "Battery drains quickly",
    severity: "low",
    symptom_description: "Short battery life",
    solution_description: "Ask a technician to inspect battery health.",
    cost_range: null,
    is_active: true,
  },
];
let rejectDiagnostic = true;
const calls = [],
  checks = [],
  errors = [];
let rejectFulfillment = true,
  context,
  page;
async function setup(role) {
  await context?.close();
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  await context.addInitScript(
    ({ user, token }) =>
      localStorage.setItem(
        "sb-tvgmnjuexdgtgtqhrjok-auth-token",
        JSON.stringify({
          access_token: token,
          refresh_token: "test-refresh",
          expires_at: Math.floor(Date.now() / 1000) + 7200,
          token_type: "bearer",
          user,
        }),
      ),
    { user, token },
  );
  await context.route("**/*", async (route) => {
    const r = route.request(),
      url = new URL(r.url());
    if (!url.hostname.endsWith("supabase.co")) {
      if (
        !["GET", "HEAD", "OPTIONS"].includes(r.method()) &&
        url.origin !== new URL(base).origin
      )
        return route.abort();
      return route.continue();
    }
    const table = url.pathname.split("/").at(-1),
      single = r.headers().accept?.includes("vnd.pgrst.object");
    const reply = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
        headers: {
          "access-control-allow-origin": "*",
          "access-control-expose-headers": "content-range",
          "content-range": "0-1/2",
        },
      });
    const rows = (data) => reply(single ? (data[0] ?? null) : data);
    if (url.pathname.includes("/auth/v1/user")) return reply(user);
    if (url.pathname.includes("/auth/v1/token"))
      return reply({
        user,
        access_token: token,
        refresh_token: "test-refresh",
        expires_in: 7200,
        token_type: "bearer",
      });
    if (table === "user_roles") return rows([{ role }]);
    if (table === "profiles")
      return rows([
        { id: user.id, user_id: user.id, display_name: "Test owner" },
      ]);
    if (table === "store_admins")
      return rows(
        stores.map((s) => ({
          store_id: s.id,
          user_id: user.id,
          status: "active",
          permissions: [
            "products",
            "orders",
            "leads",
            "settings",
            "staff",
            "payouts",
            "branding",
          ],
        })),
      );
    if (table === "store_packages") return rows(packages);
    if (table === "repair_diagnostics")
      throw new Error(
        "Public advice must not query private repair-case diagnoses",
      );
    if (table === "repair_diagnostic_guides") {
      if (r.method() === "POST") {
        const args = r.postDataJSON();
        calls.push({ table, args });
        if (rejectDiagnostic)
          return reply(
            { message: "Repair publishing permission required" },
            403,
          );
        diagnosticGuides.push({ ...args, id: id(806) });
        return reply(null);
      }
      return rows(diagnosticGuides);
    }
    if (table === "repair_devices") return rows([catalogDevice]);
    if (table === "repair_tools") return rows([catalogTool]);
    if (table === "repair_parts") return rows([catalogPart]);
    if (table === "repair_guides") {
      if (r.method() === "PATCH") {
        const args = r.postDataJSON();
        calls.push({ table, args, filter: url.searchParams.get("id") });
        Object.assign(catalogGuide, args);
        return reply(null);
      }
      return rows([catalogGuide]);
    }
    if (table === "repair_guide_tools" && r.method() === "DELETE") {
      calls.push({
        table,
        filter: url.searchParams.get("tool_id"),
        guide: url.searchParams.get("guide_id"),
      });
      catalogGuide.repair_guide_tools = [];
      return reply(null);
    }
    if (table === "unlock_catalog") return rows([]);
    if (table === "imei-check") {
      const args = r.method() === "POST" ? r.postDataJSON() : {};
      calls.push({ table, args });
      if (args.action === "capabilities")
        return reply({
          available: false,
          provider: "IMEICheck.net",
          serviceLabel: "Device information",
        });
      return reply({
        record: {
          id: id(100),
          last_four: "7518",
          service_label: "Device information",
          status: "completed",
          created_at: "2026-10-30T00:00:00Z",
          updated_at: "2026-10-30T00:00:00Z",
          report: {
            deviceName: "Fixture cellular device",
            modelDescription: "Fixture model",
            warranty: null,
            simLocked: false,
            findMyEnabled: null,
            lostMode: null,
            usBlacklist: null,
          },
        },
      });
    }
    if (table === "stores") {
      const filter = url.searchParams.get("id");
      const selected = filter?.startsWith("eq.")
        ? stores.filter((s) => s.id === filter.slice(3))
        : filter?.startsWith("in.(")
          ? stores.filter((s) => filter.slice(4, -1).split(",").includes(s.id))
          : stores;
      if (r.method() === "PATCH") {
        const args = r.postDataJSON();
        calls.push({ table: "store_profile_update", args, filter });
        if (rejectSettings)
          return reply(
            { message: "Store settings changed. Refresh before updating." },
            409,
          );
        assert.ok(filter?.startsWith("eq."));
        assert.ok(
          Object.keys(args).every((key) =>
            [
              "name",
              "phone",
              "email",
              "location",
              "opening_hours_text",
              "description",
              "slug",
              "shop_no",
              "website",
              "map_url",
              "logo_url",
              "services",
              "is_verified",
              "is_featured",
              "status",
              "public_status",
              "theme_slug",
            ].includes(key),
          ),
        );
        selected.forEach((store) => Object.assign(store, args));
      }
      return rows(selected);
    }
    if (table === "orders") return rows([order]);
    if (table === "subscription_payments")
      return rows(
        invoices.filter(
          (p) =>
            !url.searchParams.has("status") ||
            `eq.${p.status}` === url.searchParams.get("status"),
        ),
      );
    if (url.pathname.includes("/rpc/")) {
      const args = r.method() === "POST" ? r.postDataJSON() : {};
      calls.push({ table, args });
      if (table === "get_repair_tracking") return reply([repair]);
      if (table === "respond_to_repair_quote") {
        if (rejectRepair) {
          repair.final_cost = 1500;
          return reply({ message: "quote_changed_refresh_required" }, 409);
        }
        repair.status = "quote_approved";
        return reply(repair);
      }
      if (table === "get_store_team")
        return reply({
          members: teamMembers,
          plan_name: "Silver",
          staff_limit: 1,
        });
      if (table === "set_store_team_member") {
        if (rejectTeam)
          return reply(
            { message: "A verified account with this email was not found" },
            400,
          );
        teamMembers = [
          {
            user_id: id(701),
            email: args.p_email,
            role: "staff",
            status: "active",
            permissions: args.p_permissions,
            created_at: "2026-10-01T00:00:00Z",
            is_owner: false,
          },
        ];
        return reply(id(701));
      }
      if (table === "remove_store_team_member") {
        teamMembers = [];
        return reply(null);
      }
      if (table === "reject_store_subscription_payment") {
        invoices = invoices.filter((p) => p.id !== args.p_payment_id);
        return reply(null);
      }
      if (table === "verify_store_subscription_payment") {
        invoices = invoices.filter((p) => p.id !== args.p_payment_id);
        return reply(id(101));
      }
      if (table === "request_store_subscription_payment")
        return reply({ id: id(303), status: "pending", amount: 10000 });
      if (table === "transition_store_order_fulfillment") {
        if (rejectFulfillment)
          return reply(
            {
              message: "Fixture fulfillment changed. Refresh before updating.",
            },
            409,
          );
        const f = order.store_order_fulfillments.find(
          (f) => f.id === args.p_fulfillment_id,
        );
        f.status = args.p_status;
        return reply(f);
      }
      return reply([]);
    }
    if (!["GET", "HEAD", "OPTIONS"].includes(r.method()))
      throw new Error(`Unexpected table mutation ${r.method()} ${table}`);
    return reply(single ? null : []);
  });
  page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(90000);
  page.on("pageerror", (e) => errors.push(e.message));
}
const visit = (url) => page.goto(url, { waitUntil: "domcontentloaded" });
async function check(name, run) {
  await run();
  checks.push({ name, passed: true });
  console.log(`PASS ${name}`);
}
try {
  await setup("suadmin");
  await check(
    "subscription verification and rejection invoke distinct audited RPCs",
    async () => {
      await visit(`${base}/staffadmin/subscriptions`);
      await page.getByText("TEST-REJECT", { exact: false }).waitFor();
      await page
        .getByRole("button", { name: "Reject", exact: true })
        .first()
        .click();
      await page
        .getByLabel("Reason", { exact: true })
        .fill("No transfer received");
      await page.getByRole("button", { name: "Confirm rejection" }).click();
      await page
        .getByText("TEST-REJECT", { exact: false })
        .waitFor({ state: "hidden" });
      assert.deepEqual(
        calls.find((c) => c.table === "reject_store_subscription_payment").args,
        { p_payment_id: id(301), p_reason: "No transfer received" },
      );
      await page
        .getByRole("button", { name: "Verify and activate", exact: false })
        .click();
      await page.getByText("No pending subscription payments.").waitFor();
      assert.equal(
        calls.filter((c) => c.table === "verify_store_subscription_payment")
          .length,
        1,
      );
    },
  );
  await check(
    "fulfillment preserves server rejection and updates one store at a time",
    async () => {
      await visit(`${base}/staffadmin/orders`);
      await page
        .getByRole("button", { name: "View order", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Mark confirmed", exact: true })
        .first()
        .click();
      await page
        .getByText("Fixture fulfillment changed. Refresh before updating.")
        .first()
        .waitFor();
      assert.equal(order.store_order_fulfillments[0].status, "pending");
      rejectFulfillment = false;
      await page
        .getByRole("button", { name: "Mark confirmed", exact: true })
        .first()
        .click();
      await page
        .getByRole("button", { name: "Mark packed", exact: true })
        .waitFor();
      assert.equal(order.store_order_fulfillments[1].status, "pending");
      assert.equal(
        calls
          .filter((c) => c.table === "transition_store_order_fulfillment")
          .at(-1).args.p_fulfillment_id,
        id(601),
      );
    },
  );
  await setup("storeadmin");
  await check(
    "multi-store renewal uses selected store and annual live price",
    async () => {
      await visit(`${base}/storeadmin/subscription`);
      await page
        .getByRole("heading", { name: "My Subscription", exact: true })
        .waitFor();
      await page.getByLabel("Store", { exact: true }).selectOption(id(102));
      await page
        .getByRole("combobox", { name: "Billing", exact: true })
        .click();
      await page.getByRole("option", { name: "Yearly", exact: true }).click();
      await page.getByText("NPR 10,000 / year", { exact: true }).waitFor();
      await page
        .getByPlaceholder("Required for eSewa or bank transfer")
        .fill("TEST-YEARLY-REF");
      await page
        .getByRole("button", {
          name: "Submit payment for verification",
          exact: false,
        })
        .click();
      await page.getByText("Payment submitted for verification").waitFor();
      assert.deepEqual(
        calls.find((c) => c.table === "request_store_subscription_payment")
          .args,
        {
          p_store_id: id(102),
          p_package_slug: "silver",
          p_billing_cycle: "yearly",
          p_payment_method: "esewa",
          p_transaction_reference: "TEST-YEARLY-REF",
        },
      );
      await page.screenshot({
        path: `${output}/store-subscription.png`,
        fullPage: true,
      });
    },
  );
  await check(
    "owner team flow retains rejected forms, saves exact modules and releases a seat",
    async () => {
      await visit(`${base}/storeadmin/team`);
      await page
        .getByRole("heading", { name: "Store team", exact: true })
        .waitFor();
      await page.getByLabel("Store", { exact: true }).selectOption(id(102));
      await page
        .getByRole("button", { name: "Add team member", exact: true })
        .click();
      await page.getByLabel("Account email").fill("colleague@example.test");
      await page.getByLabel("Orders and repairs", { exact: true }).check();
      await page
        .getByRole("button", { name: "Save access", exact: true })
        .click();
      await page
        .getByRole("dialog")
        .getByText("A verified account with this email was not found", {
          exact: true,
        })
        .waitFor();
      assert.equal(
        await page.getByLabel("Account email").inputValue(),
        "colleague@example.test",
      );
      rejectTeam = false;
      await page
        .getByRole("button", { name: "Save access", exact: true })
        .click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      assert.equal(
        await page
          .getByRole("button", { name: "Add team member", exact: true })
          .isDisabled(),
        true,
      );
      assert.deepEqual(
        calls.filter((c) => c.table === "set_store_team_member").at(-1).args,
        {
          p_store_id: id(102),
          p_email: "colleague@example.test",
          p_permissions: ["orders"],
        },
      );
      await page
        .getByRole("button", { name: "Edit access", exact: true })
        .click();
      await page
        .getByLabel("Products and accessories", { exact: true })
        .check();
      await page
        .getByRole("button", { name: "Save access", exact: true })
        .click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      assert.deepEqual(teamMembers[0].permissions, ["orders", "products"]);
      await page.screenshot({
        path: `${output}/store-team.png`,
        fullPage: true,
      });
      await page.getByRole("button", { name: "Remove", exact: true }).click();
      await page
        .getByRole("button", { name: "Remove access", exact: true })
        .click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      assert.equal(
        await page
          .getByRole("button", { name: "Add team member", exact: true })
          .isEnabled(),
        true,
      );
      assert.deepEqual(
        calls.find((c) => c.table === "remove_store_team_member").args,
        { p_store_id: id(102), p_user_id: id(701) },
      );
    },
  );
  await check(
    "repair approval binds the displayed final price and refreshes a changed quote",
    async () => {
      await visit(`${base}/repair/track?id=${"A".repeat(32)}`);
      const panel = page.getByTestId("quote-approval-panel");
      await panel.waitFor();
      assert.match(await panel.innerText(), /Rs. 1,200/);
      await panel
        .getByRole("button", { name: "Approve quote", exact: true })
        .click();
      await panel.getByText("Rs. 1,500", { exact: true }).waitFor();
      assert.equal(
        calls.filter((c) => c.table === "respond_to_repair_quote").at(-1).args
          .p_expected_amount,
        1200,
      );
      rejectRepair = false;
      await panel
        .getByRole("button", { name: "Approve quote", exact: true })
        .click();
      await panel.waitFor({ state: "hidden" });
      assert.equal(
        calls.filter((c) => c.table === "respond_to_repair_quote").at(-1).args
          .p_expected_amount,
        1500,
      );
    },
  );
  await check(
    "store settings save one selected store and panel search stays within the sidebar",
    async () => {
      await page.goto(`${base}/storeadmin/settings`, {
        waitUntil: "domcontentloaded",
      });
      await page
        .getByRole("heading", { name: "Store settings", exact: true })
        .waitFor();
      await page.getByLabel("Store", { exact: true }).selectOption(id(102));
      await page
        .getByLabel("Store name", { exact: true })
        .fill("Updated Fixture Store 102");
      await page
        .getByLabel("Opening hours", { exact: true })
        .fill("10:00–18:00");
      await page
        .getByRole("button", { name: "Save changes", exact: true })
        .click();
      await page
        .getByRole("alert")
        .getByText("Store settings changed. Refresh before updating.", {
          exact: true,
        })
        .waitFor();
      assert.equal(
        await page.getByLabel("Store name", { exact: true }).inputValue(),
        "Updated Fixture Store 102",
      );
      rejectSettings = false;
      await page
        .getByRole("button", { name: "Save changes", exact: true })
        .click();
      await page.getByText("Store settings saved", { exact: true }).waitFor();
      assert.equal(stores[0].name, "Fixture Store 101");
      assert.equal(stores[1].name, "Updated Fixture Store 102");
      assert.equal(
        calls.filter((c) => c.table === "store_profile_update").at(-1).filter,
        `eq.${id(102)}`,
      );
      const button = page.getByRole("button", { name: /Find a page/ }).first();
      const buttonBox = await button.boundingBox(),
        sidebar = await page.locator("aside").first().boundingBox();
      assert.ok(buttonBox.x + buttonBox.width <= sidebar.x + sidebar.width);
      await button.click();
      await page
        .getByRole("combobox", {
          name: "Search administration pages",
          exact: true,
        })
        .fill("Inventory");
      await page
        .getByRole("option", { name: "Inventory", exact: true })
        .click();
      await page.waitForURL("**/storeadmin/products");
      await page.goto(`${base}/storeadmin/team`, {
        waitUntil: "domcontentloaded",
      });
      await page
        .getByRole("heading", { name: "Store team", exact: true })
        .waitFor();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: `${output}/store-team-desktop.png`,
        fullPage: true,
      });
      await page.setViewportSize({ width: 375, height: 812 });
      await page.screenshot({
        path: `${output}/store-team-mobile.png`,
        fullPage: true,
      });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
    },
  );
  await setup("suadmin");
  await check(
    "repair catalog edits attached tools and SEO, and preserves rejected diagnosis forms",
    async () => {
      await visit(`${base}/staffadmin/repairs`);
      await page.getByRole("tab", { name: "Catalog (iFixit)" }).click();
      await page.getByRole("tab", { name: "Guides", exact: true }).click();
      await page.getByRole("button", { name: "Manage", exact: true }).click();
      const editor = page.getByRole("dialog", { name: "Manage Guide" });
      await editor
        .getByLabel("SEO Title", { exact: true })
        .fill("Reviewed battery guide");
      await editor
        .getByRole("button", { name: "Save Guide", exact: true })
        .click();
      await page.getByText("Guide saved", { exact: true }).waitFor();
      assert.equal(
        calls.find((c) => c.table === "repair_guides").args.seo_title,
        "Reviewed battery guide",
      );
      await editor.getByRole("tab", { name: "Tools", exact: true }).click();
      await editor.getByText("Precision driver", { exact: true }).waitFor();
      await editor.getByRole("button", { name: "Remove", exact: true }).click();
      await editor.getByText("No tools attached.", { exact: true }).waitFor();
      assert.deepEqual(
        calls.find((c) => c.table === "repair_guide_tools"),
        {
          table: "repair_guide_tools",
          filter: `eq.${id(801)}`,
          guide: `eq.${id(804)}`,
        },
      );
      await editor.getByRole("tab", { name: "Parts", exact: true }).click();
      await editor.getByText("Test battery", { exact: false }).waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("tab", { name: "Diagnostics", exact: true }).click();
      await page.getByRole("button", { name: "Add Diagnostic" }).click();
      const diagnosis = page.getByRole("dialog");
      await diagnosis
        .getByLabel("Diagnosis Title", { exact: true })
        .fill("Phone will not start");
      await diagnosis
        .getByLabel("Symptom Description", { exact: true })
        .fill("Device does not start after charging.");
      await diagnosis
        .getByLabel("Expert Solution", { exact: true })
        .fill("Arrange a technician inspection.");
      await diagnosis
        .getByRole("button", { name: "Save Diagnostic", exact: true })
        .click();
      await page
        .getByText("Repair publishing permission required", { exact: true })
        .waitFor();
      assert.equal(
        await diagnosis
          .getByLabel("Diagnosis Title", { exact: true })
          .inputValue(),
        "Phone will not start",
      );
      rejectDiagnostic = false;
      await diagnosis
        .getByRole("button", { name: "Save Diagnostic", exact: true })
        .click();
      await diagnosis.waitFor({ state: "hidden" });
      await page.getByText("Phone will not start", { exact: true }).waitFor();
    },
  );
  await check(
    "store administrator edits real profile fields without bypassing subscription approval",
    async () => {
      await visit(`${base}/staffadmin/stores`);
      await page
        .getByRole("button", { name: "Edit Store", exact: true })
        .first()
        .click();
      const editor = page.getByRole("dialog", {
        name: "Edit Store",
        exact: true,
      });
      await editor
        .getByLabel("Location / full address", { exact: true })
        .fill("New Road, Kathmandu");
      await editor.getByLabel("Phone", { exact: true }).fill("9800000044");
      assert.equal(
        await editor.getByText("Commission (%)", { exact: true }).count(),
        0,
      );
      assert.equal(
        await editor.getByText("Directory Package", { exact: true }).count(),
        0,
      );
      await editor
        .getByRole("button", { name: "Save Changes", exact: true })
        .click();
      await editor.waitFor({ state: "hidden" });
      await page
        .getByText("Store updated successfully", { exact: true })
        .waitFor();
      const saved = calls
        .filter((c) => c.table === "store_profile_update")
        .at(-1);
      assert.equal(saved.filter, `eq.${id(101)}`);
      assert.equal(saved.args.phone, "9800000044");
      assert.equal(saved.args.location, "New Road, Kathmandu");
      assert.ok(
        ![
          "address",
          "package_id",
          "subscription_end_date",
          "is_marketplace_enabled",
          "marketplace_commission",
        ].some((key) => key in saved.args),
      );
    },
  );
  await check(
    "public troubleshooting uses published advice and an empty support catalog stays empty",
    async () => {
      await visit(`${base}/repair`);
      await page
        .getByRole("button", { name: "Battery & Charging", exact: true })
        .click();
      await page
        .getByRole("heading", { name: "Battery drains quickly", exact: true })
        .waitFor();
      await page.getByText("Quote after inspection", { exact: true }).waitFor();
      await visit(`${base}/unlocking`);
      await page
        .getByRole("heading", { name: "No devices found", exact: true })
        .waitFor();
      assert.equal(await page.getByText(/Pro Model \d+/).count(), 0);
      assert.equal(
        await page.getByText("81 Models", { exact: true }).count(),
        0,
      );
    },
  );
  assert.deepEqual(errors, []);
  await writeFile(
    `${output}/results.json`,
    JSON.stringify({ checks, errors, calls }, null, 2),
  );
  console.log(`${checks.length} management checks passed.`);
} catch (error) {
  await page?.screenshot({ path: `${output}/failure.png`, fullPage: true });
  await writeFile(
    `${output}/results.json`,
    JSON.stringify({ checks, errors, calls, error: String(error) }, null, 2),
  );
  throw error;
} finally {
  await browser.close();
}
