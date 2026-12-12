import "@/styles/festival.css";
import { useState } from "react";
import { X } from "lucide-react";
import {
  useFestivalOffers,
  useTrackFestivalClick,
} from "@/hooks/useFestivalOffers";
import { festivalDestination, festivalSession } from "@/lib/festivalOffers";

export function MobileFestivalSticky() {
  const { data: offers = [] } = useFestivalOffers({
    placement: "mobile_banner",
    limit: 1,
  });
  const [dismissed, setDismissed] = useState<string | null>(null);
  const { mutate } = useTrackFestivalClick();
  const offer = offers[0];
  let stored = false;
  try {
    stored =
      !!offer &&
      sessionStorage.getItem(`festival-dismissed-${offer.id}`) === "1";
  } catch {
    /* Storage is optional. */
  }
  if (
    !offer ||
    dismissed === offer.id ||
    stored ||
    (offer.ends_at && Date.parse(offer.ends_at) <= Date.now())
  )
    return null;
  const destination = festivalDestination(offer.link_url);
  if (!destination) return null;
  return (
    <aside className="market-festival-mobile" aria-label="Festival offer">
      <a
        href={destination}
        onClick={() => {
          if (offer.track_clicks)
            mutate({
              offerId: offer.id,
              sessionId: festivalSession(),
              placement: "mobile_banner",
              pageUrl: location.pathname,
              linkUrl: destination,
            });
        }}
      >
        <strong>{offer.title}</strong>
        <span>{offer.button_text || "Explore offers"} →</span>
      </a>
      <button
        type="button"
        aria-label="Dismiss festival offer"
        onClick={() => {
          setDismissed(offer.id);
          try {
            sessionStorage.setItem(`festival-dismissed-${offer.id}`, "1");
          } catch {
            /* Storage is optional. */
          }
        }}
      >
        <X size={20} />
      </button>
    </aside>
  );
}
export default MobileFestivalSticky;
