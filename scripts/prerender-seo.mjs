// Prerenders crawler-first static HTML into dist for every canonical
// indexable product plus key landing routes, so bots that do not execute
// JavaScript (LLM crawlers, social scrapers, partial Bing) still get real
// <title>, meta description, canonical, Open Graph, Twitter cards, and
// JSON-LD (Product / BreadcrumbList / FAQPage) on the first byte.
//
// How it works: copies dist/index.html per path, rewrites <title>, and
// injects head tags marked data-prerender-seo="1". SEO.tsx removes those
// marked nodes once the SPA hydrates, so hydrated pages never duplicate.
// Hosting fallbacks (Vercel/Netlify rewrite to /index.html) serve these
// static files first because the paths exist on disk.
//
// Never fails the build: on fetch/IO problems it warns and exits 0 so the
// deploy falls back to plain SPA behavior.
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = new URL("../", import.meta.url);
const env = Object.fromEntries(
  readFileSync(new URL(".env", ROOT), "utf8")
    .split("\n")
    .map((l) => l.match(/^([^#=]+)=(.*)$/))
    .filter(Boolean)
    .map((m) => [m[1].trim(), m[2].trim()]),
);
const BASE = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const SITE_RAW = (env.SITE_URL || "https://tamrakarcomplex.com").replace(/\/$/, "");
const SITE = /localhost|127\.0\.0\.1/.test(SITE_RAW) ? "https://tamrakarcomplex.com" : SITE_RAW;
const YEAR = new Date().getFullYear();
const DIST = join(ROOT.pathname, "dist");
const DEFAULT_OG = `${SITE}/og-image.png`;

async function fetchProducts() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(
      `${BASE}/rest/v1/products?select=id,name,slug,brand,category,price_value,price,image,description,in_stock,created_at,updated_at&order=id.asc`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Range: `${from}-${from + 999}` } },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const batch = await res.json();
    rows.push(...batch);
    if (batch.length < 1000) break;
  }
  return rows;
}

const normName = (n) =>
  (n ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");

const isBetter = (a, b) => {
  const stockA = a.in_stock === true ? 1 : 0;
  const stockB = b.in_stock === true ? 1 : 0;
  if (stockA !== stockB) return stockA > stockB;
  const imgA = a.image?.trim() ? 1 : 0;
  const imgB = b.image?.trim() ? 1 : 0;
  if (imgA !== imgB) return imgA > imgB;
  const priceA = a.price_value != null ? 1 : 0;
  const priceB = b.price_value != null ? 1 : 0;
  if (priceA !== priceB) return priceA > priceB;
  const createdA = a.created_at || null;
  const createdB = b.created_at || null;
  if (createdA || createdB) {
    if (!createdA) return false;
    if (!createdB) return true;
    if (createdA !== createdB) return createdA < createdB;
  }
  return String(a.id) < String(b.id);
};

const NON_PRODUCT_IMAGE = /unsplash\.com|wikimedia.*apple|placeholder/i;
const escHtml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const escJson = (s) => JSON.stringify(s).replace(/</g, "\\u003c");
const absImage = (img) => (img ? (img.startsWith("http") ? img : `${SITE}${img}`) : DEFAULT_OG);
const money = (v) => `Rs. ${Number(v).toLocaleString("en-IN")}`;

function headBlock({ title, description, canonical, robots, keywords, ogType, ogImage, schemas }) {
  const parts = [
    `<title data-prerender-seo="1">${escHtml(title)}</title>`,
    `<meta data-prerender-seo="1" name="description" content="${escHtml(description)}" />`,
    `<meta data-prerender-seo="1" name="robots" content="${robots}" />`,
    `<meta data-prerender-seo="1" name="googlebot" content="${robots}" />`,
    `<link data-prerender-seo="1" rel="canonical" href="${escHtml(canonical)}" />`,
    keywords?.length
      ? `<meta data-prerender-seo="1" name="keywords" content="${escHtml(keywords.join(", "))}" />`
      : "",
    `<meta data-prerender-seo="1" property="og:type" content="${ogType}" />`,
    `<meta data-prerender-seo="1" property="og:site_name" content="Tamrakar Complex" />`,
    `<meta data-prerender-seo="1" property="og:url" content="${escHtml(canonical)}" />`,
    `<meta data-prerender-seo="1" property="og:title" content="${escHtml(title)}" />`,
    `<meta data-prerender-seo="1" property="og:description" content="${escHtml(description)}" />`,
    `<meta data-prerender-seo="1" property="og:image" content="${escHtml(ogImage)}" />`,
    `<meta data-prerender-seo="1" name="twitter:card" content="summary_large_image" />`,
    `<meta data-prerender-seo="1" name="twitter:url" content="${escHtml(canonical)}" />`,
    `<meta data-prerender-seo="1" name="twitter:title" content="${escHtml(title)}" />`,
    `<meta data-prerender-seo="1" name="twitter:description" content="${escHtml(description)}" />`,
    `<meta data-prerender-seo="1" name="twitter:image" content="${escHtml(ogImage)}" />`,
    ...schemas.map(
      (s) => `<script data-prerender-seo="1" type="application/ld+json">${escJson(s)}</script>`,
    ),
  ].filter(Boolean);
  return parts.join("\n    ");
}

function writePage(relPath, template, head) {
  let html = template
    // remove the template title — the prerender block supplies its own
    .replace(/<title>[\s\S]*?<\/title>/, "")
    // remove template head tags that the prerender block replaces
    .replace(/<meta\s+name="description"[^>]*>/gi, "")
    .replace(/<meta\s+name="robots"[^>]*>/gi, "")
    .replace(/<meta\s+name="keywords"[^>]*>/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "")
    .replace(/<meta\s+property="og:(type|url|title|description|image|site_name)"[^>]*>/gi, "")
    .replace(/<meta\s+name="twitter:(card|url|title|description|image)"[^>]*>/gi, "");
  html = html.replace("</head>", `    ${head}\n  </head>`);
  const file = join(DIST, relPath, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

function fullTitle(title) {
  return title.includes("Tamrakar") ? title : `${title} | Tamrakar Complex`;
}

try {
  if (!existsSync(join(DIST, "index.html"))) throw new Error("dist/index.html missing (run vite build first)");
  const template = readFileSync(join(DIST, "index.html"), "utf8");

  let prerendered = 0;
  let skipped = 0;

  // ---------- landing routes ----------
  const landingRoutes = [
    { path: "mobile-price", title: "Mobile Price in Nepal 2026", ogType: "website",
      description: "Compare the latest mobile phone prices in Nepal with verified specs, availability, EMI plans, and store offers at Tamrakar Complex.",
      keywords: ["mobile price Nepal", "smartphone price Nepal", "mobile price in Nepal 2026", "Tamrakar Complex mobile price"] },
    { path: "cat/mobiles", title: "Mobile Price in Nepal 2026", ogType: "website",
      description: "Browse the full mobile phone catalog with Nepal market price references, specifications, and availability at Tamrakar Complex.",
      keywords: ["mobile price Nepal", "phone price list Nepal", "smartphone catalog Nepal"] },
    { path: "laptop-price", title: "Laptop Price in Nepal", ogType: "website",
      description: "Compare laptop prices in Nepal: MacBook, gaming laptops, and business laptops with specs and availability at Tamrakar Complex.",
      keywords: ["laptop price Nepal", "MacBook price Nepal", "gaming laptop price Nepal", "Tamrakar Complex"] },
    { path: "buy", title: "Buy Gadgets Online in Nepal", ogType: "website",
      description: "Explore mobile phones, laptops, tablets, smartwatches, earbuds and accessories with Nepal prices, EMI and store offers at Tamrakar Complex.",
      keywords: ["buy gadgets Nepal", "buy phones online Nepal", "electronics online Nepal", "Tamrakar Complex"] },
    { path: "stores", title: "Tamrakar Complex Store Directory", ogType: "website",
      description: "Browse verified mobile, repair, gadget, and electronics stores inside Tamrakar Complex, Kathmandu.",
      keywords: ["Tamrakar Complex stores", "mobile shops Kathmandu", "electronics stores Nepal"] },
    { path: "marketplace", title: "Buy and Sell Electronics in Nepal", ogType: "website",
      description: "Browse active marketplace listings for mobiles, laptops, tablets, and gadgets from verified sellers in Nepal.",
      keywords: ["marketplace Nepal", "used phones Nepal", "buy sell electronics Nepal"] },
    { path: "repair", title: "Mobile Repair in Nepal", ogType: "website",
      description: "Book phone repair, track repair requests, and browse free device repair guides from Tamrakar Complex technicians.",
      keywords: ["mobile repair Nepal", "phone repair Kathmandu", "repair tracking"] },
    { path: "sell-your-phone", title: "Sell Your Phone in Nepal", ogType: "website",
      description: "Get an instant used phone valuation and start a fast, quote-led phone resale flow with Tamrakar Complex.",
      keywords: ["sell phone Nepal", "phone valuation Nepal", "sell used mobile Nepal"] },
    { path: "valuation-estimator", title: "Used Phone Valuation Estimator Nepal", ogType: "website",
      description: "Get an instant AI-powered price estimate for your old phone in Nepal with Tamrakar Complex.",
      keywords: ["phone valuation Nepal", "used phone price Nepal", "old phone value calculator"] },
    { path: "emi-calculator", title: "EMI Calculator Nepal", ogType: "website",
      description: "Calculate monthly EMI for phones, laptops, and gadgets bought in Nepal at Tamrakar Complex.",
      keywords: ["EMI calculator Nepal", "phone EMI Nepal", "laptop EMI Nepal"] },
    { path: "brands", title: "Phone Brands in Nepal", ogType: "website",
      description: "Explore every phone brand available in Nepal with model catalogs and price references at Tamrakar Complex.",
      keywords: ["phone brands Nepal", "mobile brand price Nepal", "Tamrakar Complex brands"] },
  ];
  for (const r of landingRoutes) {
    const title = fullTitle(`${r.title} ${YEAR}`.replace(`${YEAR} ${YEAR}`, YEAR));
    const head = headBlock({
      title,
      description: r.description,
      canonical: `${SITE}/${r.path}`,
      robots: "index, follow",
      keywords: r.keywords,
      ogType: r.ogType,
      ogImage: DEFAULT_OG,
      schemas: [],
    });
    writePage(r.path, template, head);
    prerendered += 1;
  }

  // ---------- product pages ----------
  const rows = await fetchProducts();
  const canonical = new Map();
  for (const r of rows.filter((r) => r.name?.trim())) {
    const k = normName(r.name);
    const cur = canonical.get(k);
    if (!cur || isBetter(r, cur)) canonical.set(k, r);
  }
  const seenSlugs = new Set();
  let indexed = 0;
  let noindexed = 0;
  for (const p of canonical.values()) {
    const slug = (p.slug || "").trim();
    if (!slug || !/^[a-z0-9-]+$/.test(slug) || seenSlugs.has(slug)) { skipped += 1; continue; }
    seenSlugs.add(slug);
    const canonicalUrl = `${SITE}/product/${slug}`;
    const numericPrice = Number(p.price_value);
    const purchasable = p.in_stock === true && Number.isFinite(numericPrice) && numericPrice > 0;
    const hasFields = Boolean(p.name?.trim() && p.brand?.trim() && p.category?.trim() && p.description?.trim());
    const imageOk = Boolean(p.image?.trim()) && !NON_PRODUCT_IMAGE.test(p.image);
    const ogImage = imageOk ? absImage(p.image.trim()) : DEFAULT_OG;
    const isIndexable = purchasable && hasFields && imageOk;
    const title = fullTitle(`${p.name} Price in Nepal ${YEAR} — Specs & Availability`);
    const description =
      p.description?.trim() ||
      `${p.name} price in Nepal is ${p.price || money(numericPrice)}. Check full specifications, features, camera, battery, RAM, and availability. Buy at Tamrakar Complex with genuine warranty.`;
    const isPhone = (p.category || "").toLowerCase().includes("smartphone") || (p.category || "").toLowerCase().includes("mobile");
    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: isPhone ? "Buy Mobiles" : "Buy Gadgets", item: `${SITE}${isPhone ? "/mobile-price" : "/buy"}` },
        { "@type": "ListItem", position: 3, name: p.brand || (isPhone ? "Mobiles" : "Gadgets"), item: p.brand && isPhone ? `${SITE}/mobile-price/brand/${p.brand.toLowerCase()}` : `${SITE}${isPhone ? "/mobile-price" : "/buy"}` },
        { "@type": "ListItem", position: 4, name: p.name, item: canonicalUrl },
      ],
    };
    const productSchema = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      image: [ogImage],
      description: p.description || undefined,
      brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
      ...(purchasable ? {
        offers: {
          "@type": "Offer",
          priceCurrency: "NPR",
          price: numericPrice,
          availability: "https://schema.org/InStock",
          url: canonicalUrl,
          seller: { "@type": "Organization", name: "Tamrakar Complex" },
        },
      } : {}),
    };
    const priceLabel = p.price?.trim() || (Number.isFinite(numericPrice) ? money(numericPrice) : "");
    const faqs = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        { "@type": "Question", name: `What is ${p.name}?`, acceptedAnswer: { "@type": "Answer", text: `${p.name} is a ${p.brand ? `${p.brand} ` : ""}${p.category || "technology product"} listed in the Tamrakar Complex catalog for Nepal buyers.` } },
        { "@type": "Question", name: `What is the price of ${p.name} in Nepal?`, acceptedAnswer: { "@type": "Answer", text: purchasable ? `The current listed price is ${priceLabel}. Prices can change, so confirm the final invoice and delivery charge during checkout.` : "A confirmed online price is not currently available. Check the product page again or contact the seller before making a payment." } },
        { "@type": "Question", name: `Is ${p.name} in stock?`, acceptedAnswer: { "@type": "Answer", text: p.in_stock === true ? "The product is currently marked in stock. Availability can change until the order is confirmed." : "The product is currently marked out of stock and cannot be purchased through checkout." } },
        { "@type": "Question", name: `What should I confirm before buying ${p.name}?`, acceptedAnswer: { "@type": "Answer", text: "Confirm the exact variant, included accessories, warranty provider, invoice, delivery charge, return terms, and final payable amount." } },
      ],
    };
    const head = headBlock({
      title,
      description,
      canonical: canonicalUrl,
      robots: isIndexable ? "index, follow" : "noindex, nofollow",
      keywords: [p.name, `${p.name} price in Nepal`, `${p.name} price`, p.brand ? `${p.brand} price in Nepal` : "", "buy online Nepal", "Tamrakar Complex"].filter(Boolean),
      ogType: "product",
      ogImage,
      schemas: [productSchema, breadcrumb, faqs],
    });
    writePage(join("product", slug), template, head);
    prerendered += 1;
    if (isIndexable) indexed += 1; else noindexed += 1;
  }

  // ---------- llms-full.txt (AI crawler content) ----------
  const indexableRows = [...canonical.values()]
    .filter((p) => p.in_stock === true && Number(p.price_value) > 0 && p.name?.trim() && p.slug?.trim() && p.brand?.trim() && p.category?.trim())
    .sort((a, b) => (a.category || "").localeCompare(b.category || "") || a.name.localeCompare(b.name));
  const byCategory = new Map();
  for (const p of indexableRows) {
    const c = p.category || "Other";
    if (!byCategory.has(c)) byCategory.set(c, []);
    byCategory.get(c).push(p);
  }
  const llmsLines = [
    `# Tamrakar Complex Product Catalog`,
    ``,
    `> Machine-readable catalog of in-stock technology products with Nepal market price references. Prices are reference prices in NPR (Nepalese Rupee) and can change; the product page is authoritative.`,
    ``,
    `- Base URL: ${SITE}`,
    `- Currency: NPR`,
    `- Last updated: ${new Date().toISOString().slice(0, 10)}`,
    `- Products listed: ${indexableRows.length}`,
    ``,
  ];
  for (const [cat, list] of [...byCategory.entries()].sort()) {
    llmsLines.push(`## ${cat}`);
    llmsLines.push("");
    for (const p of list) {
      const price = Number.isFinite(Number(p.price_value)) ? money(p.price_value) : "Contact seller";
      llmsLines.push(`- [${p.name}](${SITE}/product/${p.slug}) — ${price} — ${p.brand}`);
    }
    llmsLines.push("");
  }
  writeFileSync(join(ROOT.pathname, "public", "llms-full.txt"), llmsLines.join("\n"));

  console.log(`prerender: pages=${prerendered} (products indexed=${indexed} noindex=${noindexed}, landing=${landingRoutes.length}) skipped=${skipped} llms-full products=${indexableRows.length}`);
} catch (err) {
  console.warn(`prerender skipped: ${err instanceof Error ? err.message : err}`);
}
