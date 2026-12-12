import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { toast } from "sonner";
import { Product } from "@/hooks/useProducts";
import { parseProductPrice } from "@/lib/utils";
import {
  canPurchaseProduct,
  cartQuantity,
  readStoredCart,
} from "@/lib/cartValidation";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => boolean;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem("cart");
      return saved ? readStoredCart(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch {
      /* Cart remains available in this tab. */
    }
  }, [cart]);

  const addToCart = (product: Product, quantity = 1) => {
    if (!canPurchaseProduct(product)) {
      toast.error(
        "This device cannot be ordered right now. Please confirm availability with a store.",
      );
      return false;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? {
                product,
                quantity: cartQuantity(product, item.quantity + quantity),
              }
            : item,
        );
      }
      return [...prev, { product, quantity: cartQuantity(product, quantity) }];
    });
    toast.success("Added to cart");
    return true;
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    toast.info("Removed from cart");
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: cartQuantity(item.product, quantity) }
          : item,
      ),
    );
  };

  const clearCart = useCallback(() => {
    setCart([]);
    try {
      localStorage.removeItem("cart");
    } catch {
      /* State has already been cleared. */
    }
  }, []);

  const cartTotal = cart.reduce((total, item) => {
    const price = parseProductPrice(
      item.product.price_value,
      item.product.price,
    );
    return total + price * item.quantity;
  }, 0);

  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        cartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
};
