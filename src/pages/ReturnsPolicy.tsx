import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { Link } from "react-router-dom";
import {
  RotateCcw,
  Shield,
  Clock,
  Truck,
  CreditCard,
  Box,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react";

const returnTable = [
  {
    item: "Smartphones, tablets, laptops",
    window: "7 days from delivery",
    condition:
      "Original packaging, all accessories, invoice; no physical or liquid damage",
  },
  {
    item: "Accessories (cases, chargers, cables)",
    window: "7 days from delivery",
    condition: "Unopened, unused, with original seal and invoice",
  },
  {
    item: "Defective or wrong item delivered",
    window: "48 hours from delivery (report immediately)",
    condition:
      "Fully covered — replacement or full refund including return shipping",
  },
  {
    item: "Warranty claims (after return window)",
    window: "Per manufacturer or store warranty terms",
    condition: "Valid warranty card or digital warranty record required",
  },
];

export default function ReturnsPolicy() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO
        title="Returns & Refunds Policy | Tamrakar Complex"
        description="Tamrakar Complex returns and refunds policy: 7-day return window for eligible products, free return shipping for defective or wrong items, and clear refund timelines for every payment method."
        url="/returns-refunds"
        keywords={[
          "returns policy Nepal",
          "refund policy Tamrakar Complex",
          "exchange policy",
          "refund process Nepal",
        ]}
      />
      <Header />
      <main className="flex-1">
        <div className="container py-12 lg:py-20">
          <div className="max-w-3xl mx-auto">
            <header className="mb-12 text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">
                Policy
              </p>
              <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tight text-foreground">
                Returns &amp; Refunds Policy
              </h1>
              <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
                Your satisfaction is our priority. If you are not completely
                satisfied with your purchase, we are here to help with a
                straightforward returns and refund process.
              </p>
            </header>

            <div className="prose prose-lg max-w-none">
              <section className="mb-12">
                <div className="p-5 rounded-xl border bg-primary/5 mb-8">
                  <p className="text-sm leading-relaxed">
                    <strong>Tamrakar Complex is a marketplace.</strong> Products
                    are sold and fulfilled by independent, verified stores. The
                    seller-specific return terms shown on the product page or
                    confirmed at checkout apply to your order — the timelines
                    below are the minimum platform standard. Tamrakar Complex
                    helps document and route any dispute through{" "}
                    <Link to="/contact-us" className="underline">
                      Contact Us
                    </Link>
                    .
                  </p>
                </div>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <RotateCcw className="h-6 w-6 text-primary" /> Return Window
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  You have <strong>7 days from the date of delivery</strong> to
                  initiate a return for most products. The return window starts
                  on the day the item is delivered to your address or collected
                  from the store.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-4 font-semibold">Product</th>
                        <th className="text-left p-4 font-semibold">
                          Return Window
                        </th>
                        <th className="text-left p-4 font-semibold">
                          Condition
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {returnTable.map((row) => (
                        <tr key={row.item} className="border-b border-border/50">
                          <td className="p-4 font-medium">{row.item}</td>
                          <td className="p-4">{row.window}</td>
                          <td className="p-4 text-muted-foreground">
                            {row.condition}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Box className="h-6 w-6 text-primary" /> How to Initiate a
                  Return
                </h2>
                <div className="space-y-4">
                  {[
                    {
                      step: "1",
                      title: "Report the request",
                      text: "Open Your Orders in your account, or contact us with your order number, invoice, and the reason for the return.",
                    },
                    {
                      step: "2",
                      title: "Get approval and instructions",
                      text: "Within 1–2 business days we confirm eligibility and share the return address and packing instructions. Do not send the item before you receive instructions.",
                    },
                    {
                      step: "3",
                      title: "Pack and ship (or hand over)",
                      text: "Include all original accessories, free gifts, and the invoice. Use a trackable shipping method and share the tracking number.",
                    },
                    {
                      step: "4",
                      title: "Inspection and refund",
                      text: "Once the item passes inspection, your refund is approved and processed. You are informed of the outcome either way.",
                    },
                  ].map(({ step, title, text }) => (
                    <div key={step} className="flex gap-4">
                      <div className="shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                        {step}
                      </div>
                      <div>
                        <h3 className="font-semibold mb-1">{title}</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <CreditCard className="h-6 w-6 text-primary" /> Refund
                  Methods &amp; Timelines
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />{" "}
                      Online payments (eSewa, Khalti, cards)
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Refunded to the original payment method within 3–7
                      business days of refund approval, depending on your
                      payment provider.
                    </p>
                  </div>
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />{" "}
                      Cash on Delivery (COD)
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Refunded via bank transfer, eSewa, or Khalti within 5–7
                      business days of refund approval, to the account you
                      nominate during the return.
                    </p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mt-4">
                  Return shipping costs are covered by us for defective, damaged,
                  or wrong items. For change-of-mind returns, the customer covers
                  the return shipping. Approved refunds always return the full
                  product amount you paid; delivery charges are refunded only
                  when the return results from our error.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <CheckCircle2 className="h-6 w-6 text-primary" /> Exchanges
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  We offer direct exchanges for size/color variants of the same
                  product. For different products, we recommend returning the
                  original item and placing a new order for faster processing.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />{" "}
                      Same Product Exchange
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Swap for a different colour or variant of the same model,
                      subject to stock availability at the fulfilling store.
                      Price differences are settled before dispatch.
                    </p>
                  </div>
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />{" "}
                      Different Product
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Return for a refund, then order the new product. This is
                      usually faster than a cross-product exchange and gives you
                      the current best price.
                    </p>
                  </div>
                </div>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <XCircle className="h-6 w-6 text-primary" /> Non-Returnable
                  Items
                </h2>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li>
                    Products with physical damage, liquid damage, or unauthorized
                    repairs made after delivery
                  </li>
                  <li>
                    Missing original accessories, packaging, free gifts, or
                    invoice
                  </li>
                  <li>
                    Software, digital licences, and screen protectors once
                    opened or applied
                  </li>
                  <li>
                    Devices with iCloud / Google account locks still active (the
                    seller must confirm removal before return shipping)
                  </li>
                  <li>
                    Pre-owned marketplace devices where the seller disclosed the
                    as-is condition on the listing and you confirmed at checkout
                  </li>
                </ul>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Shield className="h-6 w-6 text-primary" /> Warranty
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  New products carry the manufacturer or importer warranty shown
                  on the product page (typically 12 months for phones and
                  laptops). Accessories and pre-owned devices carry the warranty
                  stated on their listing. Keep your invoice — it is required
                  for any warranty claim. For warranty service after the return
                  window, contact us with your invoice and device details and we
                  will route you to the correct service centre.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <AlertCircle className="h-6 w-6 text-primary" /> Damaged,
                  Wrong, or Missing Items
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  If your order arrives damaged, is the wrong item, or is
                  incomplete, report it within{" "}
                  <strong>48 hours of delivery</strong> through{" "}
                  <Link to="/contact-us" className="underline">
                    Contact Us
                  </Link>{" "}
                  or WhatsApp with photos of the item and packaging. Keep the
                  packaging until the claim is resolved. Eligible claims receive
                  a free replacement or a full refund including return shipping.
                </p>
              </section>

              <section className="mb-4">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Clock className="h-6 w-6 text-primary" /> Questions?
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  Our support team is available Sunday–Friday, 10:00–18:00 NPT.
                  Reach us at{" "}
                  <a href="tel:+977015351731" className="underline">
                    +977-01-5351731
                  </a>
                  ,{" "}
                  <a
                    href="https://wa.me/9779851091542"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    WhatsApp +977-9851091542
                  </a>{" "}
                  or through the{" "}
                  <Link to="/contact-us" className="underline">
                    contact form
                  </Link>
                  .
                </p>
                <div className="p-5 rounded-xl border bg-primary/5 flex flex-wrap gap-4">
                  <Link
                    to="/shipping-delivery"
                    className="text-sm font-medium underline"
                  >
                    <Truck className="inline h-4 w-4 mr-1" />
                    Shipping &amp; Delivery Policy
                  </Link>
                  <Link
                    to="/marketplace-disclosure"
                    className="text-sm font-medium underline"
                  >
                    Marketplace &amp; Pricing Disclosure
                  </Link>
                  <Link to="/terms" className="text-sm font-medium underline">
                    Terms &amp; Conditions
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
