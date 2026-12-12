import { marketplacePage, marketplacePriceRange } from "@/lib/marketplaceFilters";
import { isDemoStore } from "@/lib/storeAuthenticity";
import { FestivalOfferSection } from "@/components/festival/FestivalOfferSection";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { MarketplaceStorefronts } from "@/components/marketplace/MarketplaceStorefronts";
import { useMarketplaceSettings } from "@/hooks/useMarketplaceSettings";
import { DEFAULT_MARKETPLACE_SETTINGS } from "@/lib/marketplaceSettings";
import { resolveStorePackageContext } from "@/lib/storePackageRuntime";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  useSearchParams,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import {
  CheckCircle2,
  MapPin,
  Search,
  Filter,
  X,
  Edit,
  Trash2,
  Store,
  ArrowRight,
  Tag,
  Clock,
  Phone,
  Lock,
  Eye,
  Images,
  Sparkles,
  SlidersHorizontal,
  ShoppingCart,
  Zap,
  MessageCircle,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";
import { isAdminRole } from "@/lib/roles";

import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { SafeImage } from "@/components/common/SafeImage";
import type { SellListingRow } from "@/types/app";
import { decodeListingDescription, formatCondition } from "@/lib/listingMeta";
import { getPublicStorePath } from "@/lib/storeRoutes";
import {
  canShowPhoneNumber,
  getPackageBadgeLabel,
  getPackageBadgeClassName,
} from "@/lib/storePackages";
import { useCart } from "@/contexts/CartContext";
import { buildWhatsAppPurchaseUrl } from "@/lib/marketplaceContact";
import { absoluteUrl } from "@/lib/seo";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

import { useMarketplaceListings } from "@/hooks/useMarketplaceListings";

export default function MarketplaceBrowse() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: marketplaceSettings = DEFAULT_MARKETPLACE_SETTINGS } = useMarketplaceSettings();
  const categoryParam = searchParams.get("category");
  const conditionParam = searchParams.get("condition");
  const [minPriceParam, maxPriceParam] = marketplacePriceRange(searchParams.get("minPrice"), searchParams.get("maxPrice"));
  const searchParam = searchParams.get("q") || searchParams.get("search") || "";

  const storeIdParam = searchParams.get("store") || searchParams.get("storeId");

  const [activeCategory, setActiveCategory] = useState<string>(
    (categoryParam || "all").toLowerCase(),
  );
  const [activeCondition, setActiveCondition] = useState<string>(
    (conditionParam || "all").toLowerCase(),
  );
  const [priceRange, setPriceRange] = useState<[number, number]>([
    minPriceParam ?? 0,
    maxPriceParam ?? 1000000,
  ]);
  const [search, setSearch] = useState(searchParam);
  const debouncedSearch = useDebounce(search, 400);

  const [selectedBrands, setSelectedBrands] = useState<string[]>(
    searchParams.get("brands")?.split(",").filter(Boolean) || [],
  );
  const [selectedConditions, setSelectedConditions] = useState<string[]>(
    searchParams.get("conditions")?.split(",").filter(Boolean) || [],
  );
  const [sortBy, setSortBy] = useState<string>(
    searchParams.get("sort") || "newest",
  );
  const [page, setPage] = useState(marketplacePage(searchParams.get("page")));
  const ITEMS_PER_PAGE = 12;

  const categories = [
    { key: "all", label: "All Categories" },
    { key: "mobile", label: "Mobiles" },
    { key: "laptop", label: "Laptops" },
    { key: "tablet", label: "Tablets" },
    { key: "used", label: "Used Phones" },
    { key: "repair", label: "Repair Services" },
    { key: "accessories", label: "Accessories" },
    { key: "smartwatch", label: "Smartwatches" },
    { key: "audio", label: "Earbuds & Audio" },
    { key: "drone", label: "Drones" },
    { key: "camera", label: "Cameras" },
    { key: "gaming", label: "Gaming & Consoles" },
    { key: "monitor", label: "Monitors" },
    { key: "desktop", label: "Desktops" },
    { key: "tv", label: "TV & Appliances" },
  ];

  const [storeFilterId, setStoreFilterId] = useState<string | null>(
    storeIdParam || null,
  );
  const [resolvedStoreId, setResolvedStoreId] = useState<string | null>(null);
  const [storeFilterName, setStoreFilterName] = useState<string | null>(null);

  const { user, role } = useAuth();
  const isAdmin = isAdminRole(role);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { addToCart } = useCart();

  const updateSearchParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    if ("q" in updates) params.delete("search");
    if ("store" in updates) params.delete("storeId");
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) params.delete(key);
      else params.set(key, value);
    });
    setSearchParams(params);
  };
  type ListingWithShop = SellListingRow & {
    source_type?: "store_product" | "user_listing";
    owner_user_id?: string | null;
    created_by?: string | null;
    catalog_product_id?: string | null;
    stock?: number | null;
    shop_name?: string;
    store_package_slug?: string | null;
    store_is_featured?: boolean | null;
    store?: {
      id: string;
      name: string;
      slug?: string | null;
      seo_slug?: string | null;
      location: string;
      logo_url: string | null;
      is_verified: boolean | null;
      is_featured?: boolean | null;
      package_slug?: string | null;
      subscription_status: string | null;
    } | null;
  };

  const { data: listingsData, loading: isListingsLoading, error: listingsError, refetch: retryListings } =
    useMarketplaceListings({
      category: activeCategory !== "all" ? activeCategory : undefined,
      condition: activeCondition !== "all" ? activeCondition : undefined,
      min_price: priceRange[0],
      max_price: priceRange[1],
      search: debouncedSearch,
      store_id: storeFilterId ? resolvedStoreId || "00000000-0000-0000-0000-000000000000" : undefined,
      brands: selectedBrands.length > 0 ? selectedBrands : undefined,
      conditions:
        selectedConditions.length > 0 ? selectedConditions : undefined,
      limit: ITEMS_PER_PAGE,
      offset: (page - 1) * ITEMS_PER_PAGE,
      sort_by: sortBy,
    });

  const listings: ListingWithShop[] = (listingsData?.listings || []).map(
    (l) =>
      ({
        ...l,
        title: l.title || "Untitled",
        price: l.price || 0,
        condition: l.condition || "used",
        images: l.images || [],
        user_id: l.user_id || l.owner_user_id || "",
        created_at: l.created_at || new Date().toISOString(),
        status: l.status || "active",
        brand: l.brand || null,
        model: l.model || null,
        category: l.category || null,
        description: l.description || null,
        location: l.location || null,
        verified: l.verified || false,
        featured: l.featured || false,
        updated_at: l.updated_at || new Date().toISOString(),
      }) as unknown as ListingWithShop,
  ) as ListingWithShop[];
  const totalPages = Math.ceil((listingsData?.total || 0) / ITEMS_PER_PAGE);
  const paginatedListings = listings;
  const visibleStoreIds = [...new Set(listings.map(listing => listing.store_id).filter((id): id is string => !!id))].sort();
  const { data: contactStores = [] } = useQuery({
    queryKey: ["marketplace-store-contacts", visibleStoreIds],
    enabled: visibleStoreIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("stores")
        .select("id,name,slug,seo_slug,phone,whatsapp,package_slug,subscription_status,subscription_end_date,package:store_packages(slug,is_active)")
        .in("id", visibleStoreIds).eq("status", "active").eq("public_status", "published");
      if (error) throw error;
      return (data ?? []).filter(store => !isDemoStore(store)).map(store => ({
        ...store, package_slug: resolveStorePackageContext(store).effectivePackageSlug,
      }));
    },
    retry: false,
    staleTime: 60_000,
  });
  const storeContacts = new Map(contactStores.map(store => [store.id, store]));

  const handleDelete = async (listing: ListingWithShop) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;

    const table =
      listing.source_type === "store_product"
        ? "store_products"
        : "sell_listings";

    const { data: deleted, error } = await (supabase as any)
      .from(table)
      .delete()
      .eq("id", listing.id)
      .select("id")
      .maybeSingle();

    if (error || deleted?.id !== listing.id) {
      toast.error("Listing was not deleted. Refresh and check your access before retrying.");
    } else {
      toast.success("Listing deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["sell_listings"] });
      queryClient.invalidateQueries({ queryKey: ["store_products"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-listings"] });
      queryClient.invalidateQueries({ queryKey: ["sell_listing", listing.id] });
    }
  };

  const brands = [
    "Acer",
    "Apple",
    "Asus",
    "Dell",
    "Google",
    "Honor",
    "HP",
    "Huawei",
    "Lenovo",
    "Motorola",
    "MSI",
    "Nokia",
    "Nothing",
    "OnePlus",
    "Oppo",
    "Realme",
    "Samsung",
    "Sony",
    "Vivo",
    "Xiaomi",
  ];
  const conditions = [
    { id: "new", label: "Brand New" },
    { id: "like_new", label: "Like New" },
    { id: "refurbished", label: "Refurbished" },
    { id: "used", label: "Used / Good" },
    { id: "fair", label: "Fair" },
  ];

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const cat = (params.get("category") || "all").toLowerCase();
    setActiveCategory(cat);

    const cond = (params.get("condition") || "all").toLowerCase();
    setActiveCondition(cond);

    const store = params.get("store") || params.get("storeId");
    setStoreFilterId(store ? String(store) : null);
    if (!store) {
      setResolvedStoreId(null);
      setStoreFilterName(null);
    }
    const p = marketplacePage(params.get("page"));
    setPage(p);

    const s = params.get("q") || params.get("search") || "";
    setSearch(s);

    const sort = params.get("sort") || "newest";
    setSortBy(sort);

    const brands = params.get("brands")?.split(",").filter(Boolean) || [];
    setSelectedBrands(brands);

    const conditions =
      params.get("conditions")?.split(",").filter(Boolean) || [];
    setSelectedConditions(conditions);
  }, [location.search]);

  useEffect(() => {
    if (!storeFilterId) {
      setStoreFilterName(null);
      setResolvedStoreId(null);
      return;
    }

    let cancelled = false;
    setResolvedStoreId(null);
    setStoreFilterName(null);
    void (async () => {
      try {
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            storeFilterId,
          );
        const safeIdentifier = storeFilterId.replace(/[^a-zA-Z0-9_-]/g, "");
        const query = supabase.from("stores").select("id,name,slug,seo_slug").eq("status", "active").eq("public_status", "published");
        const { data } = await (
          isUuid
            ? query.or(
                `id.eq.${safeIdentifier},slug.eq.${safeIdentifier},seo_slug.eq.${safeIdentifier}`,
              )
            : query.or(`slug.eq.${safeIdentifier},seo_slug.eq.${safeIdentifier}`)
        ).maybeSingle();

        if (cancelled) return;
        setStoreFilterName(data && !isDemoStore(data) ? data.name : "Store unavailable");
        setResolvedStoreId(data && !isDemoStore(data) ? data.id : null);
      } catch {
        if (cancelled) return;
        setStoreFilterName("Store unavailable");
        setResolvedStoreId(null);
      }
    })();
    return () => { cancelled = true; };
  }, [storeFilterId]);

  useEffect(() => {
    setPriceRange([minPriceParam ?? 0, maxPriceParam ?? 1000000]);
  }, [minPriceParam, maxPriceParam]);
  const toggleBrand = (brand: string) => {
    const next = selectedBrands.includes(brand)
      ? selectedBrands.filter((b) => b !== brand)
      : [...selectedBrands, brand];
    setSelectedBrands(next);
    updateSearchParams({
      brands: next.length > 0 ? next.join(",") : null,
      page: "1",
    });
  };

  const toggleCondition = (condition: string) => {
    const next = selectedConditions.includes(condition)
      ? selectedConditions.filter((c) => c !== condition)
      : [...selectedConditions, condition];
    setSelectedConditions(next);
    updateSearchParams({
      conditions: next.length > 0 ? next.join(",") : null,
      page: "1",
    });
  };

  const clearFilters = () => {
    setSelectedBrands([]); setSelectedConditions([]); setPriceRange([0, 1000000]);
    setSearch(""); setActiveCategory("all"); setActiveCondition("all"); setPage(1);
    setStoreFilterId(null); setResolvedStoreId(null); setSearchParams({});
  };

  const renderFilters = () => (
    <div className="space-y-8">
      <div>
        <h3 className="font-semibold mb-4 flex items-center text-base">
          <Tag className="w-4 h-4 mr-2 text-primary" /> Brands
        </h3>
        <div className="grid grid-cols-1 gap-3 max-h-60 overflow-y-auto pr-2 scrollbar-thin">
          {brands.map((brand) => (
            <div key={brand} className="flex items-center space-x-3">
              <Checkbox
                id={`brand-${brand}`}
                checked={selectedBrands.includes(brand)}
                onCheckedChange={() => toggleBrand(brand)}
                className="rounded-[4px]"
              />
              <label
                htmlFor={`brand-${brand}`}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                {brand}
              </label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-4 flex items-center text-base">
          <CheckCircle2 className="w-4 h-4 mr-2 text-primary" /> Condition
        </h3>
        <div className="space-y-3">
          {conditions.map((condition) => (
            <div key={condition.id} className="flex items-center space-x-3">
              <Checkbox
                id={`condition-${condition.id}`}
                checked={selectedConditions.includes(condition.id)}
                onCheckedChange={() => toggleCondition(condition.id)}
                className="rounded-[4px]"
              />
              <label
                htmlFor={`condition-${condition.id}`}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                {condition.label}
              </label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-4 text-base">Price Range</h3>
        <div className="px-2">
          <Slider
            defaultValue={[0, 1000000]}
            max={1000000}
            step={5000}
            value={priceRange}
            onValueChange={(value) => setPriceRange(value as [number, number])}
            onValueCommit={(value) => updateSearchParams({ minPrice: String(value[0]), maxPrice: String(value[1]), page: "1" })}
            className="mb-5"
          />
          <div className="flex items-center justify-between text-sm font-medium">
            <div className="bg-secondary px-3 py-1.5 rounded-md">
              Rs. {priceRange[0].toLocaleString()}
            </div>
            <div className="text-muted-foreground">-</div>
            <div className="bg-secondary px-3 py-1.5 rounded-md">
              Rs. {priceRange[1].toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      <Button
        variant="outline"
        className="w-full border-dashed"
        onClick={clearFilters}
      >
        Clear Filters
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-muted dark:bg-slate-950">
      <SEO
        title="Marketplace - Buy & Sell Electronics in Nepal"
        description="Buy, sell, and explore electronics from local stores and community sellers in Nepal. Discover used phones and Gold and Diamond stores."
        url="/marketplace"
        keywords={[
          "marketplace Nepal",
          "mobile marketplace",
          "laptop marketplace",
          "used phones Nepal",
          "sell tech",
          "buy gadgets",
        ]}
      />
      <Header />
      <main className="flex-1 min-w-0">
        {/* Hero Section */}
        <PageIntro
          title={marketplaceSettings.bannerEnabled ? marketplaceSettings.bannerTitle : "Explore the marketplace"}
          eyebrow={marketplaceSettings.bannerEnabled ? marketplaceSettings.bannerEyebrow : "BUY & SELL MARKETPLACE"}
          description={marketplaceSettings.bannerEnabled ? marketplaceSettings.bannerDescription : "Browse store and community listings."}
          breadcrumbs={[{ label: "Marketplace" }]}
          image={marketplaceSettings.bannerEnabled ? marketplaceSettings.bannerImageUrl || undefined : undefined}
        >
          {marketplaceSettings.bannerEnabled && <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/marketplace?category=used" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-950">Explore used phones <ArrowRight size={16} /></Link>
            <Link to="/stores" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/40 px-4 py-2 text-sm font-semibold text-white">Find a local store <Store size={16} /></Link>
          </div>}
          <div className="mt-6">
            <div className="max-w-3xl mx-auto">
              <div className="flex flex-col sm:flex-row items-center gap-3 bg-card/10 backdrop-blur border border-white/20 p-2 rounded-2xl shadow-xl">
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/40" />
                  <Input
                    aria-label="Search marketplace listings"
                    placeholder="Search iPhones, MacBooks, Samsung..."
                    className="pl-12 h-14 border-0 focus-visible:ring-0 text-base bg-transparent text-white placeholder:text-white/40"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      updateSearchParams({
                        q: e.target.value || null,
                        page: "1",
                      });
                    }}
                  />
                  {search && (
                    <button
                      onClick={() => {
                        setSearch("");
                        updateSearchParams({ q: null, page: "1" });
                      }}
                      aria-label="Clear marketplace search"
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  )}
                </div>
                <div className="flex gap-2 w-full sm:w-auto px-2 pb-2 sm:p-0">
                  <Button
                    onClick={() => {
                      if (!user)
                        navigate("/auth", {
                          state: { from: "/marketplace/sell" },
                        });
                      else navigate("/marketplace/sell");
                    }}
                    size="lg"
                    className="w-full sm:w-auto h-14 px-8 rounded-xl hero-gradient shadow-glow font-bold"
                  >
                    Sell an Item
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </PageIntro>

        <div className="container py-8 flex-1 space-y-10">
          <FestivalOfferSection placement="marketplace_top" variant="mid" />
          {storeFilterId ? (
            <div className="flex flex-col gap-3 rounded-2xl border bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <span className="font-semibold">Filtered by store:</span>{" "}
                <span className="text-muted-foreground">
                  {storeFilterName ?? storeFilterId}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  updateSearchParams({ store: null, storeId: null, page: "1" });
                }}
              >
                Clear Store Filter
              </Button>
            </div>
          ) : null}

          {!storeFilterId && !searchParam && activeCategory === "all" && page === 1 && (
            <MarketplaceStorefronts
              diamondEnabled={marketplaceSettings.diamondEnabled}
              goldEnabled={marketplaceSettings.goldEnabled}
              usedPhonesEnabled={marketplaceSettings.usedPhonesEnabled}
              rotationSeconds={marketplaceSettings.rotationSeconds}
            />
          )}

          {/* Main Marketplace Area */}
          <section>
            <div className="flex items-center justify-between mb-8">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-[10px] font-bold uppercase tracking-[.18em] text-primary">
                  <Sparkles className="h-3 w-3" /> Live marketplace
                </div>
                <h2 className="font-display text-3xl font-black tracking-tight md:text-4xl">
                  Find the right device
                </h2>
                <p className="text-muted-foreground mt-2">
                  Browse {listingsData?.total || 0} active listings from across
                  Nepal.
                </p>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-10">
              {/* Mobile Filters */}
              <div className="lg:hidden">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full h-12 flex items-center justify-center gap-2 bg-card"
                    >
                      <Filter className="h-4 w-4" />
                      Show Filters
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-full sm:w-[340px]">
                    <SheetHeader className="mb-6">
                      <SheetTitle>Filter Listings</SheetTitle>
                    </SheetHeader>
                    {renderFilters()}
                  </SheetContent>
                </Sheet>
              </div>

              {/* Desktop Filters */}
              <aside className="hidden lg:block w-72 shrink-0">
                <div className="sticky top-24 bg-card/90 dark:bg-slate-900/90 border rounded-[2rem] p-6 shadow-[0_24px_60px_-35px_rgba(15,23,42,.5)] backdrop-blur-xl">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold">Filters</h2>
                    <SlidersHorizontal className="h-5 w-5 text-primary" />
                  </div>
                  {renderFilters()}
                </div>
              </aside>

              {/* Products Grid */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row items-center justify-between bg-card/90 dark:bg-slate-900/90 border p-3 rounded-2xl mb-6 shadow-sm backdrop-blur-xl">
                  <p className="text-sm font-medium text-muted-foreground px-2">
                    Showing{" "}
                    <span className="text-foreground">{listings.length}</span>{" "}
                    results
                  </p>
                  <Select
                    value={sortBy}
                    onValueChange={(val) => {
                      setSortBy(val);
                      updateSearchParams({ sort: val, page: "1" });
                    }}
                  >
                    <SelectTrigger
                      aria-label="Sort marketplace listings"
                      className="w-full sm:w-[200px] border-0 bg-secondary/50 focus:ring-0 mt-3 sm:mt-0"
                    >
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="price_asc">
                        Price: Low to High
                      </SelectItem>
                      <SelectItem value="price_desc">
                        Price: High to Low
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {listingsError ? <div role="alert" className="rounded-lg border bg-card p-8 text-center"><h2 className="font-semibold">Marketplace could not load</h2><p className="my-3 text-sm text-muted-foreground">Please retry to see current listings.</p><Button onClick={() => retryListings()}>Retry listings</Button></div> : isListingsLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {[...Array(6)].map((_, i) => (
                      <div
                        key={i}
                        className="h-[400px] rounded-2xl border bg-muted/20 animate-pulse"
                      />
                    ))}
                  </div>
                ) : listings?.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {paginatedListings.map((listing, index) => {
                      const { meta } = decodeListingDescription(
                        listing.description,
                      );
                      const conditionLabel = formatCondition(listing.condition);
                      const showBrand = listing.brand
                        ? String(listing.brand)
                        : "";
                      const showModel = listing.model
                        ? String(listing.model)
                        : "";
                      const showDevice = [showBrand, showModel]
                        .filter(Boolean)
                        .join(" ");

                      // Format date nicely
                      const date = new Date(listing.created_at);
                      const isToday =
                        new Date().toDateString() === date.toDateString();
                      const postedOn = isToday
                        ? "Today"
                        : date.toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          });

                      const isHiddenLocation = Boolean(
                        meta?.hide_precise_location,
                      );
                      const locationLabel = listing.location || "Nepal";
                      const shownLocation = isHiddenLocation
                        ? locationLabel.split(",")[0]?.trim() || locationLabel
                        : locationLabel;
                      const store = (listing as ListingWithShop).store;
                      const imageCount = Array.isArray(listing.images)
                        ? listing.images.filter(Boolean).length
                        : 0;
                      const isCatalogProduct =
                        listing.source_type === "store_product";
                      const canCheckout =
                        isCatalogProduct &&
                        Boolean(listing.store_id) &&
                        Number(listing.stock ?? 0) > 0;
                      const checkoutProduct = {
                        id: listing.id,
                        store_product_id: listing.id,
                        source_type: "store_product" as const,
                        name: listing.title,
                        slug: `marketplace-${listing.id}`,
                        brand: listing.brand,
                        price: `NPR ${Number(listing.price).toLocaleString()}`,
                        price_value: Number(listing.price),
                        store_id: listing.store_id,
                        image: listing.images?.[0] ?? null,
                        images: listing.images,
                        rating: null,
                        category: listing.category || "marketplace",
                        description: listing.description,
                        in_stock: true,
                        stock_quantity: listing.stock,
                      };

                      const conditionColor =
                        listing.condition === "new"
                          ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                          : listing.condition === "like_new"
                            ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                            : listing.condition === "used"
                              ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                              : "bg-red-500/20 text-red-400 border-red-500/30";

                      const contactStore = listing.store_id ? storeContacts.get(listing.store_id) : undefined;
                      const storePkg =
                        contactStore?.package_slug ??
                        store?.package_slug ??
                        listing.store_package_slug ??
                        "free";
                      const storeIsFeatured =
                        store?.is_featured ??
                        listing.store_is_featured ??
                        false;
                      const badgeLabel = getPackageBadgeLabel(
                        storePkg,
                        storeIsFeatured,
                      );
                      const badgeCn = getPackageBadgeClassName(
                        storePkg,
                        storeIsFeatured,
                      );
                      const contact = canShowPhoneNumber(storePkg, {
                        isActive: true,
                        isFeatured: storeIsFeatured,
                        featuredContactVisible: storeIsFeatured,
                        isLoggedIn: !!user,
                      });
                      const whatsappUrl =
                        contact.showWhatsApp && contactStore
                          ? buildWhatsAppPurchaseUrl(
                              contactStore.whatsapp || contactStore.phone,
                              {
                                id: listing.id,
                                title: listing.title,
                                price: listing.price,
                                condition: conditionLabel,
                                storeName: store?.name || listing.shop_name,
                              },
                              absoluteUrl(`/marketplace/listing/${listing.id}`),
                            )
                          : null;
                      const openWhatsApp = () => {
                        if (!whatsappUrl) return;
                        if (user && listing.store_id) {
                          void (supabase as any).rpc(
                            "record_marketplace_whatsapp_intent",
                            {
                              p_store_id: listing.store_id,
                              p_item_id: listing.id,
                              p_item_title: listing.title,
                              p_item_price: listing.price,
                              p_source_page: "/marketplace",
                            },
                          );
                        }
                        window.open(
                          whatsappUrl,
                          "_blank",
                          "noopener,noreferrer",
                        );
                      };

                      return (
                        <article
                          key={listing.id}
                          role="link"
                          tabIndex={0}
                          aria-label={`View ${listing.title}`}
                          onClick={() =>
                            navigate(`/marketplace/listing/${listing.id}`)
                          }
                          onKeyDown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              navigate(`/marketplace/listing/${listing.id}`);
                            }
                          }}
                          className="group block animate-fade-up will-change-transform outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 rounded-[2rem]"
                          style={{
                            animationDelay: `${Math.min(index, 8) * 75}ms`,
                          }}
                        >
                          <Card className="h-full overflow-hidden bg-card border-border/60 hover:border-primary/40 hover:shadow-[0_28px_70px_-30px_rgba(15,23,42,.4)] transition-all duration-500 rounded-[2rem] flex flex-col group-hover:-translate-y-1.5">
                            <div className="relative aspect-square bg-[radial-gradient(circle_at_center,hsl(var(--background)),hsl(var(--muted)))] overflow-hidden">
                              <SafeImage
                                src={
                                  listing.images && listing.images.length > 0
                                    ? listing.images[0]
                                    : null
                                }
                                alt={listing.title}
                                aspect="square"
                                width={480}
                                height={480}
                                className={`w-full h-full transition-transform duration-500 group-hover:scale-[1.035] ${isCatalogProduct ? "object-contain p-5 sm:p-7" : "object-cover"}`}
                              />
                              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/20 via-transparent to-white/5" />

                              {/* Condition badge */}
                              <div className="absolute top-3 left-3">
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border backdrop-blur-sm ${conditionColor}`}
                                >
                                  {conditionLabel}
                                </span>
                              </div>

                              <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                                {imageCount > 1 ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/65 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-xl">
                                    <Images className="h-3 w-3" />
                                    {imageCount}
                                  </span>
                                ) : (
                                  <span />
                                )}
                                <span className="translate-y-2 rounded-full bg-white px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-950 opacity-0 shadow-xl transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                                  <Eye className="mr-1 inline h-3 w-3" />
                                  View product
                                </span>
                              </div>

                              {/* Admin/Owner Actions */}
                              {(isAdmin ||
                                user?.id ===
                                  (listing.user_id ||
                                    listing.owner_user_id)) && (
                                <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    size="icon"
                                    variant="secondary"
                                    asChild
                                    className="h-8 w-8 rounded-full shadow-sm bg-black/60 backdrop-blur hover:bg-black/80 text-white"
                                  >
                                    <Link
                                      to={
                                        listing.source_type === "store_product"
                                          ? "/storeadmin/products"
                                          : `/marketplace/edit/${listing.id}`
                                      }
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Link>
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="destructive"
                                    className="h-8 w-8 rounded-full shadow-sm"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleDelete(listing);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              )}
                            </div>

                            <CardContent className="p-5 flex-1 flex flex-col gap-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-display text-2xl font-black text-foreground tracking-tight">
                                  <span className="mr-1 text-xs font-bold text-muted-foreground">
                                    NPR
                                  </span>
                                  {listing.price.toLocaleString()}
                                </span>
                                {badgeLabel && (
                                  <span
                                    className={`text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wide shrink-0 ${badgeCn}`}
                                  >
                                    {badgeLabel}
                                  </span>
                                )}
                              </div>

                              <h3 className="font-bold text-base text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                                {listing.title}
                              </h3>

                              <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground pt-1">
                                {showDevice && (
                                  <span className="bg-secondary px-2 py-0.5 rounded font-medium truncate">
                                    {showDevice}
                                  </span>
                                )}
                                <span className="flex items-center gap-1 shrink-0 ml-auto">
                                  <MapPin className="h-3 w-3" />
                                  {shownLocation}
                                </span>
                              </div>
                            </CardContent>

                            <CardFooter className="px-5 py-4 border-t flex flex-col gap-3 bg-muted/20">
                              {canCheckout && (
                                <div
                                  className="grid w-full grid-cols-2 gap-2"
                                  onClick={(event) => event.stopPropagation()}
                                >
                                  <Button
                                    variant="outline"
                                    className="h-10 rounded-xl text-xs font-bold"
                                    onClick={() => addToCart(checkoutProduct)}
                                  >
                                    <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                                    Add to cart
                                  </Button>
                                  <Button
                                    className="h-10 rounded-xl text-xs font-bold"
                                    onClick={() => {
                                      addToCart(checkoutProduct);
                                      navigate("/checkout");
                                    }}
                                  >
                                    <Zap className="mr-1.5 h-3.5 w-3.5" />
                                    Buy now
                                  </Button>
                                </div>
                              )}
                              {whatsappUrl ? (
                                <Button
                                  className="h-10 w-full rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openWhatsApp();
                                  }}
                                >
                                  <MessageCircle className="mr-1.5 h-4 w-4" />
                                  WhatsApp to buy
                                </Button>
                              ) : null}
                              <div className="flex items-center justify-between w-full">
                                <div className="flex items-center gap-2 overflow-hidden">
                                  {store ? (
                                    <>
                                      <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                        <Store className="h-3 w-3 text-primary" />
                                      </div>
                                      <span className="text-xs font-semibold text-foreground truncate">
                                        {store.name}
                                      </span>
                                      {store.is_verified && (
                                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                                      )}
                                    </>
                                  ) : listing.shop_name ? (
                                    <>
                                      <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center shrink-0">
                                        <Store className="h-3 w-3 text-muted-foreground" />
                                      </div>
                                      <span className="text-xs font-medium text-foreground truncate">
                                        {listing.shop_name}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">
                                      Private Seller
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center text-xs text-muted-foreground shrink-0 ml-2">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {postedOn}
                                </div>
                              </div>
                              {/* Contact button — visibility controlled by package tier */}
                              {store && (
                                <div
                                  className="w-full"
                                  onClick={(e) => e.preventDefault()}
                                >
                                  {contact.showPhone ? (
                                    <a
                                      href={`/stores/${store.seo_slug || store.slug || store.id}`}
                                      className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Phone className="h-3 w-3" />
                                      {contact.buttonText}
                                    </a>
                                  ) : (
                                    <Link
                                      to="/auth"
                                      className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground text-xs font-medium transition-colors border border-dashed"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Lock className="h-3 w-3" />
                                      {contact.buttonText}
                                    </Link>
                                  )}
                                </div>
                              )}
                            </CardFooter>
                          </Card>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-24 px-4 text-center bg-card dark:bg-slate-900 rounded-2xl border border-dashed">
                    <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
                      <Search className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">
                      No listings found
                    </h3>
                    <p className="text-muted-foreground max-w-md mb-6">
                      We couldn't find any gadgets matching your current
                      filters. Try adjusting your search criteria or browse all
                      categories.
                    </p>
                    <Button
                      onClick={clearFilters}
                    >
                      Clear All Filters
                    </Button>
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-10 flex justify-center">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            disabled={page === 1}
                            onClick={() => {
                              const newPage = Math.max(1, page - 1);
                              setPage(newPage);
                              updateSearchParams({ page: newPage.toString() });
                              window.scrollTo({ top: 400, behavior: "smooth" });
                            }}
                            className={
                              page === 1
                                ? "pointer-events-none opacity-50"
                                : "cursor-pointer"
                            }
                          />
                        </PaginationItem>

                        {[...Array(totalPages)].map((_, i) => {
                          // Logic to show limited pagination pages
                          const pageNum = i + 1;
                          if (
                            pageNum === 1 ||
                            pageNum === totalPages ||
                            (pageNum >= page - 1 && pageNum <= page + 1)
                          ) {
                            return (
                              <PaginationItem key={i}>
                                <PaginationLink
                                  isActive={page === pageNum}
                                  onClick={() => {
                                    setPage(pageNum);
                                    updateSearchParams({
                                      page: pageNum.toString(),
                                    });
                                    window.scrollTo({
                                      top: 400,
                                      behavior: "smooth",
                                    });
                                  }}
                                  className="cursor-pointer"
                                >
                                  {pageNum}
                                </PaginationLink>
                              </PaginationItem>
                            );
                          } else if (
                            pageNum === page - 2 ||
                            pageNum === page + 2
                          ) {
                            return (
                              <PaginationItem key={i}>
                                <span className="px-4 py-2 text-muted-foreground">
                                  ...
                                </span>
                              </PaginationItem>
                            );
                          }
                          return null;
                        })}

                        <PaginationItem>
                          <PaginationNext
                            disabled={page === totalPages}
                            onClick={() => {
                              const newPage = Math.min(totalPages, page + 1);
                              setPage(newPage);
                              updateSearchParams({ page: newPage.toString() });
                              window.scrollTo({ top: 400, behavior: "smooth" });
                            }}
                            className={
                              page === totalPages
                                ? "pointer-events-none opacity-50"
                                : "cursor-pointer"
                            }
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Sell CTA Banner */}
          <section className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 via-background to-blue-500/5 dark:to-blue-900/10 p-8 md:p-12 relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="max-w-2xl text-center md:text-left">
                <h2 className="text-3xl font-bold tracking-tight mb-3">
                  Looking to sell your device?
                </h2>
                <p className="text-lg text-muted-foreground">
                  List your gadget, describe its condition, and connect with
                  interested buyers across Nepal.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 shrink-0">
                <Button
                  size="lg"
                  className="h-14 px-8 rounded-xl text-base"
                  onClick={() => {
                    if (!user)
                      navigate("/auth", {
                        state: { from: "/marketplace/sell" },
                      });
                    else navigate("/marketplace/sell");
                  }}
                >
                  Post a Listing for Free
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-14 px-8 rounded-xl text-base bg-card/50 dark:bg-slate-900/50 backdrop-blur"
                  asChild
                >
                  <Link to="/stores/apply">Register as a Store</Link>
                </Button>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
