import "@/styles/festival.css";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useFestivalOffers,
  useTrackFestivalImpression,
  useTrackFestivalClick,
} from "@/hooks/useFestivalOffers";
import { festivalDestination, festivalSession } from "@/lib/festivalOffers";
import { cn } from "@/lib/utils";

type FestivalBannerProps = {
  placement: string;
  className?: string;
  limit?: number;
  variant?: "hero" | "mid" | "compact" | "sticky";
};

export function FestivalBanner({
  placement,
  className,
  limit = 3,
  variant = "mid",
}: FestivalBannerProps) {
  const { data: offers = [] } = useFestivalOffers({ placement, limit });
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(Date.now());
  const sent = useRef(new Set<string>());
  const container = useRef<HTMLElement>(null);
  const { mutate: trackImpression } = useTrackFestivalImpression();
  const { mutate: trackClick } = useTrackFestivalClick();
  const active = offers.filter(
    (o) => !o.ends_at || Date.parse(o.ends_at) > now,
  );
  const offer = active[index % Math.max(active.length, 1)];
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (
      !offer?.track_impressions ||
      sent.current.has(offer.id) ||
      !container.current
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          !entries.some((e) => e.isIntersecting) ||
          sent.current.has(offer.id)
        )
          return;
        sent.current.add(offer.id);
        trackImpression({
          offerId: offer.id,
          sessionId: festivalSession(),
          pageUrl: location.pathname,
          placement,
        });
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [offer, placement, trackImpression]);
  if (!offer) return null;
  const destination = festivalDestination(offer.link_url);
  const minutes = offer.ends_at
    ? Math.max(0, Math.ceil((Date.parse(offer.ends_at) - now) / 60000))
    : 0;
  return (
    <aside
      ref={container}
      className={cn(
        "market-festival",
        `market-festival--${variant}`,
        className,
      )}
      aria-label={`Festival offer: ${offer.title}`}
    >
      <div className="market-festival__copy">
        <span className="market-festival__badge">
          {offer.badge_text || "Festival offers"}
        </span>
        <h3>{offer.title}</h3>
        {offer.subtitle && <p>{offer.subtitle}</p>}
        {offer.show_countdown && offer.ends_at && (
          <p className="market-festival__deadline">
            Ends in {Math.floor(minutes / 1440)}d{" "}
            {Math.floor(minutes / 60) % 24}h {minutes % 60}m · Nepal time
          </p>
        )}
        {destination && (
          <a
            className="market-button market-button-primary"
            href={destination}
            onClick={() => {
              if (offer.track_clicks)
                trackClick({
                  offerId: offer.id,
                  sessionId: festivalSession(),
                  pageUrl: location.pathname,
                  placement,
                  linkUrl: destination,
                });
            }}
          >
            {offer.button_text || "Explore offers"}
            <ArrowRight size={17} />
          </a>
        )}
      </div>
      {offer.image_url && (
        <img
          key={offer.id}
          className="market-festival__image"
          src={offer.image_url}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      )}
      {active.length > 1 && (
        <div
          className="market-festival__controls"
          aria-label="Offer navigation"
        >
          <button
            type="button"
            aria-label="Previous festival offer"
            onClick={() =>
              setIndex((i) => (i + active.length - 1) % active.length)
            }
          >
            <ChevronLeft size={18} />
          </button>
          <span>
            {(index % active.length) + 1} / {active.length}
          </span>
          <button
            type="button"
            aria-label="Next festival offer"
            onClick={() => setIndex((i) => (i + 1) % active.length)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </aside>
  );
}
export default FestivalBanner;
