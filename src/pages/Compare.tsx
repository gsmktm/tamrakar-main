import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { GitCompareArrows, Plus, X } from "lucide-react";
import { useCompareStore, type CompareProduct } from "@/hooks/useCompareStore";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageIntro, PageSupport } from "@/components/marketplace/PageIntro";
import { PageState } from "@/components/marketplace/PageState";
import { SEO } from "@/components/common/SEO";
import { SafeImage } from "@/components/common/SafeImage";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { comparisonSpec } from "@/lib/comparison";

const rows = [
  ["Processor", ["processor", "chipset", "cpu"]],
  ["Display", ["display", "screen"]],
  ["Memory", ["ram", "memory"]],
  ["Storage", ["storage", "rom"]],
  ["Rear camera", ["camera", "main_camera", "rear_camera"]],
  ["Battery", ["battery", "battery_capacity"]],
  ["Operating system", ["os", "operating_system"]],
] as const;

export default function Compare() {
  const { items, removeItem, clear } = useCompareStore();
  const ids = items
    .filter((item) => !item.source_type || item.source_type === "product")
    .map((item) => item.id)
    .filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const {
    data: current,
    isFetching,
    isError,
  } = useQuery({
    queryKey: ["compare-current-products", ids],
    enabled: ids.length > 0,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id,name,slug,image,price,price_value,brand,category,specs,in_stock,rating",
        )
        .in("id", ids);
      if (error) throw error;
      return data as CompareProduct[];
    },
  });
  const products = items.map((item) => ({
    ...item,
    ...current?.find((product) => product.id === item.id),
  }));
  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Compare Devices"
        description="Compare published specifications, prices, and availability side by side."
        url="/compare"
        noindex
      />
      <Header />
      <main className="flex-1">
        <PageIntro
          title="Find the one that fits."
          eyebrow="DEVICE COMPARISON"
          description="Compare up to four devices side by side. Only published specifications are shown."
          breadcrumbs={[
            { label: "Shop", to: "/products" },
            { label: "Compare" },
          ]}
          actions={
            <Button asChild>
              <Link to="/products">
                <Plus size={16} /> Add a device
              </Link>
            </Button>
          }
        />
        <div className="container py-8">
          {!products.length ? (
            <PageState
              icon={GitCompareArrows}
              title="Your comparison starts here"
              description="Select Compare on any product card to build your shortlist. You can compare up to four devices."
            >
              <Button asChild>
                <Link to="/products">Browse devices</Link>
              </Button>
            </PageState>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <p className="text-sm text-muted-foreground" role="status">
                  {products.length} devices selected
                  {isFetching ? " · Refreshing catalog…" : ""}
                </p>
                <Button variant="outline" onClick={clear}>
                  Clear comparison
                </Button>
              </div>
              {isError && (
                <p className="market-inline-notice" role="status">
                  Live details are unavailable. Saved information is shown;
                  confirm current price and availability on the device page.
                </p>
              )}
              <div
                className="market-compare-scroll"
                tabIndex={0}
                role="region"
                aria-label="Device comparison table, scroll horizontally for more devices"
              >
                <table className="market-compare-table">
                  <caption>
                    Published device details. “Not listed” means the catalog has
                    not provided that specification.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Device</th>
                      {products.map((product) => (
                        <th scope="col" key={product.id}>
                          <div className="flex justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeItem(product.id)}
                              aria-label={`Remove ${product.name} from comparison`}
                            >
                              <X size={16} />
                            </Button>
                          </div>
                          <SafeImage
                            src={product.image}
                            alt=""
                            className="market-compare-image"
                          />
                          <p className="mb-4">{product.name}</p>
                          <Button variant="outline" asChild>
                            <Link
                              to={
                                product.source_type === "store_product"
                                  ? `/marketplace/listing/${product.store_product_id || product.id}`
                                  : `/product/${product.slug}`
                              }
                            >
                              View device
                            </Link>
                          </Button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Listed price</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          {p.price || "Not listed"}
                          {p.source_site === "local-fallback" && (
                            <small className="block text-muted-foreground">
                              Reference only
                            </small>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Brand</th>
                      {products.map((p) => (
                        <td key={p.id}>{p.brand || "Not listed"}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Availability</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          {p.source_site === "local-fallback"
                            ? "Confirm with a store"
                            : p.in_stock === true
                              ? "Listed as available"
                              : p.in_stock === false
                                ? "Currently unavailable"
                                : "Confirm with a store"}
                        </td>
                      ))}
                    </tr>
                    {rows.map(([label, keys]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        {products.map((p) => (
                          <td key={p.id}>{comparisonSpec(p.specs, keys)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <PageSupport />
      </main>
      <Footer />
    </div>
  );
}
