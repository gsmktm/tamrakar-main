import { expect, it } from "vitest";
import type { Product } from "@/hooks/useProducts";
import {
  canPurchaseProduct,
  cartQuantity,
  readStoredCart,
} from "./cartValidation";
const product: Product = {
  id: "device-1",
  store_id: "store-1",
  slug: "device",
  name: "Device",
  brand: "Brand",
  price: "Rs. 100",
  price_value: 100,
  in_stock: true,
  category: "Phones",
  image: null,
  rating: null,
};
it("rejects reference, unavailable, unknown-stock and unpriced products", () => {
  expect(canPurchaseProduct(product)).toBe(true);
  for (const change of [
    { source_site: "local-fallback" },
    { in_stock: false },
    { in_stock: undefined },
    { price_value: null },
    { price_value: -2 },
    { stock_quantity: 0 },
  ])
    expect(canPurchaseProduct({ ...product, ...change })).toBe(false);
});
it("bounds quantities to available stock and rejects malformed persisted carts", () => {
  expect(cartQuantity({ ...product, stock_quantity: 3 }, 10)).toBe(3);
  expect(cartQuantity(product, Infinity)).toBe(1);
  expect(cartQuantity(product, 99)).toBe(10);
  expect(canPurchaseProduct({ ...product, store_id: null })).toBe(false);
  expect(readStoredCart({ fake: true })).toEqual([]);
  expect(
    readStoredCart([null, { product, quantity: -4 }, { product, quantity: 2 }]),
  ).toEqual([{ product, quantity: 1 }]);
});
