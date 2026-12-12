import { describe, expect, it } from "vitest";
import { repairCatalogFilter, repairRequestUrl } from "./repairCatalog";

describe("repair catalog filters", () => {
  it("has no stock or category restriction for the full repair catalog", () => {
    expect(repairCatalogFilter("", "all")).toBeUndefined();
  });
  it("combines model or brand search with tablet aliases", () => {
    const filter = repairCatalogFilter("Apple", "tablets");
    expect(filter).toContain("and(or(name.ilike.*Apple*,brand.ilike.*Apple*),or(");
    expect(filter).toContain("name.ilike.*ipad*");
    expect(filter).toContain("name.ilike.*galaxy tab*");
  });
  it("covers Mac models when their source category is not laptop", () => {
    expect(repairCatalogFilter("", "computers")).toContain("name.ilike.*macbook*");
  });
  it("prevents query syntax and wildcard injection while preserving Unicode model names", () => {
    const filter = repairCatalogFilter("三星,(id.neq.0)%_*", "unknown");
    expect(filter).toBe("and(or(name.ilike.*三星 id neq 0*,brand.ilike.*三星 id neq 0*))");
  });
  it("keeps the chosen device and issue in repair navigation", () => {
    const url = new URL(repairRequestUrl("model-id", "Battery & charging"), "https://example.com");
    expect(url.pathname).toBe("/repair/custom");
    expect(url.searchParams.get("product")).toBe("model-id");
    expect(url.searchParams.get("issue")).toBe("Battery & charging");
    expect(repairRequestUrl()).toBe("/repair/custom");
  });
});
