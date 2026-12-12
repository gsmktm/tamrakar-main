import { FestivalOfferSection } from "@/components/festival/FestivalOfferSection";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Filter, GitCompareArrows, Search, X, ChevronRight, ShoppingBag } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageSupport } from "@/components/marketplace/PageIntro";
import { PageState } from "@/components/marketplace/PageState";
import { ProductCard } from "@/components/products/ProductCard";
import { FilterSidebar } from "@/components/products/FilterSidebar";
import { SEO } from "@/components/common/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useProductsQuery, useBrandsByCategory } from "@/hooks/useProducts";
import { useCompareStore } from "@/hooks/useCompareStore";
import { readCatalogFilters, updateCatalogFilters } from "@/lib/catalogFilters";
import { breadcrumbSchema } from "@/lib/seo";

const categories = [
  { key: "All", label: "All Categories" },
  { key: "Smartphones", label: "Mobiles & Phones" },
  { key: "Laptops", label: "Laptops & Computers" },
  { key: "Tablets", label: "Tablets & iPads" },
  { key: "Accessories", label: "Accessories" },
  { key: "Earbuds", label: "Earbuds & Headphones" },
  { key: "Smartwatches", label: "Smartwatches" },
  { key: "Gaming", label: "Gaming Gear" },
  { key: "Drones", label: "Drones" },
];
const pageSize = 24;

const categoryMeta: Record<string, { title: string; description: string; image: string }> = {
  Smartphones: {
    title: "Mobile Phone Price in Nepal | Buy Latest Smartphones at Tamrakar Complex",
    description: "Explore the latest mobile phone prices in Nepal at Tamrakar Complex, New Road. iPhone, Samsung, Xiaomi, OnePlus, Vivo, Oppo, Realme and more. Genuine warranty, EMI available, nationwide delivery.",
    image: "/marketplace/hero.webp",
  },
  Laptops: {
    title: "Laptop Price in Nepal | Buy MacBook, Gaming & Business Laptops at Tamrakar Complex",
    description: "Buy laptops in Nepal at Tamrakar Complex. MacBook Air, MacBook Pro, Dell, HP, Lenovo, ASUS, Acer, MSI gaming laptops. Best prices, genuine warranty, EMI options, free delivery across Nepal.",
    image: "/marketplace/hero.webp",
  },
  Tablets: {
    title: "Tablet Price in Nepal | iPad, Samsung Galaxy Tab at Tamrakar Complex",
    description: "Buy tablets in Nepal at Tamrakar Complex. iPad Air, iPad Pro, iPad mini, Samsung Galaxy Tab. Best prices, genuine warranty, EMI available.",
    image: "/marketplace/hero.webp",
  },
  Accessories: {
    title: "Mobile Accessories Price in Nepal | Tamrakar Complex",
    description: "Mobile accessories in Nepal at Tamrakar Complex. Cases, chargers, power banks, earphones, screen guards. Best prices, genuine products.",
    image: "/marketplace/hero.webp",
  },
};

export default function Products({
  defaultCategory = "All",
  seoUrl,
  seoTitle,
  seoDescription,
}: {
  defaultCategory?: string;
  seoUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
}) {
  const [params, setParams] = useSearchParams();
  const filters = readCatalogFilters(params);
  if (!params.has("category")) filters.category = defaultCategory;
  // Default to price high-to-low so flagship phones appear first
  if (!params.has("sort")) filters.sort = "price_value";
  if (!params.has("order")) filters.order = "desc";
  const [query, setQuery] = useState(filters.search);
  const [priceRange, setPriceRange] = useState<[number, number]>([
    filters.minPrice ?? 0,
    filters.maxPrice ?? 300000,
  ]);
  const [filterOpen, setFilterOpen] = useState(false);
  const { data, isLoading, isFetching, refetch } = useProductsQuery({
    ...filters,
    pageSize,
  });
  const { data: brands = [] } = useBrandsByCategory(filters.category);
  const { items: comparing } = useCompareStore();
  useEffect(() => setQuery(filters.search), [filters.search]);
  useEffect(
    () => setPriceRange([filters.minPrice ?? 0, filters.maxPrice ?? 300000]),
    [filters.minPrice, filters.maxPrice],
  );
  const update = (changes: Record<string, string | null>, resetPage = true) =>
    setParams(updateCatalogFilters(params, changes, resetPage));
  const clear = () => setParams(new URLSearchParams());
  const applyPrice = () => {
    update({
      minPrice: String(Math.min(...priceRange)),
      maxPrice: String(Math.max(...priceRange)),
    });
    setFilterOpen(false);
  };
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / pageSize));
  const isReference = data?.isFallback === true;
  const catKey = filters.category;
  const meta = categoryMeta[catKey];
  const activeFilters: {
    label: string;
    change: Record<string, string | null>;
  }[] = [
    ...(filters.category !== "All"
      ? [{ label: filters.category, change: { category: null, brand: null } }]
      : []),
    ...(filters.brand
      ? [{ label: filters.brand, change: { brand: null } }]
      : []),
    ...(filters.search
      ? [{ label: `“${filters.search}”`, change: { q: null } }]
      : []),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? [
          {
            label: `Rs. ${(filters.minPrice ?? 0).toLocaleString()}–${filters.maxPrice?.toLocaleString() ?? "Any"}`,
            change: { minPrice: null, maxPrice: null },
          },
        ]
      : []),
    ...(filters.inStockOnly
      ? [{ label: "Available to order", change: { stock: null } }]
      : []),
  ];
  const pageTitle = meta
    ? meta.title
    : filters.category === "All"
      ? "Electronics Price in Nepal | Buy Phones, Laptops & Gadgets at Tamrakar Complex"
      : `${filters.category} Price in Nepal | Buy at Tamrakar Complex`;
  const pageDescription = meta
    ? meta.description
    : `Shop ${filters.category} at Tamrakar Complex, New Road, Kathmandu. Best prices, genuine warranty, EMI available, nationwide delivery.`;
  const filterControls = (
    <FilterSidebar
      brands={brands}
      selectedBrand={filters.brand ?? null}
      onBrandChange={(brand) =>
        update({ brand: filters.brand === brand ? null : brand })
      }
      priceRange={priceRange}
      setPriceRange={setPriceRange}
      onPriceApply={applyPrice}
      onClear={clear}
      inStockOnly={filters.inStockOnly}
      onStockChange={(checked) =>
        update({ stock: checked ? "available" : null })
      }
    />
  );

  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: filters.category, url: `/products?category=${filters.category}` },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title={seoTitle ?? pageTitle}
        description={seoDescription ?? pageDescription}
        url={seoUrl ?? "/products"}
        image={meta?.image}
        type="website"
        keywords={[
          `${filters.category} price in Nepal`,
          "buy online Nepal",
          "Tamrakar Complex",
          "New Road Kathmandu",
          ...(filters.brand ? [filters.brand, `${filters.brand} price in Nepal`] : []),
        ].filter(Boolean)}
        structuredData={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: pageTitle,
            description: pageDescription,
            url: `https://tamrakarcomplex.com${seoUrl ?? "/products"}`,
            breadcrumb: breadcrumbSchema(breadcrumbs),
          },
          {
            "@context": "https://schema.org",
            "@type": "Store",
            name: "Tamrakar Complex",
            image: "/marketplace/hero.webp",
            address: {
              "@type": "PostalAddress",
              streetAddress: "Tamrakar Complex",
              addressLocality: "New Road",
              addressCity: "Kathmandu",
              addressRegion: "Bagmati",
              postalCode: "44600",
              addressCountry: "NP",
            },
            telephone: "+977-1-4222222",
            priceRange: "Rs",
          },
        ]}
      />
      <Header />
      <main className="flex-1">
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#071629]/90 to-[#071629] z-0" />
          <div className="relative z-10 container py-12 sm:py-16 md:py-20">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold uppercase tracking-wider mb-4">
                <span className="relative -top-px w-2 h-2 rounded-full bg-orange-500" />
                Tamrakar Complex · New Road, Kathmandu
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight mb-4 leading-tight">
                {filters.category === "All"
                  ? "Your next upgrade starts here."
                  : meta?.title.split("|")[0].trim() || `Explore ${filters.category}`}
              </h1>
              <p className="text-lg sm:text-xl text-gray-300 max-w-2xl mx-auto mb-8 leading-relaxed">
                {meta?.description || `Shop ${filters.category.toLowerCase()} at the best prices in Nepal. Genuine products, official warranty, EMI available, free delivery.`}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  asChild
                  className="hero-gradient px-8 py-3 text-lg font-semibold shadow-lg hover:shadow-orange-500/30 transition-all"
                  size="lg"
                >
                  <Link to="/stores">
                    <ArrowRight className="w-5 h-5" /> Find a Store
                  </Link>
                </Button>
                <Button
                  asChild
                  className="border border-white/20 bg-white/10 hover:bg-white/20 text-white text-lg font-semibold px-8 py-3 transition-all"
                  size="lg"
                >
                  <Link to="/buy">
                    <ShoppingBag className="w-5 h-5" /> Browse All Products
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="container pt-8 sm:pt-10">
          <FestivalOfferSection
            placement="category_top"
            variant="compact"
            limit={1}
          />
        </div>

        <div className="container py-8 sm:py-12">
          <div className="market-catalog-layout">
            <aside
              className="market-catalog-sidebar hidden lg:block"
              aria-label="Product filters"
            >
              {filterControls}
            </aside>
            <div className="market-catalog-main">
              <div className="flex flex-col gap-3 mb-6 sm:mb-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="market-catalog-categories flex gap-2 overflow-x-auto pb-2 sm:pb-4 scrollbar-hide">
                  {categories.map((cat) => (
                    <button
                      key={cat.key}
                      aria-pressed={filters.category === cat.key}
                      onClick={() => update({ category: cat.key, brand: null })}
                      className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        filters.category === cat.key
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-secondary border border-border/60 hover:bg-secondary/80 text-muted-foreground"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
                    <SheetTrigger asChild>
                      <Button variant="outline" className="lg:hidden">
                        <Filter size={16} /> Filters
                        {activeFilters.length ? ` (${activeFilters.length})` : ""}
                      </Button>
                    </SheetTrigger>
                    <SheetContent
                      side="left"
                      className="w-[min(90vw,24rem)] overflow-y-auto"
                    >
                      <SheetHeader>
                        <SheetTitle>Filter products</SheetTitle>
                        <SheetDescription>
                          Choose a brand, price range, and availability.
                        </SheetDescription>
                      </SheetHeader>
                      <div className="mt-6">{filterControls}</div>
                      <Button
                        className="w-full mt-6"
                        onClick={() => setFilterOpen(false)}
                      >
                        Show results
                      </Button>
                    </SheetContent>
                  </Sheet>
                  <form
                    className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none"
                    role="search"
                    onSubmit={(event) => {
                      event.preventDefault();
                      update({ q: query.trim() || null });
                    }}
                  >
                    <Input
                      type="search"
                      aria-label="Search the product catalog"
                      placeholder="Search products…"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      className="h-9 w-full min-w-0 sm:w-40 lg:w-56"
                    />
                    <Button type="submit" variant="outline" size="sm">
                      Search catalog
                    </Button>
                  </form>
                  <div className="flex flex-wrap gap-2 items-center">
                    <label htmlFor="catalog-sort" className="sr-only">
                      Sort products
                    </label>
                    <select
                      id="catalog-sort"
                      value={`${filters.sort}:${filters.order}`}
                      onChange={(event) => {
                        const [sort, order] = event.target.value.split(":");
                        update({ sort, order });
                      }}
                      className="bg-background border border-border/60 rounded-lg px-3 py-2 text-sm focus:ring-primary focus:border-primary"
                    >
                      <option value="price_value:desc">Price: high to low (Flagships first)</option>
                      <option value="price_value:asc">Price: low to high</option>
                      <option value="created_at:desc">Newest first</option>
                      <option value="name:asc">Name: A–Z</option>
                    </select>
                  </div>
                </div>
              </div>

              {activeFilters.length > 0 && (
                <div className="market-filter-chips mb-6">
                  {activeFilters.map((chip) => (
                    <button
                      key={chip.label}
                      onClick={() => update(chip.change)}
                      aria-label={`Remove filter: ${chip.label}`}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary border border-border/60 text-sm font-medium hover:bg-secondary/80 transition-colors"
                    >
                      {chip.label}
                      <X size={13} aria-hidden />
                    </button>
                  ))}
                  <button
                    onClick={clear}
                    className="ml-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Clear all
                  </button>
                </div>
              )}

              {isReference && (
                <div className="market-inline-notice mb-6" role="status">
                  The live catalog is temporarily unavailable. These reference
                  listings cannot be ordered.{" "}
                  <button
                    className="font-bold underline"
                    onClick={() => refetch()}
                  >
                    Try again
                  </button>{" "}
                  or{" "}
                  <Link className="font-bold underline" to="/stores">
                    contact a store
                  </Link>
                  .
                </div>
              )}

              {isLoading ? (
                <div className="market-catalog-grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4" aria-label="Loading products">
                  {Array.from({ length: 24 }, (_, i) => (
                    <Skeleton key={i} className="h-80 rounded-2xl" />
                  ))}
                </div>
              ) : data?.items.length ? (
                <div className="market-catalog-grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                  {data.items.map((product) => (
                    <ProductCard product={product} key={product.id} />
                  ))}
                </div>
              ) : (
                <PageState
                  title="No matching products"
                  description="Try a different search, remove a filter, or ask a local store about the device you need."
                >
                  <Button onClick={clear}>Clear filters</Button>
                  <Button asChild variant="outline">
                    <Link to="/stores">Find a store</Link>
                  </Button>
                </PageState>
              )}
              {totalPages > 1 && (
                <nav aria-label="Product pages" className="market-pagination mt-12 flex items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    disabled={filters.page <= 1}
                    onClick={() =>
                      update({ page: String(filters.page - 1) }, false)
                    }
                    className="px-6 py-3"
                  >
                    <ChevronRight className="w-4 h-4 rotate-180" /> Previous
                  </Button>
                  <span className="px-4 py-3 text-sm font-medium text-muted-foreground">
                    Page {filters.page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={filters.page >= totalPages}
                    onClick={() =>
                      update({ page: String(filters.page + 1) }, false)
                    }
                    className="px-6 py-3"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </Button>
                </nav>
              )}
            </div>
          </div>
          <PageSupport />
        </div>
        {comparing.length > 0 && (
          <aside
            className="market-compare-tray fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-background/95 backdrop-blur-md"
            aria-label="Selected comparison products"
          >
            <div className="container px-6 py-4">
              <p className="text-sm font-medium">
                <strong>{comparing.length} of 4</strong> devices selected
              </p>
              <Link to="/compare" className="ml-4 inline-flex items-center gap-1.5 text-primary hover:underline font-medium">
                <GitCompareArrows size={17} aria-hidden /> Compare devices{" "}
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        )}
        <Footer />
      </main>
    </div>
  );
}
