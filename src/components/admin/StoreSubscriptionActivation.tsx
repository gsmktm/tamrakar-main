import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { usePermissions } from "@/hooks/usePermissions";
import { useStorePackages } from "@/hooks/useStorePackages";
import { useDebounce } from "@/hooks/useDebounce";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { subscriptionCacheKeys } from "@/lib/storeMarketplaceBenefits";
import { resolveStorePackageContext } from "@/lib/storePackageRuntime";


export function StoreSubscriptionActivation() {
  const { hasPermission, role } = usePermissions();
  const allowed = (role === "suadmin" || role === "staffadmin") && hasPermission("subscriptions", "approve");
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const term = useDebounce(search, 300);
  const [storeId, setStoreId] = useState(params.get("store") ?? "");
  const [tier, setTier] = useState("silver");
  const [status, setStatus] = useState("active");
  const [cycle, setCycle] = useState("monthly");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const client = useQueryClient();
  const catalog = useStorePackages();
  const stores = useQuery({
    queryKey: ["subscription-store-search", term], enabled: allowed,
    queryFn: async () => {
      let request = supabase.from("stores").select("id,name").order("name").limit(25);
      if (term.trim()) request = request.ilike("name", `%${term.trim().replace(/[\\%_]/g, "\\$&")}%`);
      const { data, error } = await request;
      if (error) throw error;
      return data ?? [];
    }, retry: false,
  });
  const selected = useQuery({
    queryKey: ["subscription-store-selected", storeId], enabled: allowed && !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase.from("stores").select("*,package:store_packages(*),store_subscriptions(*)").eq("id", storeId).single();
      if (error) throw error;
      return data;
    }, retry: false,
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!allowed || !storeId || reason.trim().length < 3) throw new Error("Select a store and provide an administrative reason.");
      const { error } = await supabase.rpc("admin_set_store_subscription", {
        p_store_id: storeId, p_package_slug: tier, p_status: status, p_billing_cycle: cycle,
        ...(endDate && tier !== "free" ? { p_end_date: new Date(endDate).toISOString() } : {}), p_reason: reason.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      for (const key of subscriptionCacheKeys) void client.invalidateQueries({ queryKey: [key] });
      setReason("");
      toast.success("Store subscription updated");
    }, onError: (error: Error) => toast.error(error.message),
  });
  if (!allowed) return null;
  const selectClass = "h-11 w-full rounded-md border bg-background px-3 text-sm";
  return <section className="space-y-4 rounded-xl border bg-card p-5" aria-label="Store subscription activation">
    <div><h2 className="text-xl font-semibold">Activate or manage a store subscription</h2><p className="mt-1 text-sm text-muted-foreground">Administrative changes are audited. Use payment verification below for paid invoices. Store publication is managed separately.</p></div>
    <form className="space-y-4" onSubmit={event => { event.preventDefault(); save.mutate(); }}>
      <div className="grid gap-4 md:grid-cols-2"><div className="space-y-2"><Label htmlFor="activation-search">Find store by name</Label><Input id="activation-search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search stores" /></div><div className="space-y-2"><Label htmlFor="activation-store">Store</Label><select id="activation-store" className={selectClass} required value={storeId} onChange={event => setStoreId(event.target.value)}><option value="">Select a store</option>{selected.data && !stores.data?.some(s => s.id === selected.data.id) && <option value={selected.data.id}>{selected.data.name}</option>}{stores.data?.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}</select></div></div>
      {(stores.isError || selected.isError || catalog.isError) && <p role="alert" className="text-sm text-destructive">Store or package information could not load. Refresh before making changes.</p>}
      {selected.data && <p className="text-sm text-muted-foreground">Effective plan: <strong className="capitalize">{resolveStorePackageContext(selected.data).effectivePackageSlug}</strong> · Store: {selected.data.status} · Publication: {selected.data.public_status}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2"><Label htmlFor="activation-tier">Package</Label><select id="activation-tier" className={selectClass} value={tier} onChange={event => setTier(event.target.value)}>{catalog.data?.filter(plan => ["free", "silver", "gold", "diamond"].includes(plan.slug)).map(plan => <option key={plan.id} value={plan.slug}>{plan.name}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="activation-status">Status</Label><select id="activation-status" className={selectClass} value={status} onChange={event => setStatus(event.target.value)}>{["active", "suspended", "cancelled", "expired"].map(value => <option key={value} value={value}>{value}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="activation-cycle">Billing cycle</Label><select id="activation-cycle" className={selectClass} value={cycle} onChange={event => setCycle(event.target.value)}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></div>
        <div className="space-y-2"><Label htmlFor="activation-end">End date (optional)</Label><Input id="activation-end" type="datetime-local" value={endDate} disabled={tier === "free"} onChange={event => setEndDate(event.target.value)} /></div>
      </div>
      <p className="text-sm text-muted-foreground">Without an end date, a new monthly period is 30 days and yearly is 365 days. An existing active period is retained for the same plan.</p>
      <div className="space-y-2"><Label htmlFor="activation-reason">Reason for change</Label><Textarea id="activation-reason" required minLength={3} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} /></div>
      <Button type="submit" disabled={save.isPending || !selected.data || selected.isError || catalog.isError || !catalog.data?.some(plan => plan.slug === tier)}>{save.isPending ? "Updating…" : "Update store subscription"}</Button>
    </form>
  </section>;
}
