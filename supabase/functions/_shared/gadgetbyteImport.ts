export const GADGETBYTE_SOURCE = "gadgetbytenepal.com";
export const DEFAULT_SITEMAP = "https://www.gadgetbytenepal.com/sitemaps/products.xml";

export class ImportError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export function validateSourceUrl(value: unknown): string {
  if (typeof value !== "string") throw new ImportError("A GadgetByte HTTPS URL is required");
  let url: URL;
  try { url = new URL(value); } catch { throw new ImportError("Invalid source URL"); }
  if (url.protocol !== "https:" || ![GADGETBYTE_SOURCE, `www.${GADGETBYTE_SOURCE}`].includes(url.hostname) || url.username || url.password || (url.port && url.port !== "443")) {
    throw new ImportError("Only GadgetByte HTTPS source URLs are allowed");
  }
  url.hash = "";
  return url.href;
}

export function parseImportRequest(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ImportError("Expected a JSON object");
  const body = value as Record<string, unknown>;
  const limit = body.limit ?? 50;
  if (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > 500) throw new ImportError("Limit must be an integer from 1 to 500");
  if (body.priceOnly !== undefined && typeof body.priceOnly !== "boolean") throw new ImportError("priceOnly must be a boolean");
  if (body.updateMode !== undefined && body.updateMode !== "upsert" && body.updateMode !== "priceOnly") throw new ImportError("Invalid update mode");
  if (body.brandFilter !== undefined && (typeof body.brandFilter !== "string" || body.brandFilter.length > 100)) throw new ImportError("Invalid brand filter");
  return {
    url: validateSourceUrl(body.sitemapUrl ?? DEFAULT_SITEMAP),
    max: limit,
    priceMode: body.priceOnly === true || body.updateMode === "priceOnly",
    brand: typeof body.brandFilter === "string" ? body.brandFilter.trim() : "",
  };
}

export async function requireImporterUser(
  authorization: string | null,
  verifyUser: (token: string) => Promise<string | null>,
  isSuperAdmin: (userId: string) => Promise<boolean>,
): Promise<string> {
  const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) throw new ImportError("Unauthorized", 401);
  const userId = await verifyUser(token);
  if (!userId) throw new ImportError("Unauthorized", 401);
  if (!await isSuperAdmin(userId)) throw new ImportError("Forbidden", 403);
  return userId;
}

// Keep the timeout active while reading the response, and never follow redirects
// to a location that bypasses our host allowlist.
export async function fetchSourceText(url: string, accept: string): Promise<string> {
  const validatedUrl = validateSourceUrl(url);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(validatedUrl, {
      redirect: "error",
      signal: controller.signal,
      headers: { "User-Agent": "tamrakar-complex-catalog-sync/2.0", Accept: accept },
    });
    if (!response.ok) throw new ImportError(`Source returned ${response.status}`, 502);
    const reader = response.body?.getReader();
    if (!reader) throw new ImportError("Source response is empty", 502);
    const decoder = new TextDecoder();
    let size = 0;
    let text = "";
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 4 * 1024 * 1024) throw new ImportError("Source response exceeds 4 MB", 502);
        text += decoder.decode(value, { stream: true });
      }
      return text + decoder.decode();
    } finally {
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
  } finally {
    clearTimeout(timeout);
  }
}

export function canUpdateImportedProduct(
  row: { source_site: string | null; source_url: string | null; store_id: string | null },
  sourceUrl: string,
): boolean {
  if (row.store_id || row.source_site !== GADGETBYTE_SOURCE || !row.source_url) return false;
  try {
    const existing = new URL(validateSourceUrl(row.source_url));
    const incoming = new URL(validateSourceUrl(sourceUrl));
    return existing.pathname.replace(/\/+$/, "") === incoming.pathname.replace(/\/+$/, "");
  } catch { return false; }
}
