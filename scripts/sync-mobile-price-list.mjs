#!/usr/bin/env node
/**
 * Syncs the bundled Nepal price list (src/data/latestMobileBuyingPrices.ts)
 * into the official price list stored in Supabase (`catalog_products`
 * rows flagged `is_price_list_item`).
 *
 * Usage:
 *   node scripts/sync-mobile-price-list.mjs            # dry run (default)
 *   node scripts/sync-mobile-price-list.mjs --apply    # write prices
 *
 * Rows are matched by a punctuation-insensitive key built from brand + model
 * ("Apple iPhone 15 (128GB)" == "apple|iphone15128gb"). Only price_npr,
 * price_text and updated_at are written; verification, activation flags,
 * specs, models and variants are never touched.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const APPLY = process.argv.includes("--apply");
const PRICE_SOURCE = "src/data/latestMobileBuyingPrices.ts";
const BACKUP_DIR = ".tmp/price-sync";

function loadEnv() {
  const env = {};
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const i = trimmed.indexOf("=");
    env[trimmed.slice(0, i).trim()] = trimmed
      .slice(i + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return env;
}

function readBundledPrices() {
  const source = readFileSync(PRICE_SOURCE, "utf8");
  const rows = [
    ...source.matchAll(
      /\{ brand: "([^"]+)", model: "([^"]+)", price: (\d+)(?:, previousPrice: (\d+))? \}/g,
    ),
  ].map((match) => ({
    brand: match[1],
    model: match[2],
    price: Number(match[3]),
    previousPrice: match[4] ? Number(match[4]) : undefined,
  }));
  if (!rows.length) throw new Error(`No prices parsed from ${PRICE_SOURCE}`);
  return rows;
}

// Punctuation-insensitive key: "Oppo A6k 4G (6 +128GB)" and
// "OPPO A6k 4G (6+128GB)" collapse to the same value.
const matchKey = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

function formatPriceText(price) {
  return `Rs. ${price.toLocaleString("en-IN")}`;
}

const env = loadEnv();
const url = env.VITE_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url) throw new Error("VITE_SUPABASE_URL is missing from .env");
if (APPLY && !serviceKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to apply price updates");
}

const supabase = createClient(url, APPLY ? serviceKey : env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function fetchPriceListRows() {
  const rows = [];
  for (let from = 0; from < 5000; from += 500) {
    const { data, error } = await supabase
      .from("catalog_products")
      .select("id,name,price_npr,price_text,updated_at")
      .eq("is_price_list_item", true)
      .order("name")
      .range(from, from + 499);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }
  return rows;
}
const bundled = readBundledPrices();
const existing = await fetchPriceListRows();

const byKey = new Map();
for (const row of existing) {
  const key = matchKey(row.name);
  if (!byKey.has(key)) byKey.set(key, []);
  byKey.get(key).push(row);
}

const plan = [];
const unmatched = [];
const ambiguous = [];
let unchanged = 0;

for (const item of bundled) {
  const candidates = byKey.get(matchKey(`${item.brand} ${item.model}`)) ?? [];
  if (candidates.length === 0) {
    unmatched.push(item);
    continue;
  }
  if (candidates.length > 1) {
    ambiguous.push({ item, ids: candidates.map((row) => row.id) });
    continue;
  }
  const row = candidates[0];
  if (row.price_npr === item.price) {
    unchanged += 1;
    continue;
  }
  plan.push({
    id: row.id,
    name: row.name,
    from: row.price_npr,
    fromText: row.price_text,
    to: item.price,
    toText: formatPriceText(item.price),
  });
}

console.log(`bundled prices:          ${bundled.length}`);
console.log(`database price rows:     ${existing.length}`);
console.log(`price changes planned:   ${plan.length}`);
console.log(`already up to date:      ${unchanged}`);
console.log(`not found in database:   ${unmatched.length}`);
console.log(`ambiguous matches:       ${ambiguous.length}`);

if (plan.length) {
  console.log("\nPlanned price changes (first 20):");
  for (const change of plan.slice(0, 20)) {
    console.log(`  ${change.name}: ${change.from} -> ${change.to}`);
  }
}
if (unmatched.length) {
  console.log("\nNot in database (needs an insert/import, skipped):");
  for (const item of unmatched) {
    console.log(`  ${item.brand} ${item.model} (Rs. ${item.price.toLocaleString("en-IN")})`);
  }
}
if (ambiguous.length) {
  console.log("\nAmbiguous rows (skipped):");
  for (const entry of ambiguous) {
    console.log(`  ${entry.item.brand} ${entry.item.model} -> ${entry.ids.join(", ")}`);
  }
}

if (!APPLY) {
  console.log("\nDry run only. Re-run with --apply to write these prices.");
  process.exit(0);
}

if (!plan.length) {
  console.log("\nNothing to update.");
  process.exit(0);
}

mkdirSync(BACKUP_DIR, { recursive: true });
const backupPath = `${BACKUP_DIR}/price-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(backupPath, JSON.stringify(plan, null, 2));
console.log(`\nBackup of previous values: ${backupPath}`);

let updated = 0;
const failures = [];
const now = new Date().toISOString();
for (let index = 0; index < plan.length; index += 10) {
  await Promise.all(
    plan.slice(index, index + 10).map(async (change) => {
      const { data, error } = await supabase
        .from("catalog_products")
        .update({ price_npr: change.to, price_text: change.toText, updated_at: now })
        .eq("id", change.id)
        .select("id");
      if (error || data?.length !== 1) {
        failures.push({ id: change.id, name: change.name, error: error?.message ?? "no row updated" });
        return;
      }
      updated += 1;
    }),
  );
}

console.log(`\nUpdated ${updated}/${plan.length} price rows.`);
if (failures.length) {
  console.log(`Failures: ${failures.length}`);
  for (const failure of failures.slice(0, 20)) {
    console.log(`  ${failure.name} (${failure.id}): ${failure.error}`);
  }
  process.exitCode = 1;
}

