export function comparisonSpec(
  specs: Record<string, unknown> | null | undefined,
  keys: readonly string[],
): string {
  if (!specs) return "Not listed";
  for (const key of keys) {
    const entry = Object.entries(specs).find(
      ([name]) => name.toLowerCase().replace(/[\s-]/g, "_") === key,
    );
    const value = entry?.[1];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number" && Number.isFinite(value))
      return String(value);
    if (Array.isArray(value)) {
      const values = value.filter(
        (v) => typeof v === "string" || typeof v === "number",
      );
      if (values.length) return values.join(" · ");
    }
    if (value && typeof value === "object") {
      const values = Object.entries(value).filter(
        ([, v]) => typeof v === "string" || typeof v === "number",
      );
      if (values.length)
        return values.map(([name, v]) => `${name}: ${v}`).join(" · ");
    }
  }
  return "Not listed";
}
