import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const env = {};
for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) { console.log("MISSING_ENV", { hasUrl: !!url, hasKey: !!key }); process.exit(1); }
const sb = createClient(url, key, { auth: { persistSession: false } });

// products: count, distinct category/brand, samples, duplicate probes
const cnt = await sb.from("products").select("id", { count: "exact", head: true });
console.log("products_count:", cnt.count, cnt.error?.message ?? "");

const all = await sb.from("products").select("brand,category,in_stock").limit(20000);
if (all.error) console.log("products_select_error:", all.error.message);
else {
  const cats = {}, brands = {};
  let inStock = 0;
  for (const r of all.data) {
    cats[r.category ?? "(null)"] = (cats[r.category ?? "(null)"] ?? 0) + 1;
    brands[r.brand ?? "(null)"] = (brands[r.brand ?? "(null)"] ?? 0) + 1;
    if (r.in_stock === true) inStock++;
  }
  console.log("categories:", JSON.stringify(cats));
  console.log("brands_top:", JSON.stringify(Object.entries(brands).sort((a, b) => b[1] - a[1]).slice(0, 25)));
  console.log("in_stock_true:", inStock, "of", all.data.length);
}

const sample = await sb.from("products").select("name,brand,category,price,price_value,in_stock,specs,featured").limit(3);
console.log("sample_rows:", JSON.stringify(sample.data, null, 1)?.slice(0, 2500));

for (const term of ["iPhone 15", "Galaxy M17", "MacBook Air M4", "iPhone 17 Pro Max"]) {
  const r = await sb.from("products").select("name,price,price_value,in_stock,category").ilike("name", `%${term}%`).limit(10);
  console.log(`probe[${term}]:`, JSON.stringify(r.data));
}

// store_products inventory + stores (for numeric stock option)
const spc = await sb.from("store_products").select("id", { count: "exact", head: true });
console.log("store_products_count:", spc.count, spc.error?.message ?? "");
const stores = await sb.from("stores").select("id,name").limit(10);
console.log("stores:", JSON.stringify(stores.data));

const brandsTbl = await sb.from("brands").select("id,name").limit(30);
console.log("brands_table:", JSON.stringify(brandsTbl.data)?.slice(0, 800), brandsTbl.error?.message ?? "");
