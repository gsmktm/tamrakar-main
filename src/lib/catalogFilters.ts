import type { ProductSortKey } from "@/hooks/useProducts";

export function readCatalogFilters(params: URLSearchParams) {
  const amount = (name: string) => {
    const raw = params.get(name);
    if (!raw?.trim()) return undefined;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : undefined;
  };
  const pageValue = Number(params.get("page"));
  const min = amount("minPrice"),
    max = amount("maxPrice");
  const selectedSort = params.get("sort") || "created_at";
  return {
    category: params.get("category") || "All",
    brand: params.get("brand") || undefined,
    search: (params.get("q") || params.get("search") || "")
      .trim()
      .slice(0, 200),
    page:
      Number.isSafeInteger(pageValue) && pageValue > 0
        ? Math.min(pageValue, 10000)
        : 1,
    sort: (["created_at", "price_value", "name"].includes(selectedSort)
      ? selectedSort
      : "created_at") as ProductSortKey,
    order: params.get("order") === "asc" ? ("asc" as const) : ("desc" as const),
    minPrice: min !== undefined && max !== undefined ? Math.min(min, max) : min,
    maxPrice: min !== undefined && max !== undefined ? Math.max(min, max) : max,
    inStockOnly: params.get("stock") === "available",
  };
}

/** Related filter changes are atomic; pagination preserves the active filters. */
export function updateCatalogFilters(
  current: URLSearchParams,
  changes: Record<string, string | null>,
  resetPage = true,
) {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
  }
  if (resetPage) next.delete("page");
  if ("q" in changes) next.delete("search");
  return next;
}
