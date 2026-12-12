import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  Phone,
  Store,
  BadgeCheck,
  Map,
  Lock,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { PageState } from "@/components/marketplace/PageState";
import { SEO } from "@/components/common/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useStoreDirectory } from "@/hooks/useStoreDirectory";
import { useAuth } from "@/hooks/useAuth";
import {
  buildEntitlements,
  getRawPackageEntitlements,
} from "@/lib/storeEntitlements";
import { getPublicStorePath } from "@/lib/storeRoutes";
import type { StoreDirectoryItem } from "@/services/storeDirectoryService";

function StoreCard({ store }: { store: StoreDirectoryItem }) {
  const { user } = useAuth();
  const [imageFailed, setImageFailed] = useState(false);
  const entitlements = buildEntitlements(store.package_slug);
  const raw = getRawPackageEntitlements(store.package_slug);
  const canCall =
    store.reference_only || entitlements.canShowPhonePublic ||
    (!!user && entitlements.canShowPhoneLoginRequired);
  const path = getPublicStorePath(store);
  return (
    <article className="market-store-card">
      <div className="market-store-card-head">
        <div className="market-store-avatar">
          {raw.logo && store.logo_url && !imageFailed ? (
            <img
              src={store.logo_url}
              alt=""
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            store.name
              .split(" ")
              .map((s) => s[0])
              .join("")
              .slice(0, 2)
          )}
        </div>
        <div className="min-w-0">
          <h2>
            <Link to={path}>{store.name}</Link>
          </h2>
          {store.is_verified && entitlements.canHaveVerifiedBadge && (
            <span className="inline-flex gap-1 items-center text-xs text-emerald-800 mt-1">
              <BadgeCheck size={13} />
              Verified store
            </span>
          )}
        </div>
      </div>
      <div className="market-store-card-content">
        <p className="market-store-location">
          <MapPin size={16} className="shrink-0 mt-0.5" aria-hidden />
          <span>
            {store.reference_only || entitlements.canShowFloorLocation
              ? [
                  store.floor,
                  store.block && `Block ${store.block}`,
                  store.location,
                ]
                  .filter(Boolean)
                  .join(" · ")
              : store.complex_zone === "outside"
                ? "Outside Tamrakar Complex"
                : "Tamrakar Complex, New Road"}
            {(store.reference_only || raw.shopNo) && store.shop_no && (
              <strong className="block text-foreground">
                Shop {store.shop_no}
              </strong>
            )}
          </span>
        </p>
        {store.description && (
          <p className="text-muted-foreground line-clamp-2 leading-relaxed">
            {store.description}
          </p>
        )}
        {!!store.services?.length && (
          <div className="market-store-tags">
            {store.services.slice(0, 3).map((service) => (
              <span key={service}>{service}</span>
            ))}
          </div>
        )}
        {store.directory_source_url && <a className="text-xs text-muted-foreground underline underline-offset-4" href={store.directory_source_url} target="_blank" rel="noopener noreferrer">Business website · details source</a>}
        <div className="market-store-card-actions">
          <Button asChild className="flex-1">
            <Link to={path}>
              View store <ArrowRight size={14} />
            </Link>
          </Button>
          {store.phone && canCall ? (
            <Button asChild variant="outline" aria-label={`Call ${store.name}`}>
              <a href={`tel:${store.phone.replace(/[^+\d]/g, "")}`}>
                <Phone size={15} />
              </a>
            </Button>
          ) : !user && entitlements.canShowPhoneLoginRequired ? (
            <Button
              asChild
              variant="outline"
              aria-label={`Sign in for ${store.name} contact details`}
            >
              <Link to={`/auth?redirect=${encodeURIComponent(path)}`}>
                <Lock size={15} />
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function Stores() {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const search = params.get("search") || "",
    service = params.get("service") || "all",
    floor = params.get("floor") || "all",
    zone = params.get("zone") || "all";
  const { data, isLoading, isError, refetch } = useStoreDirectory();
  const stores = useMemo(() => data?.data ?? [], [data]);
  const floors = useMemo(
    () =>
      Array.from(new Set(stores.map((s) => s.floor).filter(Boolean))).sort(),
    [stores],
  );
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: key === "search" });
  };
  const filtered = stores.filter((store) => {
    const text = [
      store.name,
      store.shop_no,
      store.location,
      store.address,
      ...(store.services || []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    const services = (store.services || []).join(" ").toLowerCase();
    return (
      (!search || text.includes(search.toLowerCase())) &&
      (floor === "all" || store.floor === floor) &&
      (zone === "all" || store.complex_zone === zone) &&
      (service === "all" ||
        (service === "new phones"
          ? /phone|mobile sales|retail/.test(services)
          : services.includes(service)))
    );
  });
  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Find a Store at Tamrakar Complex"
        description="Search the store directory by name, service, floor or shop number. Find mobile, repair and accessory stores in New Road, Kathmandu."
        url="/stores"
      />
      <Header />
      <main className="flex-1">
        <PageIntro
          title="Find your tech. Meet your store."
          eyebrow="THE NEW ROAD STORE DIRECTORY"
          description="Discover local shops, find the right service, and plan your visit to Tamrakar Complex."
          image="/marketplace/shop-mobile.webp"
          breadcrumbs={[{ label: "Stores" }]}
          actions={
            <Button asChild variant="outline">
              <Link to="/map">
                <Map size={16} /> Complex map
              </Link>
            </Button>
          }
        />
        <section className="container py-8">
          <div className="market-directory-filters">
            <label>
              Search stores
              <Input
                type="search"
                value={search}
                onChange={(e) => update("search", e.target.value)}
                placeholder="Store name, shop number, or service"
                className="h-11"
              />
            </label>
            <Button type="button" variant="outline" className="sm:hidden" aria-expanded={showFilters} aria-controls="directory-filter-options" onClick={() => setShowFilters(value => !value)}>
              {showFilters ? "Hide filters" : "Filter by service & location"}
            </Button>
            <div id="directory-filter-options" className={`${showFilters ? "contents" : "hidden"} sm:contents`}>
            <label htmlFor="directory-service">
              Service
              <select
                aria-label="Service"
                id="directory-service"
                value={service}
                onChange={(e) => update("service", e.target.value)}
              >
                <option value="all">All services</option>
                <option value="new phones">Phones & devices</option>
                <option value="repair">Repairs</option>
                <option value="accessories">Accessories</option>
                <option value="exchange">Exchange</option>
              </select>
            </label>
            <label htmlFor="directory-floor">
              Floor
              <select
                aria-label="Floor"
                id="directory-floor"
                value={floor}
                onChange={(e) => update("floor", e.target.value)}
              >
                <option value="all">All floors</option>
                {floors.map((f) => (
                  <option key={f} value={f}>
                    {/floor/i.test(f) ? f : `${f} floor`}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="directory-zone">
              Location
              <select
                aria-label="Location"
                id="directory-zone"
                value={zone}
                onChange={(e) => update("zone", e.target.value)}
              >
                <option value="all">All locations</option>
                <option value="inside">Inside the complex</option>
                <option value="outside">Nearby & partner stores</option>
              </select>
            </label>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <p className="text-sm text-muted-foreground" role="status">
              {isLoading
                ? "Loading the directory…"
                : `${filtered.length} stores found`}
            </p>
            {params.size > 0 && (
              <Button variant="ghost" onClick={() => setParams({})}>
                Clear filters
              </Button>
            )}
          </div>
          {data?.isFallback && (
            <p className="market-inline-notice" role="status">
              The live directory is unavailable. Reference store information is
              shown; confirm details before visiting.{" "}
              <button
                className="underline font-semibold"
                onClick={() => refetch()}
              >
                Try again
              </button>
            </p>
          )}
          {isLoading ? (
            <div className="market-store-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-72 rounded-lg" />
              ))}
            </div>
          ) : isError ? (
            <PageState
              error
              title="The directory could not load"
              description="Please retry in a moment."
            >
              <Button onClick={() => refetch()}>Try again</Button>
            </PageState>
          ) : filtered.length ? (
            <div className="market-store-grid">
              {filtered.map((store) => (
                <StoreCard key={store.id} store={store} />
              ))}
            </div>
          ) : (
            <PageState
              icon={Store}
              title="No stores match these filters"
              description="Try a different service, floor, or shop name."
            >
              <Button onClick={() => setParams({})}>Show all stores</Button>
            </PageState>
          )}
          <div className="mt-10 rounded-lg bg-[#071629] text-white p-6 flex flex-col sm:flex-row gap-5 justify-between items-start sm:items-center">
            <div>
              <h2 className="font-bold text-xl">Have a store here?</h2>
              <p className="mt-2 text-sm text-slate-300">
                Help customers discover your products and services.
              </p>
            </div>
            <Button asChild>
              <Link to="/stores/apply">
                List your store <ArrowRight size={16} />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
