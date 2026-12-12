import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SafeImage } from "@/components/common/SafeImage";
import { useRepairCatalog } from "@/hooks/useRepairCatalog";
import { REPAIR_CATALOG_CATEGORIES, REPAIR_CATALOG_PAGE_SIZE, repairRequestUrl, type RepairCatalogCategory } from "@/lib/repairCatalog";

export function RepairProductCatalog({ issue, category: forcedCategory }: { issue?: string; category?: RepairCatalogCategory }) {
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<RepairCatalogCategory>(forcedCategory ?? "all");
  const [page, setPage] = useState(1);
  const catalog = useRepairCatalog(search, category, page);
  const total = catalog.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / REPAIR_CATALOG_PAGE_SIZE));

  return (
    <section id="repair-devices" className="repair-section market-container" aria-labelledby="repair-catalog-title">
      <div className="repair-section-heading">
        <div><p className="repair-kicker">Start with your device</p><h2 id="repair-catalog-title">Find your model. Tell us what happened.</h2></div>
        <Link to={repairRequestUrl(undefined, issue)}>Model not listed? <ArrowRight size={16} aria-hidden /></Link>
      </div>
      <p className="repair-section-description">Phones, MacBooks, laptops, iPads and more. A catalog listing helps identify your device; the repair team confirms parts and service availability.</p>
      <form className="repair-catalog-search" role="search" onSubmit={(event) => { event.preventDefault(); setSearch(draft.trim()); setPage(1); }}>
        <label htmlFor="repair-model-search">Device model or brand</label>
        <div><Input id="repair-model-search" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={100} placeholder="Try iPhone 15, MacBook or Samsung" type="search" /><Button type="submit"><Search size={17} aria-hidden /> Search</Button></div>
      </form>
      <div className="repair-category-filters" role="group" aria-label="Device category">
        {forcedCategory ? (
          <p className="repair-category-active">Showing: {REPAIR_CATALOG_CATEGORIES.find((item) => item.id === forcedCategory)?.label}</p>
        ) : (
          REPAIR_CATALOG_CATEGORIES.map((item) => <button type="button" key={item.id} aria-pressed={category === item.id} onClick={() => { setCategory(item.id); setPage(1); }}>{item.label}</button>)
        )}
      </div>
      <div className="repair-catalog-meta" aria-live="polite">
        <span>{catalog.isPending ? "Finding devices…" : catalog.isError ? "Catalog unavailable" : `${total.toLocaleString()} ${total === 1 ? "device" : "devices"}${search || category !== "all" ? " found" : " in the catalog"}`}</span>
        {issue && <span>Issue: {issue}</span>}
      </div>
      {catalog.isPending ? <div className="repair-catalog-loading" role="status">Loading device models…</div> : catalog.isError ? (
        <div className="repair-catalog-state" role="alert"><h3>We couldn’t load the device catalog.</h3><p>Your model can still be entered directly in a repair request.</p><div><Button onClick={() => catalog.refetch()}>Try again</Button><Button variant="outline" asChild><Link to={repairRequestUrl(undefined, issue)}>Enter device manually</Link></Button></div></div>
      ) : catalog.data?.products.length ? (
        <>
          <div className="repair-product-grid">
            {catalog.data.products.map((product) => <article key={product.id} className="repair-product-card">
              <div className="repair-product-image"><SafeImage src={product.image} alt="" width={160} height={160} /></div>
              <div className="repair-product-copy"><p>{product.brand || product.category}</p><h3>{product.name}</h3><Link to={repairRequestUrl(product.id, issue)} aria-label={`Request repair for ${product.name}`}>Request repair <ArrowRight size={15} aria-hidden /></Link></div>
            </article>)}
          </div>
          <nav className="repair-pagination" aria-label="Device catalog pages"><Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={16} aria-hidden /> Previous</Button><span>Page {page} of {pages.toLocaleString()}</span><Button variant="outline" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next <ChevronRight size={16} aria-hidden /></Button></nav>
        </>
      ) : <div className="repair-catalog-state"><h3>No matching devices</h3><p>Try another model name, or tell us about your device directly.</p><div><Button variant="outline" onClick={() => { setDraft(""); setSearch(""); setCategory(forcedCategory ?? "all"); setPage(1); }}>Clear filters</Button><Button asChild><Link to={repairRequestUrl(undefined, issue)}>Enter device manually</Link></Button></div></div>}
    </section>
  );
}
