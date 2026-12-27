import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MarketplaceHome } from "@/components/marketplace/MarketplaceHome";
import { SEO } from "@/components/common/SEO";

const Index = () => {
  return (
    <div className="market-shell min-h-screen flex flex-col">
      <SEO
        title="Tamrakar Complex | Mobile Shops in New Road, Kathmandu"
        description="Compare phone prices in Nepal, find mobile shops in Tamrakar Complex, New Road, Kathmandu, and explore accessories, phone exchanges and repair services."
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
