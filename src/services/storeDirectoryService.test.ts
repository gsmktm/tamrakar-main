import { beforeEach, describe, expect, it, vi } from "vitest";
const { insert, from, rpc } = vi.hoisted(() => {
  const insert = vi.fn();
  return { insert, from: vi.fn(() => ({ insert })), rpc: vi.fn() };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from, rpc } }));
import { storeDirectoryService } from "./storeDirectoryService";
const id = "00000000-0000-4000-8000-000000000001";
describe("public store submissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    insert.mockResolvedValue({ data: null, error: null, status: 201 });
  });
  it("submits store exchange through the validated workflow and returns its reference", async () => {
    rpc.mockResolvedValueOnce({ data: id, error: null });
    await expect(
      storeDirectoryService.createExchangeRequest(id, {
        customer_name: "Public customer",
        customer_phone: "9812345678",
        customer_email: "customer@example.test",
        old_device: { model: "Test phone" },
        trade_in_value: 20000,
      }),
    ).resolves.toEqual({ submitted: true, id });
    expect(rpc).toHaveBeenCalledWith(
      "submit_exchange_request",
      expect.objectContaining({
        p_store_id: id,
        p_name: "Public customer",
        p_old_device: { model: "Test phone" },
      }),
    );
    expect(insert).not.toHaveBeenCalled();
  });
  it("does not fall back to table inserts when an exchange is rejected", async () => {
    const error = new Error("Store is not accepting exchanges");
    rpc.mockResolvedValueOnce({ data: null, error });
    await expect(
      storeDirectoryService.createExchangeRequest(id, {
        customer_name: "Public customer",
        customer_phone: "9812345678",
        customer_email: "customer@example.test",
        old_device: { model: "Test phone" },
      }),
    ).rejects.toBe(error);
    expect(insert).not.toHaveBeenCalled();
  });
  it("uses the canonical repair booking and preserves its secure tracking token", async () => {
    rpc.mockResolvedValueOnce({
      data: {
        id,
        tracking_id: "REP-TEST",
        public_tracking_token: "a".repeat(32),
        status: "new",
      },
      error: null,
    });
    await expect(
      storeDirectoryService.createRepairRequest(id, {
        name: "Public customer",
        phone: "9812345678",
        device_brand: "Test",
        device_model: "Test phone",
        issue_type: "Screen",
      }),
    ).resolves.toMatchObject({
      submitted: true,
      id,
      tracking_id: "a".repeat(32),
    });
    expect(rpc).toHaveBeenCalledWith(
      "submit_repair_request",
      expect.objectContaining({
        p_assigned_store_id: id,
        p_issue_type: "Screen",
      }),
    );
    expect(insert).not.toHaveBeenCalled();
  });
  it("does not insert a repair when the authoritative booking is rejected", async () => {
    const error = new Error("Booking is unavailable");
    rpc.mockResolvedValueOnce({ data: null, error });
    await expect(
      storeDirectoryService.createRepairRequest(id, {
        name: "Public customer",
        phone: "9812345678",
        device_brand: "Test",
        device_model: "Test phone",
        issue_type: "Screen",
      }),
    ).rejects.toBe(error);
    expect(insert).not.toHaveBeenCalled();
  });
  it("confirms an anonymous lead without requiring a forbidden row read", async () => {
    await expect(
      storeDirectoryService.createStoreLead(id, { message: "Please call me" }),
    ).resolves.toEqual({ submitted: true });
    expect(from).toHaveBeenCalledWith("store_leads");
    expect(insert.mock.results[0]?.value).not.toHaveProperty("select");
  });
});
