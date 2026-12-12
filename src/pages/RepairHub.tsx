import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, BatteryCharging, Camera, ClipboardCheck, Cpu, Droplets, MapPin, MonitorSmartphone, PackageCheck, Search, Wrench, Zap, Smartphone, Laptop, Tablet, Headphones, Watch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DiagnosticsFlow } from "@/components/repair/DiagnosticsFlow";
import { RepairProductCatalog } from "@/components/repair/RepairProductCatalog";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { repairRequestUrl, type RepairCatalogCategory } from "@/lib/repairCatalog";

import "@/styles/repair-hub.css";

const DEVICE_CATEGORIES = [
  { id: "all", label: "All devices", icon: MonitorSmartphone },
  { id: "phones", label: "Phones", icon: Smartphone },
  { id: "computers", label: "Mac & Laptops", icon: Laptop },
  { id: "tablets", label: "iPad & Tablets", icon: Tablet },
  { id: "wearables", label: "Watches", icon: Watch },
  { id: "audio", label: "Audio", icon: Headphones },
] as const;

const ISSUES = [
  { id: "screen", label: "Screen & display", icon: MonitorSmartphone },
  { id: "battery", label: "Battery & power", icon: BatteryCharging },
  { id: "charging", label: "Charging port", icon: Zap },
  { id: "camera", label: "Camera & audio", icon: Camera },
  { id: "water_damage", label: "Liquid damage", icon: Droplets },
  { id: "software", label: "Software & startup", icon: Cpu },
];

export default function RepairHub() {
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<RepairCatalogCategory>("all");
  const [selectedIssue, setSelectedIssue] = useState<string>(() => {
    const supplied = searchParams.get("issue") ?? "";
    return ISSUES.find((item) => item.id === supplied)?.label ?? supplied.slice(0, 200);
  });

  return (
    <div className="market-shell repair-hub min-h-screen flex flex-col">
      <SEO title="Device Repairs | Tamrakar Complex" description="Request a repair for your phone, MacBook, laptop or tablet at Tamrakar Complex. Identify your device, review the quote and track your request." url="/repair" />
      <Header />
      <main className="flex-1">
        <section className="repair-desk-hero">
          <div className="market-container repair-desk-hero-grid">
            <div className="repair-desk-intro">
              <nav className="repair-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden>/</span><span aria-current="page">Repairs</span></nav>
              <p className="repair-kicker">Tamrakar Complex · New Road</p>
              <h1>Keep the device.<br /><span>Fix the problem.</span></h1>
              <p className="repair-desk-description">A cracked screen. A tired battery. A laptop that won’t start. Tell us what happened and request an assessment from a local repair team.</p>
              <div className="repair-hero-actions"><Button asChild><a href="#repair-devices">Find my device <ArrowRight size={17} aria-hidden /></a></Button><Button asChild variant="outline"><Link to="/repair/track">Track a repair</Link></Button></div>
              <p className="repair-desk-note">Phone · Mac & laptop · iPad & tablet · Watch · Audio</p>
            </div>
            <div className="repair-desk-visual"><img src="/marketplace/repair.webp" alt="Device repair tools and opened phones on a workbench" width="680" height="460" fetchPriority="high" /><div><Wrench size={20} aria-hidden /><span><strong>Start with an assessment</strong><small>Confirm the work and cost before repair.</small></span></div></div>
          </div>
        </section>

        <div className="repair-quick-links market-container" aria-label="Repair services">
          <Link to="/repair/custom"><ClipboardCheck size={22} aria-hidden /><span><strong>Describe your issue</strong><small>Not sure of your model? Start here.</small></span><ArrowRight size={16} aria-hidden /></Link>
          <Link to="/stores?service=repair"><MapPin size={22} aria-hidden /><span><strong>Find a repair store</strong><small>Check location and contact details.</small></span><ArrowRight size={16} aria-hidden /></Link>
          <Link to="/unlocking"><PackageCheck size={22} aria-hidden /><span><strong>Account & unlock help</strong><small>Explore recovery and service options.</small></span><ArrowRight size={16} aria-hidden /></Link>
        </div>

        <section id="repair-category" className="repair-section market-container" aria-labelledby="repair-category-title">
          <div className="repair-section-heading">
            <div><p className="repair-kicker">Start with your device</p><h2 id="repair-category-title">Choose your device type.</h2></div>
          </div>
          <div className="repair-category-chip-grid" role="group" aria-label="Device type">
            {DEVICE_CATEGORIES.map((item) => (
              <button key={item.id} type="button" aria-pressed={selectedCategory === item.id} onClick={() => { setSelectedCategory(item.id); }}
                className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${selectedCategory === item.id ? "border-orange-400 bg-orange-50" : "border-border bg-card hover:border-orange-400/50"}`}>
                <div className="flex items-center gap-3"><item.icon size={20} className={selectedCategory === item.id ? "text-orange-700" : "text-slate-500"} aria-hidden /><span className={selectedCategory === item.id ? "font-bold text-slate-900" : "text-slate-700"}>{item.label}</span></div>
                {selectedCategory === item.id && <ArrowRight size={14} className="text-orange-600 shrink-0" aria-hidden />}
              </button>
            ))}
          </div>
        </section>

        <section className="repair-section repair-issue-section market-container" aria-labelledby="repair-issues-title">
          <div className="repair-section-heading"><div><p className="repair-kicker">What needs attention?</p><h2 id="repair-issues-title">Choose an issue.</h2></div></div>
          <div className="repair-issue-grid">{ISSUES.map((issue) => <button key={issue.id} type="button" aria-pressed={selectedIssue === issue.label || selectedIssue === issue.id} onClick={() => setSelectedIssue(selectedIssue === issue.label || selectedIssue === issue.id ? "" : issue.label)}><issue.icon size={23} aria-hidden /><span>{issue.label}</span></button>)}</div>
          {selectedIssue && <div className="repair-selected-issue"><span>Selected: <strong>{selectedIssue}</strong></span><button type="button" onClick={() => setSelectedIssue("")}>Clear</button><Link to={repairRequestUrl(undefined, selectedIssue)}>Request assessment <ArrowRight size={15} aria-hidden /></Link></div>}
        </section>

        <RepairProductCatalog key={selectedCategory} issue={selectedIssue} category={selectedCategory} />

        <section className="repair-section market-container" aria-labelledby="repair-diagnostics-title">
          <div className="repair-section-heading"><div><p className="repair-kicker">Before you book</p><h2 id="repair-diagnostics-title">Understand the symptoms.</h2></div><Search size={24} aria-hidden /></div>
          <DiagnosticsFlow />
        </section>

        <section className="repair-process-section"><div className="market-container repair-section">
          <div className="repair-section-heading"><div><p className="repair-kicker">From request to collection</p><h2>A clear next step, at every stage.</h2></div><Link to="/repair/track">Track your request <ArrowRight size={16} aria-hidden /></Link></div>
          <ol className="repair-process-grid">{[
            ["Tell us the problem", "Choose your device and share the symptoms, contact details and preferred service option."],
            ["Review the assessment", "The repair team checks the device and confirms parts, estimated cost and timing."],
            ["Approve the quote", "Review the proposed work before agreeing. Inspection or pickup charges should be confirmed with the store."],
            ["Follow the progress", "Use your repair reference to check status. Confirm collection and any repair warranty with the store."],
          ].map(([title, description], index) => <li key={title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{description}</p></li>)}</ol>
        </div></section>

        <section className="repair-section repair-before-visit market-container" aria-labelledby="repair-prepare-title"><div><p className="repair-kicker">Before handing over your device</p><h2 id="repair-prepare-title">A little preparation helps.</h2><p>Back up your files if the device works. Note the symptoms and remove personal accessories. Ask the store about data handling, diagnostic charges and parts warranty.</p></div><div><h3>Can’t find your exact model?</h3><p>Enter the model and problem yourself. The team will confirm whether the repair is available.</p><Button asChild><Link to={repairRequestUrl(undefined, selectedIssue)}>Request a repair <ArrowRight size={16} aria-hidden /></Link></Button></div></section>
      </main>
      <Footer />
    </div>
  );
}
