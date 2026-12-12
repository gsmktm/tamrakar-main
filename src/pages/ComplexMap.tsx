import { Link, useSearchParams } from "react-router-dom";
import { MapPin, ArrowRight, Building2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { PageState } from "@/components/marketplace/PageState";
import { SEO } from "@/components/common/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStoreDirectory } from "@/hooks/useStoreDirectory";
import { getPublicStorePath } from "@/lib/storeRoutes";

export default function ComplexMap() {
  const [params, setParams] = useSearchParams();
  const floor = params.get("floor") || "all",
    search = params.get("search") || "";
  const { data, isLoading, isError, refetch } = useStoreDirectory();
  const stores = (data?.data || []).filter((s) => s.complex_zone !== "outside");
  const floors = Array.from(
    new Set(stores.map((s) => s.floor).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const filtered = stores.filter(
    (s) =>
      (floor === "all" || s.floor === floor) &&
      `${s.name} ${s.shop_no || ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: key === "search" });
  };
  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Complex Map & Floor Directory"
        description="Find a store by floor and shop number and plan your visit to Tamrakar Complex, New Road."
        url="/map"
      />
      <Header />
      <main className="flex-1">
        <PageIntro
          title="A little closer to the right store."
          eyebrow="PLAN YOUR VISIT"
          description="Use the floor directory to locate a shop. Confirm the exact location and opening hours with the store before visiting."
          breadcrumbs={[
            { label: "Stores", to: "/stores" },
            { label: "Complex map" },
          ]}
          actions={
            <Button asChild>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Tamrakar+Complex+New+Road+Kathmandu"
                target="_blank"
                rel="noreferrer"
              >
                <MapPin size={16} /> Get directions
              </a>
            </Button>
          }
        />
        <section className="container py-8 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="border rounded-lg p-5 bg-card self-start">
            <h2 className="font-bold flex gap-2 items-center">
              <Building2 size={18} />
              Choose a floor
            </h2>
            <div className="mt-4 space-y-2">
              {["all", ...floors].map((f) => (
                <button
                  className={`min-h-11 w-full text-left px-3 py-2 rounded-md text-sm ${floor === f ? "bg-[#ff681d] text-[#071629] font-bold" : "bg-muted hover:bg-accent"}`}
                  key={f}
                  aria-pressed={floor === f}
                  onClick={() => update("floor", f)}
                >
                  {f === "all"
                    ? "All floors"
                    : /floor/i.test(f)
                      ? f
                      : `${f} floor`}
                </button>
              ))}
            </div>
            <p className="mt-5 text-xs text-muted-foreground leading-relaxed">
              This is a store directory, not a scaled floor plan. Floor
              information is shown where provided.
            </p>
          </aside>
          <div className="min-w-0">
            <label htmlFor="map-search" className="font-semibold text-sm">
              Find a store or shop number
            </label>
            <Input
              id="map-search"
              type="search"
              value={search}
              onChange={(e) => update("search", e.target.value)}
              placeholder="Search this floor"
              className="mt-2 mb-5 h-11"
            />
            {data?.isFallback && (
              <p className="market-inline-notice">
                Reference directory shown. Confirm details with the store before
                visiting.
              </p>
            )}
            {isLoading ? (
              <p role="status">Loading the floor directory…</p>
            ) : isError ? (
              <PageState
                error
                title="The directory could not load"
                description="Please try again."
              >
                <Button onClick={() => refetch()}>Retry</Button>
              </PageState>
            ) : filtered.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {filtered.map((store) => (
                  <Link
                    to={getPublicStorePath(store)}
                    key={store.id}
                    className="rounded-lg border bg-card p-5 flex justify-between gap-3 items-center hover:border-orange-500"
                  >
                    <div>
                      <h2 className="font-bold text-sm">{store.name}</h2>
                      <p className="text-xs text-muted-foreground mt-2">
                        {[
                          store.shop_no && `Shop ${store.shop_no}`,
                          store.floor || "Ask store for floor",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <ArrowRight size={16} className="shrink-0" aria-hidden />
                  </Link>
                ))}
              </div>
            ) : (
              <PageState
                title="No stores match your search"
                description="Try another floor, shop number, or store name."
              >
                <Button onClick={() => setParams({})}>Show all stores</Button>
              </PageState>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
