export function marketplacePage(value: string | null) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}
export function marketplacePriceRange(min: string | null, max: string | null): [number, number] {
  const number = (value: string | null, fallback: number) => value?.trim() && Number.isFinite(Number(value)) ? Math.min(1000000, Math.max(0, Number(value))) : fallback;
  const lower = number(min, 0), upper = number(max, 1000000);
  return [Math.min(lower, upper), Math.max(lower, upper)];
}
export function marketplaceSearchFilter(search: string) {
  const pattern = JSON.stringify(`%${search.trim().replace(/[\\%_]/g, '\\$&')}%`);
  return ['title', 'description', 'brand', 'model', 'store_name'].map(column => `${column}.ilike.${pattern}`).join(',');
}
