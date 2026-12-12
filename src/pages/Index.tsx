import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MarketplaceHome } from "@/components/marketplace/MarketplaceHome";
import { SEO } from "@/components/common/SEO";

const Index = () => {
  return (
    <div className="market-shell min-h-screen flex flex-col">
      <SEO
        title="Tamrakar Complex — Your Tech. Your Marketplace."
        description="Discover smartphones, laptops, accessories and local electronics stores at Tamrakar Complex, New Road, Kathmandu. Shop, compare, exchange and find repair services."
        url="/"
        keywords={[
          "gadget Nepal",
          "buy sell exchange repair",
          "mobile price Nepal",
          "Tamrakar Complex",
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Tamrakar Complex",
          url: "https://tamrakarcomplex.com/",
          potentialAction: {
            "@type": "SearchAction",
            target:
              "https://tamrakarcomplex.com/products?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <Header />

      <main id="main-content" className="flex-1">
        <MarketplaceHome />
      </main>

      <Footer />
    </div>
  );
};

export default Index;
