import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canUpdateImportedProduct, fetchSourceText, parseImportRequest,
  requireImporterUser, validateSourceUrl,
} from "../../supabase/functions/_shared/gadgetbyteImport";

const source = "https://www.gadgetbytenepal.com/product/test-phone/";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("GadgetByte import trust boundary", () => {
  it("does not trust a forged JWT subject or query roles after auth rejection", async () => {
    const forged = `header.${Buffer.from(JSON.stringify({ sub: "admin-id" })).toString("base64url")}.fake`;
    const verify = vi.fn().mockResolvedValue(null);
    const roles = vi.fn().mockResolvedValue(true);
    await expect(requireImporterUser(`Bearer ${forged}`, verify, roles)).rejects.toMatchObject({ status: 401 });
    expect(verify).toHaveBeenCalledWith(forged);
    expect(roles).not.toHaveBeenCalled();
  });

  it("requires a verified user with the super admin role", async () => {
    const roles = vi.fn().mockResolvedValue(false);
    await expect(requireImporterUser("Bearer valid", async () => "verified-user", roles)).rejects.toMatchObject({ status: 403 });
    expect(roles).toHaveBeenCalledWith("verified-user");
    await expect(requireImporterUser("Bearer valid", async () => "verified-user", async () => true)).resolves.toBe("verified-user");
  });

  it.each([null, "", "Basic token", "Bearer token extra"])("rejects malformed authorization %s", async (header) => {
    const verify = vi.fn();
    await expect(requireImporterUser(header, verify, async () => true)).rejects.toMatchObject({ status: 401 });
    expect(verify).not.toHaveBeenCalled();
  });

  it.each([
    "http://www.gadgetbytenepal.com/a", "https://127.0.0.1/", "https://169.254.169.254/",
    "https://gadgetbytenepal.com.evil.test/a", "https://user:pass@gadgetbytenepal.com/a",
    "https://gadgetbytenepal.com:8443/a", "file:///etc/passwd", "not a URL",
  ])("rejects unsafe source %s", (url) => {
    expect(() => validateSourceUrl(url)).toThrow();
  });

  it("accepts only bounded, typed request options", () => {
    expect(parseImportRequest({ limit: 5, updateMode: "priceOnly" })).toMatchObject({ max: 5, priceMode: true });
    for (const limit of [0, 501, 1.5, "5", NaN, Infinity]) {
      expect(() => parseImportRequest({ limit })).toThrow();
    }
    for (const body of [null, [], { priceOnly: "true" }, { brandFilter: {} }, { updateMode: "delete" }]) {
      expect(() => parseImportRequest(body)).toThrow();
    }
  });

  it("never follows a redirect and does not fetch an untrusted input", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("redirect rejected"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchSourceText(source, "text/html")).rejects.toThrow("redirect rejected");
    expect(fetchMock).toHaveBeenCalledWith(source, expect.objectContaining({ redirect: "error" }));
    fetchMock.mockClear();
    await expect(fetchSourceText("https://localhost/", "text/html")).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("aborts a stalled source request", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener("abort", () => reject(new Error("aborted")));
    })));
    const result = expect(fetchSourceText(source, "text/html")).rejects.toThrow("aborted");
    await vi.advanceTimersByTimeAsync(10_000);
    await result;
  });

  it("bounds response bodies and reads valid content", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>valid</html>")));
    await expect(fetchSourceText(source, "text/html")).resolves.toBe("<html>valid</html>");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x".repeat(4 * 1024 * 1024 + 1))));
    await expect(fetchSourceText(source, "text/html")).rejects.toThrow("exceeds 4 MB");
  });

  it("protects seller, manual and other-source rows from matching slug updates", () => {
    const existing = { source_site: "gadgetbytenepal.com", source_url: source, store_id: null };
    expect(canUpdateImportedProduct(existing, source)).toBe(true);
    expect(canUpdateImportedProduct(existing, source.replace("www.", ""))).toBe(true);
    expect(canUpdateImportedProduct({ ...existing, store_id: "seller-id" }, source)).toBe(false);
    expect(canUpdateImportedProduct({ ...existing, source_site: null }, source)).toBe(false);
    expect(canUpdateImportedProduct({ ...existing, source_site: "other.com" }, source)).toBe(false);
    expect(canUpdateImportedProduct({ ...existing, source_url: "https://other.com/test-phone/" }, source)).toBe(false);
    expect(canUpdateImportedProduct(existing, "https://www.gadgetbytenepal.com/another/test-phone/")).toBe(false);
  });
});
