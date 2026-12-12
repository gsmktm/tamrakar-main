import { describe, it, expect } from "vitest";
import { calculateEmi } from "./emi";
describe("EMI estimate", () => {
  it("includes processing fees even for zero-interest plans", () => {
    const e = calculateEmi(120000, 24000, 0, 12, 500);
    expect(e.monthly).toBe(8000);
    expect(e.total).toBe(120500);
    expect(e.upfront).toBe(24500);
  });
  it("calculates reducing balance installments", () => {
    const e = calculateEmi(100000, 0, 12, 12);
    expect(e.monthly).toBeCloseTo(8884.88, 2);
    expect(e.total).toBeCloseTo(106618.55, 2);
  });
  it.each([
    [0, 0, 0, 12],
    [100, 100, 0, 12],
    [100, 0, -1, 12],
    [100, 0, 1, 0],
    [100, 0, 1, 1.5],
    [NaN, 0, 1, 12],
  ])("rejects invalid inputs %s %s %s %s", (p, d, r, m) =>
    expect(() => calculateEmi(p, d, r, m)).toThrow(),
  );
});
