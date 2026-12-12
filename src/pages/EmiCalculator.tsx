import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { SEO } from "@/components/common/SEO";
import { calculateEmi } from "@/lib/emi";

const money = (n: number) =>
  `NPR ${n.toLocaleString("en-NP", { maximumFractionDigits: 2 })}`;
export default function EmiCalculator() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [planId, setPlanId] = useState("");
  const [price, setPrice] = useState(() => {
    const amount = Number(params.get("price"));
    return Number.isFinite(amount) && amount > 0 && amount <= 10000000
      ? String(amount)
      : "";
  });
  const [down, setDown] = useState("0");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [device, setDevice] = useState(params.get("device") || "");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const attempt = useRef<{ key: string; payload: string } | null>(null);
  const sending = useRef(false);
  const plans = useQuery({
    queryKey: ["verified-emi-plans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("emi_plans")
        .select("*")
        .eq("status", "active")
        .eq("terms_verified", true)
        .order("bank_name");
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  const history = useQuery({
    queryKey: ["my-emi-applications", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("emi_applications")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  const plan = plans.data?.find((p) => p.id === planId);
  let estimate: ReturnType<typeof calculateEmi> | null = null;
  let validation = "";
  if (plan && price) {
    try {
      if (
        Number(price) < plan.min_price ||
        (plan.max_price != null && Number(price) > plan.max_price)
      )
        throw new Error("The price is outside this plan’s range.");
      if (Number(down) < (Number(price) * plan.down_payment_pct) / 100)
        throw new Error(
          `This plan requires at least ${plan.down_payment_pct}% down payment.`,
        );
      estimate = calculateEmi(
        Number(price),
        Number(down),
        plan.interest_rate || 0,
        plan.duration_months,
        plan.processing_fee || 0,
      );
    } catch (e) {
      validation =
        e instanceof Error ? e.message : "Check the entered amounts.";
    }
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    setError("");
    if (!user || !plan || !estimate || !consent) {
      setError("Sign in, choose a valid plan and agree to be contacted.");
      return;
    }
    if (
      name.trim().length < 2 ||
      device.trim().length < 2 ||
      !/^(?:\+?977)?9[78]\d{8}$/.test(phone.replace(/[\s-]/g, ""))
    ) {
      setError("Enter your full name, device and valid Nepal mobile number.");
      return;
    }
    const values = {
      p_plan_id: plan.id,
      p_name: name.trim(),
      p_phone: phone.replace(/[\s-]/g, ""),
      p_device: device.trim(),
      p_price: Number(price),
      p_down_payment: Number(down),
      p_consent: true,
    };
    const serialized = JSON.stringify(values);
    if (attempt.current?.payload !== serialized)
      attempt.current = { key: crypto.randomUUID(), payload: serialized };
    sending.current = true;
    setPending(true);
    try {
      const { data, error } = await supabase.rpc("submit_emi_application", {
        p_id: attempt.current.key,
        ...values,
      });
      if (error) throw error;
      if (!data)
        throw new Error("No inquiry confirmation was received. Please retry.");
      setReceipt(data);
      void history.refetch();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Your inquiry could not be saved. Your details are still here; please retry.",
      );
    } finally {
      sending.current = false;
      setPending(false);
    }
  };
  return (
    <div className="market-shell">
      <SEO
        title="EMI calculator & financing inquiry"
        description="Estimate your device installments and ask about verified financing plans."
        url="/emi-calculator"
      />
      <Header />
      <main id="main-content">
        <PageIntro
          eyebrow="PLAN YOUR PURCHASE"
          title="Find an installment plan that fits."
          description="Compare the down payment, monthly installments and total cost before making an inquiry."
          breadcrumbs={[{ label: "EMI financing" }]}
        />
        <div className="market-container py-10">
          <p className="mb-6 text-sm text-slate-600">
            Estimates use reducing-balance annual interest and a one-time
            processing fee. Eligibility, credit limits, merchant participation
            and final terms must be confirmed by the bank. An inquiry is not a
            loan approval or reservation.
          </p>
          {plans.isLoading ? (
            <p role="status">Loading verified financing plans…</p>
          ) : plans.isError ? (
            <div role="alert">
              Financing plans are temporarily unavailable.{" "}
              <button
                type="button"
                className="underline"
                onClick={() => void plans.refetch()}
              >
                Try again
              </button>
            </div>
          ) : !plans.data?.length ? (
            <div className="market-form-panel p-6">
              <h2 className="text-xl font-bold">
                Financing plans are being updated.
              </h2>
              <p className="my-3">
                Contact a store to check current bank terms and eligibility.
              </p>
              <Link className="market-button market-button-orange" to="/stores">
                Find a store
              </Link>
            </div>
          ) : (
            <div className="grid lg:grid-cols-2 gap-6">
              <form
                onSubmit={submit}
                className="market-form-panel p-6 space-y-5"
              >
                <h2 className="text-xl font-bold">
                  Calculate your installments
                </h2>
                <label className="block">
                  Bank & tenure
                  <select
                    required
                    className="block border rounded-lg p-3 w-full mt-2 bg-white"
                    value={planId}
                    onChange={(e) => {
                      setPlanId(e.target.value);
                      setReceipt("");
                    }}
                  >
                    <option value="">Select a verified plan</option>
                    {plans.data.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.bank_name} · {p.duration_months} months ·{" "}
                        {p.interest_rate || 0}% p.a.
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid sm:grid-cols-2 gap-4">
                  <label>
                    Device price (NPR)
                    <input
                      className="block border rounded-lg p-3 w-full mt-2"
                      type="number"
                      min="1"
                      max="10000000"
                      step="0.01"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </label>
                  <label>
                    Down payment (NPR)
                    <input
                      className="block border rounded-lg p-3 w-full mt-2"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={down}
                      onChange={(e) => setDown(e.target.value)}
                    />
                  </label>
                </div>
                {plan && (
                  <p className="text-sm text-slate-600">
                    Minimum deposit: {plan.down_payment_pct}%. Price range:{" "}
                    {money(plan.min_price)}
                    {plan.max_price != null
                      ? ` – ${money(plan.max_price)}`
                      : " and above"}
                    .{plan.notes && ` ${plan.notes}`}
                  </p>
                )}
                {validation && (
                  <p role="status" className="text-red-700">
                    {validation}
                  </p>
                )}
                <h2 className="text-xl font-bold pt-3">
                  Ask about eligibility
                </h2>
                <label className="block">
                  Device
                  <input
                    maxLength={150}
                    className="block border rounded-lg p-3 w-full mt-2"
                    required
                    value={device}
                    onChange={(e) => setDevice(e.target.value)}
                  />
                </label>
                <label className="block">
                  Full name
                  <input
                    autoComplete="name"
                    maxLength={100}
                    className="block border rounded-lg p-3 w-full mt-2"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label className="block">
                  Mobile number
                  <input
                    type="tel"
                    autoComplete="tel"
                    maxLength={20}
                    className="block border rounded-lg p-3 w-full mt-2"
                    placeholder="98XXXXXXXX"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </label>
                <label className="flex gap-3 text-sm items-start">
                  <input
                    type="checkbox"
                    className="mt-1 h-5 w-5 shrink-0"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  I agree to be contacted about this inquiry and understand
                  financing is subject to the bank’s approval.
                </label>
                {error && (
                  <p role="alert" className="text-red-700">
                    {error}
                  </p>
                )}
                {receipt ? (
                  <div
                    role="status"
                    className="rounded-lg bg-green-50 p-4 break-words"
                  >
                    Inquiry received. Reference: {receipt}. You can follow it
                    below.
                  </div>
                ) : user ? (
                  <button
                    className="market-button market-button-orange"
                    disabled={pending || !estimate || !consent}
                  >
                    {pending ? "Sending inquiry…" : "Submit financing inquiry"}
                  </button>
                ) : (
                  <Link
                    className="market-button market-button-orange"
                    to="/auth?redirect=/emi-calculator"
                  >
                    Sign in to send an inquiry
                  </Link>
                )}
              </form>
              <aside className="market-form-panel p-6 self-start">
                <h2 className="text-xl font-bold mb-5">Your estimated costs</h2>
                {estimate ? (
                  <div className="space-y-5">
                    <dl className="space-y-4">
                      {[
                        ["Monthly installment", estimate.monthly],
                        ["Amount financed", estimate.principal],
                        ["Down payment + fee upfront", estimate.upfront],
                        ["Processing fee", estimate.fee],
                        ["Total interest", estimate.interest],
                        ["Total payable", estimate.total],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="flex flex-wrap justify-between gap-3 border-b pb-3"
                        >
                          <dt>{label}</dt>
                          <dd className="font-bold">{money(Number(value))}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="rounded-xl bg-secondary/30 p-4">
                      <h3 className="font-semibold text-sm mb-2">
                        Amortization preview
                      </h3>
                      <div className="max-h-48 overflow-auto text-xs">
                        <table className="w-full">
                          <thead>
                            <tr className="text-left text-muted-foreground">
                              <th className="py-1">#</th>
                              <th className="py-1">EMI</th>
                              <th className="py-1">Principal</th>
                              <th className="py-1">Interest</th>
                              <th className="py-1">Balance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(() => {
                              const r =
                                (plan?.interest_rate || 0) / 100 / 12;
                              const n = plan?.duration_months || 0;
                              const emi = Number(estimate.monthly);
                              let bal = Number(estimate.principal);
                              const rows: { i: number; emi: number; p: number; int: number; bal: number }[] = [];
                              for (let i = 1; i <= n; i++) {
                                const interest = bal * r;
                                const principal = emi - interest;
                                bal = Math.max(0, bal - principal);
                                rows.push({ i, emi, p: principal, int: interest, bal });
                              }
                              const show = rows.length <= 8 ? rows : [...rows.slice(0, 4), ...rows.slice(-4)];
                              return show.map((row) => (
                                <tr key={row.i} className="border-t border-border/40">
                                  <td className="py-1">{row.i}</td>
                                  <td className="py-1">{money(row.emi)}</td>
                                  <td className="py-1">{money(row.p)}</td>
                                  <td className="py-1">{money(row.int)}</td>
                                  <td className="py-1">{money(row.bal)}</td>
                                </tr>
                              ));
                            })()}
                          </tbody>
                        </table>
                      </div>
                      {plan && plan.duration_months > 8 && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Showing first 4 and last 4 of {plan.duration_months} installments.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p>
                    Select a plan and enter the price and deposit to see the
                    full estimate.
                  </p>
                )}
                <p className="text-sm text-slate-500 mt-5">
                  No payment is collected here. The bank may apply different
                  rounding or additional charges under its final terms.
                </p>
              </aside>
            </div>
          )}
          {plans.data && plans.data.length > 1 && price && Number(price) > 0 && (
            <section className="mt-10">
              <h2 className="text-2xl font-bold mb-4">Compare verified plans</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {plans.data.map((p) => {
                  let m: number | null = null;
                  try {
                    if (
                      Number(price) >= p.min_price &&
                      (p.max_price == null || Number(price) <= p.max_price)
                    ) {
                      const dep = Math.max(
                        Number(down),
                        (Number(price) * p.down_payment_pct) / 100,
                      );
                      m = calculateEmi(
                        Number(price),
                        dep,
                        p.interest_rate || 0,
                        p.duration_months,
                        p.processing_fee || 0,
                      ).monthly;
                    }
                  } catch {
                    m = null;
                  }
                  return (
                    <article
                      key={p.id}
                      className={`market-form-panel p-5 ${p.id === planId ? "ring-2 ring-primary" : ""}`}
                    >
                      <h3 className="font-bold">{p.bank_name}</h3>
                      <p className="text-sm text-slate-600">
                        {p.duration_months} months · {p.interest_rate || 0}% p.a.
                      </p>
                      <p className="mt-3 text-2xl font-bold">
                        {m != null ? money(m) : "—"}
                      </p>
                      <p className="text-xs text-slate-500">per month</p>
                      <p className="text-xs text-slate-500 mt-2">
                        Min deposit {p.down_payment_pct}%
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
          {user && (
            <section className="mt-10">
              <h2 className="text-2xl font-bold mb-4">
                Your financing inquiries
              </h2>
              {history.isError ? (
                <p role="alert">
                  Your inquiry history could not be loaded.{" "}
                  <button
                    className="underline"
                    onClick={() => void history.refetch()}
                  >
                    Retry
                  </button>
                </p>
              ) : history.isLoading ? (
                <p>Loading inquiries…</p>
              ) : history.data?.length ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  {history.data.map((a) => (
                    <article className="market-form-panel p-5" key={a.id}>
                      <h3 className="font-bold">{a.device_name}</h3>
                      <p>{money(a.monthly_estimate)} / month estimate</p>
                      <p className="capitalize">Status: {a.status}</p>
                      <p className="text-xs text-slate-500 break-all mt-2">
                        Reference: {a.id}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <p>No financing inquiries yet.</p>
              )}
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
