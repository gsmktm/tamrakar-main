import { describe, expect, it } from "vitest";
import {
  assertPaymentAttempt,
  validGatewayReceipt,
  validateCheckoutQuantity,
} from "../../supabase/functions/_shared/paymentValidation";

describe("payment identity and quantity boundaries", () => {
  const order = { total_amount: 1200, payment_method: "esewa" };
  const attempt = {
    amount: 1200,
    provider: "esewa",
    provider_transaction_id: "order-attempt-1",
  };
  it("rejects a valid transaction belonging to another order and missing attempts", () => {
    expect(() =>
      assertPaymentAttempt(
        order,
        attempt,
        "esewa",
        "different-paid-transaction",
      ),
    ).toThrow();
    expect(() =>
      assertPaymentAttempt(order, null, "esewa", "order-attempt-1"),
    ).toThrow();
    expect(() =>
      assertPaymentAttempt(order, attempt, "esewa", "order-attempt-1"),
    ).not.toThrow();
  });
  it("requires complete gateway evidence with matching reference and amount", () => {
    expect(
      validGatewayReceipt("esewa", { status: "COMPLETE" }, "ref", 1200),
    ).toBe(false);
    expect(
      validGatewayReceipt(
        "esewa",
        { status: "COMPLETE", transaction_uuid: "ref", total_amount: 1200 },
        "ref",
        1200,
      ),
    ).toBe(true);
    expect(
      validGatewayReceipt(
        "khalti",
        { status: "Completed", pidx: "ref", total_amount: 1200 },
        "ref",
        1200,
      ),
    ).toBe(false);
    expect(
      validGatewayReceipt(
        "khalti",
        { status: "Completed", pidx: "ref", total_amount: 120000 },
        "ref",
        1200,
      ),
    ).toBe(true);
  });
  it("rejects invalid quantities instead of silently changing an order", () => {
    for (const value of [
      0,
      -2,
      11,
      1.5,
      null,
      Infinity,
      "invalid",
      "2",
      true,
      false,
      [],
      {},
    ])
      expect(() => validateCheckoutQuantity(value)).toThrow();
    expect(validateCheckoutQuantity(10)).toBe(10);
  });
});
