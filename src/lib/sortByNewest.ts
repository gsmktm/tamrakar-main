export interface NewestSortableRow {
  created_at?: string | null;
}

/**
 * Comparator that puts the most recently created row first.
 * Rows without a parseable `created_at` are kept after dated rows so legacy or
 * fixture records never jump ahead of real listings.
 */
export function compareNewestFirst(
  a: NewestSortableRow,
  b: NewestSortableRow,
): number {
  const aTime = Date.parse(a?.created_at ?? "");
  const bTime = Date.parse(b?.created_at ?? "");
  const aDated = !Number.isNaN(aTime);
  const bDated = !Number.isNaN(bTime);
  if (aDated && bDated) return bTime - aTime;
  if (aDated !== bDated) return aDated ? -1 : 1;
  return 0;
}

/**
 * Non-mutating newest-first sort for storefront product grids.
 * `Array.prototype.sort` is stable, so rows with equal or missing timestamps
 * keep the order the API or caller supplied.
 */
export function sortByNewestFirst<T extends NewestSortableRow>(
  rows: readonly T[],
): T[] {
  return [...rows].sort(compareNewestFirst);
}
