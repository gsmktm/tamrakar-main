import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SafeImage } from "@/components/common/SafeImage";
import { festivalDestination } from "@/lib/festivalOffers";
import "@/styles/home-collections.css";

type Card = {
  id: string;
  title: string;
  image: string | null;
  href: string;
  copy?: string;
  badge?: string;
};
function Collection({
  title,
  description,
  href,
  cards,
  loading,
  error,
  retry,
  presentation = "product",
  action = "View device",
}: {
  title: string;
  description: string;
  href: string;
  cards: Card[];
  loading: boolean;
  error: boolean;
  retry: () => void;
  presentation?: "product" | "offer" | "editorial";
  action?: string;
}) {
  return (
    <section className={`market-section market-collection market-collection--${presentation}`} aria-label={title}>
      <div className="market-collection__heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <Link to={href}>
          View all <ArrowRight size={16} />
        </Link>
      </div>
      {loading ? (
        <p role="status" className="market-collection__empty">
          Loading {title.toLowerCase()}…
        </p>
      ) : error ? (
        <div className="market-collection__empty">
          <p>We couldn’t load this collection.</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : cards.length ? (
        <div className="market-collection__grid">
          {cards.map((card) => (
            <Link
              key={card.id}
              to={card.href}
              className="market-collection__card"
            >
              <div className="market-collection__image">
                <SafeImage
                  src={card.image || "/placeholder.svg"}
                  alt=""
                  loading="lazy"
                />
                {card.badge && <span>{card.badge}</span>}
              </div>
              <div className="market-collection__body">
                <h3>{card.title}</h3>
                {card.copy && <p>{card.copy}</p>}
                <span className="market-collection__more">
                  {action} <ArrowRight size={15} aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="market-collection__empty">
          <p>
            {title === "Upcoming Products"
              ? "New launches will appear here once they are published."
              : title === "Top Deals"
                ? "New offers will appear here when stores publish them."
                : "There are no published items in this collection yet."}
          </p>
          <Link to={href}>
            Explore{" "}
            {title === "Latest Comparisons"
              ? "the comparison tool"
              : "the marketplace"}{" "}
            <ArrowRight size={16} />
          </Link>
        </div>
      )}
    </section>
  );
}

export function HomeProductCollections() {
  const query = useQuery({
    queryKey: ["homepage-collections-products"],
    queryFn: async () => {
      const [featured, newest] = await Promise.all([
        supabase
          .from("products")
          .select("id,name,slug,image,price_value")
          .eq("featured", true)
          .eq("in_stock", true)
          .order("created_at", { ascending: false })
          .limit(4)
          .abortSignal(AbortSignal.timeout(8000)),
        supabase
          .from("products")
          .select("id,name,slug,image,price_value")
          .eq("in_stock", true)
          .order("created_at", { ascending: false })
          .limit(4)
          .abortSignal(AbortSignal.timeout(8000)),
      ]);
      if (featured.error) throw featured.error;
      if (newest.error) throw newest.error;
      const map = (rows: typeof featured.data): Card[] =>
        (rows || []).map((p) => ({
          id: p.id,
          title: p.name,
          image: p.image,
          href: `/products/${p.slug}`,
          copy:
            p.price_value && p.price_value > 0
              ? `NPR ${p.price_value.toLocaleString("en-NP")}`
              : "Contact store for price",
        }));
      return { featured: map(featured.data), newest: map(newest.data) };
    },
    retry: false,
    staleTime: 60000,
  });
  return (
    <>
      <Collection
        title="Featured Gadgets"
        description="Selected devices for work, play and everyday life."
        href="/products"
        cards={query.data?.featured || []}
        loading={query.isLoading}
        error={query.isError}
        retry={() => void query.refetch()}
      />
      <Collection
        title="New Arrivals"
        description="The latest additions to our product catalog."
        href="/products?sort=newest"
        cards={query.data?.newest || []}
        loading={query.isLoading}
        error={query.isError}
        retry={() => void query.refetch()}
      />
    </>
  );
}
export function HomeDealsAndUpcoming() {
  const offers = useQuery({
    queryKey: ["homepage-collections-offers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("home_offers")
        .select("*")
        .eq("is_active", true)
        .order("sort_order")
        .limit(4)
        .abortSignal(AbortSignal.timeout(8000));
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  const upcoming = useQuery({
    queryKey: ["homepage-collections-upcoming"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("phone_models")
        .select("id,name,slug,image,launch_date_nepal")
        .eq("is_upcoming", true)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(4)
        .abortSignal(AbortSignal.timeout(8000));
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  return (
    <>
      <Collection
        presentation="offer"
        action="See offer details"
        title="Top Deals"
        description="Published store offers. Check the terms and availability before you buy."
        href="/deals"
        cards={(offers.data || []).map((o) => ({
          id: o.id,
          title: o.title,
          image: o.image_url,
          href: festivalDestination(o.link_url) || "/deals",
          copy: o.subtitle || undefined,
          badge: o.badge || "Store offer",
        }))}
        loading={offers.isLoading}
        error={offers.isError}
        retry={() => void offers.refetch()}
      />
      <Collection
        action="Check availability"
        title="Upcoming Products"
        description="Explore upcoming devices and send a no-payment availability inquiry."
        href="/pre-book"
        cards={(upcoming.data || []).map((p) => ({
          id: p.id,
          title: p.name,
          image: p.image,
          href: `/pre-book?model=${encodeURIComponent(p.name)}`,
          copy: p.launch_date_nepal
            ? `Expected launch: ${new Intl.DateTimeFormat("en-NP", { dateStyle: "medium", timeZone: "Asia/Kathmandu" }).format(new Date(p.launch_date_nepal))}`
            : "Launch date to be confirmed",
          badge: "Upcoming",
        }))}
        loading={upcoming.isLoading}
        error={upcoming.isError}
        retry={() => void upcoming.refetch()}
      />
    </>
  );
}
export function HomeEditorialCollections() {
  const query = useQuery({
    queryKey: ["homepage-collections-editorial"],
    queryFn: async () => {
      const results = await Promise.all(
        ["comparison", "review"].map((category) =>
          supabase
            .from("articles")
            .select("id,title,slug,image,excerpt,category")
            .eq("published", true)
            .eq("category", category as any)
            .order("created_at", { ascending: false })
            .limit(4)
            .abortSignal(AbortSignal.timeout(8000)),
        ),
      );
      return results.flatMap(({ data, error }) => {
        if (error) throw error;
        return data ?? [];
      });
    },
    retry: false,
    staleTime: 60000,
  });
  return (
    <>
      {(["comparison", "review"] as const).map((category) => (
        <Collection
          key={category}
          presentation="editorial"
          action={category === "comparison" ? "Read comparison" : "Read review"}
          title={
            category === "comparison" ? "Latest Comparisons" : "Latest Reviews"
          }
          description={
            category === "comparison"
              ? "Understand the differences before making your shortlist."
              : "Published insights to help you choose with confidence."
          }
          href={category === "comparison" ? "/compare" : "/reviews"}
          cards={(query.data || [])
            .filter((a) => a.category === category)
            .slice(0, 4)
            .map((a) => ({
              id: a.id,
              title: a.title,
              image: a.image,
              href: `/blog/${a.slug}`,
              copy: a.excerpt || undefined,
            }))}
          loading={query.isLoading}
          error={query.isError}
          retry={() => void query.refetch()}
        />
      ))}
    </>
  );
}
