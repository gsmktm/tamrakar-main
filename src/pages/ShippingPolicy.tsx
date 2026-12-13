import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { Link } from "react-router-dom";
import { Truck, Shield, Clock, MapPin, Package, CreditCard } from "lucide-react";

export default function ShippingPolicy() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO
        title="Shipping & Delivery Policy | Tamrakar Complex"
        description="Learn about Tamrakar Complex shipping policy, delivery times, costs, and coverage across Nepal. Free shipping on orders above Rs. 10,000."
        url="/shipping-delivery"
        keywords={["shipping policy Nepal", "delivery Tamrakar Complex", "free shipping Nepal", "shipping costs Nepal"]}
      />
      <Header />
      <main className="flex-1">
        <div className="container py-12 lg:py-20">
          <div className="max-w-3xl mx-auto">
            <header className="mb-12 text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">Policy</p>
              <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tight text-foreground">
                Shipping & Delivery Policy
              </h1>
              <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
                Fast, reliable delivery across Nepal. We partner with trusted logistics providers to get your gadgets to you safely.
              </p>
            </header>

            <div className="prose prose-lg max-w-none">
              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Truck className="h-6 w-6 text-primary" /> Delivery Coverage
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  We deliver to all 77 districts of Nepal through our trusted logistics partners. 
                  Whether you are in Kathmandu Valley, Pokhara, Biratnagar, or remote mountain regions, 
                  we ensure your order reaches you.
                </p>
                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-primary" /> Kathmandu Valley
                    </h3>
                    <p className="text-sm text-muted-foreground">Same-day dispatch, 1-2 day delivery</p>
                  </div>
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-primary" /> Major Cities
                    </h3>
                    <p className="text-sm text-muted-foreground">2-3 business days delivery</p>
                  </div>
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-primary" /> Remote Areas
                    </h3>
                    <p className="text-sm text-muted-foreground">3-5 business days delivery</p>
                  </div>
                </div>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <CreditCard className="h-6 w-6 text-primary" /> Shipping
                  Charges
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Tamrakar Complex is a marketplace: delivery charges are set by
                  the individual, verified store fulfilling your order and
                  depend on the product and your destination. The exact charge —
                  or free delivery — is always shown and confirmed{" "}
                  <strong>before you complete payment</strong>. There are no
                  hidden fees added after checkout.
                </p>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2">Inside Kathmandu Valley</h3>
                    <p className="text-sm text-muted-foreground">
                      Typically NPR 100–200 per order; many stores deliver free
                      on qualifying orders.
                    </p>
                  </div>
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2">Outside the Valley</h3>
                    <p className="text-sm text-muted-foreground">
                      Set by the store's courier partner and confirmed at
                      checkout before payment.
                    </p>
                  </div>
                  <div className="p-5 rounded-xl border bg-card">
                    <h3 className="font-semibold mb-2">Store Pickup</h3>
                    <p className="text-sm text-muted-foreground">
                      Free — collect from the seller's Tamrakar Complex location
                      when they confirm your order is ready.
                    </p>
                  </div>
                </div>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Clock className="h-6 w-6 text-primary" /> Delivery Timelines
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-4 font-semibold">Location</th>
                        <th className="text-left p-4 font-semibold">Standard Delivery</th>
                        <th className="text-left p-4 font-semibold">Express Delivery</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-border/50">
                        <td className="p-4">Kathmandu Valley</td>
                        <td className="p-4">1-2 business days</td>
                        <td className="p-4">Same day (order before 11 AM)</td>
                      </tr>
                      <tr className="border-b border-border/50">
                        <td className="p-4">Pokhara, Biratnagar, Bharatpur</td>
                        <td className="p-4">2-3 business days</td>
                        <td className="p-4">Next day</td>
                      </tr>
                      <tr className="border-b border-border/50">
                        <td className="p-4">Other Major Cities</td>
                        <td className="p-4">2-3 business days</td>
                        <td className="p-4">2 business days</td>
                      </tr>
                      <tr>
                        <td className="p-4">Remote/Rural Areas</td>
                        <td className="p-4">3-5 business days</td>
                        <td className="p-4">Not available</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Package className="h-6 w-6 text-primary" /> Order
                  Confirmation &amp; Tracking
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  After you place an order, the fulfilling seller confirms the
                  exact variant, final total including delivery, stock, and
                  dispatch date. Your order status is visible any time under{" "}
                  <Link to="/orders" className="underline">
                    Your Orders
                  </Link>
                  . If an accepted order is delayed or cannot be delivered, the
                  seller must inform you promptly and you can always escalate
                  through{" "}
                  <Link to="/contact-us" className="underline">
                    Contact Us
                  </Link>
                  .
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  For the full platform terms, read our{" "}
                  <Link to="/returns-refunds" className="underline">
                    Returns &amp; Refunds Policy
                  </Link>{" "}
                  and{" "}
                  <Link to="/marketplace-disclosure" className="underline">
                    Marketplace &amp; Pricing Disclosure
                  </Link>
                  .
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
