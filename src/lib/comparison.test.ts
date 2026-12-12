import { expect, it } from "vitest";
import { comparisonSpec } from "./comparison";
it("never substitutes made-up hardware specifications", () => {
  expect(comparisonSpec(null, ["processor"])).toBe("Not listed");
  expect(comparisonSpec({ display: "OLED", battery: null }, ["battery"])).toBe(
    "Not listed",
  );
});
it("reads catalog aliases and structured specifications", () => {
  expect(comparisonSpec({ Chipset: "A17 Pro" }, ["processor", "chipset"])).toBe(
    "A17 Pro",
  );
  expect(comparisonSpec({ storage: ["128 GB", "256 GB"] }, ["storage"])).toBe(
    "128 GB · 256 GB",
  );
  expect(
    comparisonSpec({ display: { size: "6.1 inches", type: "OLED" } }, [
      "display",
    ]),
  ).toBe("size: 6.1 inches · type: OLED");
});
