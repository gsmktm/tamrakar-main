import { FestivalOfferSection } from "@/components/festival/FestivalOfferSection";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw, Tag } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { SafeImage } from "@/components/common/SafeImage";
import { useHomeOffers } from "@/hooks/useHomeOffers";

export default function MarketplaceDeals() {
  const { data: offers = [], isLoading, isError, refetch } = useHomeOffers();
  return (
    <div className="market-shell">
      <SEO
        title="Store Offers & Deals — Tamrakar Complex"
        description="Explore current published offers from the Tamrakar Complex marketplace."
        url="/deals"
      />
      <Header />
      <main id="main-content">
        <PageIntro
          title="Discover your next great find."
          eyebrow="OFFERS FROM THE MARKETPLACE"
          description="Explore published offers, then confirm the terms and availability with the store."
          breadcrumbs={[{ label: "Deals" }]}
          image="/marketplace/hero.webp"
        />
        <div className="market-container py-10">
          <FestivalOfferSection placement="marketplace_mid" variant="mid" />
          {isLoading ? (
            <p role="status">Loading current offers…</p>
          ) : offers.length ? (
            <div className="market-store-grid">
              {offers.map((offer) => {
                const href =
                  offer.link_url?.startsWith("/") &&
                  !offer.link_url.startsWith("//")
                    ? offer.link_url
                    : "/stores";
                return (
                  <Link className="market-store-card" to={href} key={offer.id}>
                    <div className="market-store-photo">
                      <SafeImage
                        src={offer.image_url}
                        alt=""
                        width={600}
                        height={300}
                      />
                    </div>
                    <div className="p-5">
                      <h2 className="font-bold text-lg">{offer.title}</h2>
                      <p className="text-sm text-slate-500 my-2">
                        {offer.subtitle}
                      </p>
                      <span className="market-text-link">
                        Explore Offer
                        <ArrowRight size={16} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="market-form-panel text-center py-14">
              <Tag className="mx-auto mb-4 text-orange-600" size={36} />
              <h2>
                {isError
                  ? "Offers are temporarily unavailable"
                  : "Fresh offers will be here soon"}
              </h2>
              <p>
                {isError
                  ? "We couldn’t load current offers. You can try again or browse the stores."
                  : "There are no active published offers right now. Explore devices or ask a local store about their latest options."}
              </p>
              <div className="flex flex-wrap justify-center gap-3 mt-6">
                {isError && (
                  <button
                    className="market-button market-button-white"
                    onClick={() => refetch()}
                  >
                    <RefreshCw size={16} />
                    Try Again
                  </button>
                )}
                <Link className="market-button" to="/stores">
                  Explore Stores
                  <ArrowRight size={16} />
                </Link>
                <Link
                  className="market-button market-button-white"
                  to="/products"
                >
                  Browse Devices
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
