/** The stored attempt, gateway response and order must describe the same payment. */
export function assertPaymentAttempt(
  order: { total_amount: number; payment_method: string },
  attempt: {
    amount: number;
    provider: string;
    provider_transaction_id: string;
  } | null,
  provider: string,
  reference: string,
): asserts attempt is NonNullable<typeof attempt> {
  if (
    !attempt ||
    !reference ||
    attempt.provider_transaction_id !== reference ||
    attempt.provider !== provider ||
    order.payment_method !== provider ||
    Number(attempt.amount) !== Number(order.total_amount) ||
    !Number.isFinite(Number(order.total_amount)) ||
    Number(order.total_amount) <= 0
  ) {
    throw new Error("Payment does not match this order's saved transaction");
  }
}

export function validGatewayReceipt(
  provider: "esewa" | "khalti",
  value: Record<string, unknown>,
  reference: string,
  amount: number,
): boolean {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  if (provider === "esewa")
    return (
      value.status === "COMPLETE" &&
      value.transaction_uuid === reference &&
      Number(value.total_amount) === amount
    );
  return (
    value.status === "Completed" &&
    value.pidx === reference &&
    Number(value.total_amount) === Math.round(amount * 100)
  );
}

export function validateCheckoutQuantity(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 10
  )
    throw new Error("Quantity must be a whole number from 1 to 10");
  return value;
}
