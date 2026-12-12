import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { imeiCapabilities } from "@/services/imeiCheckService";
import type { ImeiCheckSettings } from "@/integrations/supabase/schema";
import { getErrorMessage } from "@/lib/utils";

function SettingsForm({ settings, canManage }: { settings: ImeiCheckSettings; canManage: boolean }) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [consent, setConsent] = useState(settings.terms_confirmed);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const data = new FormData(form);
      const { error } = await supabase.rpc("configure_imei_checks", { p_enabled: enabled, p_service_id: Number(data.get("serviceId")), p_service_label: String(data.get("label")), p_daily_limit: Number(data.get("limit")), p_terms_confirmed: consent });
      if (error) throw error;
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["imei-settings"] }); await client.invalidateQueries({ queryKey: ["imei-capabilities"] }); },
  });
  function save(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (canManage && !mutation.isPending) mutation.mutate(event.currentTarget); }
  return <form onSubmit={save} className="space-y-4">
    <fieldset disabled={!canManage || mutation.isPending} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-2 text-sm block">Provider service ID<Input name="serviceId" type="number" min={1} step={1} required defaultValue={settings.service_id} /></label>
        <label className="space-y-2 text-sm block">Customer-facing service name<Input name="label" maxLength={80} required defaultValue={settings.service_label} /></label>
        <label className="space-y-2 text-sm block">Maximum calls per 24 hours<Input name="limit" type="number" min={1} max={500} step={1} required defaultValue={settings.daily_limit} /></label>
      </div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} className="mt-1" /><span>I verified the IMEICheck.net account, this service’s data fields and price, and permission to display reports to customers. The platform covers provider charges.</span></label>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} />Enable device reports</label>
    </fieldset>
    <p className="text-xs text-muted-foreground">API credentials belong in Edge Function secrets. This form never stores keys. Limits count attempted calls, including timeouts; each customer is limited to five calls per 24 hours.</p>
    {mutation.isError && <p role="alert" className="text-sm text-red-700">{getErrorMessage(mutation.error)}</p>}
    {canManage ? <Button disabled={mutation.isPending || (enabled && !consent)}>{mutation.isPending ? "Saving…" : "Save report settings"}</Button> : <p className="text-sm">Only a super admin can change provider settings.</p>}
  </form>;
}

export function ImeiCheckAdmin({ canManage }: { canManage: boolean }) {
  const settings = useQuery({ queryKey: ["imei-settings"], queryFn: async () => { const { data, error } = await supabase.from("imei_check_settings").select("*").eq("id", true).single(); if (error) throw error; return data; }, retry: false });
  const health = useQuery({ queryKey: ["imei-capabilities"], queryFn: imeiCapabilities, retry: false });
  const reports = useQuery({ queryKey: ["imei-admin-reports"], queryFn: async () => { const { data, error } = await supabase.from("imei_check_reports").select("id,last_four,service_label,status,created_at").order("created_at", { ascending: false }).limit(25); if (error) throw error; return data; }, retry: false });
  return <section className="space-y-5 rounded-lg border bg-background p-5" aria-labelledby="imei-admin-title">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="imei-admin-title" className="text-lg font-semibold">IMEI report service</h2><p className="mt-1 text-sm text-muted-foreground">Provider: IMEICheck.net (a separate service from IMEICheck.com)</p></div><Button variant="outline" onClick={() => { void settings.refetch(); void health.refetch(); void reports.refetch(); }}>Refresh service</Button></div>
    <p className="text-sm" role="status">{health.isPending ? "Checking connection…" : health.data?.available ? "Ready to accept device report requests" : "Offline or disabled — customer checks will not call the provider"}</p>
    {settings.isPending ? <p>Loading provider settings…</p> : settings.isError ? <p role="alert">Provider settings could not be loaded. Confirm database deployment and your permissions, then refresh.</p> : settings.data && <SettingsForm key={settings.data.updated_at} settings={settings.data} canManage={canManage} />}
    <details className="border-t pt-4"><summary className="cursor-pointer font-medium text-sm">Latest 25 report requests</summary>{reports.isError ? <p role="alert" className="mt-3 text-sm">Report records are unavailable.</p> : <ul className="mt-3 divide-y text-sm">{reports.data?.map(report => <li key={report.id} className="py-3"><strong>Ending {report.last_four}</strong> · {report.service_label} · {report.status}<p className="text-xs text-muted-foreground break-all">{report.id} · {new Date(report.created_at).toLocaleString()}</p>{report.status !== "completed" && <p className="mt-1 text-xs">Check the provider account before arranging another check. The system will not automatically retry a paid call.</p>}</li>)}{reports.data?.length === 0 && <li>No report requests yet.</li>}</ul>}</details>
  </section>;
}
