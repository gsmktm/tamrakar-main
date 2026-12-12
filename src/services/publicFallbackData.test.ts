import { describe, expect, it } from "vitest";
import { getFallbackProducts } from "@/services/publicFallbackData";
import { getProductAvailability } from "@/lib/productPresentation";

describe("offline catalog safety", () => {
  it("never makes a reference listing purchasable or invents a rating", () => {
    const products = getFallbackProducts();
    expect(products.length).toBeGreaterThan(0);
    for (const product of products) {
      expect(getProductAvailability(product).purchasable).toBe(false);
      expect(product.rating).toBeNull();
      expect(product.source_site).toBe("local-fallback");
    }
  });

  it("does not present offline references as newly featured or freshly updated", () => {
    for (const product of getFallbackProducts()) {
      expect(product.featured).toBe(false);
      expect(product.created_at).toBeUndefined();
      expect(product.updated_at).toBeUndefined();
    }
  });
});
