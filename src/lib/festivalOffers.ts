/** Promotion destinations must be local routes or secure web links. */
export function festivalDestination(
  value: string | null | undefined,
): string | null {
  const url = value?.trim();
  if (
    !url ||
    [...url].some((char) => char.charCodeAt(0) <= 32 || char === "\\")
  )
    return null;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

export function festivalSession(): string {
  try {
    const key = "festival_banner_session";
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const value = crypto.randomUUID();
    sessionStorage.setItem(key, value);
    return value;
  } catch {
    return "storage-unavailable";
  }
}

/** datetime-local values are explicitly Nepal time, independent of admin browser location. */
export function toNepalInput(value: string | null): string {
  if (!value) return "";
  const time = new Date(value).getTime();
  return Number.isFinite(time)
    ? new Date(time + 345 * 60000).toISOString().slice(0, 16)
    : "";
}
export function fromNepalInput(value: string): string | null {
  return value ? new Date(`${value}:00+05:45`).toISOString() : null;
}
