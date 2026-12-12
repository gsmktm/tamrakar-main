import { afterEach, describe, expect, it, vi } from "vitest";
import { supabase } from "@/integrations/supabase/client";
import { createRepairRequest, getAllowedRepairTransitions, isValidRepairDate, RepairConfirmationError } from "./repairService";

afterEach(() => vi.restoreAllMocks());

describe("repair booking contract", () => {
  const request = { name: "Test Customer", phone: "+977 980-000-0000", device_brand: "Apple", device_model: "MacBook Air M2", issue_type: "keyboard" };

  it("sends normalized device details through the authoritative RPC without client prices or identity", async () => {
    const rpc = vi.spyOn(supabase, "rpc").mockResolvedValueOnce({ data: { id: "repair-1", public_tracking_token: "private-reference", status: "new" }, error: null } as never);
    const result = await createRepairRequest({ ...request, estimated_cost: 1, final_cost: 1, user_id: "spoofed", status: "completed" });
    expect(result.public_tracking_token).toBe("private-reference");
    expect(result.status).toBe("new");
    expect(rpc).toHaveBeenCalledWith("submit_repair_request", expect.objectContaining({ p_phone: "+9779800000000", p_device_model: "MacBook Air M2", p_issue_type: "keyboard" }));
    const payload = rpc.mock.calls[0][1];
    for (const field of ["p_estimated_cost", "p_final_cost", "p_user_id", "p_status"]) expect(payload).not.toHaveProperty(field);
  });

  it.each([null, {}, { id: "repair-1", status: "new" }, { id: "repair-1", status: "new", tracking_id: " " }])("marks unusable successful receipts as unsafe to retry: %j", async data => {
    const rpc = vi.spyOn(supabase, "rpc").mockResolvedValueOnce({ data, error: null } as never);
    await expect(createRepairRequest(request)).rejects.toBeInstanceOf(RepairConfirmationError);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("marks transport failures as uncertain and preserves explicit database rejections", async () => {
    vi.spyOn(supabase, "rpc").mockResolvedValueOnce({ data: null, error: { message: "Failed to fetch" }, status: 0 } as never)
      .mockResolvedValueOnce({ data: null, error: { message: "Store is not accepting repairs" }, status: 400 } as never);
    await expect(createRepairRequest(request)).rejects.toBeInstanceOf(RepairConfirmationError);
    await expect(createRepairRequest(request)).rejects.toMatchObject({ message: "Store is not accepting repairs" });
  });

  it("rejects past and impossible calendar dates before creating a request", async () => {
    const rpc = vi.spyOn(supabase, "rpc");
    expect(isValidRepairDate("")).toBe(true);
    expect(isValidRepairDate("2099-02-28")).toBe(true);
    expect(isValidRepairDate("2099-02-31")).toBe(false);
    await expect(createRepairRequest({ ...request, preferred_date: "2000-01-01" })).rejects.toThrow("future visit date");
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("repair status transitions", () => {
  it("normalizes legacy states", () => {
    expect(getAllowedRepairTransitions("pending")).toEqual(["assigned", "inspection", "cancelled"]);
    expect(getAllowedRepairTransitions("in_progress")).toEqual(["quality_check", "ready", "cancelled"]);
  });

  it("requires quote approval before a quoted repair starts", () => {
    expect(getAllowedRepairTransitions("quote_pending")).toContain("quote_approved");
    expect(getAllowedRepairTransitions("quote_pending")).not.toContain("repairing");
    expect(getAllowedRepairTransitions("quote_approved")).toContain("repairing");
  });

  it("lets the customer decline a pending quote (cancel path)", () => {
    // respond_to_repair_quote maps decline -> cancelled, which must be a legal transition
    expect(getAllowedRepairTransitions("quote_pending")).toContain("cancelled");
  });

  it("locks the quote once responded", () => {
    // after approval the decision cannot be replayed: quote_pending is left
    expect(getAllowedRepairTransitions("quote_approved")).not.toContain("quote_approved");
    expect(getAllowedRepairTransitions("cancelled")).toEqual([]);
  });

  it("makes terminal states immutable", () => {
    expect(getAllowedRepairTransitions("completed")).toEqual([]);
    expect(getAllowedRepairTransitions("cancelled")).toEqual([]);
  });
});
