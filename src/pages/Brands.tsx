import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageIntro, PageSupport } from "@/components/marketplace/PageIntro";
import { PageState } from "@/components/marketplace/PageState";
import { SEO } from "@/components/common/SEO";
import { Input } from "@/components/ui/input";
import { useBrandsByCategory } from "@/hooks/useProducts";
import { marketplaceBrands } from "@/components/marketplace/catalog";

const localLogos = new Set([
  "apple",
  "samsung",
  "xiaomi",
  "oneplus",
  "vivo",
  "oppo",
]);
export default function Brands() {
  const [query, setQuery] = useState("");
  const { data: catalogBrands = [] } = useBrandsByCategory("All");
  const brands = Array.from(
    new Map(
      [...marketplaceBrands.map((b) => b.name), ...catalogBrands].map(
        (name) => [name.toLowerCase(), name],
      ),
    ).values(),
  )
    .sort((a, b) => a.localeCompare(b))
    .filter((name) => name.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Explore Brands"
        description="Discover phones, laptops, and accessories by brand at Tamrakar Complex."
        url="/brands"
      />
      <Header />
      <main className="flex-1">
        <PageIntro
          title="The brands you love. All in one place."
          eyebrow="EXPLORE BY BRAND"
          description="Find your favourite brand, compare devices, and explore the catalog."
          breadcrumbs={[{ label: "Brands" }]}
        />
        <section className="container py-8">
          <label
            htmlFor="brand-search"
            className="text-sm font-semibold block mb-2"
          >
            Find a brand
          </label>
          <Input
            id="brand-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search brands"
            className="max-w-sm mb-6 h-11"
          />
          {brands.length ? (
            <div className="market-brand-grid">
              {brands.map((name) => (
                <Link
                  key={name}
                  to={`/products?brand=${encodeURIComponent(name)}`}
                  className="market-brand-tile"
                >
                  {localLogos.has(name.toLowerCase()) ? (
                    <img
                      src={`/marketplace/${name.toLowerCase()}.svg`}
                      alt={name}
                    />
                  ) : (
                    <strong>{name}</strong>
                  )}
                  <span>
                    Explore devices <ArrowRight size={14} aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <PageState
              title="No matching brands"
              description="Try a shorter name or a different spelling."
            />
          )}
        </section>
        <PageSupport />
      </main>
      <Footer />
    </div>
  );
}
