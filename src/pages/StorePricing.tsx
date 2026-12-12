import {
  useStorePackages,
  storePackageFeatures,
} from "@/hooks/useStorePackages";
import { PageState } from "@/components/marketplace/PageState";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  STORE_PACKAGE_META,
  STORE_SUBSCRIPTION_PACKAGES,
} from "@/lib/storePackages";
import { supabase } from "@/integrations/supabase/client";

const formatNpr = (value: number) =>
  new Intl.NumberFormat("en-NP").format(value);

export default function StorePricing() {
  const [yearly, setYearly] = useState(true);
  const catalog = useStorePackages();
  const plans = (catalog.data ?? []).map((plan) => ({
    ...plan,
    monthly_price: plan.price,
    features_json: storePackageFeatures(plan),
  }));

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SEO
        title="Store Pricing & Membership Plans"
        description="Compare Free, Silver, Gold, and Diamond store plans for Tamrakar Complex merchants."
        url="/stores/pricing"
      />
      <Header />

      <main className="flex-1">
        <PageIntro
          title="Bring your store to more customers."
          eyebrow="STORE MEMBERSHIPS"
          description="Compare plans and choose the features your business needs. Review the current price and included services before applying."
          breadcrumbs={[
            { label: "Stores", to: "/stores" },
            { label: "Memberships" },
          ]}
        >
          <div className="text-foreground">
            <div
              className="mx-auto mt-8 inline-flex rounded-full border bg-card p-1 shadow-sm"
              aria-label="Billing period"
            >
              <button
                type="button"
                onClick={() => setYearly(false)}
                className={cn(
                  "rounded-full px-5 py-2 text-sm font-semibold transition",
                  !yearly
                    ? "bg-foreground text-background"
                    : "text-muted-foreground",
                )}
                aria-pressed={!yearly}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setYearly(true)}
                className={cn(
                  "rounded-full px-5 py-2 text-sm font-semibold transition",
                  yearly
                    ? "bg-foreground text-background"
                    : "text-muted-foreground",
                )}
                aria-pressed={yearly}
              >
                Yearly
              </button>
            </div>
          </div>
        </PageIntro>

        <section className="container py-14 md:py-20">
          {catalog.isPending ? (
            <p role="status">Loading current plans…</p>
          ) : catalog.isError ? (
            <PageState
              error
              title="Membership plans could not load"
              description="Please retry to see current prices and available features."
            >
              <Button onClick={() => catalog.refetch()}>Retry</Button>
            </PageState>
          ) : !plans.length ? (
            <PageState
              title="No plans are currently available"
              description="Contact the marketplace team for membership information."
            />
          ) : null}
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => {
              const meta = STORE_PACKAGE_META[
                plan.slug as keyof typeof STORE_PACKAGE_META
              ] ?? { shortName: plan.name, tagline: "Store membership" };
              const price = yearly ? plan.yearly_price : plan.monthly_price;
              const featured = plan.is_popular ?? plan.slug === "gold";

              return (
                <article
                  key={plan.id}
                  className={cn(
                    "relative flex flex-col rounded-3xl border bg-card p-6 shadow-sm",
                    featured &&
                      "border-amber-400 shadow-lg shadow-amber-500/10",
                  )}
                >
                  {featured && (
                    <Badge className="absolute -top-3 left-6 bg-amber-500 text-slate-950 hover:bg-amber-500">
                      Best value
                    </Badge>
                  )}
                  <div className="mb-6">
                    <h2 className="font-display text-2xl font-bold">
                      {meta.shortName}
                    </h2>
                    <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">
                      {meta.tagline}
                    </p>
                  </div>

                  <div className="mb-7 border-y py-5">
                    <div className="flex items-end gap-1">
                      <span className="text-sm font-semibold text-muted-foreground">
                        NPR
                      </span>
                      <span className="text-4xl font-black tracking-tight">
                        {price == null ? "—" : formatNpr(price)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {price === 0
                        ? "No payment required"
                        : yearly
                          ? "billed yearly"
                          : "per month"}
                    </p>
                  </div>

                  <ul className="mb-8 flex-1 space-y-3">
                    {plan.features_json.map((feature) => (
                      <li
                        key={feature}
                        className="flex gap-2.5 text-sm leading-5"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    asChild
                    disabled={
                      price == null || (plan.slug !== "free" && price <= 0)
                    }
                    variant={featured ? "default" : "outline"}
                    className="w-full rounded-full"
                  >
                    <Link
                      to={`/stores/apply?plan=${plan.slug}&billing=${yearly ? "yearly" : "monthly"}`}
                    >
                      {plan.slug === "free"
                        ? "List your store"
                        : `Choose ${meta.shortName}`}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </article>
              );
            })}
          </div>

          <div className="mt-12 rounded-3xl border bg-muted/30 p-6 text-center md:p-10">
            <h2 className="font-display text-2xl font-bold">
              Need help choosing?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
              Tell us about your store, inventory, and team. We’ll help you
              select a plan that fits your current stage.
            </p>
            <Button asChild variant="link" className="mt-3">
              <Link to="/contact-us">
                Contact Tamrakar Complex <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
