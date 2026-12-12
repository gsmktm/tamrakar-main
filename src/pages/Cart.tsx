import { cartQuantity } from "@/lib/cartValidation";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { Link } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { useCart } from "@/contexts/CartContext";
import { SafeImage } from "@/components/common/SafeImage";
import { formatNPR, parseProductPrice } from "@/lib/utils";

export default function Cart() {
  const { cart, cartCount, cartTotal, removeFromCart, updateQuantity } =
    useCart();
  return (
    <div className="market-shell">
      <SEO
        title="Your Shopping Cart — Tamrakar Complex"
        description="Review your selected devices and continue to checkout."
        url="/cart"
        noindex
      />
      <Header />
      <PageIntro
        title={`Your cart (${cartCount})`}
        eyebrow="SHOPPING CART"
        description="Review your selected devices before continuing to checkout."
        breadcrumbs={[{ label: "Shop", to: "/products" }, { label: "Cart" }]}
      />
      <main id="main-content" className="market-container py-10 min-h-[50vh]">
        {cart.length === 0 ? (
          <div className="market-form-panel text-center py-12">
            <ShoppingBag size={44} className="mx-auto mb-4 text-orange-600" aria-hidden />
            <h2>Your cart is empty</h2>
            <p>
              Browse devices and accessories, then add your selections here.
            </p>
            <Link className="market-button mt-6" to="/products">
              Explore Devices
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-[1fr_300px]">
            <div className="space-y-4">
              {cart.map(({ product, quantity }) => (
                <article
                  className="market-form-panel grid grid-cols-[5rem_minmax(0,1fr)] gap-4 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-6"
                  key={product.id}
                >
                  <SafeImage
                    src={product.image}
                    alt={product.name}
                    className="w-20 h-24 sm:w-28 sm:h-32 sm:row-span-2 shrink-0 rounded-lg bg-slate-50 p-2 object-contain"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/product/${product.slug}`}
                      className="font-semibold leading-snug hover:underline underline-offset-4"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-slate-500 mt-3">Item total</p>
                    <p className="font-semibold text-slate-950 tabular-nums mt-1">
                      {formatNPR(
                        parseProductPrice(product.price_value, product.price) *
                          quantity,
                      )}
                    </p>
                  </div>
                    <div className="col-span-2 sm:col-start-2 sm:col-span-1 flex items-center gap-2 sm:gap-3" role="group" aria-label={`Quantity and removal for ${product.name}`}>
                      <button
                        className="market-icon-button border"
                        aria-label={`Decrease quantity of ${product.name}`}
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                      >
                        <Minus size={17} />
                      </button>
                      <span className="min-w-6 text-center font-semibold tabular-nums" aria-label={`Quantity: ${quantity}`} aria-live="polite">{quantity}</span>
                      <button
                        className="market-icon-button border disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label={`Increase quantity of ${product.name}`}
                        disabled={
                          quantity >= cartQuantity(product, quantity + 1)
                        }
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                      >
                        <Plus size={17} />
                      </button>
                      <button
                        className="market-icon-button ml-auto"
                        aria-label={`Remove ${product.name}`}
                        onClick={() => removeFromCart(product.id)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                </article>
              ))}
            </div>
            <aside className="market-form-panel self-start md:sticky md:top-28" aria-label="Order summary">
              <h2>Order summary</h2>
              <dl className="my-5 border-y border-slate-200 py-4 space-y-3">
                <div className="flex justify-between gap-4 text-sm text-slate-600">
                  <dt>Items</dt>
                  <dd className="tabular-nums">{cartCount}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold tabular-nums">{formatNPR(cartTotal)}</dd>
                </div>
              </dl>
              <p>Availability and the final total are confirmed at checkout.</p>
              <Link className="market-button mt-6 w-full" to="/checkout">
                Continue to Checkout
                <ArrowRight size={16} />
              </Link>
              <Link className="block mt-4 text-center text-sm font-medium text-slate-600 underline underline-offset-4" to="/products">
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
