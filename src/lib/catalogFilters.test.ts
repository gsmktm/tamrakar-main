import { describe, expect, it } from "vitest";
import { readCatalogFilters, updateCatalogFilters } from "./catalogFilters";

describe("catalog navigation", () => {
  it("preserves filters when moving to another page", () => {
    const next = updateCatalogFilters(
      new URLSearchParams("brand=Apple&sort=price_value&order=asc"),
      { page: "2" },
      false,
    );
    expect(readCatalogFilters(next)).toMatchObject({
      page: 2,
      brand: "Apple",
      sort: "price_value",
      order: "asc",
    });
  });
  it("applies sorting atomically and resets pagination", () => {
    const next = updateCatalogFilters(
      new URLSearchParams("page=3&category=Laptops"),
      { sort: "price_value", order: "asc" },
    );
    expect(readCatalogFilters(next)).toMatchObject({
      page: 1,
      category: "Laptops",
      sort: "price_value",
      order: "asc",
    });
  });
  it("sanitizes invalid pagination, sorting and numeric filters", () => {
    expect(
      readCatalogFilters(
        new URLSearchParams("page=-3&sort=unknown&minPrice=NaN&maxPrice=-10"),
      ),
    ).toMatchObject({
      page: 1,
      sort: "created_at",
      minPrice: undefined,
      maxPrice: undefined,
    });
    expect(
      readCatalogFilters(new URLSearchParams("minPrice=9000&maxPrice=1000")),
    ).toMatchObject({ minPrice: 1000, maxPrice: 9000 });
  });
  it("clears legacy search alongside the current search key", () => {
    expect(
      updateCatalogFilters(new URLSearchParams("search=old&q=new"), {
        q: null,
      }).toString(),
    ).toBe("");
  });
});
