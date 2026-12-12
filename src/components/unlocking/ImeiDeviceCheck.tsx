import { useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ExternalLink, Loader2, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { imeiCapabilities, imeiRecordSchema, requestImeiReport, normalizeImei, validImei, maskImei, type ImeiRecord } from "@/services/imeiCheckService";
import "@/styles/imei-check.css";

function Report({ record, onUseDevice }: { record: ImeiRecord; onUseDevice: (model: string) => void }) {
  const report = record.report;
  return <article className="imei-report">
    <div className="imei-report-title"><h3>{report?.deviceName || "Device report"}</h3><span>Ending {record.last_four}</span></div>
    <p className="imei-caption">IMEICheck.net · {record.service_label} · {new Date(record.created_at).toLocaleString()}</p>
    {record.status !== "completed" ? <p role="status">{record.status === "processing" ? "The check has started. Refresh your report history for its result. Repeating this request will not start another provider call." : "The provider did not return a completed report. Contact the service desk to review this check before requesting another report."}</p> : <>
      <dl className="imei-report-fields">{[
        ["Model details", report?.modelDescription], ["Warranty", report?.warranty],
        ["Carrier / SIM lock", report?.simLocked === true ? "Locked" : report?.simLocked === false ? "Unlocked" : null],
        ["Find My", report?.findMyEnabled === true ? "On" : report?.findMyEnabled === false ? "Off" : null],
        ["Lost mode", report?.lostMode === true ? "On" : report?.lostMode === false ? "Off" : null],
        ["US blacklist result", report?.usBlacklist], ["Nepal MDMS", "Check on the NTA website"],
      ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "Not returned by provider"}</dd></div>)}</dl>
      <p className="imei-caption">This is the provider’s report at the time shown. It does not establish ownership, guarantee authenticity, or authorise an unlock.</p>
      {report?.deviceName && <Button type="button" variant="outline" onClick={() => onUseDevice(report.deviceName!)}>Use this device name <ArrowRight size={15} /></Button>}
    </>}
    <small className="imei-caption">Reference: {record.id}</small>
  </article>;
}

export function ImeiDeviceCheck({ onUseDevice }: { onUseDevice: (model: string) => void }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [input, setInput] = useState("");
  const [validated, setValidated] = useState<string>();
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [record, setRecord] = useState<ImeiRecord>();
  const attempt = useRef<{ userId: string; imei: string; consent: boolean; requestKey: string }>();
  const running = useRef(false);
  const capabilities = useQuery({ queryKey: ["imei-capabilities"], queryFn: imeiCapabilities, retry: false, staleTime: 60000 });
  const history = useQuery({
    queryKey: ["imei-history", user?.id], enabled: Boolean(user), retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.from("imei_check_reports").select("id,last_four,service_label,status,report,created_at,updated_at").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(5);
      if (error) throw error;
      return imeiRecordSchema.array().parse(data);
    },
  });
  function validate(event: FormEvent) {
    event.preventDefault(); setError("");
    const value = normalizeImei(input);
    if (!validImei(value)) { setValidated(undefined); setError("Enter a 15-digit IMEI with a valid check digit. Check it in your device settings and try again."); return; }
    setValidated(value);
  }
  async function check() {
    if (!user || !validated || !consent || running.current) return;
    if (attempt.current && attempt.current.userId !== user.id) { setError("Sign in with the account that started this check."); return; }
    attempt.current ??= { userId: user.id, imei: validated, consent, requestKey: crypto.randomUUID() };
    running.current = true; setBusy(true); setError("");
    try {
      const result = await requestImeiReport(attempt.current);
      setRecord(result);
      await client.invalidateQueries({ queryKey: ["imei-history", user.id] });
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The device check could not be confirmed."); }
    finally { running.current = false; setBusy(false); }
  }
  return <section className="container imei-section" aria-labelledby="imei-title">
    <div className="imei-intro"><p className="unlock-eyebrow">KNOW YOUR DEVICE BEFORE YOU PROCEED</p><h2 id="imei-title">Start with an IMEI check.</h2><p>Check the number first. Request a device report when available, or confirm Nepal registration directly with NTA.</p></div>
    <div className="imei-grid"><div className="imei-main">
      <form onSubmit={validate} className="imei-input-form"><label htmlFor="imei-number">15-digit IMEI</label><div><Input id="imei-number" autoComplete="off" inputMode="numeric" maxLength={24} spellCheck={false} placeholder="Find it in Settings → About" value={input} disabled={Boolean(attempt.current)} onChange={event => { setInput(event.target.value); setValidated(undefined); setRecord(undefined); setError(""); setConsent(false); }} /><Button type="submit" disabled={Boolean(attempt.current)}><ScanLine size={17} /> Check number</Button></div><p className="imei-caption">Use your own device or obtain the owner’s permission. On dual-SIM devices, check each IMEI separately.</p></form>
      {error && <p role="alert" className="unlock-error">{error}</p>}
      {validated && <div className="imei-validation" role="status"><CheckCircle2 size={20} /><div><strong>Number format and checksum pass</strong><p>{maskImei(validated)} · TAC: {validated.slice(0, 8)}</p><small>This checks for typing errors. Device identity and lock status have not been verified.</small></div></div>}
      {validated && !record && <div className="imei-provider-request">
        <h3>Get a provider device report</h3>
        <p className="imei-caption">Available fields depend on the selected service and device. Missing information stays unknown.</p>
        {capabilities.isPending ? <p role="status">Checking report availability…</p> : capabilities.isError || !capabilities.data?.available ? <div className="imei-unavailable"><p>Device reports are not available here yet. You can still use the official MDMS check or request help below.</p><Button type="button" variant="link" onClick={() => void capabilities.refetch()}>Refresh availability</Button></div> : !user ? <Button asChild variant="outline"><Link to="/auth?redirect=%2Funlocking">Sign in for a device report</Link></Button> : <>
          <label className="unlock-consent"><input type="checkbox" checked={consent} disabled={Boolean(attempt.current)} onChange={event => setConsent(event.target.checked)} /><span>I have permission to check this device and agree to send its IMEI to {capabilities.data.provider}. Tamrakar stores a masked reference and report. No customer payment is collected here.</span></label>
          <Button type="button" disabled={!consent || busy} onClick={() => void check()}>{busy && <Loader2 size={16} className="animate-spin" />}{attempt.current ? "Retry same check" : "Request device report"}</Button>
        </>}
      </div>}
      {record && <Report record={record} onUseDevice={onUseDevice} />}
      {(validated || attempt.current) && <Button type="button" variant="link" disabled={busy} onClick={() => { setInput(""); setValidated(undefined); setConsent(false); setRecord(undefined); attempt.current = undefined; setError(""); }}>Check another device</Button>}
    </div><aside className="imei-aside"><div className="imei-mdms"><span className="imei-region">NEPAL · OFFICIAL REGISTRATION</span><h3>Is it registered in MDMS?</h3><p>Check the IMEI directly with Nepal Telecommunications Authority. A provider blacklist report does not confirm MDMS registration.</p><a href="https://mdms.nta.gov.np/public" target="_blank" rel="noopener noreferrer">Open NTA MDMS <ExternalLink size={15} /><span className="sr-only"> (opens a new tab)</span></a><small>Your IMEI is not sent to NTA when you open this link.</small></div><details><summary>No IMEI? Using a Mac or Wi-Fi iPad?</summary><p>IMEI identifies cellular hardware. For a Mac or Wi-Fi-only iPad, use the serial number and official Apple support. You can enter the model in the service request below.</p><a href="https://checkcoverage.apple.com/" target="_blank" rel="noopener noreferrer">Apple coverage check <ExternalLink size={13} /></a></details><details><summary>What can an IMEI tell me?</summary><p>The first eight digits form the TAC, which a device database can map to a manufacturer and model. Warranty, carrier lock and blacklist information require separate provider records. The checksum alone cannot reveal them.</p></details></aside></div>
    {user && <div className="imei-history"><div className="imei-history-heading"><h3>Your latest device checks</h3><Button type="button" variant="outline" disabled={history.isFetching} onClick={() => void history.refetch()}>Refresh reports</Button></div>{history.isPending ? <p role="status">Loading report history…</p> : history.isError ? <p role="alert">Report history is unavailable. Refresh reports to try again.</p> : !history.data?.length ? <p className="imei-caption">Your five most recent reports will appear here. Full IMEI numbers are not stored.</p> : history.data.map(item => <details key={item.id}><summary>Ending {item.last_four} · {item.report?.deviceName || item.service_label} <span>{item.status === "unconfirmed" ? "Needs review" : item.status}</span></summary><Report record={item} onUseDevice={onUseDevice} /></details>)}</div>}
  </section>;
}
