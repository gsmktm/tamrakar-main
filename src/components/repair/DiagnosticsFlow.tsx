import { useState } from "react";
import { Smartphone, Battery, Zap, Wifi, Volume2, Camera, ShieldAlert, Thermometer, ArrowLeft, ArrowRight, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useDiagnosticsBySymptom } from "@/hooks/useRepairDiagnostics";
import { repairRequestUrl } from "@/lib/repairCatalog";

const SYMPTOMS = [
  { id: "power", label: "Power & startup", icon: Zap },
  { id: "battery", label: "Battery & Charging", icon: Battery },
  { id: "screen", label: "Display & touch", icon: Smartphone },
  { id: "audio", label: "Sound & audio", icon: Volume2 },
  { id: "connectivity", label: "Wi-Fi & network", icon: Wifi },
  { id: "camera", label: "Camera & flash", icon: Camera },
  { id: "heat", label: "Overheating", icon: Thermometer },
  { id: "security", label: "Software & lock", icon: ShieldAlert },
];

export function DiagnosticsFlow() {
  const [selectedSymptom, setSelectedSymptom] = useState<string | null>(null);
  const { data: diagnoses = [], isLoading, isError, refetch } = useDiagnosticsBySymptom(selectedSymptom);
  const symptom = SYMPTOMS.find((item) => item.id === selectedSymptom);

  return <div className="space-y-5">
    <p className="text-sm leading-relaxed text-slate-600">Choose a symptom for published troubleshooting advice. This does not test your device or replace an assessment by a technician.</p>
    {!selectedSymptom ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{SYMPTOMS.map((item) => <button key={item.id} type="button" onClick={() => setSelectedSymptom(item.id)} className="flex min-h-16 items-center gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-800 hover:border-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"><item.icon className="h-5 w-5 shrink-0 text-orange-700" aria-hidden /><span>{item.label}</span></button>)}</div> : <>
      <div className="flex flex-wrap items-center gap-4"><Button variant="outline" onClick={() => setSelectedSymptom(null)} className="min-h-11 gap-2"><ArrowLeft size={16} aria-hidden /> All symptoms</Button><h3 className="font-semibold">{symptom?.label}</h3></div>
      {isLoading ? <p role="status" className="py-8 text-sm text-slate-600">Loading troubleshooting advice…</p> : isError ? <div role="alert" className="space-y-4 rounded-md border p-5"><h4 className="font-semibold">Troubleshooting advice is unavailable</h4><p className="text-sm text-slate-600">Try again, or include this symptom in a repair request.</p><div className="flex flex-wrap gap-3"><Button onClick={() => refetch()}>Try again</Button><Button variant="outline" asChild><Link to={repairRequestUrl(undefined, symptom?.label)}>Request an assessment</Link></Button></div></div> : diagnoses.length ? <div className="space-y-4">{diagnoses.map((diagnosis) => <article key={diagnosis.id} className="grid overflow-hidden rounded-md border border-slate-200 md:grid-cols-[1fr_230px]"><div className="space-y-4 p-5 md:p-6"><h4 className="flex items-start gap-2 text-lg font-semibold">{diagnosis.severity === "high" && <AlertTriangle size={20} className="mt-1 shrink-0 text-orange-700" aria-label="Needs professional attention" />}{diagnosis.title}</h4><div><h5 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">What you may notice</h5><p className="text-sm leading-relaxed text-slate-700">{diagnosis.symptom_description}</p></div><div><h5 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Published advice</h5><p className="text-sm leading-relaxed text-slate-700">{diagnosis.solution_description}</p></div></div><aside className="flex flex-col justify-center gap-4 border-t border-slate-200 bg-slate-50 p-5 md:border-l md:border-t-0"><div><p className="text-xs text-slate-600">Indicative repair cost</p><p className="mt-1 font-semibold">{diagnosis.cost_range || "Quote after inspection"}</p><p className="mt-2 text-xs leading-relaxed text-slate-500">Actual cost depends on your model, parts and the assessment.</p></div><Button asChild className="min-h-11 gap-2"><Link to={repairRequestUrl(undefined, diagnosis.title)}>Request repair <ArrowRight size={15} aria-hidden /></Link></Button></aside></article>)}</div> : <div className="space-y-3 rounded-md border bg-slate-50 p-6"><h4 className="font-semibold">No published advice for this symptom yet.</h4><p className="text-sm text-slate-600">Describe the problem and request an assessment for your device.</p><Button asChild><Link to={repairRequestUrl(undefined, symptom?.label)}>Request an assessment</Link></Button></div>}
    </>}
  </div>;
}
