import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";
import { assertAllowedOrigin, getCorsHeaders } from "../_shared/cors.ts";
import {
  canUpdateImportedProduct, fetchSourceText, GADGETBYTE_SOURCE, ImportError,
  parseImportRequest, requireImporterUser, validateSourceUrl,
} from "../_shared/gadgetbyteImport.ts";

const jsonHeaders = (req: Request) => ({ ...getCorsHeaders(req), "Content-Type": "application/json" });

type JsonLdProduct = {
  "@type"?: string;
  name?: string;
  image?: string | string[];
  description?: string;
  brand?: { name?: string } | string;
  offers?: { price?: string | number; priceCurrency?: string; availability?: string } | Array<{ price?: string | number; priceCurrency?: string; availability?: string }>;
  additionalProperty?: Array<{ name?: string; value?: string }>;
};

function categoryFromProduct(name: string, url: string): string {
  const u = `${name} ${url}`.toLowerCase();
  if (u.includes("laptop")) return "Laptops";
  if (u.includes("tablet")) return "Tablets";
  if (u.includes("watch")) return "Smartwatches";
  if (u.includes("earbud") || u.includes("tws") || u.includes("headphone")) return "Earbuds";
  if (u.includes("camera")) return "Cameras";
  if (u.includes("gaming") || u.includes("console")) return "Gaming";
  if (u.includes("accessor")) return "Accessories";
  return "Smartphones";
}

function parseSitemap(xml: string) {
  const urlBlocks = Array.from(xml.matchAll(/<url>([\s\S]*?)<\/url>/g)).map((m) => m[1]);
  const entries = urlBlocks
    .map((block) => {
      const locMatch = block.match(/<loc>(.*?)<\/loc>/);
      const loc = locMatch?.[1]?.trim();
      const imageMatch = block.match(/<image:loc>(.*?)<\/image:loc>/);
      const image = imageMatch?.[1]?.trim();
      if (!loc) return null;
      return { loc, image: image || null };
    })
    .filter((e): e is { loc: string; image: string | null } => !!e);

  if (entries.length > 0) return entries;

  return Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g))
    .map((m) => m[1]?.trim())
    .filter((loc): loc is string => !!loc)
    .map((loc) => ({ loc, image: null }));
}

function parseProductJsonLd(html: string): JsonLdProduct | null {
  const scripts = Array.from(html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi));
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script[1]);
      const nodes = Array.isArray(parsed) ? parsed : parsed?.["@graph"] || [parsed];
      const product = nodes.find((node: JsonLdProduct) => node?.["@type"] === "Product");
      if (product) return product;
    } catch {
      // Ignore malformed structured-data blocks and try the next block.
    }
  }
  return null;
}

function slugMatchesBrand(slug: string, name: string, brand: string): boolean {
  if (!brand) return true;
  const b = brand.toLowerCase();
  return `${slug} ${name}`.toLowerCase().includes(b);
}

async function fetchStructuredProduct(entry: { loc: string; image: string | null }) {
  entry.loc = validateSourceUrl(entry.loc);
  const html = await fetchSourceText(entry.loc, "text/html,application/xhtml+xml");
  const product = parseProductJsonLd(html);
  if (typeof product?.name !== "string" || !product.name.trim() || product.name.length > 300) throw new Error("Valid product name is missing");

  const offer = Array.isArray(product.offers) ? product.offers[0] : product.offers;
  const priceValue = Math.round(Number(offer?.price));
  if (!Number.isSafeInteger(priceValue) || priceValue <= 0 || priceValue > 100_000_000 || offer?.priceCurrency !== "NPR") {
    throw new Error("Valid NPR price is missing");
  }

  const pathname = new URL(entry.loc).pathname;
  const slug = pathname.replace(/\/+$/, "").split("/").filter(Boolean).pop();
  if (!slug || !/^[a-z0-9][a-z0-9-]{0,199}$/i.test(slug)) throw new Error("Valid product slug is missing");
  const brandValue = typeof product.brand === "string" ? product.brand : product.brand?.name;
  const brand = typeof brandValue === "string" ? brandValue.slice(0, 100) : "";
  const imageValue = Array.isArray(product.image) ? product.image[0] : product.image || entry.image;
  let image: string | null = null;
  if (typeof imageValue === "string") {
    try {
      const imageUrl = new URL(imageValue);
      if (imageUrl.protocol === "https:" && !imageUrl.username && !imageUrl.password) image = imageUrl.href;
    } catch { /* Ignore invalid image metadata. */ }
  }
  const specs = Object.fromEntries(
    (Array.isArray(product.additionalProperty) ? product.additionalProperty : [])
      .slice(0, 100)
      .filter((property) => typeof property?.name === "string" && typeof property.value === "string" && property.name.length <= 200 && property.value.length <= 2000)
      .map((property) => [property.name as string, property.value as string]),
  );

  return {
    slug,
    name: product.name.trim(),
    brand: brand.trim() || null,
    category: categoryFromProduct(product.name, entry.loc),
    price: `Rs. ${priceValue.toLocaleString("en-IN")}`,
    price_value: priceValue,
    image: image || null,
    specs: Object.keys(specs).length ? { "Key specifications": specs } : null,
    description: `${product.name.trim()} Nepal price, availability, and specifications reference. Confirm the final variant and seller offer before purchase.`,
    source_url: entry.loc,
    source_site: GADGETBYTE_SOURCE,
    updated_at: new Date().toISOString(),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: jsonHeaders(req),
    });
  }

  try {
    assertAllowedOrigin(req);
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: "Server not configured" }), {
        status: 500,
        headers: jsonHeaders(req),
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    await requireImporterUser(
      req.headers.get("Authorization"),
      async (token) => {
        const { data, error } = await admin.auth.getUser(token);
        return error ? null : data.user?.id ?? null;
      },
      async (userId) => {
        const { data, error } = await admin.from("user_roles").select("role")
          .eq("user_id", userId).eq("role", "suadmin").limit(1);
        return !error && !!data?.length;
      },
    );
    let body: unknown;
    try { body = await req.json(); } catch { throw new ImportError("Invalid JSON request"); }
    const { url, max, priceMode, brand } = parseImportRequest(body);
    const xml = await fetchSourceText(url, "application/xml,text/xml");
    let parsedSitemap = parseSitemap(xml);

    if (brand) {
      parsedSitemap = parsedSitemap.filter((e) => {
        try {
          const pathname = new URL(e.loc).pathname.toLowerCase();
          return pathname.includes(brand.toLowerCase().replace(/\s+/g, "-"));
        } catch { return false; }
      });
    }
    parsedSitemap = Array.from(new Map(parsedSitemap.map((entry) => [entry.loc, entry])).values()).slice(0, max);
    if (!parsedSitemap.length) throw new ImportError("No matching product URLs found in sitemap", 422);

    const products: Awaited<ReturnType<typeof fetchStructuredProduct>>[] = [];
    const failures: Array<{ url: string; error: string }> = [];
    const sourceDeadline = Date.now() + 60_000;
    for (let index = 0; index < parsedSitemap.length; index += 5) {
      if (Date.now() >= sourceDeadline) {
        failures.push(...parsedSitemap.slice(index).map(entry => ({ url: entry.loc, error: "Source time budget reached. Retry a smaller batch." })));
        break;
      }
      const batch = parsedSitemap.slice(index, index + 5);
      const results = await Promise.allSettled(batch.map(fetchStructuredProduct));
      results.forEach((result, batchIndex) => {
        if (result.status === "fulfilled") {
          const p = result.value;
          if (brand && !slugMatchesBrand(p.slug, `${p.name} ${p.brand || ""}`, brand)) return;
          products.push(p);
        } else {
          failures.push({ url: batch[batchIndex].loc, error: result.reason?.message || "Parse failed" });
        }
      });
    }

    const uniqueBySlug = new Map<string, (typeof products)[number]>();
    for (const p of products) uniqueBySlug.set(p.slug, p);
    const allSynced = Array.from(uniqueBySlug.values());

    let synced = 0;
    let updatedPrices = 0;
    let skippedNewProducts = 0;

    const slugs = allSynced.map((product) => product.slug);
    const existingBySlug = new Map<string, { id: string; source_site: string | null; source_url: string | null; store_id: string | null; updated_at: string }>();
    for (let index = 0; index < slugs.length; index += 200) {
      const { data: rows, error } = await admin.from("products")
        .select("id, slug, source_site, source_url, store_id, updated_at").in("slug", slugs.slice(index, index + 200));
      if (error) throw error;
      for (const row of rows || []) existingBySlug.set(row.slug, row);
    }

    // Explicit inserts reject concurrent slug collisions. Updates remain scoped
    // to platform catalog rows owned by this source, preserving seller controls.
    for (let index = 0; index < allSynced.length; index += 10) {
      await Promise.all(allSynced.slice(index, index + 10).map(async (product) => {
        const existing = existingBySlug.get(product.slug);
        if (existing && !canUpdateImportedProduct(existing, product.source_url)) {
          failures.push({ url: product.source_url, error: "Slug belongs to a seller or a different source" });
          return;
        }
        if (!existing && priceMode) {
          skippedNewProducts += 1;
          return;
        }
        try {
          const changes = priceMode
            ? { price: product.price, price_value: product.price_value, updated_at: product.updated_at }
            : product;
          const query = existing
            ? admin.from("products").update(changes).eq("id", existing.id)
              .eq("updated_at", existing.updated_at)
              .eq("source_site", GADGETBYTE_SOURCE).eq("source_url", existing.source_url as string).is("store_id", null)
            : admin.from("products").insert({ ...product, featured: false, in_stock: false });
          const { data, error } = await query.select("id");
          if (error) throw error;
          if (data?.length !== 1) throw new Error("Product changed during import; no row saved");
          synced += 1;
          if (priceMode) updatedPrices += 1;
        } catch (error) {
          failures.push({ url: product.source_url, error: error instanceof Error ? error.message : "Product save failed" });
        }
      }));
    }

    return new Response(
      JSON.stringify({
        sitemapUrl: url,
        mode: priceMode ? "price" : "full",
        brandFilter: brand || null,
        parsed: allSynced.length,
        synced,
        updatedPrices,
        skippedNewProducts,
        failed: failures.length,
        failures: failures.slice(0, 20),
      }),
      { headers: jsonHeaders(req) },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message ?? "Unknown error" }), {
        status: e instanceof ImportError ? e.status : 500,
        headers: jsonHeaders(req),
      });
  }
});
