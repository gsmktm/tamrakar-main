import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { CheckCircle2, Loader2, ShieldCheck, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { SafeImage } from "@/components/common/SafeImage";
import { useAuth } from "@/hooks/useAuth";
import { useRepairDevices } from "@/hooks/useRepair";
import { supabase } from "@/integrations/supabase/client";
import { createRepairRequest, getEligibleRepairStores, isValidRepairDate, RepairConfirmationError } from "@/services/repairService";
import { isValidNepalPhone } from "@/lib/security";
import { getErrorMessage } from "@/lib/utils";

const uuid = z.string().uuid();
const issues = [
  ["screen", "Screen / display"], ["battery", "Battery / power"],
  ["charging", "Charging port"], ["keyboard", "Keyboard / trackpad"],
  ["camera", "Camera"], ["audio", "Sound / microphone"],
  ["water_damage", "Liquid damage"], ["software", "Software / startup"],
  ["other", "Other / not sure"],
] as const;
const formSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  phone: z.string().refine(isValidNepalPhone, "Enter a valid Nepal mobile number"),
  email: z.string().trim().email("Enter a valid email address").or(z.literal("")),
  device_brand: z.string().trim().min(1, "Enter the device brand").max(80),
  device_model: z.string().trim().min(1, "Enter the model name").max(120),
  category: z.string().trim().max(80),
  issue_type: z.string().refine(value => issues.some(([id]) => id === value), "Choose an issue"),
  description: z.string().trim().min(10, "Describe the issue in at least 10 characters").max(2400),
  preferred_date: z.string().refine(isValidRepairDate, "Choose today or a future date"),
  assigned_store_id: z.string().uuid().or(z.literal("")),
  consent: z.boolean().refine(Boolean, "Please agree to share these details for your repair request"),
});
type FormValues = z.infer<typeof formSchema>;

export default function CustomRepairRequest() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [submitError, setSubmitError] = useState("");
  const [confirmationUncertain, setConfirmationUncertain] = useState(false);
  const [confirmation, setConfirmation] = useState<{ token: string; model: string } | null>(null);
  const submitting = useRef(false);
  const productParam = params.get("product");
  const productId = uuid.safeParse(productParam).success ? productParam : null;
  const guideId = uuid.safeParse(params.get("guide")).success ? params.get("guide") : null;
  const storeParam = params.get("store") || params.get("store_id");
  const { data: devices = [] } = useRepairDevices();
  const productQuery = useQuery({
    queryKey: ["repair-booking-product", productId],
    enabled: Boolean(productId),
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id,name,brand,category,image").eq("id", productId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const storesQuery = useQuery({ queryKey: ["eligible-repair-stores"], queryFn: getEligibleRepairStores, retry: 1 });
  const guideQuery = useQuery({
    queryKey: ["repair-booking-guide", guideId],
    enabled: Boolean(guideId),
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.from("repair_guides").select("id,device_id").eq("id", guideId!).eq("published", true).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const product = productQuery.data;
  const initialIssue = (params.get("issue") || params.get("service") || "").slice(0, 200);
  const issueId = issues.find(([id]) => initialIssue.toLowerCase().includes(id.replace("_", " ")) || initialIssue === id)?.[0] || "other";
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: user?.user_metadata?.display_name || user?.user_metadata?.full_name || "",
      phone: user?.user_metadata?.phone || "", email: user?.email || "",
      device_brand: "", device_model: "", category: (params.get("category") || "").slice(0, 80),
      issue_type: issueId, description: initialIssue ? `Reported issue: ${initialIssue}` : "",
      preferred_date: "", assigned_store_id: "", consent: false,
    },
  });
  const { setValue, getFieldState } = form;
  const selectedBrand = form.watch("device_brand");
  const selectedModel = form.watch("device_model");
  const selectedIssue = form.watch("issue_type");
  const prefilledDevice = devices.find(device => device.slug === params.get("device") || device.id === params.get("device"))
    || devices.find(device => device.id === guideQuery.data?.device_id);
  useEffect(() => {
    if (!user) return;
    const contact = {
      name: user.user_metadata?.display_name || user.user_metadata?.full_name || "",
      phone: user.user_metadata?.phone || "",
      email: user.email || "",
    };
    for (const field of ["name", "phone", "email"] as const) {
      if (!getFieldState(field).isDirty) setValue(field, contact[field]);
    }
  }, [user, setValue, getFieldState]);
  useEffect(() => {
    const source = product || prefilledDevice;
    if (!source) return;
    if (!getFieldState("device_brand").isDirty) setValue("device_brand", source.brand || "");
    if (!getFieldState("device_model").isDirty) setValue("device_model", source.name);
    if (product && !getFieldState("category").isDirty) setValue("category", product.category);
  }, [product, prefilledDevice, setValue, getFieldState]);
  useEffect(() => {
    if (storeParam && storesQuery.data?.some(store => store.id === storeParam) && !getFieldState("assigned_store_id").isDirty) setValue("assigned_store_id", storeParam);
  }, [storeParam, storesQuery.data, setValue, getFieldState]);

  async function onSubmit(values: FormValues) {
    if (submitting.current || confirmationUncertain) return;
    submitting.current = true;
    setSubmitError("");
    try {
      const catalogMatch = product && product.name === values.device_model && (product.brand || "") === values.device_brand ? product : null;
      const repairDevice = devices.find(device => device.brand === values.device_brand && device.name === values.device_model);
      const result = await createRepairRequest({
        user_id: user?.id ?? null, name: values.name, phone: values.phone, email: values.email || null,
        device_brand: values.device_brand, device_model: values.device_model, issue_type: values.issue_type,
        description: [values.description, values.category && `Device category: ${values.category}`, catalogMatch && `Catalog product: ${catalogMatch.id}`, "Customer agreed to share contact and device details with the assigned repair store."].filter(Boolean).join("\n"),
        preferred_date: values.preferred_date || null,
        assigned_store_id: values.assigned_store_id || null,
        guide_id: guideQuery.data?.device_id === repairDevice?.id ? guideQuery.data?.id : null,
        device_id: repairDevice?.id || null,
      });
      const token = result.public_tracking_token || result.tracking_id;
      if (!token) throw new RepairConfirmationError();
      setConfirmation({ token, model: values.device_model });
    } catch (error) {
      if (error instanceof RepairConfirmationError) setConfirmationUncertain(true);
      setSubmitError(getErrorMessage(error));
    } finally {
      submitting.current = false;
    }
  }

  return <div className="market-shell min-h-screen flex flex-col">
    <SEO title="Request a Device Repair" description="Request repair for a phone, Mac, laptop, iPad or tablet. Share the issue and review the technician’s quote before work begins." url="/repair/custom" />
    <Header />
    <main className="flex-1">
      <PageIntro eyebrow="TAMRAKAR REPAIR DESK" title="Tell us what needs fixing" description="Phones, Macs, laptops and tablets. Send the details; a repair store will confirm compatibility, inspection and price." breadcrumbs={[{ label: "Repairs", to: "/repair" }, { label: "Request repair" }]} />
      {confirmation ? <section className="market-container py-10" aria-live="polite">
        <div className="market-booking-success"><CheckCircle2 className="h-8 w-8 text-[#208251] shrink-0" /><div>
          <h2 className="text-xl font-bold">Repair request received</h2>
          <p className="mt-2">{confirmation.model} · Save your private tracking reference:</p>
          <p className="mt-2 font-mono break-all">{confirmation.token}</p>
          <p className="mt-3 text-sm text-muted-foreground">The store will confirm the appointment and inspection terms. No repair is authorized until you approve its quote.</p>
        </div></div>
        <Button asChild className="market-button mt-5"><Link to={`/repair/track?id=${encodeURIComponent(confirmation.token)}`}>Track repair request</Link></Button>
      </section> : <section className="market-form-layout">
        <div className="market-form-panel min-w-0">
          {productId && productQuery.isLoading && <p role="status" className="mb-5 text-sm">Loading your selected device…</p>}
          {productParam && (!productId || productQuery.isError || (!productQuery.isLoading && !product)) && <div role="status" className="mb-5 rounded-lg border p-4 text-sm">
            We couldn’t load that product. Enter its brand and model below, or <Link className="underline" to="/repair">choose another device</Link>.
            {productQuery.isError && <Button type="button" variant="link" onClick={() => productQuery.refetch()}>Try again</Button>}
          </div>}
          {product && selectedModel === product.name && <div className="mb-6 flex items-center gap-4 rounded-lg border p-4">
            {product.image && <SafeImage src={product.image} alt="" className="h-16 w-16 object-contain" />}
            <div className="min-w-0"><p className="text-xs text-muted-foreground">Selected from the catalog</p><p className="font-semibold break-words">{product.name}</p><p className="text-sm text-muted-foreground">{product.category}</p></div>
            <Link to="/repair" className="ml-auto text-sm underline shrink-0">Change</Link>
          </div>}
          <Form {...form}><form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <fieldset disabled={form.formState.isSubmitting} className="space-y-5">
              <legend className="mb-4 text-lg font-bold">1. Device and problem</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField control={form.control} name="device_brand" render={({ field }) => <FormItem><FormLabel>Device brand</FormLabel><FormControl><Input {...field} list="repair-brands" maxLength={80} placeholder="Apple, Samsung, Dell…" /></FormControl><FormMessage /></FormItem>} />
                <datalist id="repair-brands">{[...new Set(["Apple", "Samsung", "Lenovo", "Dell", "HP", "Asus", "Acer", ...devices.map(device => device.brand)])].filter(Boolean).sort().map(brand => <option key={brand} value={brand} />)}</datalist>
                <FormField control={form.control} name="device_model" render={({ field }) => <FormItem><FormLabel>Device model</FormLabel><FormControl><Input {...field} list="repair-models" maxLength={120} placeholder="e.g. MacBook Air M2, iPad Air" /></FormControl><FormMessage /></FormItem>} />
                <datalist id="repair-models">{[...new Set(devices.filter(device => device.brand === selectedBrand).map(device => device.name))].map(name => <option key={name} value={name} />)}</datalist>
                <FormField control={form.control} name="category" render={({ field }) => <FormItem className="sm:col-span-2"><FormLabel>Device type (optional)</FormLabel><FormControl><Input {...field} maxLength={80} placeholder="Phone, Mac, laptop, iPad, tablet or other" /></FormControl><FormMessage /></FormItem>} />
              </div>
              <FormField control={form.control} name="issue_type" render={() => <FormItem><FormLabel asChild><legend>Primary issue</legend></FormLabel><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{issues.map(([id, label]) => <button key={id} type="button" aria-pressed={selectedIssue === id} onClick={() => setValue("issue_type", id, { shouldDirty: true, shouldValidate: true })} className={`min-h-12 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${selectedIssue === id ? "border-[#ff681d] bg-orange-50 text-[#071629]" : "border-border hover:border-[#ff681d]"}`}>{label}</button>)}</div><FormMessage /></FormItem>} />
              <FormField control={form.control} name="description" render={({ field }) => <FormItem><FormLabel>What happened?</FormLabel><FormControl><Textarea {...field} rows={4} maxLength={2400} placeholder="Tell us the symptoms, when they started and any previous damage." /></FormControl><p className="text-xs text-muted-foreground">Do not include passwords, PINs or account recovery codes.</p><FormMessage /></FormItem>} />
            </fieldset>
            <fieldset disabled={form.formState.isSubmitting} className="space-y-5 border-t pt-5">
              <legend className="pt-5 text-lg font-bold">2. Contact and visit preference</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField control={form.control} name="name" render={({ field }) => <FormItem><FormLabel>Full name</FormLabel><FormControl><Input {...field} autoComplete="name" maxLength={120} /></FormControl><FormMessage /></FormItem>} />
                <FormField control={form.control} name="phone" render={({ field }) => <FormItem><FormLabel>Nepal mobile number</FormLabel><FormControl><Input {...field} type="tel" autoComplete="tel" placeholder="98XXXXXXXX" /></FormControl><FormMessage /></FormItem>} />
                <FormField control={form.control} name="email" render={({ field }) => <FormItem><FormLabel>Email (optional)</FormLabel><FormControl><Input {...field} type="email" autoComplete="email" /></FormControl><FormMessage /></FormItem>} />
                <FormField control={form.control} name="preferred_date" render={({ field }) => <FormItem><FormLabel>Preferred visit date (optional)</FormLabel><FormControl><Input {...field} type="date" min={format(new Date(), "yyyy-MM-dd")} /></FormControl><p className="text-xs text-muted-foreground">A preference, subject to store confirmation.</p><FormMessage /></FormItem>} />
                <FormField control={form.control} name="assigned_store_id" render={({ field }) => <FormItem className="sm:col-span-2"><FormLabel>Preferred repair store</FormLabel><FormControl><select {...field} className="flex min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Help me find a suitable store</option>{storesQuery.data?.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}</select></FormControl><FormMessage />
                  {storesQuery.isError && <p className="text-xs text-muted-foreground">Store choices are unavailable. You can still request help finding a store.</p>}
                  {storeParam && storesQuery.data && !storesQuery.data.some(store => store.id === storeParam) && <p className="text-xs text-muted-foreground">The linked store is not accepting repair requests. Choose another store or let us help.</p>}
                </FormItem>} />
              </div>
              <FormField control={form.control} name="consent" render={({ field }) => <FormItem><div className="flex items-start gap-3 rounded-lg bg-muted/40 p-4"><FormControl><input type="checkbox" checked={field.value} onChange={event => field.onChange(event.target.checked)} onBlur={field.onBlur} ref={field.ref} className="mt-1 h-4 w-4 accent-orange-600 shrink-0" /></FormControl><FormLabel className="font-normal leading-relaxed">I agree to share my contact and device details with Tamrakar Complex and the assigned repair store to arrange this request. I will review the inspection terms and quote before authorizing work.</FormLabel></div><FormMessage /></FormItem>} />
            </fieldset>
            {submitError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{submitError}</p>}
            {confirmationUncertain && <Link className="block text-sm underline" to="/contact">Contact support about this request</Link>}
            <Button type="submit" className="market-button w-full" disabled={confirmationUncertain || form.formState.isSubmitting || Boolean(productId && productQuery.isLoading)}>{form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Send repair request</Button>
            <p className="text-center text-xs text-muted-foreground">No payment now. The store confirms availability and costs after assessment.</p>
          </form></Form>
        </div>
        <aside className="market-booking-aside self-start">
          <Wrench className="mb-4 h-6 w-6 text-[#ff681d]" aria-hidden />
          <h2 className="text-lg font-bold">What happens next</h2>
          <ol className="mt-5 space-y-5 text-sm"><li><strong>1. Request received</strong><p className="mt-1 text-muted-foreground">Save your tracking reference to follow updates privately.</p></li><li><strong>2. Device assessed</strong><p className="mt-1 text-muted-foreground">The store confirms its ability to repair your model, the visit and any diagnosis fee.</p></li><li><strong>3. You approve the quote</strong><p className="mt-1 text-muted-foreground">Review the parts, price, turnaround and warranty with the store before work starts.</p></li></ol>
          <div className="mt-6 border-t pt-5"><ShieldCheck className="mb-2 h-5 w-5 text-[#ff681d]" aria-hidden /><p className="text-sm text-muted-foreground">Back up your data where possible. Keep your passwords and recovery codes private.</p></div>
          <Link to="/repair/track" className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold underline">Already requested a repair? Track it</Link>
        </aside>
      </section>}
    </main><Footer />
  </div>;
}
