import { PHONES, MACBOOKS, LISTINGS } from "./catalog_data.mjs";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n").filter(Boolean)
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }),
);
const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY);

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
const BRAND_WORDS = new Set(["samsung", "apple", "xiaomi", "google", "asus", "honor", "oppo", "vivo", "tecno", "itel", "realme", "infinix", "motorola", "zte", "nubia", "blackview", "ai", "nothing", "oneplus", "poco", "iqoo"]);

// Parse RAM/storage spec from a product name.
// "(6+128GB)" -> ram 6, storage {128}; "(12+256/512GB)" -> ram 12, storage {256,512};
// "(128GB)" storage only; "16GB RAM, 256GB" / "256GB Storage" forms for listings.
function parseSpec(name) {
  let ram = null; const storage = new Set();
  const paren = name.match(/\(([^)]*)\)/);
  if (paren) {
    const p = paren[1].replace(/\s+/g, "");
    const plus = p.match(/^(\d+)\+([\d/]+)(GB|TB)$/i);
    if (plus) {
      ram = +plus[1];
      for (const s of plus[2].split("/")) storage.add(plus[3].toUpperCase() === "TB" ? +s * 1024 : +s);
    } else {
      const s = p.match(/^([\d/]+)(GB|TB)$/i);
      if (s) for (const x of s[1].split("/")) storage.add(s[2].toUpperCase() === "TB" ? +x * 1024 : +x);
      const r = p.match(/^(\d+)GB$/i);
      if (r && !s) ram = +r[1];
    }
  }
  const ramM = name.match(/(\d+)\s*GB\s*RAM/i);
  if (ramM) ram = +ramM[1];
  const stM = name.match(/(\d+)\s*(GB|TB)\s*Storage/i);
  if (stM) storage.add(stM[2].toUpperCase() === "TB" ? +stM[1] * 1024 : +stM[1]);
  // "16GB/256GB" or "36GB/1TB" (RAM/storage) anywhere, and DB style "(16/1TB)"
  const rsM = name.match(/(\d+)\s*GB\s*\/\s*(\d+)\s*(GB|TB)/i);
  if (rsM) { if (ram == null) ram = +rsM[1]; storage.add(rsM[3].toUpperCase() === "TB" ? +rsM[2] * 1024 : +rsM[2]); }
  const dbM = name.match(/\((\d+)\/(\d+)\s*(GB|TB)[,\)]/i);
  if (dbM) { if (ram == null) ram = +dbM[1]; storage.add(dbM[3].toUpperCase() === "TB" ? +dbM[2] * 1024 : +dbM[2]); }
  // Fallback: bare sizes inside parens, e.g. "(13-inch, 16GB RAM, 256GB)"
  if (storage.size === 0 && paren) {
    const sizes = [...paren[1].matchAll(/(\d+)\s*(GB|TB)/gi)].map((m) => (m[2].toUpperCase() === "TB" ? +m[1] * 1024 : +m[1]));
    for (const s of sizes) if (s !== ram) storage.add(s);
    if (storage.size === 0) for (const s of sizes) storage.add(s);
  }
  return { ram, storage };
}
// Core model identity: name minus parenthetical spec, minus brand words, minus listing boilerplate.
function coreOf(name) {
  let c = name.replace(/\([^)]*\)/g, " ");
  c = c.replace(/\bwith\s+\d+-core.*$/i, " ");           // Mac listing tail
  c = c.replace(/\b\d+\s*GB\s*RAM\b/gi, " ").replace(/\b\d+\s*(GB|TB)\s*Storage\b/gi, " ");
  c = c.replace(/\bchip\b/gi, " ");
  const toks = norm(c).split(" ").filter((t) => t && !BRAND_WORDS.has(t));
  return toks.join(" ");
}
const specCompat = (a, b) => {
  if (a.ram != null && b.ram != null && a.ram !== b.ram) return false;
  if (a.storage.size && b.storage.size && ![...a.storage].some((x) => b.storage.has(x))) return false;
  return true;
};

// ---------- merge sources (precedence: phones > macbooks > listings) ----------
const byKey = new Map();
const add = (rec) => {
  const key = coreOf(rec.name) + "|" + [...parseSpec(rec.name).storage].sort((x, y) => x - y).join("/") + "|" + (parseSpec(rec.name).ram ?? "");
  if (!byKey.has(key)) byKey.set(key, { ...rec, key });
};
for (const [brand, name, price, mrp, isNew, cat] of PHONES)
  add({ brand, name, price, mrp: mrp ?? null, available: true, category: cat ?? "Smartphones", source: "price-list" });
for (const [name, price] of MACBOOKS)
  add({ brand: "Apple", name, price, mrp: null, available: true, category: "Laptops", source: "macbook-table" });
const catFor = (name) => {
  const n = name.toLowerCase();
  if (/ipad/.test(n)) return "Tablets";
  if (/macbook|imac|mac mini|studio display/.test(n)) return "Laptops";
  if (/apple watch (se|series|ultra)/.test(n)) return "Smartwatches";
  if (/watch/.test(n) && /band|loop|strap/.test(n)) return "Accessories";
  if (/watch/.test(n)) return "Smartwatches";
  if (/airpods/.test(n)) return "Earbuds";
  return "Accessories";
};
for (const [name, price, maxPrice, status] of LISTINGS) {
  const isPhone = /iphone \d/.test(name.toLowerCase()) && !/case|strap|bumper/.test(name.toLowerCase());
  add({
    brand: "Apple", name, price, mrp: maxPrice ?? null,
    available: status === "A" || status === "V",
    category: isPhone ? "Smartphones" : catFor(name),
    source: "listing",
  });
}
const staging = [...byKey.values()];
console.log(`staging records after core+spec dedupe: ${staging.length}`);

// ---------- fetch live catalog ----------
let products = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await supabase
    .from("products")
    .select("id,name,brand,category,price,price_value,in_stock,slug")
    .range(from, from + 999);
  if (error) throw error;
  products.push(...data);
  if (data.length < 1000) break;
}
console.log(`live products: ${products.length}`);

const dbEntries = products.map((p) => ({
  p, core: coreOf(p.name), spec: parseSpec(p.name),
  coreToks: new Set(coreOf(p.name).split(" ").filter(Boolean)),
  digitToks: new Set(coreOf(p.name).split(" ").filter((t) => /\d/.test(t))),
}));
const byCore = new Map();
for (const e of dbEntries) { if (!byCore.has(e.core)) byCore.set(e.core, []); byCore.get(e.core).push(e); }
const byNorm = new Map();
for (const e of dbEntries) { const n = norm(e.p.name); if (!byNorm.has(n)) byNorm.set(n, e.p); }

// ---------- match (one-to-one) ----------
const BRAND_FAMILY = {
  xiaomi: ["xiaomi", "redmi", "poco"],
  redmi: ["xiaomi", "redmi", "poco"],
  poco: ["xiaomi", "redmi", "poco"],
};
// Brand tokens from the brand field plus any brand word present in the name,
// expanded over sub-brand families (Xiaomi/Redmi/POCO listed interchangeably).
function brandTokenSet(brand, name) {
  const toks = new Set(norm(brand || "").split(" ").filter(Boolean));
  for (const t of norm(name || "").split(" "))
    if (BRAND_WORDS.has(t) || t === "redmi") toks.add(t);
  const out = new Set();
  for (const t of toks) {
    out.add(t);
    for (const f of BRAND_FAMILY[t] || []) out.add(f);
  }
  return out;
}
const brandCompat = (a, b) => a.size === 0 || b.size === 0 || [...a].some((x) => b.has(x));
const used = new Set();
function match(rec) {
  if (byNorm.has(norm(rec.name)) && !used.has(byNorm.get(norm(rec.name)).id))
    return { product: byNorm.get(norm(rec.name)), how: "exact" };
  const rc = coreOf(rec.name), rs = parseSpec(rec.name);
  const rb = brandTokenSet(rec.brand, rec.name);
  const cands = byCore.get(rc) ?? [];
  const ok = cands.filter(
    (e) => !used.has(e.p.id) && specCompat(rs, e.spec) && brandCompat(rb, brandTokenSet(e.p.brand, e.p.name)),
  );
  if (ok.length) {
    // prefer spec-exact (ram+storage both equal), else first
    const exactSpec = ok.find((e) => e.spec.ram === rs.ram && [...e.spec.storage].join() === [...rs.storage].join());
    return { product: (exactSpec ?? ok[0]).p, how: exactSpec ? "core+spec" : "core" };
  }
  // No fuzzy tier: near-matches proved unsafe (wrong chip/size). Unmatched become inserts.
  return null;
}

const updates = [], inserts = [], noPrice = [];
for (const rec of staging) {
  const m = match(rec);
  if (m) { used.add(m.product.id); updates.push({ rec, product: m.product, how: m.how }); }
  else if (rec.price == null) noPrice.push(rec);
  else inserts.push(rec);
}
console.log(`matched(updates): ${updates.length}  inserts: ${inserts.length}  no-price skipped: ${noPrice.length}`);
console.log("match methods:", updates.reduce((a, u) => ((a[u.how.split(":")[0]] = (a[u.how.split(":")[0]] ?? 0) + 1), a), {}));

// ---------- generate SQL ----------
const esc = (s) => String(s).replace(/'/g, "''");
const slug = (s) => norm(s).replace(/\s+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const usedSlugs = new Set(products.map((p) => p.slug).filter(Boolean));
let sql = `-- Tamrakar catalog arrangement (generated ${new Date().toISOString().slice(0, 10)})
-- Available items: in_stock = true (stock 5 pcs per item, flag only -- no qty column on products)
-- Out of stock / pre-order: in_stock = false
-- Run in Supabase SQL Editor. Updates by id; inserts guarded by slug uniqueness.
BEGIN;
`;
for (const { rec, product } of updates) {
  const sets = [`in_stock = ${rec.available}`];
  if (rec.price != null) sets.push(`price_value = ${rec.price}`, `price = 'Rs. ${rec.price.toLocaleString("en-IN")}'`);
  sql += `UPDATE public.products SET ${sets.join(", ")}, updated_at = now() WHERE id = '${product.id}'; -- was: ${esc(product.name)} | src: ${esc(rec.name)}\n`;
}
for (const rec of inserts) {
  let s = slug(rec.name), base = s, n = 2;
  while (usedSlugs.has(s)) s = `${base}-${n++}`;
  usedSlugs.add(s);
  sql += `INSERT INTO public.products (name, slug, brand, category, price, price_value, in_stock, created_at, updated_at)
SELECT '${esc(rec.name)}', '${esc(s)}', '${esc(rec.brand)}', '${esc(rec.category)}', 'Rs. ${rec.price.toLocaleString("en-IN")}', ${rec.price}, ${rec.available}, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM public.products p WHERE p.slug = '${esc(s)}');\n`;
}
sql += "COMMIT;\n";
writeFileSync(new URL("./catalog_import.sql", import.meta.url), sql);
writeFileSync(new URL("./catalog_match_report.json", import.meta.url), JSON.stringify({
  updates: updates.map((u) => ({ staging: u.rec.name, matched: u.product.name, how: u.how, price: u.rec.price, available: u.rec.available, source: u.rec.source })),
  inserts: inserts.map((r) => ({ name: r.name, brand: r.brand, category: r.category, price: r.price, available: r.available, source: r.source })),
  noPriceSkipped: noPrice.map((r) => r.name),
}, null, 2));
console.log("wrote .tmp/catalog_import.sql and .tmp/catalog_match_report.json");
console.log("\n--- sample updates ---");
for (const u of updates.slice(0, 12)) console.log(`${u.how.padEnd(12)} ${u.rec.name.slice(0, 50).padEnd(52)} -> ${u.product.name.slice(0, 52)}`);
console.log("\n--- sample inserts ---");
for (const r of inserts.slice(0, 12)) console.log(`${(r.brand + " | " + r.category).padEnd(28)} ${r.name.slice(0, 58)}`);
console.log("\n--- previously-wrong checks (should NOT map M37/M47/A16 variants into M17) ---");
for (const u of updates.filter((u) => /M37|M47|A16|A17/.test(u.rec.name)).slice(0, 10))
  console.log(`${u.how.padEnd(12)} ${u.rec.name.slice(0, 40).padEnd(42)} -> ${u.product.name.slice(0, 60)}`);
