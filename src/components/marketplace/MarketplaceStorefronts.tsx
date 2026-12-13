import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Store, Sparkles, Zap, RotateCcw, ArrowRight, Smartphone, Gem, Shield, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SafeImage } from "@/components/common/SafeImage";
import { getPublicStorePath } from "@/lib/storeRoutes";
import { cn } from "@/lib/utils";

interface StorefrontStore {
  id: string;
  name: string;
  slug: string | null;
  seo_slug: string | null;
  logo_url: string | null;
  cover_url: string | null;
  location: string;
  description: string | null;
  package_slug: string;
  is_verified: boolean;
  theme_slug: string;
  used_phone_count?: number;
}

interface UsedPhoneStoreGroup {
  store: StorefrontStore;
  total: number;
  listings: Array<{
    id: string;
    title: string;
    price: number;
    images: string[];
    condition: string;
    brand: string | null;
    model: string | null;
  }>;
}

interface MarketplaceStorefrontsData {
  diamond: StorefrontStore[];
  gold: StorefrontStore[];
  used_phone_stores: UsedPhoneStoreGroup[];
  counts: {
    diamond: number;
    gold: number;
    used_phone_stores: number;
  };
}

interface MarketplaceStorefrontsProps {
  diamondEnabled: boolean;
  goldEnabled: boolean;
  usedPhonesEnabled: boolean;
  rotationSeconds: number;
}

export function MarketplaceStorefronts({
  diamondEnabled,
  goldEnabled,
  usedPhonesEnabled,
  rotationSeconds,
}: MarketplaceStorefrontsProps) {
  const [data, setData] = useState<MarketplaceStorefrontsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [seed, setSeed] = useState(() => Math.random().toString(36).slice(2));

  const fetchStorefronts = useCallback(async () => {
    try {
      setLoading(true);
      const { data: result, error: rpcError } = await supabase.rpc("get_marketplace_storefronts", {
        p_seed: seed,
        p_limit: 4,
      });

      if (rpcError) throw rpcError;
      if (result) setData(result as unknown as MarketplaceStorefrontsData);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [seed]);

  useEffect(() => {
    fetchStorefronts();
  }, [fetchStorefronts]);

  // Auto-rotation effect
  useEffect(() => {
    if (rotationSeconds <= 0) return;
    const interval = setInterval(() => {
      setSeed((prev) => Math.random().toString(36).slice(2));
    }, rotationSeconds * 1000);
    return () => clearInterval(interval);
  }, [rotationSeconds]);

  // Check if any category has data to display
  const hasDiamond = diamondEnabled && data?.diamond && data.diamond.length > 0;
  const hasGold = goldEnabled && data?.gold && data.gold.length > 0;
  const hasUsedPhones = usedPhonesEnabled && data?.used_phone_stores && data.used_phone_stores.length > 0;

  if (!hasDiamond && !hasGold && !hasUsedPhones) {
    return null;
  }

  if (loading && !data) {
    return (
      <section className="market-section" aria-label="Marketplace storefronts loading">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6" role="status" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse space-y-4">
              <div className="h-32 rounded-2xl bg-muted/50" />
              <div className="h-6 w-3/4 bg-muted/50 rounded" />
              <div className="h-4 w-1/2 bg-muted/50 rounded" />
              <div className="h-4 w-1/3 bg-muted/50 rounded mt-2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  const renderStoreCard = (store: StorefrontStore, variant: "diamond" | "gold" | "used") => {
    const variantStyles = {
      diamond: "border-amber-500/30 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent",
      gold: "border-yellow-500/30 bg-gradient-to-br from-yellow-500/5 via-transparent to-transparent",
      used: "border-blue-500/30 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent",
    };

    const variantIcons = {
      diamond: <Gem className="h-5 w-5 text-amber-400" />,
      gold: <Zap className="h-5 w-5 text-yellow-400" />,
      used: <Smartphone className="h-5 w-5 text-blue-400" />,
    };

    const variantLabels = {
      diamond: "Diamond Store",
      gold: "Gold Store",
      used: "Used Phones",
    };

    return (
      <Link
        to={getPublicStorePath({ id: store.id, slug: store.slug, seo_slug: store.seo_slug, name: store.name })}
        className={cn(
          "group block rounded-2xl border overflow-hidden transition-all duration-500 hover:-translate-y-1 hover:shadow-xl",
          variantStyles[variant],
          "dark:from-transparent dark:via-transparent dark:to-transparent"
        )}
        aria-label={`Visit ${store.name} - ${variantLabels[variant]}`}
      >
        <div className="relative aspect-video overflow-hidden">
          {store.cover_url ? (
            <SafeImage
              src={store.cover_url}
              alt=""
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              width={600}
              height={300}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-muted/50 to-muted/20 flex items-center justify-center">
              <Store className="h-12 w-12 text-muted-foreground/30" />
            </div>
          )}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur text-white text-xs font-semibold">
            {variantIcons[variant]}
            <span>{variantLabels[variant]}</span>
          </div>
          {store.is_verified && (
            <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-green-500/90 text-white text-xs font-medium">
              <Shield className="h-3 w-3" />
              Verified
            </div>
          )}
        </div>
        <div className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-muted/50">
                {store.logo_url ? (
                  <SafeImage
                    src={store.logo_url}
                    alt=""
                    className="w-full h-full object-cover"
                    width={48}
                    height={48}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Store className="h-6 w-6 text-muted-foreground/30" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-foreground truncate">{store.name}</h3>
                <p className="text-sm text-muted-foreground truncate flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {store.location}
                </p>
              </div>
            </div>
          </div>
          {store.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">{store.description}</p>
          )}
          <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-xs font-medium text-primary">
              {variant === "used" && store.used_phone_count
                ? `${store.used_phone_count} used phones`
                : "View store"}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-primary group-hover:gap-2 transition-colors">
              View Store
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    );
  };

  const renderUsedPhoneStoreGroup = (group: UsedPhoneStoreGroup) => (
    <Link
      to={getPublicStorePath({ 
        id: group.store.id, 
        slug: group.store.slug, 
        seo_slug: group.store.seo_slug, 
        name: group.store.name 
      })}
      className="group block rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent overflow-hidden transition-all duration-500 hover:-translate-y-1 hover:shadow-xl"
      aria-label={`Visit ${group.store.name} - ${group.total} used phones available`}
    >
      <div className="relative aspect-video overflow-hidden">
        {group.store.cover_url ? (
          <SafeImage
            src={group.store.cover_url}
            alt=""
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            width={600}
            height={300}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-muted/50 to-muted/20 flex items-center justify-center">
            <Smartphone className="h-12 w-12 text-muted-foreground/30" />
          </div>
        )}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur text-white text-xs font-semibold">
          <Smartphone className="h-5 w-5 text-blue-400" />
          <span>Used Phones</span>
        </div>
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-blue-500/90 text-white text-xs font-semibold">
          {group.total} listings
        </div>
        {group.listings.length > 0 && (
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 via-black/20 to-transparent">
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {group.listings.slice(0, 4).map((listing) => (
                <div key={listing.id} className="flex-shrink-0 w-24">
                  <div className="aspect-square rounded-lg overflow-hidden bg-muted/50">
                    {listing.images[0] ? (
                      <SafeImage
                        src={listing.images[0]}
                        alt={listing.title}
                        className="w-full h-full object-cover"
                        width={96}
                        height={96}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Smartphone className="h-6 w-6 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-white font-medium truncate mt-1">{listing.title}</p>
                  <p className="text-xs text-blue-200">Rs. {listing.price.toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-muted/50">
              {group.store.logo_url ? (
                <SafeImage
                  src={group.store.logo_url}
                  alt=""
                  className="w-full h-full object-cover"
                  width={48}
                  height={48}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Store className="h-6 w-6 text-muted-foreground/30" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-foreground truncate">{group.store.name}</h3>
              <p className="text-sm text-muted-foreground truncate flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {group.store.location}
              </p>
            </div>
          </div>
        </div>
        {group.store.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{group.store.description}</p>
        )}
        <div className="flex items-center justify-between pt-2 border-t">
          <span className="text-xs font-medium text-primary">
            {group.total} used phones available
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-primary group-hover:gap-2 transition-colors">
            Browse Phones
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );

  return (
    <section className="market-section" aria-label="Featured storefronts">
      <div className="market-section-heading mb-8">
        <div>
          <h2 className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            Featured Stores
          </h2>
          <p className="text-muted-foreground mt-1">
            Rotating selection of top-rated stores at Tamrakar Complex
          </p>
        </div>
        <button
          onClick={() => setSeed(Math.random().toString(36).slice(2))}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border bg-card hover:bg-muted transition-colors text-sm font-medium"
          aria-label="Refresh storefront selection"
        >
          <RotateCcw className="h-4 w-4" />
          Refresh
        </button>
      </div>
      <div className="space-y-10">
        {hasDiamond && (
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2 mb-6">
              <Gem className="h-5 w-5 text-amber-400" />
              Diamond Stores
              {data && data.counts.diamond > 0 && (
                <span className="text-sm font-normal text-muted-foreground">
                  ({data.diamond.length} of {data.counts.diamond})
                </span>
              )}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {data!.diamond.map((store) => renderStoreCard(store, "diamond"))}
            </div>
          </div>
        )}
        {hasGold && (
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2 mb-6">
              <Zap className="h-5 w-5 text-yellow-400" />
              Gold Stores
              {data && data.counts.gold > 0 && (
                <span className="text-sm font-normal text-muted-foreground">
                  ({data.gold.length} of {data.counts.gold})
                </span>
              )}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {data!.gold.map((store) => renderStoreCard(store, "gold"))}
            </div>
          </div>
        )}
        {hasUsedPhones && (
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2 mb-6">
              <Smartphone className="h-5 w-5 text-blue-400" />
              Used Phone Stores
              {data && data.counts.used_phone_stores > 0 && (
                <span className="text-sm font-normal text-muted-foreground">
                  ({data.used_phone_stores.length} of {data.counts.used_phone_stores})
                </span>
              )}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {data!.used_phone_stores.map((group) => renderUsedPhoneStoreGroup(group))}
            </div>
          </div>
        )}
      </div>
      {error && (
        <div role="alert" className="mt-6 rounded-xl border bg-card p-6">
          <h2 className="font-semibold">Store highlights are temporarily unavailable</h2>
          <p className="my-2 text-sm text-muted-foreground">
            The store highlights service is temporarily unavailable. This may be due to a temporary service issue or database migration in progress.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              onClick={fetchStorefronts}
              className="inline-flex items-center gap-2 rounded-xl border bg-card px-4 py-2 text-card-foreground hover:bg-muted transition-colors text-sm font-semibold"
            >
              Retry store highlights
            </button>
            <a
              href="/stores"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border bg-card text-card-foreground hover:bg-muted transition-colors"
            >
              <Store className="h-4 w-4" />
              Browse all stores
            </a>
          </div>
        </div>
      )}
    </section>
  );
}