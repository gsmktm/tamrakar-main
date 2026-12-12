import { describe, expect, it } from "vitest";
import { compareNewestFirst, sortByNewestFirst } from "./sortByNewest";

type Row = { name: string; created_at?: string | null };

const row = (name: string, created_at?: string | null): Row => ({
  name,
  created_at,
});

describe("sortByNewestFirst", () => {
  it("puts the most recently created row first", () => {
    const rows = [
      row("older", "2026-01-05T10:00:00.000Z"),
      row("newest", "2026-05-09T10:00:00.000Z"),
      row("middle", "2026-03-02T10:00:00.000Z"),
    ];

    expect(sortByNewestFirst(rows).map((item) => item.name)).toEqual([
      "newest",
      "middle",
      "older",
    ]);
  });

  it("keeps undated rows after dated rows in their supplied order", () => {
    const rows = [row("undated-a"), row("dated", "2026-04-01T00:00:00.000Z"), row("undated-b")];

    expect(sortByNewestFirst(rows).map((item) => item.name)).toEqual([
      "dated",
      "undated-a",
      "undated-b",
    ]);
  });

  it("keeps equal timestamps in their supplied order", () => {
    const createdAt = "2026-04-01T00:00:00.000Z";
    const rows = [row("first", createdAt), row("second", createdAt), row("third", createdAt)];

    expect(sortByNewestFirst(rows).map((item) => item.name)).toEqual([
      "first",
      "second",
      "third",
    ]);
  });

  it("does not mutate the input array", () => {
    const rows = [row("a", "2026-01-01T00:00:00.000Z"), row("b", "2026-02-01T00:00:00.000Z")];
    const snapshot = rows.map((item) => item.name);

    sortByNewestFirst(rows);

    expect(rows.map((item) => item.name)).toEqual(snapshot);
  });

  it("handles empty and single-row lists", () => {
    expect(sortByNewestFirst([])).toEqual([]);
    expect(compareNewestFirst({}, {})).toBe(0);
    expect(sortByNewestFirst([row("only")])).toHaveLength(1);
  });
});
