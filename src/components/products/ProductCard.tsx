import { canPurchaseProduct } from "@/lib/cartValidation";
import { Link } from "react-router-dom";
import { Heart, GitCompareArrows, ShoppingBag, Check } from "lucide-react";
import type { Product } from "@/hooks/useProducts";
import { SafeImage } from "@/components/common/SafeImage";
import { useCart } from "@/contexts/CartContext";
import { useCompareStore } from "@/hooks/useCompareStore";
import { useWishlist } from "@/hooks/useWishlist";
import {
  getProductAvailability,
  resolveProductDetailImage,
} from "@/lib/productPresentation";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { addItem, removeItem, items } = useCompareStore();
  const wishlist = useWishlist();
  const comparing = items.some((item) => item.id === product.id);
  const reference = product.source_site === "local-fallback";
  const { hasPrice } = getProductAvailability(product);
  const purchasable = canPurchaseProduct(product);
  const image = resolveProductDetailImage(product);
  const path =
    product.source_type === "store_product"
      ? `/marketplace/listing/${product.store_product_id || product.id}`
      : `/product/${product.slug}`;

  return (
    <article className="market-product-card">
      <Link
        className="market-product-image"
        to={path}
        tabIndex={-1}
        aria-hidden="true"
      >
        <SafeImage
          src={image}
          alt=""
          className="h-full w-full object-contain"
          width={320}
          height={320}
          loading="lazy"
        />
      </Link>
      <button
        type="button"
        className="market-product-save"
        aria-label={`${wishlist.hasItem(product.id) ? "Remove" : "Save"} ${product.name}${wishlist.hasItem(product.id) ? " from" : " to"} wishlist`}
        aria-pressed={wishlist.hasItem(product.id)}
        onClick={() => wishlist.toggleItem(product)}
      >
        <Heart
          size={17}
          fill={wishlist.hasItem(product.id) ? "currentColor" : "none"}
          aria-hidden
        />
      </button>
      <div className="market-product-info">
        <p className="market-product-brand">
          {product.brand || product.category}
        </p>
        <Link to={path} className="market-product-title">
          {product.name}
        </Link>
        <p className="market-product-price">
          {hasPrice ? product.price : "Ask for price"}
        </p>
        <p className="market-product-meta">
          {reference
            ? "Reference price · confirm with store"
            : purchasable
              ? "Available to order"
              : product.in_stock === false
                ? "Currently unavailable"
                : "Confirm availability"}
        </p>
        <div className="market-product-actions">
          {purchasable && !reference ? (
            <button
              type="button"
              onClick={() => addToCart(product)}
              aria-label={`Add ${product.name} to cart`}
            >
              <ShoppingBag size={13} aria-hidden /> Add to cart
            </button>
          ) : (
            <Link to={path}>View details</Link>
          )}
          <button
            type="button"
            aria-pressed={comparing}
            aria-label={`${comparing ? "Remove" : "Compare"} ${product.name}${comparing ? " from comparison" : ""}`}
            onClick={() =>
              comparing
                ? removeItem(product.id)
                : addItem({ ...product, image })
            }
          >
            {comparing ? (
              <Check size={13} aria-hidden />
            ) : (
              <GitCompareArrows size={13} aria-hidden />
            )}
            {comparing ? "Selected" : "Compare"}
          </button>
        </div>
      </div>
    </article>
  );
}
