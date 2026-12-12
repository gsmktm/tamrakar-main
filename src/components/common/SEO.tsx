import { Helmet } from "react-helmet-async";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: string;
  keywords?: string[];
  noindex?: boolean;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
  /** Page category for additional structured data */
  category?: "product" | "article" | "store" | "collection" | "faq" | "breadcrumb";
  /** Author information for articles */
  author?: { name: string; url?: string };
  /** Publication date for articles */
  datePublished?: string;
  /** Date modified for articles */
  dateModified?: string;
  /** Price for products */
  price?: number;
  /** Currency for price */
  priceCurrency?: string;
  /** Availability for products */
  availability?: "InStock" | "OutOfStock" | "PreOrder";
  /** Brand for products */
  brand?: string;
  /** SKU for products */
  sku?: string;
  /** Review rating for products */
  ratingValue?: number;
  reviewCount?: number;
}

export function SEO({
  title = "Tamrakar Complex - Best Tech Deals in Nepal",
  description = "Find the best prices for mobile phones, laptops, and gadgets in Nepal. Tamrakar Complex offers the latest tech with genuine warranty.",
  image = DEFAULT_OG_IMAGE,
  url,
  type = "website",
  keywords,
  noindex = false,
  structuredData,
  category,
  author,
  datePublished,
  dateModified,
  price,
  priceCurrency = "NPR",
  availability = "InStock",
  brand,
  sku,
  ratingValue,
  reviewCount,
}: SEOProps) {
  const location = useLocation();
  const path = url || location.pathname;
  // Prerendered static pages ship head tags marked data-prerender-seo so
  // crawlers without JS see them. Once the app hydrates, Helmet owns the
  // head — drop the static copies to avoid duplicate tags.
  useEffect(() => {
    document.querySelectorAll('[data-prerender-seo="1"]').forEach((el) => el.remove());
  }, []);
  const { data: override } = useQuery({
    queryKey: ["seo-page-override", path],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("seo_pages")
        .select("title, description, keywords, og_image, noindex")
        .eq("path", path)
        .eq("is_active", true)
        .maybeSingle();

      if (error) return null;
      return data as {
        title?: string | null;
        description?: string | null;
        keywords?: string[] | string | null;
        og_image?: string | null;
        noindex?: boolean | null;
      } | null;
    },
    initialData: null,
    retry: false,
    staleTime: 1000 * 60 * 10,
  });

  const effectiveTitle = override?.title || title;
  const effectiveDescription = override?.description || description;
  const effectiveKeywords = Array.isArray(override?.keywords)
    ? override?.keywords
    : typeof override?.keywords === "string"
      ? override.keywords.split(",").map((item) => item.trim()).filter(Boolean)
      : keywords;
  const effectiveImage = override?.og_image || image;
  const effectiveNoindex = override?.noindex ?? noindex;
  const siteUrl = SITE_URL;
  const fullUrl = path ? `${siteUrl}${path}` : siteUrl;
  const fullTitle = effectiveTitle.includes("Tamrakar") ? effectiveTitle : `${effectiveTitle} | Tamrakar Complex`;
  const robots = effectiveNoindex ? "noindex, nofollow" : "index, follow";
  const imageUrl = effectiveImage.startsWith("http") ? effectiveImage : `${siteUrl}${effectiveImage}`;
  const schemas = Array.isArray(structuredData) ? structuredData : structuredData ? [structuredData] : [];

  const finalSchemas = schemas.filter((schema) => schema["@type"] !== "Organization");

  // Add category-specific structured data
  const additionalSchemas: Record<string, unknown>[] = [];

  if (category === "product" && price) {
    additionalSchemas.push({
      "@context": "https://schema.org",
      "@type": "Product",
      name: effectiveTitle,
      image: imageUrl,
      description: effectiveDescription,
      brand: brand ? { "@type": "Brand", name: brand } : undefined,
      sku,
      offers: {
        "@type": "Offer",
        priceCurrency,
        price,
        availability: `https://schema.org/${availability}`,
        url: fullUrl,
        seller: { "@type": "Organization", name: "Tamrakar Complex" },
      },
      ...(ratingValue ? {
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue,
          reviewCount: reviewCount || 0,
        }
      } : {}),
    });
  }

  if (category === "article" && datePublished) {
    additionalSchemas.push({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: effectiveTitle,
      description: effectiveDescription,
      image: imageUrl,
      datePublished,
      dateModified: dateModified || datePublished,
      author: author ? {
        "@type": "Person",
        name: author.name,
        url: author.url,
      } : undefined,
      publisher: {
        "@type": "Organization",
        name: "Tamrakar Complex",
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/favicon.png`,
        },
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": fullUrl,
      },
    });
  }

  if (category === "store") {
    additionalSchemas.push({
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: effectiveTitle,
      description: effectiveDescription,
      image: imageUrl,
      url: fullUrl,
      address: {
        "@type": "PostalAddress",
        addressCountry: "NP",
      },
    });
  }

  // Always add WebSite schema for search action
  if (!schemas.some(s => s["@type"] === "WebSite")) {
    additionalSchemas.push({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}#website`,
      url: siteUrl,
      name: "Tamrakar Complex",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${siteUrl}/search?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    });
  }

  const allSchemas = [...finalSchemas, ...additionalSchemas];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={effectiveDescription} />
      <meta name="robots" content={robots} />
      <meta name="googlebot" content={robots} />
      <meta property="og:site_name" content="Tamrakar Complex" />
      <link rel="canonical" href={fullUrl} />
      <link rel="alternate" href={fullUrl} hrefLang="en" />
      <link rel="alternate" href={fullUrl} hrefLang="x-default" />
      {effectiveKeywords?.length ? <meta name="keywords" content={effectiveKeywords.join(", ")} /> : null}

      <meta property="og:type" content={type} />
      <meta property="og:url" content={fullUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={effectiveDescription} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={effectiveTitle} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={fullUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={effectiveDescription} />
      <meta name="twitter:image" content={imageUrl} />
      <meta name="twitter:image:alt" content={effectiveTitle} />

      {allSchemas.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
