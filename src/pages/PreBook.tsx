import { PageIntro } from "@/components/marketplace/PageIntro";
import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Store,
} from "lucide-react";
import { z } from "zod";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { supabase } from "@/integrations/supabase/client";

const bookingSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(100),
  phone: z
    .string()
    .trim()
    .regex(
      /^(?:\+?977[\s-]?)?9[78]\d{8}$/,
      "Enter a valid Nepal mobile number, for example 98XXXXXXXX.",
    ),
  model: z
    .string()
    .trim()
    .min(2, "Tell us which device you’re interested in.")
    .max(150),
  email: z.union([
    z.literal(""),
    z.string().trim().email("Please enter a valid email address."),
  ]),
  storage: z.string().trim().max(50),
  color: z.string().trim().max(50),
  notes: z.string().trim().max(1000),
});

export default function PreBook() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    model: (searchParams.get("model") || "").slice(0,150),
    storage: "",
    color: "",
    notes: "",
  });
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const submitting = useRef(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;
    const result = bookingSchema.safeParse(form);
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    if (!consent) {
      setError("Please agree to be contacted about this inquiry.");
      return;
    }
    submitting.current = true;
    setPending(true);
    setError("");
    const id = crypto.randomUUID();
    try {
      const values = result.data;
      const { error: submitError } = await supabase
        .from("pre_bookings")
        .insert({
          id,
          customer_name: values.name,
          phone: values.phone.replace(/[\s-]/g, ""),
          email: values.email || null,
          model: values.model,
          storage: values.storage || null,
          color: values.color || null,
          notes: values.notes || null,
          city: "Kathmandu",
          delivery_option: "pickup",
          status: "new",
        });
      if (submitError) throw submitError;
      setReference(id);
    } catch {
      setError(
        "Your inquiry couldn’t be sent. Your details are still here — please try again, or contact us.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };
  const field = (
    key: keyof typeof form,
    label: string,
    options: {
      required?: boolean;
      type?: string;
      placeholder?: string;
      maxLength?: number;
    } = {},
  ) => (
    <label className="market-field">
      {label}
      {options.required ? " *" : ""}
      <input
        name={key}
        value={form[key]}
        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        type={options.type || "text"}
        required={options.required}
        maxLength={options.maxLength || 150}
        placeholder={options.placeholder}
        autoComplete={
          key === "name"
            ? "name"
            : key === "phone"
              ? "tel"
              : key === "email"
                ? "email"
                : "off"
        }
      />
    </label>
  );

  return (
    <div className="market-shell">
      <SEO
        title="Pre-Book Your Next Device — Tamrakar Complex"
        description="Ask about your preferred device, storage and colour. Register a pre-booking inquiry with Tamrakar Complex, Kathmandu. No payment required."
        url="/pre-book"
      />
      <Header />
      <main id="main-content">
        <PageIntro
          title="Your next device starts here."
          eyebrow="BE READY FOR WHAT’S NEXT"
          description="Tell us your preferred model and variant. Our team can help you check availability and pre-booking options."
          breadcrumbs={[{ label: "Pre-book" }]}
          image="/marketplace/prebook.webp"
        />
        <div className="market-container market-form-layout">
          <section className="market-form-panel">
            {reference ? (
              <div className="market-booking-success" role="status">
                <CheckCircle2 size={44} />
                <h2>Your inquiry is on its way.</h2>
                <p>
                  Keep this reference when contacting our team about your
                  request.
                </p>
                <code className="break-all text-sm">{reference}</code>
                <p>
                  This is an availability inquiry. A store will need to confirm
                  pricing, eligibility and timing before any booking is agreed.
                </p>
                <Link className="market-button" to="/contact">
                  Contact Our Team
                  <ArrowRight size={17} />
                </Link>
              </div>
            ) : (
              <>
                <h2>Tell us about your next upgrade</h2>
                <p>
                  Fields marked * are required. Sending an inquiry does not
                  reserve stock or require payment.
                </p>
                <form onSubmit={submit}>
                  <div className="market-booking-fields">
                    {field("name", "Full name", {
                      required: true,
                      placeholder: "Your name",
                      maxLength: 100,
                    })}
                    {field("phone", "Mobile number", {
                      required: true,
                      type: "tel",
                      placeholder: "98XXXXXXXX",
                      maxLength: 16,
                    })}
                    <div className="market-field-full">
                      {field("model", "Preferred device", {
                        required: true,
                        placeholder: "Brand and model",
                      })}
                    </div>
                    {field("storage", "Storage / variant", {
                      placeholder: "e.g. 256 GB — optional",
                      maxLength: 50,
                    })}
                    {field("color", "Preferred colour", {
                      placeholder: "Colour — optional",
                      maxLength: 50,
                    })}
                    <div className="market-field-full">
                      {field("email", "Email address", {
                        type: "email",
                        placeholder: "you@example.com — optional",
                        maxLength: 320,
                      })}
                    </div>
                    <label className="market-field market-field-full">
                      Anything else?
                      <textarea
                        name="notes"
                        value={form.notes}
                        onChange={(event) =>
                          setForm({ ...form, notes: event.target.value })
                        }
                        maxLength={1000}
                        placeholder="Your questions or preferred store — optional"
                      />
                    </label>
                  </div>
                  <label className="market-consent">
                    <input
                      type="checkbox"
                      required
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                    />
                    <span>
                      I agree to be contacted about this inquiry and have read
                      the{" "}
                      <Link to="/privacy" className="underline">
                        privacy policy
                      </Link>
                      .
                    </span>
                  </label>
                  {error && (
                    <p className="market-form-error" role="alert">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="market-button"
                    disabled={pending}
                  >
                    {pending ? "Sending inquiry…" : "Send Pre-Booking Inquiry"}
                    <ArrowRight size={17} />
                  </button>
                </form>
              </>
            )}
          </section>
          <aside className="market-booking-aside">
            <span className="market-eyebrow">
              GOOD THINGS ARE WORTH PLANNING
            </span>
            <h2>A little closer to your next favourite.</h2>
            {[
              {
                icon: Smartphone,
                title: "Your device, your choice",
                copy: "Share the exact model, colour and storage you’re looking for.",
              },
              {
                icon: Store,
                title: "Local knowledge",
                copy: "Check availability and booking options with the Tamrakar team.",
              },
              {
                icon: ShieldCheck,
                title: "No payment required",
                copy: "Confirm the details with your store before making a commitment.",
              },
              {
                icon: MessageCircle,
                title: "Stay in touch",
                copy: "Use your inquiry reference when contacting support for an update.",
              },
            ].map(({ icon: Icon, title, copy }) => (
              <div key={title}>
                <Icon size={25} />
                <span>
                  <strong>{title}</strong>
                  <p>{copy}</p>
                </span>
              </div>
            ))}
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
