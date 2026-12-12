import type { Product } from "@/hooks/useProducts";

export function canPurchaseProduct(product: Product): boolean {
  if (
    !product ||
    ![undefined, "product", "store_product"].includes(product.source_type)
  )
    return false;
  if (
    product.source_type === "store_product" &&
    (!product.store_id ||
      !product.store_product_id ||
      !Number.isInteger(product.stock_quantity))
  )
    return false;
  return Boolean(
    product.id &&
      product.store_id &&
      product.slug &&
      product.name &&
      product.in_stock === true &&
      product.source_site !== "local-fallback" &&
      Number.isFinite(Number(product.price_value)) &&
      Number(product.price_value) > 0 &&
      (product.stock_quantity == null || product.stock_quantity > 0),
  );
}
export const MAX_CART_QUANTITY = 10;
export function cartQuantity(product: Product, quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.max(
    1,
    Math.min(
      MAX_CART_QUANTITY,
      product.stock_quantity == null
        ? MAX_CART_QUANTITY
        : Math.max(1, Math.floor(product.stock_quantity)),
      Math.floor(quantity),
    ),
  );
}
export function readStoredCart(
  value: unknown,
): { product: Product; quantity: number }[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value
    .filter((item) => {
      if (
        !item ||
        !canPurchaseProduct(item.product) ||
        seen.has(item.product.id)
      )
        return false;
      seen.add(item.product.id);
      return true;
    })
    .map((item) => ({
      product: item.product,
      quantity: cartQuantity(item.product, item.quantity),
    }));
}
