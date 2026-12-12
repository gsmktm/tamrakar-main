export const REPAIR_CATALOG_PAGE_SIZE = 12;

export const REPAIR_CATALOG_CATEGORIES = [
  { id: "all", label: "All devices", patterns: [] },
  { id: "phones", label: "Phones", patterns: ["category.ilike.*phone*", "category.ilike.*mobile*"] },
  { id: "computers", label: "Laptops & Mac", patterns: ["category.ilike.*laptop*", "category.ilike.*notebook*", "category.ilike.*desktop*", "name.ilike.*macbook*", "name.ilike.*imac*", "name.ilike.*mac mini*"] },
  { id: "tablets", label: "Tablets & iPad", patterns: ["category.ilike.*tablet*", "category.ilike.*ipad*", "name.ilike.*ipad*", "name.ilike.*galaxy tab*"] },
  { id: "wearables", label: "Watches", patterns: ["category.ilike.*watch*", "category.ilike.*wearable*"] },
  { id: "audio", label: "Audio", patterns: ["category.ilike.*audio*", "category.ilike.*earbud*", "category.ilike.*headphone*", "category.ilike.*speaker*"] },
] as const;

export type RepairCatalogCategory = typeof REPAIR_CATALOG_CATEGORIES[number]["id"];

export function repairCatalogFilter(search: string, category: string) {
  // Strip PostgREST operators and wildcard characters before composing filters.
  const term = search.normalize("NFKC").replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  const filters: string[] = [];
  if (term) filters.push(`or(name.ilike.*${term}*,brand.ilike.*${term}*)`);
  const selected = REPAIR_CATALOG_CATEGORIES.find((item) => item.id === category);
  if (selected?.patterns.length) filters.push(`or(${selected.patterns.join(",")})`);
  return filters.length ? `and(${filters.join(",")})` : undefined;
}

export function repairRequestUrl(productId?: string, issue?: string) {
  const params = new URLSearchParams();
  if (productId) params.set("product", productId);
  if (issue) params.set("issue", issue.slice(0, 200));
  const query = params.toString();
  return `/repair/custom${query ? `?${query}` : ""}`;
}
