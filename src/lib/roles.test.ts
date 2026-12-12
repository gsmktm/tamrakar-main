import { describe, expect, it } from "vitest";
import { resolveAssignedRole } from "./roles";

describe("canonical role assignments", () => {
  it("fails closed when lookup fails, including a stale privileged result", () => {
    expect(
      resolveAssignedRole([{ role: "suadmin" }], new Error("unavailable")),
    ).toBe("user");
    expect(resolveAssignedRole(null)).toBe("user");
    expect(resolveAssignedRole([])).toBe("user");
  });
  it("uses the highest assigned role and rejects unknown roles", () => {
    expect(
      resolveAssignedRole([{ role: "user" }, { role: "store_admin" }]),
    ).toBe("user");
    expect(
      resolveAssignedRole([{ role: "storeadmin" }, { role: "staffadmin" }]),
    ).toBe("staffadmin");
    expect(resolveAssignedRole([{ role: "admin" }])).toBe("suadmin");
  });
});
