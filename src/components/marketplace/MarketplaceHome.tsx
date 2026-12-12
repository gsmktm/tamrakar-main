import { HomeProductCollections, HomeDealsAndUpcoming, HomeEditorialCollections } from "./HomeCollections";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Heart,
  MapPin,
  PackageCheck,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Wrench,
  Star,
} from "lucide-react";
import {
  categoryDestination,
  marketplaceBrands,
  marketplaceCategories,
} from "./catalog";
import { supabase } from "@/integrations/supabase/client";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/contexts/CartContext";
import { useCompareStore } from "@/hooks/useCompareStore";
import { useStoreDirectory } from "@/hooks/useStoreDirectory";
import { useArticlesList } from "@/hooks/useArticles";
import type { Product } from "@/hooks/useProducts";
import { SafeImage } from "@/components/common/SafeImage";
import { resolveProductDetailImage } from "@/lib/productPresentation";
import { getPublicStorePath } from "@/lib/storeRoutes";
import { FestivalOfferSection } from "@/components/festival/FestivalOfferSection";
import { MobileFestivalSticky } from "@/components/festival/MobileFestivalSticky";

const advantages = [
  {
    icon: Store,
    title: "Discover Local Stores",
    copy: "Your next find is closer than you think",
    href: "/stores",
  },
  {
    icon: RefreshCw,
    title: "Buy, Sell & Exchange",
    copy: "Give your old tech a new beginning",
    href: "/exchange",
  },
  {
    icon: Wrench,
    title: "Professional Repairs",
    copy: "Connect with local repair specialists",
    href: "/repairs",
  },
  {
    icon: ShoppingBag,
    title: "A World of Tech",
    copy: "Phones, laptops, accessories & more",
    href: "/products",
  },
];
const homepageProductImage = (product: Product) =>
  product.slug === "macbook-air-m3"
    ? "/marketplace/macbook-air-m3.jpg"
    : resolveProductDetailImage(product);

function SectionHeading({
  title,
  copy,
  href,
  link = "View All",
  children,
}: {
  title: string;
  copy?: string;
  href?: string;
  link?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="market-section-heading">
      <div>
        <h2>{title}</h2>
        {copy && <p>{copy}</p>}
      </div>
      <div className="market-section-actions">
        {children}
        {href && (
          <Link className="market-text-link" to={href}>
            {link}
            <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </div>
  );
}

function FlagshipDevices() {
  const {
    data: products = [],
    isError,
    isLoading,
  } = useQuery({
    queryKey: ["marketplace-flagship-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id,name,slug,brand,price,price_value,image,category,in_stock,source_site,created_at",
        )
        .eq("in_stock", true)
        .not("image", "is", null)
        .not("price_value", "is", null)
        .in("brand", ["Apple", "Samsung", "Xiaomi"])
        .order("price_value", { ascending: false, nullsFirst: false })
        .limit(24)
        .abortSignal(AbortSignal.timeout(8000));
      if (error) throw error;
      return data as Product[];
    },
    retry: false,
    staleTime: 60_000,
  });

  const { items: saved, toggleItem } = useWishlist();
  const { items: compared, addItem, removeItem } = useCompareStore();

  // Filter for flagship devices - high-end models from Apple, Samsung, Xiaomi
  const flagshipModels = [
    // Apple flagship models
    "iPhone 18 Pro Max", "iPhone 18 Pro", "iPhone 18", "iPhone 17 Pro Max", "iPhone 17 Pro", "iPhone 17",
    "iPhone 16 Pro Max", "iPhone 16 Pro", "iPhone 16", "iPhone 15 Pro Max", "iPhone 15 Pro", "iPhone 15",
    "iPhone Duo",
    // Samsung flagship models
    "Galaxy S26 Ultra", "Galaxy S26+", "Galaxy S26", "Galaxy S25 Ultra", "Galaxy S25+", "Galaxy S25",
    "Galaxy Z Fold 8", "Galaxy Z Fold 7", "Galaxy Z Fold 6",
    "Galaxy Z Flip 8", "Galaxy Z Flip 7", "Galaxy Z Flip 6",
    // Xiaomi flagship models
    "Xiaomi 17 Ultra", "Xiaomi 17T Pro", "Xiaomi 17T", "Xiaomi 16 Ultra", "Xiaomi 16 Pro", "Xiaomi 16",
    "Xiaomi 15 Ultra", "Xiaomi 15 Pro", "Xiaomi 15",
    "Xiaomi 17 Ultra", "Xiaomi 17T Pro", "Xiaomi 17T",
  ];

  const filteredProducts = products
    .filter((product) => {
      const name = product.name.toLowerCase();
      return flagshipModels.some((model) => name.includes(model.toLowerCase()));
    })
    .sort((a, b) => (b.price_value ?? 0) - (a.price_value ?? 0));

  // Auto-rotation state
  const [currentBrandIndex, setCurrentBrandIndex] = useState(0);
  const [isAutoRotating, setIsAutoRotating] = useState(true);
  const brands = ["All", "Apple", "Samsung", "Xiaomi"];
  
  // Filter products by current brand
  const getFilteredProducts = () => {
    const currentBrand = brands[currentBrandIndex];
    let filtered = filteredProducts;
    if (currentBrand !== "All") {
      filtered = filteredProducts.filter((p) => p.brand === currentBrand);
    }
    return filtered.sort((a, b) => (b.price_value ?? 0) - (a.price_value ?? 0)).slice(0, 6);
  };

  const matchingProducts = getFilteredProducts();

  // Auto-rotation effect
  useEffect(() => {
    if (!isAutoRotating) return;
    const interval = setInterval(() => {
      setCurrentBrandIndex((prev) => (prev + 1) % brands.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isAutoRotating]);

  // Pause auto-rotation on hover
  const handleMouseEnter = () => setIsAutoRotating(false);
  const handleMouseLeave = () => setIsAutoRotating(true);

  return (
    <section className="market-section" aria-label="Top flagship devices">
      <SectionHeading
        title="Top Flagship Devices"
        copy="Premium smartphones from Apple, Samsung & Xiaomi — flagship performance, best price first."
        href="/products?category=Smartphones&sort=price_value&order=desc"
      >
        <div className="market-filters" role="group" aria-label="Filter flagship brands">
          {brands.map((brand, index) => (
            <button
              key={brand}
              onClick={() => {
                setCurrentBrandIndex(index);
                setIsAutoRotating(false);
              }}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              aria-pressed={currentBrandIndex === index}
              className={currentBrandIndex === index ? "is-active" : ""}
              disabled={index === 0}
            >
              {brand} {index > 0 && <Star className="w-4 h-4 ml-1" />}
            </button>
          ))}
        </div>
      </SectionHeading>
      <div 
        className="market-device-grid" 
        aria-busy={isLoading}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {matchingProducts.map((product) => {
          const isSaved = saved.some((item) => item.id === product.id);
          const isCompared = compared.some((item) => item.id === product.id);
          return (
            <article className="market-device-card" key={product.id}>
              <button
                className={`market-save ${isSaved ? "is-saved" : ""}`}
                onClick={() => toggleItem(product)}
                aria-label={`${isSaved ? "Remove" : "Save"} ${product.name}${isSaved ? " from" : " to"} wishlist`}
                aria-pressed={isSaved}
              >
                <Heart size={19} fill={isSaved ? "currentColor" : "none"} />
              </button>
              <Link
                className="market-device-image"
                to={`/product/${product.slug}`}
              >
                <SafeImage
                  src={homepageProductImage(product)}
                  alt={product.name}
                  width={220}
                  height={230}
                />
              </Link>
              <div className="market-device-details">
                <Link to={`/product/${product.slug}`}>
                  <h3>{product.name}</h3>
                </Link>
                <p>
                  {product.price_value && product.price_value > 0
                    ? `NPR ${product.price_value.toLocaleString("en-NP")}`
                    : "Contact store for price"}
                </p>
                <div className="market-device-actions">
                  <Link
                    to={`/product/${product.slug}`}
                    className="market-button market-button-small"
                  >
                    See Details
                  </Link>
                  <button
                    className={`market-compare-button ${isCompared ? "is-selected" : ""}`}
                    aria-pressed={isCompared}
                    onClick={() =>
                      isCompared
                        ? removeItem(product.id)
                        : addItem({
                            ...product,
                            id: product.id,
                            name: product.name,
                            slug: product.slug,
                            image: homepageProductImage(product),
                            price: product.price,
                            brand: product.brand || undefined,
                          })
                    }
                  >
                    {isCompared ? (
                      <>
                        <Check size={12} />
                        Added
                      </>
                    ) : (
                      "Compare"
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
        {isError && (
          <p className="market-status-note" role="status">
            Flagship listings are temporarily unavailable.
          </p>
        )}
      </div>
      {/* Auto-rotation indicator */}
      <div className="market-carousel-indicator" aria-label="Auto-rotating flagship brands">
        {brands.map((brand, index) => (
          <span
            key={brand}
            className={`market-carousel-dot ${currentBrandIndex === index ? "active" : ""}`}
            aria-label={`${brand} flagships`}
            onClick={() => {
              setCurrentBrandIndex(index);
              setIsAutoRotating(false);
            }}
          />
        ))}
      </div>
    </section>
  );
}

const homeCategories = [
  { name: "Smartphones", patterns: ["smartphone", "phone", "mobile"] },
  { name: "Laptops", patterns: ["laptops", "laptop", "notebook", "macbook"] },
  { name: "Tablets", patterns: ["tablets", "tablet", "ipad"] },
  {
    name: "Smartwatches",
    patterns: ["smartwatches", "smartwatch", "wearables", "wearable"],
  },
  { name: "Earbuds", patterns: ["earbuds", "earbud", "tws", "headphones"] },
  { name: "Accessories", patterns: ["accessories", "accessory"] },
] as const;

const shopByPrice = [
  { label: "Under Rs. 25K", href: "/products?maxPrice=25000" },
  {
    label: "Rs. 25K \u2013 50K",
    href: "/products?minPrice=25000&maxPrice=50000",
  },
  {
    label: "Rs. 50K \u2013 75K",
    href: "/products?minPrice=50000&maxPrice=75000",
  },
  {
    label: "Rs. 75K \u2013 1 Lakh",
    href: "/products?minPrice=75000&maxPrice=100000",
  },
  { label: "Above Rs. 1 Lakh", href: "/products?minPrice=100000" },
];

function CategorizedProducts() {
  const {
    data: groups = [],
    isError,
    isLoading,
  } = useQuery({
    queryKey: ["marketplace-home-categories"],
    queryFn: async () =>
      Promise.all(
        homeCategories.map(async (category) => {
          const orFilter = category.patterns
            .map((pattern) => `category.ilike.%${pattern}%`)
            .join(",");
          const { data, error } = await supabase
            .from("products")
            .select(
              "id,name,slug,brand,price,price_value,image,category,in_stock,source_site,created_at",
            )
            .eq("in_stock", true)
            .or(orFilter)
            .order("created_at", { ascending: false })
            .limit(5)
            .abortSignal(AbortSignal.timeout(8000));
          if (error) throw error;
          return { name: category.name, products: data as Product[] };
        }),
      ),
    retry: false,
    staleTime: 60_000,
  });
  const { items: saved, toggleItem } = useWishlist();
  const { items: compared, addItem, removeItem } = useCompareStore();
  const { addToCart } = useCart();

  return (
    <>
      {groups
        .filter((group) => group.products.length > 0)
        .map((group) => (
          <section
            className="market-section"
            key={group.name}
            aria-label={`${group.name} products`}
          >
            <SectionHeading
              title={group.name}
              href={`/products?category=${group.name}`}
            />
            <div
              className="market-device-grid market-categorized-grid"
              aria-busy={isLoading}
            >
              {group.products.map((product) => {
                const isSaved = saved.some((item) => item.id === product.id);
                const isCompared = compared.some(
                  (item) => item.id === product.id,
                );
                const price = product.price_value ?? 0;
                return (
                  <article className="market-device-card" key={product.id}>
                    <button
                      className={`market-save ${isSaved ? "is-saved" : ""}`}
                      onClick={() => toggleItem(product)}
                      aria-label={`${isSaved ? "Remove" : "Save"} ${product.name}${isSaved ? " from" : " to"} wishlist`}
                      aria-pressed={isSaved}
                    >
                      <Heart
                        size={19}
                        fill={isSaved ? "currentColor" : "none"}
                      />
                    </button>
                    <Link
                      className="market-device-image"
                      to={`/product/${product.slug}`}
                    >
                      <SafeImage
                        src={homepageProductImage(product)}
                        alt={product.name}
                        width={220}
                        height={230}
                      />
                    </Link>
                    <div className="market-device-details">
                      {product.brand && (
                        <p className="market-card-brand">{product.brand}</p>
                      )}
                      <Link to={`/product/${product.slug}`}>
                        <h3>{product.name}</h3>
                      </Link>
                      <p className="market-card-price">
                        {price > 0
                          ? `Rs. ${price.toLocaleString("en-NP")}`
                          : "Contact store for price"}
                      </p>
                      {price > 0 && (
                        <p className="market-card-emi">
                          EMI from Rs.{" "}
                          {Math.ceil(price / 12).toLocaleString("en-NP")}
                          /month
                        </p>
                      )}
                      <p>
                        <span className="market-card-stock">In Stock</span>
                      </p>
                      <div className="market-device-actions">
                        <button
                          className="market-button market-button-small"
                          onClick={() => addToCart(product)}
                          aria-label={`Add ${product.name} to cart`}
                        >
                          <ShoppingBag size={13} aria-hidden />
                          Add to Cart
                        </button>
                        <button
                          className={`market-compare-button ${isCompared ? "is-selected" : ""}`}
                          aria-pressed={isCompared}
                          onClick={() =>
                            isCompared
                              ? removeItem(product.id)
                              : addItem({
                                  ...product,
                                  id: product.id,
                                  name: product.name,
                                  slug: product.slug,
                                  image: homepageProductImage(product),
                                  price: product.price,
                                  brand: product.brand || undefined,
                                })
                          }
                        >
                          {isCompared ? (
                            <>
                              <Check size={12} />
                              Added
                            </>
                          ) : (
                            "Compare"
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      {isError && (
        <p className="market-status-note" role="status">
          Live listings are temporarily unavailable. Explore the collections
          or contact a store for current availability.
        </p>
      )}
      <section className="market-section" aria-label="Shop by price">
        <SectionHeading
          title="Shop by Price"
          copy="Find a device that fits your budget."
          href="/products"
        />
        <div className="market-price-chips">
          {shopByPrice.map((item) => (
            <Link key={item.label} to={item.href}>
              {item.label}
            </Link>
          ))}
        </div>
      </section>
      {compared.length > 0 && (
        <Link to="/compare" className="market-compare-tray">
          Compare your selection <span>{compared.length}/4</span>
          <ArrowRight size={16} />
        </Link>
      )}
    </>
  );
}

function DiscoverStores() {
  const { data } = useStoreDirectory({ limit: 3 });
  const stores = data?.data || [];
  const types = [
    {
      title: "Mobile & Gadget Stores",
      description: "Smartphones, laptops, tablets & more",
      service: "new phones",
      image: "shop-mobile.webp",
      icon: Store,
    },
    {
      title: "Repair Specialists",
      description: "Screen, battery, software & hardware",
      service: "Repair",
      image: "shop-repair.webp",
      icon: Wrench,
    },
    {
      title: "Accessories & More",
      description: "Cases, chargers, audio & essentials",
      service: "Accessories",
      image: "shop-accessories.webp",
      icon: ShoppingBag,
    },
  ];
  return (
    <section className="market-section">
      <SectionHeading
        title="Discover Shops at Tamrakar Complex"
        copy="Meet the people behind your next purchase. Find local stores in New Road."
        href="/stores"
        link="View All Stores"
      />
      <div className="market-store-grid">
        {types.map(({ title, description, service, image, icon: Icon }) => (
          <Link
            className="market-store-card"
            to={`/stores?service=${encodeURIComponent(service)}`}
            key={title}
          >
            <div className="market-store-photo">
              <img
                src={`/marketplace/${image}`}
                alt=""
                width="600"
                height="300"
                loading="lazy"
              />
              <span>EXPLORE LOCAL</span>
            </div>
            <div className="market-store-copy">
              <span className="market-round-icon">
                <Icon size={24} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
              <span className="market-circle-arrow">
                <ArrowRight size={18} />
              </span>
            </div>
          </Link>
        ))}
      </div>
      {stores.length > 0 && (
        <div className="market-local-stores">
          <span>
            <MapPin size={15} />
            From our directory
          </span>
          {stores.slice(0, 3).map((store) => (
            <Link key={store.id} to={getPublicStorePath(store)}>
              {store.name}
              {store.shop_no ? ` · Shop ${store.shop_no}` : ""}
              <ArrowUpRight size={13} />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function ServiceBanners() {
  return (
    <>
      <section
        className="market-service-grid"
        aria-label="Exchange and repair services"
      >
        <article className="market-service-banner market-exchange-banner">
          <img
            className="market-banner-background"
            src="/marketplace/exchange.webp"
            alt=""
            width="1500"
            height="700"
            loading="lazy"
          />
          <div className="market-service-copy">
            <span className="market-eyebrow">A SMARTER UPGRADE</span>
            <h2>Trade In. Move Up.</h2>
            <p>
              Your old device. A new beginning.
              <br />
              Find your next upgrade at Tamrakar.
            </p>
            <Link to="/exchange" className="market-button market-button-white">
              Get Exchange Estimate
              <ArrowRight size={17} />
            </Link>
          </div>
        </article>
        <article className="market-service-banner market-repair-banner">
          <img
            className="market-banner-background"
            src="/marketplace/repair.webp"
            alt=""
            width="900"
            height="450"
            loading="lazy"
          />
          <div className="market-service-copy">
            <span className="market-eyebrow">
              GOOD TECH DESERVES A SECOND LIFE
            </span>
            <h2>Repair With Confidence.</h2>
            <p>
              Find skilled local technicians.
              <br />
              Get your favourite device back.
            </p>
            <Link to="/repairs" className="market-button market-button-white">
              Find Repair Services
              <ArrowRight size={17} />
            </Link>
          </div>
        </article>
      </section>
      <section
        className="market-prebook-banner"
        aria-label="Pre-book your next device"
      >
        <div className="market-prebook-art" aria-hidden="true">
          <img
            src="/marketplace/prebook.webp"
            alt=""
            width="700"
            height="500"
            loading="lazy"
          />
        </div>
        <div className="market-prebook-copy">
          <span className="market-eyebrow">BE READY FOR WHAT’S NEXT</span>
          <h2>Pre-Book Your Next Device</h2>
          <p>
            Something new on your wishlist? Register your interest
            <br className="market-desktop-break" /> and check availability with
            our team.
          </p>
          <Link to="/pre-book" className="market-button">
            Explore Pre-Booking
            <ArrowRight size={17} />
          </Link>
        </div>
        <div className="market-prebook-benefits">
          {[
            {
              icon: Smartphone,
              title: "Your Next Device",
              copy: "Your preferred model",
            },
            {
              icon: Store,
              title: "Local Stores",
              copy: "Connect with sellers",
            },
            {
              icon: ShieldCheck,
              title: "Simple Process",
              copy: "No payment required",
            },
          ].map(({ icon: Icon, title, copy }) => (
            <div key={title}>
              <Icon size={30} strokeWidth={1.4} />
              <strong>{title}</strong>
              <span>{copy}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function HowItWorks() {
  const steps = [
    {
      icon: Search,
      title: "Discover",
      copy: "Browse devices or find a local store at Tamrakar Complex.",
      href: "/products",
    },
    {
      icon: Store,
      title: "Connect",
      copy: "Contact the store for details, prices and availability.",
      href: "/stores",
    },
    {
      icon: ShoppingBag,
      title: "Shop or Book",
      copy: "Buy, exchange, repair or pre-book your next device.",
      href: "/services",
    },
  ];
  return (
    <section className="market-section market-how-section" id="how-it-works">
      <SectionHeading
        title="How Tamrakar Complex Works"
        copy="Your next tech discovery is just three simple steps away."
      />
      <div className="market-steps">
        {steps.map(({ icon: Icon, title, copy, href }, index) => (
          <Link to={href} className="market-step" key={title}>
            <span className="market-step-icon">
              <Icon size={34} strokeWidth={1.6} />
            </span>
            <div>
              <h3>
                <span>0{index + 1}</span>
                {title}
              </h3>
              <p>{copy}</p>
            </div>
            <ArrowRight className="market-step-arrow" size={20} />
          </Link>
        ))}
      </div>
    </section>
  );
}

function TrustSection() {
  return (
    <section className="market-section market-trust-section">
      <SectionHeading title="A Better Way to Discover Tech." />
      <div className="market-trust-grid">
        {[
          {
            icon: Store,
            title: "Local Store Discovery",
            copy: "Find shops in your neighbourhood",
          },
          {
            icon: MapPin,
            title: "Clear Store Information",
            copy: "Location, shop & contact details",
          },
          {
            icon: RefreshCw,
            title: "Exchange & Repairs",
            copy: "More possibilities for your device",
          },
          {
            icon: ShoppingBag,
            title: "Everything in One Place",
            copy: "Phones, laptops, accessories & more",
          },
        ].map(({ icon: Icon, title, copy }) => (
          <div key={title}>
            <Icon size={34} strokeWidth={1.5} />
            <span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Guides() {
  const { data } = useArticlesList({ limit: 4 });
  const guides = [
    {
      title: "Find the Right Smartphone for You",
      copy: "Explore features, compare models and find your fit.",
      image: "/marketplace/guide-phones.jpg",
      href: "/mobile-guides",
      category: "BUYING GUIDE",
    },
    {
      title: "Your Next Laptop Starts Here",
      copy: "Find the right balance for work, study and everything else.",
      image: "/marketplace/guide-laptop.jpg",
      href: "/laptop-guides",
      category: "LAPTOPS",
    },
    {
      title: "Give Your Phone a Little More Life",
      copy: "Discover repair options and connect with a specialist.",
      image: "/marketplace/repair.webp",
      href: "/repair",
      category: "CARE & REPAIR",
    },
    {
      title: "Little Extras. A Big Difference.",
      copy: "Discover the accessories that make every day easier.",
      image: "/marketplace/accessory-category.webp",
      href: "/categories/accessories",
      category: "ESSENTIALS",
    },
  ];
  return (
    <section className="market-section market-guides-section">
      <SectionHeading
        title="Latest Guides & Updates"
        copy="A little know-how for your next big tech decision."
        href="/blog"
        link="View All Articles"
      />
      <div className="market-guide-grid">
        {guides.map((guide) => (
          <Link to={guide.href} className="market-guide-card" key={guide.title}>
            <SafeImage src={guide.image} alt="" width={480} height={270} />
            <div>
              <span>{guide.category}</span>
              <h3>{guide.title}</h3>
              <p>{guide.copy}</p>
              <span className="market-guide-arrow">
                <ArrowUpRight size={17} />
              </span>
            </div>
          </Link>
        ))}
      </div>
      {Boolean(data?.length) && (
        <div className="market-journal-links">
          <span>FROM THE JOURNAL</span>
          {data.slice(0, 2).map((article) => (
            <Link to={`/blog/${article.slug}`} key={article.id}>
              {article.title}
              <ArrowUpRight size={14} />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function MarketplaceHome() {
  return (
    <div className="market-home">
      <section className="market-hero" aria-labelledby="market-hero-title">
        <img
          className="market-hero-art"
          src="/marketplace/hero.webp"
          alt=""
          fetchPriority="high"
          width="2400"
          height="1000"
        />
        <div className="market-container market-hero-inner">
          <div className="market-hero-copy">
            <p className="market-eyebrow">
              MOBILE · ELECTRONICS · ACCESSORIES · SERVICES
            </p>
            <h1 id="market-hero-title">
              Your Tech.
              <br />
              <span>Your Marketplace.</span>
            </h1>
            <p className="market-hero-description">
              Shop, trade, repair & discover local stores —
              <br className="market-desktop-break" /> all in one place at
              Tamrakar Complex, New Road.
            </p>
            <div className="market-hero-buttons">
              <Link to="/products" className="market-button">
                Explore Devices
                <ArrowRight size={19} />
              </Link>
              <Link
                to="/stores"
                className="market-button market-button-outline"
              >
                <MapPin size={20} />
                Find a Store
              </Link>
            </div>
          </div>
          <p className="market-hero-signature">
            From New Road
            <br />
            to a smarter
            <br />
            <span>tomorrow.</span>
          </p>
          <div className="market-hero-advantages">
            {advantages.map(({ icon: Icon, title, copy, href }) => (
              <Link key={title} to={href}>
                <Icon size={32} strokeWidth={1.5} />
                <span>
                  <strong>{title}</strong>
                  <small>{copy}</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <div className="market-container">
      <FestivalOfferSection placement="homepage_hero" variant="mid" limit={3} />
        <section className="market-category-grid" aria-label="Shop by category">
          {marketplaceCategories.map(({ name, slug, description, image }) => (
            <Link
              to={categoryDestination(slug)}
              key={slug}
              className={`market-category-card category-${slug}`}
            >
              <div className="market-category-image">
                <img
                  src={`/marketplace/${image}`}
                  alt=""
                  width="300"
                  height="200"
                  loading="lazy"
                />
              </div>
              <div className="market-category-copy">
                <h2>{name}</h2>
                <p>{description}</p>
                <span className="market-circle-arrow">
                  <ArrowRight size={15} />
                </span>
                <ArrowUpRight
                  className="market-category-hover-arrow"
                  size={18}
                />
              </div>
            </Link>
          ))}
        </section>
        <section className="market-brands-section" aria-label="Shop by brand">
          <SectionHeading
            title="Top Brands at Tamrakar Complex"
            href="/brands"
            link="View All Brands"
          />
          <div className="market-brand-strip">
            {marketplaceBrands.map(({ name, slug }) => (
              <Link
                to={`/brands/${slug}`}
                key={slug}
                aria-label={`Shop ${name}`}
              >
                {slug === "nothing" || slug === "realme" ? (
                  <span className={`market-wordmark-${slug}`}>
                    {slug === "nothing" ? "NOTHING" : "realme"}
                  </span>
                ) : (
                  <img
                    src={`/marketplace/${slug}.svg`}
                    alt={name}
                    width="100"
                    height="32"
                    loading="lazy"
                  />
                )}
              </Link>
            ))}
            <Link
              to="/brands"
              className="market-all-brands"
              aria-label="Browse all brands"
            >
              <span className="market-circle-arrow">
                <ArrowRight size={18} />
              </span>
            </Link>
          </div>
        </section>
        <FlagshipDevices />
        <CategorizedProducts />
        <FestivalOfferSection placement="homepage_matching" variant="compact" limit={2} className="mb-8" />
        <HomeProductCollections />
        <FestivalOfferSection placement="homepage_mid" variant="mid" limit={2} className="mb-10" />
        <HomeDealsAndUpcoming />
        <DiscoverStores />
        <ServiceBanners />
        <section
          className="market-utility-section"
          aria-label="Saved devices and service updates"
        >
          <SectionHeading title="Saved devices & service updates" />
          <div className="market-utility-grid">
            {[
              {
                title: "Your wishlist",
                copy: "Revisit the devices you saved",
                href: "/wishlist",
                Icon: Heart,
                shape: "is-wishlist",
              },
              {
                title: "Compare devices",
                copy: "Make the choice that fits you",
                href: "/compare",
                Icon: Scale,
                shape: "is-compare",
              },
              {
                title: "Track a repair",
                copy: "Follow an existing service request",
                href: "/repair/track",
                Icon: Wrench,
                shape: "is-track",
              },
              {
                title: "Your orders",
                copy: "View your account and order history",
                href: "/orders",
                Icon: PackageCheck,
                shape: "is-orders",
              },
            ].map((item) => (
              <Link to={item.href} key={item.href} className={`market-utility-card ${item.shape}`}>
                <span className="market-utility-icon" aria-hidden="true">
                  <item.Icon size={24} strokeWidth={2} />
                </span>
                <span className="market-utility-text">
                  <strong>{item.title}</strong>
                  <small>{item.copy}</small>
                </span>
                <span className="market-utility-arrow" aria-hidden="true">
                  <ArrowRight size={16} />
                </span>
              </Link>
            ))}
          </div>
        </section>
        <HowItWorks />
        <HomeEditorialCollections />
        <TrustSection />
        <Guides />
      </div>
      <MobileFestivalSticky />
    </div>
  );
}
