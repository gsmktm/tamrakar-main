import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, ExternalLink, Loader2, LockKeyhole, Search, Smartphone, Laptop, Tablet, Apple, Info } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useUnlockRequests, useUnlockCatalog } from "@/hooks/useRepair";
import { useRepairCatalog } from "@/hooks/useRepairCatalog";
import { supabase } from "@/integrations/supabase/client";
import { submitUnlockInquiry, unlockInquirySchema, type UnlockInquiryInput } from "@/services/unlockService";
import { getErrorMessage } from "@/lib/utils";
import "@/styles/unlocking.css";
import { ImeiDeviceCheck } from "@/components/unlocking/ImeiDeviceCheck";

const HELP = [
  { label: "iPhone carrier unlock", text: "Only your current carrier can approve a carrier unlock. Check Carrier Lock in Settings → General → About first.", href: "https://support.apple.com/en-us/109316" },
  { label: "Apple Activation Lock", text: "Use the linked Apple Account or Apple's support process with proof of purchase. For a managed device, contact your organisation.", href: "https://support.apple.com/en-us/108934" },
  { label: "Google account recovery", text: "Use Google's account recovery process. Keep passwords, recovery codes and verification codes private.", href: "https://support.google.com/accounts/answer/7682439" },
];

type DeviceType = "iphone" | "apple" | "samsung" | "android" | "mac" | "ipad" | "tablet" | "unknown";

function detectDeviceType(brand: string, model: string): DeviceType {
  const b = brand.toLowerCase();
  const m = model.toLowerCase().replace(/^apple\s+/, "");
  if (b.includes("apple") || m.startsWith("iphone") || m.startsWith("ipad") || m.startsWith("macbook") || m.startsWith("imac")) {
    if (m.startsWith("iphone")) return "iphone";
    if (m.startsWith("ipad")) return "ipad";
    if (m.startsWith("macbook") || m.startsWith("imac") || m.startsWith("mac mini")) return "mac";
    return "apple";
  }
  if (b.includes("samsung") || m.startsWith("galaxy")) return "samsung";
  if (b.includes("android") || b.includes("google") || m.startsWith("pixel")) return "android";
  if (b.includes("lenovo") || b.includes("xiaomi") || b.includes("oneplus") || b.includes("oppo") || b.includes("vivo") || b.includes("nokia") || b.includes("huawei")) return "android";
  if (m.includes("tab") || m.includes("tablet") || b.includes("tablet")) return "tablet";
  return "unknown";
}

interface UnlockStep {
  id: string;
  title: string;
  description: string;
  action?: string;
  href?: string;
}

const AGENT_GUIDANCE: Record<DeviceType, Record<string, UnlockStep[]>> = {
  iphone: {
    carrier_unlock: [
      { id: "check-lock", title: "Check carrier lock status", description: "Go to Settings → General → About. If you see “No SIM restrictions”, your iPhone is already unlocked.",  },
      { id: "contact-carrier", title: "Contact your carrier", description: "Only your current carrier can approve a carrier unlock. Ensure the device is fully paid off and not reported lost or stolen.",  },
      { id: "wait-approval", title: "Wait for carrier approval", description: "Carriers typically process unlock requests within a few business days. You’ll receive a confirmation when complete.",  },
    ],
    account_recovery: [
      { id: "activation-lock", title: "Activation Lock", description: "Use the linked Apple Account or Apple’s support process with proof of purchase. For a managed device, contact your organisation.", href: "https://support.apple.com/en-us/108934", action: "Apple support" },
      { id: "find-my", title: "Turn off Find My", description: "Sign in to iCloud.com or use Find My app to remove the device from your account before service.", href: "https://www.icloud.com/find", action: "Find My" },
    ],
  },
  samsung: {
    carrier_unlock: [
      { id: "check-lock", title: "Check carrier lock", description: "Insert a SIM from another network. If the phone asks for an unlock code, it is carrier locked.",  },
      { id: "contact-carrier", title: "Contact your carrier", description: "Samsung carrier unlocks must be approved by the network provider. Ensure the device is paid off.",  },
      { id: "frp-check", title: "Factory Reset Protection", description: "After unlock, you may need your Google account credentials to set the device up again.",  },
    ],
    account_recovery: [
      { id: "google-recovery", title: "Google account recovery", description: "Use Google’s account recovery process. Keep passwords, recovery codes and verification codes private.", href: "https://support.google.com/accounts/answer/7682439", action: "Google support" },
      { id: "find-my-mobile", title: "Samsung Find My Mobile", description: "Use official Samsung support for account and screen-lock recovery. Do not rely on older remote-unlock instructions.", href: "https://www.samsung.com/us/support/answer/ANS10003349/", action: "Samsung support" },
    ],
  },
  android: {
    carrier_unlock: [
      { id: "check-lock", title: "Check carrier lock", description: "Insert a SIM from another network. If the phone asks for an unlock code, it is carrier locked.",  },
      { id: "contact-carrier", title: "Contact your carrier", description: "Only your current carrier can approve a carrier unlock. Ensure the device is fully paid off.",  },
    ],
    account_recovery: [
      { id: "google-recovery", title: "Google account recovery", description: "Use Google’s account recovery process. Keep passwords, recovery codes and verification codes private.", href: "https://support.google.com/accounts/answer/7682439", action: "Google support" },
    ],
  },
  mac: {
    carrier_unlock: [
      { id: "activation-lock", title: "Activation Lock", description: "Macs do not use phone carrier unlocking. If Activation Lock is shown, use the linked Apple Account or Apple’s official proof-of-purchase support route.", href: "https://support.apple.com/en-us/108934", action: "Apple support" },
    ],
    account_recovery: [
      { id: "apple-id", title: "Apple Account recovery", description: "Use Apple’s account recovery process at iforgot.apple.com with your recovery key or trusted device.", href: "https://iforgot.apple.com/", action: "Apple recovery" },
    ],
  },
  ipad: {
    carrier_unlock: [
      { id: "check-lock", title: "Check carrier lock", description: "Confirm whether your iPad is a cellular model. Wi-Fi-only models use a serial number rather than an IMEI.",  },
      { id: "contact-carrier", title: "Contact your carrier", description: "Ask your carrier about cellular plan or eSIM restrictions for your exact iPad model.",  },
    ],
    account_recovery: [
      { id: "activation-lock", title: "Activation Lock", description: "Use the linked Apple Account or Apple’s support process with proof of purchase.", href: "https://support.apple.com/en-us/108934", action: "Apple support" },
    ],
  },
  apple: {
    carrier_unlock: [
      { id: "contact-carrier", title: "Contact your carrier", description: "Only your current carrier can approve a carrier unlock.",  },
    ],
    account_recovery: [
      { id: "apple-id", title: "Apple Account recovery", description: "Use Apple’s account recovery process at iforgot.apple.com.", href: "https://iforgot.apple.com/", action: "Apple recovery" },
    ],
  },
  tablet: {
    carrier_unlock: [
      { id: "contact-carrier", title: "Contact your carrier", description: "For cellular tablets, only your carrier can approve an unlock.",  },
    ],
    account_recovery: [
      { id: "account-recovery", title: "Account recovery", description: "Use the device manufacturer’s account recovery process.",  },
    ],
  },
  unknown: {
    carrier_unlock: [
      { id: "contact-carrier", title: "Contact your carrier", description: "Only your current carrier can approve a carrier unlock.",  },
    ],
    account_recovery: [
      { id: "account-recovery", title: "Account recovery", description: "Contact the device manufacturer’s support for account recovery options.",  },
    ],
  },
};

export default function UnlockingHub() {
  const { user, loading: authLoading } = useAuth();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [productId, setProductId] = useState<string | undefined>();
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [serviceType, setServiceType] = useState<UnlockInquiryInput["serviceType"]>("carrier_unlock");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<string>();
  const attempt = useRef<{ userId: string; input: UnlockInquiryInput } | null>(null);
  const submitting = useRef(false);
  const deviceEdited = useRef(false);
  const history = useUnlockRequests(user?.id);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  const catalog = useRepairCatalog(debouncedSearch, "all", 1);
  const supportedDevices = useUnlockCatalog();
  const initialProduct = params.get("product");
  const selectedProduct = useQuery({
    queryKey: ["unlock-prefill-product", initialProduct], enabled: Boolean(initialProduct && unlockInquirySchema.shape.productId.safeParse(initialProduct).success), retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id,name,brand").eq("id", initialProduct!).single();
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => {
    if (selectedProduct.data && !deviceEdited.current) {
      setBrand(selectedProduct.data.brand || "");
      setModel(selectedProduct.data.name);
      setProductId(selectedProduct.data.id);
    }
  }, [selectedProduct.data]);

  const deviceType = detectDeviceType(brand, model);
  const effectiveServiceType = deviceType === "mac" ? "account_recovery" : serviceType;
  const agentSteps = AGENT_GUIDANCE[deviceType]?.[effectiveServiceType] ?? AGENT_GUIDANCE.unknown[effectiveServiceType];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || submitting.current) return;
    const fields = new FormData(event.currentTarget);
    const pending = attempt.current;
    if (pending && pending.userId !== user.id) {
      setError("Sign in with the account that started this request before retrying.");
      return;
    }
    const input: UnlockInquiryInput = pending?.input ?? {
      requestKey: crypto.randomUUID(), brand: brand.trim(), model: model.trim(), serviceType: effectiveServiceType,
      customerName: String(fields.get("customerName") || "").trim(),
      customerPhone: String(fields.get("customerPhone") || "").trim(),
      notes: String(fields.get("notes") || "").trim(),
      ownershipConfirmed: fields.get("ownership") === "on", dataConsent: fields.get("consent") === "on", productId,
    };
    const validated = unlockInquirySchema.safeParse(input);
    if (!validated.success) { setError(validated.error.issues[0].message); return; }
    attempt.current = { userId: user.id, input };
    submitting.current = true;
    setBusy(true); setError("");
    try {
      const result = await submitUnlockInquiry(input);
      setReceipt(result.id);
      await queryClient.invalidateQueries({ queryKey: ["unlock-requests", user.id] });
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      submitting.current = false; setBusy(false);
    }
  }

  const locked = Boolean(attempt.current);
  const returnPath = `/unlocking${productId ? `?product=${encodeURIComponent(productId)}` : ""}`;
  return (
    <div className="market-shell min-h-screen flex flex-col">
      <SEO title="Device Unlocking & Account Recovery Help" description="Request a carrier unlock eligibility check or help with official account recovery. Track your enquiry with Tamrakar Complex." url="/unlocking" />
      <Header />
      <main className="flex-1">
          <PageIntro eyebrow="TAMRAKAR SERVICE DESK" title="Get back to your device."
            description="Carrier unlock checks and account recovery guidance, with a clear next step for your device."
          breadcrumbs={[{ label: "Repairs", to: "/repair" }, { label: "Unlocking & recovery" }]}
          actions={<Button asChild variant="outline"><Link to="/repair">Hardware repair <ArrowRight size={16} /></Link></Button>} />
        <ImeiDeviceCheck key={user?.id ?? "guest"} onUseDevice={name => { if (attempt.current) return; deviceEdited.current = true; setModel(name); setBrand(""); setProductId(undefined); document.getElementById("unlock-request-title")?.scrollIntoView({ block: "start", behavior: "smooth" }); }} />
        <div className="container unlock-layout">
          <section className="unlock-panel" aria-labelledby="unlock-request-title">
            <div className="unlock-panel-heading"><LockKeyhole size={22} /><div><p className="unlock-eyebrow">START WITH AN ELIGIBILITY CHECK</p><h2 id="unlock-request-title">Tell us what you need</h2></div></div>
            <p className="unlock-muted">Your enquiry does not authorise work or collect payment. The service desk will confirm available options and any cost with you.</p>
            {receipt ? <div className="unlock-confirmation" role="status">
              <CheckCircle2 size={32} /><h3>Enquiry received</h3><p>Keep this reference for your follow-up.</p><code>{receipt}</code>
              <p>Your request starts as pending. Any eligibility, cost and timing still need confirmation.</p>
              <Button asChild variant="outline"><a href="#unlock-history">View your requests <ArrowRight size={16} /></a></Button>
            </div> : <form onSubmit={submit} className="unlock-form">
              <fieldset disabled={locked || busy}>
                <legend className="sr-only">Device and service details</legend>
                <div className="unlock-options">
                  {([
                    ["carrier_unlock", "Carrier unlock", "Use your phone with another network."],
                    ["account_recovery", "Account recovery", "Help finding the official recovery route."],
                  ] as const).map(([value, title, description]) => <label key={value} className={`unlock-option ${effectiveServiceType === value ? "is-selected" : ""}`}>
                    <input type="radio" name="serviceType" value={value} disabled={deviceType === "mac" && value === "carrier_unlock"} checked={effectiveServiceType === value} onChange={() => setServiceType(value)} />
                    <span><strong>{title}</strong><small>{description}</small></span>
                  </label>)}
                </div>
                <label className="unlock-field"><span>Find your device <small>Optional</small></span><div className="unlock-search"><Search size={18} /><Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search iPhone, MacBook, iPad…" maxLength={100} /></div></label>
                {debouncedSearch && <div className="unlock-results" aria-live="polite">
                  {catalog.isPending ? <p>Searching devices…</p> : catalog.isError ? <p>Device search is unavailable. Enter your brand and model below, or <button type="button" onClick={() => void catalog.refetch()}>retry search</button>.</p> : catalog.data?.products.length ? <>
                    <p>Choose a device, or enter another model below.</p>
                    {catalog.data.products.map(product => <button type="button" key={product.id} onClick={() => { deviceEdited.current = true; setProductId(product.id); setBrand(product.brand || ""); setModel(product.name); setSearch(""); setDebouncedSearch(""); }}>
                      <Smartphone size={16} /><span>{product.name}<small>{product.brand}</small></span><ArrowRight size={14} />
                    </button>)}
                  </> : <p>No matching devices. You can enter any brand and model below.</p>}
                </div>}
                {selectedProduct.isError && <p role="alert">This catalog device could not be loaded. Please enter its details below.</p>}
                <div className="unlock-field-grid">
                  <label className="unlock-field"><span>Brand</span><Input name="brand" required maxLength={80} value={brand} onChange={event => { deviceEdited.current = true; setBrand(event.target.value); setProductId(undefined); }} placeholder="e.g. Apple" /></label>
                  <label className="unlock-field"><span>Model</span><Input name="model" required maxLength={160} value={model} onChange={event => { deviceEdited.current = true; setModel(event.target.value); setProductId(undefined); }} placeholder="e.g. iPhone 15 or iPad Air" /></label>
                </div>
                {(brand || model) && (
                  <section className="unlock-ai-agent">
                    <div className="unlock-agent-header">
                      <div className="flex items-center gap-3"><Info size={18} className="text-orange-600" aria-hidden /><span className="font-semibold text-sm uppercase tracking-wide text-slate-500">Device guidance</span></div>
                    </div>
                    <div className="unlock-agent-body">
                      <div className="unlock-agent-device">
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Device</span>
                        <div className="flex items-center gap-2 mt-1">
                          {deviceType === "iphone" && <Apple size={16} className="text-gray-500" aria-hidden />}
                          {deviceType === "mac" && <Laptop size={16} className="text-gray-500" aria-hidden />}
                          {deviceType === "ipad" && <Tablet size={16} className="text-gray-500" aria-hidden />}
                          {deviceType === "samsung" && <Smartphone size={16} className="text-gray-500" aria-hidden />}
                          <span className="text-sm font-medium">{brand || "Unknown"} · {model || "Unknown"}</span>
                        </div>
                      </div>
                      <div className="unlock-agent-steps">
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2 block">Recommended steps</span>
                        <ol className="space-y-3">
                          {agentSteps.map((step, index) => (
                            <li key={step.id} className="flex gap-3">
                              <span className="shrink-0 h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600">{index + 1}</span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline gap-2"><span className="text-sm font-semibold">{step.title}</span>{step.action && <span className="text-[10px] uppercase tracking-wider text-orange-600 font-bold px-2 py-0.5 rounded border border-orange-100 bg-orange-50">{step.action}</span>}</div>
                                <p className="text-sm text-slate-600 mt-0.5">{step.description}</p>
                                {step.href && <a href={step.href} target="_blank" rel="noopener noreferrer" className="mt-2 text-xs font-semibold text-orange-600 hover:underline">Official guide →</a>}
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>
                      <Info size={16} className="shrink-0 text-slate-400" aria-hidden />
                      <p className="text-xs text-slate-500 ml-6 mt-1">Follow the manufacturer’s own process first. The service desk confirms eligibility and cost after you submit.</p>
                    </div>
                  </section>
                )}
                {user && <>
                  <div className="unlock-field-grid">
                    <label className="unlock-field"><span>Your name</span><Input name="customerName" required minLength={2} maxLength={120} autoComplete="name" defaultValue={user.user_metadata?.full_name || user.user_metadata?.display_name || ""} /></label>
                    <label className="unlock-field"><span>Nepal mobile number</span><Input name="customerPhone" required type="tel" inputMode="tel" pattern="9[678][0-9]{8}" title="10-digit Nepal mobile number starting with 96, 97 or 98" autoComplete="tel-national" placeholder="98XXXXXXXX" defaultValue={user.user_metadata?.phone || ""} /></label>
                  </div>
                  <label className="unlock-field"><span>What do you see on your device? <small>Optional</small></span><Textarea name="notes" maxLength={1000} rows={4} placeholder="Describe the message on screen or the current carrier. Do not include passwords or verification codes." /></label>
                  <label className="unlock-consent"><input name="ownership" type="checkbox" required /><span>I own this device or have the owner's permission, and can provide proof if needed.</span></label>
                  <label className="unlock-consent"><input name="consent" type="checkbox" required /><span>I agree to share these details with the service desk and assigned store to handle my enquiry.</span></label>
                </>}
              </fieldset>
              {error && <div className="unlock-error" role="alert"><p>{error}</p>{locked && <p>Your details are kept for a safe retry of the same enquiry. Check your requests below before starting another.</p>}</div>}
              {authLoading ? <p role="status">Checking your account…</p> : user ? <Button type="submit" className="market-button" disabled={busy}>{busy ? <Loader2 className="animate-spin" size={17} /> : <ArrowRight size={17} />}{locked ? "Retry enquiry" : "Request an eligibility check"}</Button> : <div className="unlock-signin"><p>Sign in to submit and follow your request.</p><Button asChild className="market-button"><Link to={`/auth?redirect=${encodeURIComponent(returnPath)}`}>Sign in to continue <ArrowRight size={16} /></Link></Button></div>}
            </form>}
          </section>
          <section className="unlock-supported" aria-labelledby="unlock-supported-title">
            <h2 id="unlock-supported-title">Devices in the unlock catalog</h2>
            <p className="unlock-muted">Published devices only. If your model is missing, describe it in the form above and the service desk will confirm what is possible.</p>
            {supportedDevices.isPending ? (
              <p role="status">Loading supported devices…</p>
            ) : supportedDevices.isError ? (
              <p role="alert">
                The device catalog is unavailable right now. You can still submit
                an enquiry with your brand and model.{" "}
                <button type="button" onClick={() => void supportedDevices.refetch()}>retry</button>
              </p>
            ) : supportedDevices.data?.length ? (
              <div className="unlock-supported-grid">
                {supportedDevices.data.slice(0, 24).map((device) => (
                  <button
                    key={device.id}
                    type="button"
                    onClick={() => {
                      deviceEdited.current = true;
                      setBrand(device.brand || "");
                      setModel(device.model);
                      setProductId(undefined);
                      document.getElementById("unlock-request-title")?.scrollIntoView({ block: "start", behavior: "smooth" });
                    }}
                  >
                    <Smartphone size={15} aria-hidden />
                    <span>
                      {device.model}
                      <small>{device.brand}</small>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="unlock-supported-empty">
                <h3>No devices found</h3>
                <p>No devices are published in the unlock catalog yet. You can still submit an enquiry with your brand and model.</p>
              </div>
            )}
          </section>
          <aside className="unlock-aside" aria-label="Before you request help">
            <div className="unlock-local"><img src="/marketplace/shop-repair.webp" alt="Electronics service counter" /><div><p className="unlock-eyebrow">NEW ROAD, KATHMANDU</p><h2>A clear route forward.</h2><p>Describe the lock. Confirm ownership. Review the available options before agreeing to any work.</p></div></div>
            <div className="unlock-guide"><h2>You may be able to resolve it yourself</h2><p className="unlock-muted">Start with the manufacturer's own guidance.</p>{HELP.map(item => <article key={item.href}><h3>{item.label}</h3><p>{item.text}</p><a href={item.href} target="_blank" rel="noopener noreferrer">Official instructions <ExternalLink size={13} /><span className="sr-only"> for {item.label} (opens a new tab)</span></a></article>)}</div>
          </aside>
        </div>
        {user && <section className="container unlock-history" id="unlock-history" aria-labelledby="unlock-history-title">
          <div className="unlock-history-heading"><div><p className="unlock-eyebrow">YOUR SERVICE DESK</p><h2 id="unlock-history-title">Recent requests</h2></div><Button variant="outline" disabled={history.isFetching} onClick={() => void history.refetch()}>Refresh status</Button></div>
          {history.isPending ? <p role="status">Loading your requests…</p> : history.isError ? <p role="alert">Your requests could not be loaded. Please refresh status to try again.</p> : !history.data?.length ? <p className="unlock-muted">Your enquiries will appear here after you submit them.</p> : <div className="unlock-history-list">{history.data.map(request => <article key={request.id}><div><h3>{request.brand} · {request.model}</h3><p>{request.service_type === "carrier_unlock" ? "Carrier unlock check" : request.service_type === "account_recovery" ? "Account recovery guidance" : request.service_type}</p>{request.operator_notes && <p className="unlock-service-note"><strong>Service update:</strong> {request.operator_notes}</p>}<small>Reference: {request.id}</small></div><div><span className="unlock-status">{request.status}</span><time dateTime={request.created_at}>{new Date(request.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</time></div></article>)}</div>}
        </section>}
      </main>
      <Footer />
    </div>
  );
}
