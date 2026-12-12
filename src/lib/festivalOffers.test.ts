import { describe, expect, it } from "vitest";
import {
  festivalDestination,
  fromNepalInput,
  toNepalInput,
} from "./festivalOffers";
describe("festival destinations", () => {
  it("allows local sections and secure external offers", () => {
    expect(festivalDestination("/deals?campaign=tihar")).toBe(
      "/deals?campaign=tihar",
    );
    expect(festivalDestination("https://example.com/deals")).toBe(
      "https://example.com/deals",
    );
  });
  it.each([
    "javascript:alert(1)",
    "//evil.test",
    "/\\evil.test",
    "https://user:password@evil.test",
    "http://example.com",
    "/deals\nattack",
  ])("rejects unsafe destination %s", (value) =>
    expect(festivalDestination(value)).toBeNull(),
  );
  it("round trips Nepal campaign schedules independent of browser timezone", () => {
    expect(fromNepalInput("2026-10-23T12:00")).toBe("2026-10-23T06:15:00.000Z");
    expect(toNepalInput("2026-10-23T06:15:00Z")).toBe("2026-10-23T12:00");
  });
});
