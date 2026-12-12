import { afterEach, describe, expect, it, vi } from "vitest";
import { supabase } from "@/integrations/supabase/client";
import { submitUnlockInquiry, unlockInquirySchema } from "./unlockService";
const input = {
  requestKey: "00000000-0000-4000-8000-000000000001",
  brand: " Apple ",
  model: "iPhone 15",
  serviceType: "carrier_unlock" as const,
  customerName: "Test Customer",
  customerPhone: "+977 980-000-0000",
  ownershipConfirmed: true,
  dataConsent: true,
};
describe("unlock inquiries", () => {
  afterEach(() => vi.restoreAllMocks());
  it("requires ownership and data consent", () => {
    expect(
      unlockInquirySchema.safeParse({ ...input, ownershipConfirmed: false })
        .success,
    ).toBe(false);
    expect(
      unlockInquirySchema.safeParse({ ...input, dataConsent: false }).success,
    ).toBe(false);
  });
  it("validates contact and restricts services", () => {
    expect(unlockInquirySchema.parse(input).customerPhone).toBe("9800000000");
    expect(
      unlockInquirySchema.safeParse({ ...input, customerPhone: "123" }).success,
    ).toBe(false);
    expect(
      unlockInquirySchema.safeParse({ ...input, serviceType: "bypass" })
        .success,
    ).toBe(false);
  });
  it("sends only inquiry fields and propagates failed saves", async () => {
    const rpc = vi
      .spyOn(supabase, "rpc")
      .mockResolvedValueOnce({
        data: null,
        error: { message: "Unavailable" },
        count: null,
        status: 503,
        statusText: "Unavailable",
      } as never);
    await expect(submitUnlockInquiry(input)).rejects.toMatchObject({
      message: "Unavailable",
    });
    expect(rpc).toHaveBeenCalledWith(
      "submit_unlock_inquiry",
      expect.objectContaining({
        p_request_key: input.requestKey,
        p_customer_phone: "9800000000",
        p_brand: "Apple",
      }),
    );
    expect(rpc.mock.calls[0][1]).not.toHaveProperty("quoted_price_npr");
    rpc.mockRestore();
  });
  it("does not submit invalid contact or consent details", async () => {
    const rpc = vi.spyOn(supabase, "rpc");
    await expect(submitUnlockInquiry({ ...input, dataConsent: false })).rejects.toThrow();
    await expect(submitUnlockInquiry({ ...input, customerPhone: "123" })).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  });
  it("requires a persisted inquiry reference before reporting success", async () => {
    vi.spyOn(supabase, "rpc").mockResolvedValue({ data: null, error: null } as never);
    await expect(submitUnlockInquiry(input)).rejects.toThrow("could not be confirmed");
  });
  it("returns the saved inquiry and excludes caller-controlled financial or identity fields", async () => {
    const saved = { id: "00000000-0000-4000-8000-000000000002", status: "pending" };
    const rpc = vi.spyOn(supabase, "rpc").mockResolvedValue({ data: saved, error: null } as never);
    const untrusted = { ...input, user_id: "other-user", quoted_price_npr: 1, payment_status: "paid", status: "completed" };
    await expect(submitUnlockInquiry(untrusted)).resolves.toEqual(saved);
    expect(rpc).toHaveBeenCalledWith("submit_unlock_inquiry", {
      p_request_key: input.requestKey,
      p_brand: "Apple",
      p_model: input.model,
      p_service_type: input.serviceType,
      p_customer_name: input.customerName,
      p_customer_phone: "9800000000",
      p_ownership_confirmed: true,
      p_data_consent: true,
      p_notes: undefined,
      p_product_id: undefined,
    });
  });
});
