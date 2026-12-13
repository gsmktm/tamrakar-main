import { PageIntro } from "@/components/marketplace/PageIntro";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/components/ui/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, Mail, MapPin, Phone, MessageCircle, Facebook, Instagram, Youtube, MessageCircle as WhatsAppIcon, X, Music } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { getErrorMessage } from "@/lib/utils";
import { submitContactMessage } from "@/services/submissionService";
import { readAppSettings } from "@/lib/siteSettings";
import { normalizePhone } from "@/lib/security";
import { Link, useSearchParams } from "react-router-dom";

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name is required")
    .max(120, "Keep your name under 120 characters"),
  email: z.string().trim().email("Invalid email address").max(254),
  subject: z
    .string()
    .trim()
    .min(5, "Subject must be at least 5 characters")
    .max(180),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(3000),
});

export default function ContactUs() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    error: boolean;
    text: string;
  } | null>(null);
  const [contactInfo, setContactInfo] = useState(
    readAppSettings().contact_info,
  );
  const [searchParams] = useSearchParams();
  const requestedModel = searchParams.get("model")?.trim() ?? "";
  const requestedVariant = searchParams.get("variant")?.trim() ?? "";
  const isBuyingInquiry =
    searchParams.get("intent") === "buy" && Boolean(requestedModel);

  useEffect(() => {
    const sync = () => setContactInfo(readAppSettings().contact_info);
    window.addEventListener("app-settings-update", sync);
    return () => window.removeEventListener("app-settings-update", sync);
  }, []);

  const whatsappNumber = normalizePhone(contactInfo.whatsapp).replace(
    /[^0-9]/g,
    "",
  );
  const mobileDigits = whatsappNumber.replace(/^977/, "");
  const displayMobile = `+977-${mobileDigits}`;
  const landline = contactInfo.phone || "+977-015351731";

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: isBuyingInquiry
        ? `Buying request: ${requestedModel}`.slice(0, 180)
        : (searchParams.get("subject") ?? "").slice(0, 180),
      message: isBuyingInquiry
        ? `I want to buy ${requestedModel}${requestedVariant ? ` (${requestedVariant})` : ""}. Please confirm stock, store, warranty, and final price.`
        : "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setFeedback(null);
    try {
      await submitContactMessage({
        name: values.name,
        email: values.email,
        subject: values.subject,
        message: values.message,
      });

      toast({
        title: "Message Sent!",
        description:
          "Thank you for contacting us. We will get back to you shortly.",
      });
      setFeedback({
        error: false,
        text: "Your message was sent. Keep your email available for a response from the support team.",
      });
      form.reset();
    } catch (error: unknown) {
      setFeedback({
        error: true,
        text: "Your message could not be sent. Your details are still here; please try again.",
      });
      toast({
        title: "Error",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Contact Tamrakar Complex"
        description="Reach Tamrakar Complex for gadget buying, selling, repair, and support inquiries in Nepal."
        url="/contact-us"
        keywords={[
          "contact Tamrakar",
          "gadget support Nepal",
          "repair inquiry",
          "store inquiry",
        ]}
      />
      <Header />
      <PageIntro
        title="Let’s get you to the right place."
        eyebrow="CONTACT & SUPPORT"
        description="Need help finding a device, a store, or an existing request? Get in touch with the Tamrakar Complex team."
        breadcrumbs={[{ label: "Contact" }]}
      />

      <main className="flex-1 min-w-0 w-full container py-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:mb-16">
          <div className="min-w-0">
            <div className="space-y-8">
              <div className="flex items-start gap-4">
                <div className="shrink-0 rounded-full bg-primary/10 p-3">
                  <MapPin className="h-6 w-6 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-semibold mb-1">
                    Visit Our Complex
                  </h3>
                  <p className="text-muted-foreground">
                    Tamrakar Complex, New Road, Kathmandu
                  </p>
                  <p className="text-sm text-primary mt-2 font-medium">
                    Located in the heart of Kathmandu's tech district.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="shrink-0 rounded-full bg-primary/10 p-3">
                  <Phone className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0 break-words">
                  <h3 className="text-xl font-semibold mb-1">
                    Customer Support
                  </h3>
                  <a
                    className="text-muted-foreground underline"
                    href={`tel:${landline.replace(/[^+\d]/g, "")}`}
                  >
                    Call {landline}
                  </a>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <p className="text-muted-foreground">
                      Mobile/WhatsApp: {displayMobile}
                    </p>
                    <a
                      href={`https://api.whatsapp.com/send?phone=${whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 px-3 py-2 rounded-full bg-[#25D366] text-[#071629] text-sm font-medium hover:bg-[#1dbc59] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Chat Now
                    </a>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2 italic">
                    Contact the store to confirm today’s opening hours.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="shrink-0 rounded-full bg-primary/10 p-3">
                  <Mail className="h-6 w-6 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-semibold mb-1">
                    Email Correspondence
                  </h3>
                  <a
                    className="text-muted-foreground underline break-all"
                    href={`mailto:${contactInfo.email}`}
                  >
                    {contactInfo.email}
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-8 p-5 rounded-lg bg-secondary border">
              <h3 className="font-bold">Before you visit</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Opening hours, stock, warranty, and services vary by store.
                Confirm your visit with the shop directly.
              </p>
            </div>

            <div className="mt-8">
              <h2 className="text-2xl font-bold mb-6 text-center">Follow Us</h2>
              <div className="flex flex-wrap justify-center gap-4">
                <a
                  href="https://www.facebook.com/etamrakar"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                  aria-label="Follow us on Facebook"
                >
                  <Facebook className="h-5 w-5" />
                  <span className="font-medium">Facebook</span>
                </a>
                <a
                  href="https://x.com/tamrakarcomplex"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black text-white hover:bg-gray-800 transition-colors"
                  aria-label="Follow us on X"
                >
                  <X className="h-5 w-5" />
                  <span className="font-medium">X</span>
                </a>
                <a
                  href="https://www.instagram.com/tamrakarcomplex"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90 transition-colors"
                  aria-label="Follow us on Instagram"
                >
                  <Instagram className="h-5 w-5" />
                  <span className="font-medium">Instagram</span>
                </a>
                <a
                  href="https://www.tiktok.com/@tamrakarcomplex"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black text-white hover:bg-gray-800 transition-colors"
                  aria-label="Follow us on TikTok"
                >
                  <Music className="h-5 w-5" />
                  <span className="font-medium">TikTok</span>
                </a>
                <a
                  href="https://www.youtube.com/@tamrakarcomplex"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors"
                  aria-label="Follow us on YouTube"
                >
                  <Youtube className="h-5 w-5" />
                  <span className="font-medium">YouTube</span>
                </a>
                <a
                  href="https://wa.me/message/OSSCEN6A4K3MI1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#25D366] text-[#071629] hover:bg-[#1dbc59] font-medium"
                  aria-label="Chat on WhatsApp"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  <span className="font-medium">WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <Card className="min-w-0 shadow-lg border-primary/10">
            <CardHeader className="bg-primary/5">
              <CardTitle className="text-2xl">
                {isBuyingInquiry
                  ? `Buy ${requestedModel}`
                  : "Send a Digital Inquiry"}
              </CardTitle>
              <CardDescription className="text-base">
                {isBuyingInquiry
                  ? "Send this request and our team will confirm availability and connect you with a suitable store."
                  : "Use the form below for marketplace assistance, store verification, or repair tracking inquiries."}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input
                              autoComplete="name"
                              maxLength={120}
                              placeholder="Your full name"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              autoComplete="email"
                              maxLength={254}
                              placeholder="you@example.com"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="subject"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Inquiry Subject</FormLabel>
                        <FormControl>
                          <Input
                            maxLength={180}
                            placeholder="e.g., Repair Status, Store Partnership"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Message</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Please provide details about your inquiry..."
                            maxLength={3000}
                            className="min-h-[150px] resize-y"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <label className="flex items-start gap-3 text-sm leading-relaxed">
                    <input
                      type="checkbox"
                      required
                      className="mt-1 h-4 w-4 accent-orange-600"
                    />
                    I agree to be contacted about this inquiry.
                  </label>
                  {feedback && (
                    <p
                      role={feedback.error ? "alert" : "status"}
                      className="rounded-lg border p-3 text-sm"
                    >
                      {feedback.text}
                    </p>
                  )}
                  <Button
                    type="submit"
                    className="w-full hero-gradient h-12 text-lg font-semibold"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    ) : null}
                    Submit Message
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="mt-20 grid grid-cols-1 gap-12">
          <section>
            <h2 className="text-3xl font-bold mb-8 text-center">
              Frequently Asked Questions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl border bg-card">
                <h3 className="font-bold mb-2 text-lg">
                  Where is Tamrakar Complex exactly?
                </h3>
                <p className="text-muted-foreground">
                  Find us at Tamrakar Complex, New Road, Kathmandu. Use the
                  floor directory to locate your store and confirm its shop
                  number before visiting.
                </p>
              </div>
              <div className="p-6 rounded-xl border bg-card">
                <h3 className="font-bold mb-2 text-lg">
                  Can I book a repair online?
                </h3>
                <p className="text-muted-foreground">
                  Submit a repair request online with your device and issue. The
                  service provider will confirm the diagnosis, price, and timing
                  before work begins.
                </p>
              </div>
              <div className="p-6 rounded-xl border bg-card">
                <h3 className="font-bold mb-2 text-lg">
                  Are all stores in the complex verified?
                </h3>
                <p className="text-muted-foreground">
                  Check each store profile for its current verification status,
                  contact details, and location. Confirm product condition and
                  warranty directly with the seller.
                </p>
              </div>
              <div className="p-6 rounded-xl border bg-card">
                <h3 className="font-bold mb-2 text-lg">
                  Do you handle international shipping?
                </h3>
                <p className="text-muted-foreground">
                  Delivery availability and charges depend on the seller and
                  your location. Confirm those details with the store before
                  placing an order.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-primary/5 rounded-3xl p-6 md:p-12">
            <h2 className="text-3xl font-bold mb-6">Partner With Us</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="min-w-0">
                <h3 className="text-xl font-bold mb-3">For Store Owners</h3>
                <p className="text-muted-foreground mb-4">
                  Want to list your store on the Tamrakar Complex digital
                  platform? Reach out to our vendor relations team.
                </p>
                <Link
                  to="/stores/apply"
                  className="inline-flex min-h-11 items-center text-primary font-medium hover:underline"
                >
                  Apply to list your store
                </Link>
              </div>
              <div className="min-w-0">
                <h3 className="text-xl font-bold mb-3">For Brands</h3>
                <p className="text-muted-foreground mb-4">
                  Interested in advertising or setting up an official experience
                  center? Contact our marketing department.
                </p>
                <a
                  href={`mailto:${contactInfo.email}?subject=Brand%20partnership`}
                  className="inline-flex min-h-11 items-center break-all text-primary font-medium hover:underline"
                >
                  Email about a partnership
                </a>
              </div>
              <div className="min-w-0">
                <h3 className="text-xl font-bold mb-3">For Media</h3>
                <p className="text-muted-foreground mb-4">
                  For press releases, tech collaborations, or media inquiries
                  regarding the Nepal gadget market.
                </p>
                <a
                  href={`mailto:${contactInfo.email}?subject=Media%20inquiry`}
                  className="inline-flex min-h-11 items-center break-all text-primary font-medium hover:underline"
                >
                  Send a media inquiry
                </a>
              </div>
            </div>
          </section>

          <section className="text-center py-12">
            <h2 className="text-2xl font-bold mb-4">
              How to Reach Us by Transport
            </h2>
            <div className="max-w-3xl mx-auto space-y-4 text-muted-foreground text-lg">
              <p>
                <strong>Plan your visit:</strong> Use current map directions to
                New Road, Kathmandu, and confirm the store's opening hours
                before travelling.
              </p>
              <p>
                <Link
                  to="/map"
                  className="inline-flex min-h-11 items-center text-primary font-medium underline"
                >
                  Open the floor directory and directions
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
