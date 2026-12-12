import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, MapPin, Phone, Store } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SEO } from '@/components/common/SEO';
import { Button } from '@/components/ui/button';

type ReferenceStore = {
  name: string; location?: string | null; description?: string | null;
  phone?: string | null; website?: string | null; floor?: string | null;
  shop_no?: string | null; services?: string[]; directory_source_url?: string;
};

export function ReferenceStoreProfile({ store }: { store: ReferenceStore }) {
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name}, ${store.location}`)}`;
  return <div className="min-h-screen bg-[#faf9f7]">
    <SEO title={`${store.name} | Tamrakar Complex`} description={store.description || `${store.name} at Tamrakar Complex, New Road.`} />
    <Header />
    <main className="container max-w-5xl py-8 sm:py-12">
      <Link to="/stores" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={16} /> All stores</Link>
      <section className="overflow-hidden rounded-xl border bg-white">
        <div className="bg-[#071629] p-7 text-white sm:p-12">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[.2em] text-orange-400">New Road · Store directory</p>
          <Store className="mb-5 text-orange-400" size={32} />
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{store.name}</h1>
          <p className="mt-5 flex items-start gap-2 text-slate-300"><MapPin size={18} className="mt-0.5 shrink-0" />{store.location}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {store.phone && <Button asChild><a href={`tel:${store.phone.replace(/[^+\d]/g, '')}`}><Phone size={16} /> Call {store.phone}</a></Button>}
            {store.website && <Button asChild variant="outline" className="bg-white text-slate-900"><a href={store.website} target="_blank" rel="noopener noreferrer">Visit website <ArrowUpRight size={16} /></a></Button>}
          </div>
        </div>
        <div className="grid gap-8 p-7 sm:p-12 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-xl font-bold">About the business</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">{store.description}</p>
            <div className="mt-5 flex flex-wrap gap-2">{store.services?.map(service => <span key={service} className="rounded border bg-slate-50 px-3 py-1.5 text-sm">{service}</span>)}</div>
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">Contact the business directly to confirm current hours, prices and service availability. Online inventory and booking are not available for this directory entry.</p>
          </div>
          <aside className="rounded-lg border bg-[#faf9f7] p-5">
            <h2 className="font-semibold">Plan your visit</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {store.floor && <div><dt className="text-muted-foreground">Floor</dt><dd className="font-medium">{store.floor}</dd></div>}
              {store.shop_no && <div><dt className="text-muted-foreground">Shop</dt><dd className="font-medium">{store.shop_no}</dd></div>}
              <div><dt className="text-muted-foreground">Address</dt><dd className="font-medium">{store.location}</dd></div>
            </dl>
            <a href={map} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">Find on map <ArrowUpRight size={14} /></a>
          </aside>
        </div>
        <div className="border-t px-7 py-5 text-sm text-muted-foreground sm:px-12">
          Details checked on 16 November 2026 against the business’s own website.{" "}
          <a href={store.directory_source_url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">View source</a>
        </div>
      </section>
    </main><Footer />
  </div>;
}
