import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Package, ShoppingBag, Store, Users, Wrench, Unlock, RefreshCw, FileText, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

type TableName = 'products' | 'orders' | 'stores' | 'profiles' | 'repair_requests' | 'unlock_requests' | 'store_applications';
const workspaces = [
  {title:'Product catalog', description:'Edit products, images, prices and availability.', href:'/suadmin/catalog?tab=products', table:'products', icon:Package},
  {title:'Orders', description:'Review purchases and fulfilment.', href:'/suadmin/orders', table:'orders', icon:ShoppingBag},
  {title:'Store network', description:'Manage shops, subscriptions and store access.', href:'/suadmin/stores', table:'stores', icon:Store},
  {title:'Customers', description:'Find customer accounts and service history.', href:'/suadmin/customers', table:'profiles', icon:Users},
] as const;
const queues = [
  {title:'New repair requests', href:'/suadmin/repairs', table:'repair_requests', statuses:['new'], icon:Wrench},
  {title:'Pending unlock inquiries', href:'/suadmin/unlocking', table:'unlock_requests', statuses:['pending'], icon:Unlock},
  {title:'Store applications', href:'/suadmin/store-applications', table:'store_applications', statuses:['pending'], icon:FileText},
  {title:'Orders awaiting processing', href:'/suadmin/orders', table:'orders', statuses:['paid','confirmed','processing'], icon:ShoppingBag},
] as const;
async function readCount(table: TableName, statuses?: readonly string[]) {
  // Keep literal table types: a union query expands the entire relational schema.
  const options = {count: 'exact' as const, head: true};
  const requests = {
    products: () => supabase.from('products').select('id', options),
    orders: () => statuses ? supabase.from('orders').select('id', options).in('order_status', [...statuses]) : supabase.from('orders').select('id', options),
    stores: () => supabase.from('stores').select('id', options),
    profiles: () => supabase.from('profiles').select('id', options),
    repair_requests: () => supabase.from('repair_requests').select('id', options).in('status', [...(statuses ?? [])]),
    unlock_requests: () => supabase.from('unlock_requests').select('id', options).in('status', [...(statuses ?? [])]),
    store_applications: () => supabase.from('store_applications').select('id', options).in('status', [...(statuses ?? [])]),
  };
  const {count, error} = await requests[table]();
  return error || count === null ? null : count;
}
export default function SuperAdminDashboard() {
  const {user} = useAuth();
  const query = useQuery({
    queryKey:['super-admin-dashboard', user?.id], enabled:Boolean(user),
    queryFn:async () => {
      const [counts, pending] = await Promise.all([
        Promise.all(workspaces.map(item => readCount(item.table))),
        Promise.all(queues.map(item => readCount(item.table, item.statuses))),
      ]);
      return {counts, pending};
    },
  });
  const unavailable = query.isError || query.data?.counts.some(x => x === null) || query.data?.pending.some(x => x === null);
  return <div className="space-y-8">
    <section className="flex flex-col justify-between gap-5 rounded-xl bg-[#071629] p-6 text-white sm:flex-row sm:items-center sm:p-8">
      <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-orange-300">Tamrakar administration</p><h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Your marketplace, at a glance.</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">Keep the catalog accurate, review incoming work and manage the shops behind every sale.</p></div>
      <Button asChild className="shrink-0"><Link to="/suadmin/catalog?tab=products">Manage products <ArrowRight size={16}/></Link></Button>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">Management workspaces</h2><p className="mt-1 text-sm text-muted-foreground">{query.dataUpdatedAt ? `Updated ${new Date(query.dataUpdatedAt).toLocaleTimeString()}` : 'Loading current counts…'}</p></div><Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}><RefreshCw size={15} className={query.isFetching ? 'animate-spin' : ''}/> Refresh overview</Button></div>
    {unavailable && <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Some counts could not be loaded. Open the relevant workspace or refresh to try again.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{workspaces.map((item,index) => <Link key={item.title} to={item.href} className="group rounded-lg border bg-card p-5 transition-colors hover:border-primary focus-visible:outline-primary"><div className="flex items-center justify-between"><item.icon size={22} className="text-primary"/><ArrowRight size={16} className="text-muted-foreground"/></div><p className="mt-5 text-3xl font-semibold tabular-nums">{query.isPending ? '…' : query.data?.counts[index]?.toLocaleString() ?? 'Unavailable'}</p><h3 className="mt-1 font-semibold">{item.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p></Link>)}</div>
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="rounded-lg border bg-card p-5"><h2 className="text-lg font-semibold">Work awaiting attention</h2><p className="mt-1 text-sm text-muted-foreground">Open a queue to review individual requests.</p><div className="mt-5 divide-y">{queues.map((item,index) => <Link key={item.title} to={item.href} className="flex min-h-16 items-center gap-3 py-3 text-sm hover:text-primary"><item.icon size={19} className="text-muted-foreground"/><span className="flex-1 font-medium">{item.title}</span><span className="rounded-md bg-muted px-3 py-1 font-semibold tabular-nums">{query.isPending ? '…' : query.data?.pending[index]?.toLocaleString() ?? 'Unavailable'}</span><ArrowRight size={15}/></Link>)}</div></section>
      <section className="rounded-lg border bg-card p-5"><h2 className="text-lg font-semibold">Platform controls</h2><p className="mt-1 text-sm text-muted-foreground">Access, financial settings and change history.</p><div className="mt-5 space-y-2">{[
        ['Team & permissions','/suadmin/team-access'], ['Billing & subscriptions','/suadmin/billing'], ['Festival offers','/suadmin/festival-offers'], ['Audit history','/suadmin/audit'], ['System settings','/suadmin/settings'],
      ].map(([label,href]) => <Link key={href} to={href} className="flex min-h-12 items-center justify-between rounded-md px-3 text-sm font-medium hover:bg-muted">{label}<ArrowRight size={15}/></Link>)}</div><p className="mt-5 flex gap-2 border-t pt-4 text-xs leading-relaxed text-muted-foreground"><ShieldCheck size={16} className="shrink-0"/>Counts describe records you can access. Service health and uptime require separate monitoring.</p></section>
    </div>
  </div>;
}
