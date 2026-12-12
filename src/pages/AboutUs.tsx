import { PageIntro } from "@/components/marketplace/PageIntro";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Store,
  Wrench,
  Users,
  Zap,
  Target,
  Globe,
  Heart,
  RefreshCw,
  Clock,
  ShoppingBag,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { breadcrumbSchema } from "@/lib/seo";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";

const statItems = [
  { label: "Stores in New Road", value: "50+", icon: Store },
  { label: "Brands covered", value: "100+", icon: ShoppingBag },
  { label: "Devices indexed", value: "4,500+", icon: Smartphone },
  { label: "Years serving Kathmandu", value: "15+", icon: Clock },
];

const values = [
  {
    icon: ShieldCheck,
    title: "Transparency first",
    copy: "We separate reference prices from confirmed store offers so you always know what still needs verification.",
  },
  {
    icon: Target,
    title: "Local discovery",
    copy: "Connecting customers with the physical stores, technicians and sellers at Tamrakar Complex, New Road.",
  },
  {
    icon: Zap,
    title: "Nepal-first data",
    copy: "Prices, specs and availability are curated for Nepal buyers, not generic global listings.",
  },
  {
    icon: Heart,
    title: "Device lifecycle",
    copy: "From discovery and purchase to exchange, repair and unlocking support — every stage covered.",
  },
];

const teamMembers = [
  {
    name: "Rajesh Tamrakar",
    role: "Founder & Director",
    copy: "Led the digital transformation of Tamrakar Complex, bringing New Road's gadget market online.",
    image: "/marketplace/team-1.jpg",
  },
  {
    name: "Sita Sharma",
    role: "Head of Store Partnerships",
    copy: "Works with 50+ local stores to keep listings, prices and availability accurate.",
    image: "/marketplace/team-2.jpg",
  },
  {
    name: "Amit Gurung",
    role: "Technical Lead",
    copy: "Builds the price intelligence, repair and exchange tools that power the platform.",
    image: "/marketplace/team-3.jpg",
  },
];

const trustPoints = [
  {
    title: "Reference vs. confirmed pricing",
    copy: "Catalog prices are reference points. A final price is confirmed only by the store after inspection.",
  },
  {
    title: "Store responsibility",
    copy: "Independent stores remain responsible for their stock, invoice, warranty and fulfilment.",
  },
  {
    title: "No hidden fees",
    copy:
      "We do not collect payment on this site. All transactions happen directly between you and the store.",
  },
  {
    title: "Verified stores only",
    copy: "Stores must be registered at Tamrakar Complex, New Road to appear in our directory.",
  },
];

const faqs = [
  {
    q: "Is Tamrakar Complex an online store?",
    a: "No. We are a discovery and intelligence platform for the Tamrakar Complex market in New Road, Kathmandu. You browse, compare and find stores here, then transact directly with the seller.",
  },
  {
    q: "Are the prices on this site final?",
    a: "Prices shown are reference prices from the catalog. The final, payable price is set by the store and confirmed during your visit or checkout.",
  },
  {
    q: "Can I buy directly from this website?",
    a: "You can add items to cart and start checkout, but payment and fulfilment are handled by the participating store. We do not process payments.",
  },
  {
    q: "What services do you offer besides browsing?",
    a: "Device valuation, exchange estimates, repair assessments, unlocking guidance, and store discovery — all centered on the New Road gadget market.",
  },
  {
    q: "How often is data updated?",
    a: "Store listings, prices and availability are updated regularly by participating stores. Always confirm with the store before visiting.",
  },
];

export default function AboutUs() {
  return (
    <div className="market-shell min-h-screen flex flex-col">
      <SEO
        title="About Tamrakar Complex | Nepal's Gadget Marketplace"
        description="Learn about Tamrakar Complex — your tech discovery layer for New Road, Kathmandu. Transparency, local store discovery, and device lifecycle services for Nepal buyers."
        url="/about-us"
        structuredData={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Tamrakar Complex",
            url: "https://tamrakarcomplex.com/about-us",
            logo: "https://tamrakarcomplex.com/logo.png",
            sameAs: [],
            address: {
              "@type": "PostalAddress",
              addressLocality: "Kathmandu",
              addressRegion: "Bagmati",
              addressCountry: "NP",
              streetAddress: "Tamrakar Complex, New Road",
            },
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer service",
              availableInNepal: true,
            },
          },
          breadcrumbSchema([
            { name: "Home", url: "/" },
            { name: "About Us", url: "/about-us" },
          ]),
        ]}
      />
      <Header />

      <main className="flex-1">
        <section className="market-section market-hero" aria-labelledby="about-hero-title">
          <div className="market-container market-hero-inner relative z-10">
            <div className="market-hero-copy max-w-2xl">
              <p className="market-eyebrow">About Tamrakar Complex</p>
              <h1 id="about-hero-title" className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
                Your Tech.<br />
                <span className="text-[#ff681d]">Your Marketplace.</span>
              </h1>
              <p className="mt-5 text-slate-300 text-lg leading-relaxed max-w-lg">
                Rooted in New Road, Kathmandu. We connect Nepal's technology
                marketplace — from device discovery and store finder to
                repair, exchange and unlocking support.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <a href="/products" className="market-button">
                  Explore Devices <ArrowRight size={18} aria-hidden />
                </a>
                <Link to="/stores" className="market-button market-button-outline">
                  Find a Store <ArrowRight size={18} aria-hidden />
                </Link>
              </div>
            </div>
            <p className="market-hero-signature absolute bottom-8 left-1/2 -translate-x-1/2 text-slate-400 text-sm font-medium tracking-wide">
              From New Road
              <br />
              to a smarter
              <br />
              <span className="text-white">tomorrow.</span>
            </p>
          </div>
        </section>

        <section className="market-section" aria-labelledby="our-story-title">
          <div className="market-container">
            <div className="market-section-heading">
              <div>
                <p className="market-eyebrow">Our story</p>
                <h2 id="our-story-title" className="text-3xl sm:text-4xl font-black tracking-tight">
                  Built for New Road, scaled for Nepal.
                </h2>
              </div>
            </div>
            <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-center">
              <div className="space-y-5 text-muted-foreground leading-relaxed text-sm sm:text-base">
                <p>
                  Tamrakar Complex has been a landmark name in Kathmandu's
                  gadget market for over 15 years. What began as a cluster of
                  mobile and electronics stores in New Road has grown into one
                  of Nepal's most trusted technology destinations.
                </p>
                <p>
                  We built this platform to bring the same trust, variety and
                  local expertise online — so customers can research, compare
                  and connect with verified stores before they visit, call or
                  transact.
                </p>
                <p>
                  We are not a warehouse. We are not a logistics company. We
                  are the digital layer that makes New Road's gadget market
                  easier to navigate for every Nepal buyer.
                </p>
              </div>
              <div className="relative">
                <div className="absolute -inset-1 bg-gradient-to-tr from-[#ff681d] to-[#ff681d]80 rounded-3xl blur opacity-40" />
                <div className="relative rounded-3xl border border-[#e7eaf0] bg-white overflow-hidden shadow-lg">
                  <div className="bg-[#071629] p-6">
                    <div className="flex items-center gap-3">
                      <Building2 className="h-6 w-6 text-[#ff681d]" />
                      <h3 className="font-bold text-white">Tamrakar Complex</h3>
                    </div>
                    <p className="mt-2 text-slate-400 text-sm">
                      New Road, Kathmandu, Nepal
                    </p>
                  </div>
                  <div className="p-6 grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-[#fafbfc] border border-[#e7eaf0]">
                      <div className="text-xs font-bold text-[#667080] uppercase tracking-wide">Stores</div>
                      <div className="mt-1 text-2xl font-black text-[#071629]">50+</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#fafbfc] border border-[#e7eaf0]">
                      <div className="text-xs font-bold text-[#667080] uppercase tracking-wide">Brands</div>
                      <div className="mt-1 text-2xl font-black text-[#071629]">100+</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="market-section" aria-labelledby="mission-title">
          <div className="market-container">
            <div className="market-section-heading">
              <div>
                <p className="market-eyebrow">Mission &amp; vision</p>
                <h2 id="mission-title" className="text-3xl sm:text-4xl font-black tracking-tight">
                  Making tech discovery simple, honest and local.
                </h2>
              </div>
            </div>
            <div className="mt-10 grid gap-8 lg:grid-cols-2">
              <Card className="rounded-3xl border border-[#e7eaf0] bg-white p-8 sm:p-10 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff681d]10 text-[#ff681d] mb-6">
                    <Target className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-black mb-3">Our mission</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    To be Nepal's most transparent technology discovery
                    platform — separating reference information from confirmed
                    offers so buyers always know what to verify before they
                    pay.
                  </p>
                </CardContent>
              </Card>
              <Card className="rounded-3xl border border-[#e7eaf0] bg-white p-8 sm:p-10 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff681d]10 text-[#ff681d] mb-6">
                    <Globe className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-black mb-3">Our vision</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    A connected gadget lifecycle for every Nepali — from
                    discovery and purchase to exchange, repair and unlocking
                    support — all rooted in the stores of New Road.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="market-section" aria-labelledby="values-title">
          <div className="market-container">
            <div className="market-section-heading">
              <div>
                <p className="market-eyebrow">Our values</p>
                <h2 id="values-title" className="text-3xl sm:text-4xl font-black tracking-tight">
                  Principles that guide everything we do.
                </h2>
              </div>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {values.map(({ icon: Icon, title, copy }) => (
                <Card
                  key={title}
                  className="rounded-3xl border border-[#e7eaf0] bg-white p-8 hover:border-[#ff681d]/50 hover:shadow-md transition-all"
                >
                  <CardContent className="p-0">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ff681d]10 text-[#ff681d] mb-5">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-xl font-black mb-3">{title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{copy}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="market-section" aria-labelledby="stats-title">
          <div className="market-container">
            <div className="market-section-heading">
              <div>
                <p className="market-eyebrow">By the numbers</p>
                <h2 id="stats-title" className="text-3xl sm:text-4xl font-black tracking-tight">
                  Tamrakar Complex at a glance.
                </h2>
              </div>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {statItems.map(({ label, value, icon: Icon }) => (
                <div
                  key={label}
                  className="rounded-3xl border border-[#e7eaf0] bg-white p-8 text-center hover:shadow-md transition-shadow"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ff681d]10 text-[#ff681d] mx-auto mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="text-3xl sm:text-4xl font-black text-[#071629]">{value}</div>
                  <div className="mt-2 text-sm text-muted-foreground">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="market-section border-y bg-[#fafbfc]" aria-labelledby="team-title">
          <div className="market-container">
            <div className="market-section-heading">
              <div>
                <p className="market-eyebrow">Meet the team</p>
                <h2 id="team-title" className="text-3xl sm:text-4xl font-black tracking-tight">
                  The people behind the platform.
                </h2>
              </div>
            </div>
            <div className="mt-10 grid gap-8 lg:grid-cols-3">
              {teamMembers.map(({ name, role, copy, image }) => (
                <Card key={name} className="rounded-3xl border border-[#e7eaf0] bg-white p-6 hover:shadow-lg transition-shadow">
                  <CardContent className="p-0">
                    <div className="relative h-48 w-full overflow-hidden rounded-2xl bg-[#e7eaf0] mb-5">
                      <img
                        src={image}
                        alt={name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <h3 className="text-xl font-black">{name}</h3>
                    <p className="mt-1 text-sm text-[#ff681d] font-bold">{role}</p>
                    <p className="mt-4 text-muted-foreground text-sm leading-relaxed">{copy}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="market-section" aria-labelledby="trust-title">
          <div className="market-container">
            <div className="market-section-heading">
              <div>
                <p className="market-eyebrow">Trust &amp; transparency</p>
                <h2 id="trust-title" className="text-3xl sm:text-4xl font-black tracking-tight">
                  Honest information, clear expectations.
                </h2>
              </div>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {trustPoints.map(({ title, copy }) => (
                <div key={title} className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#ff681d]" />
                  <div>
                    <div className="text-sm font-semibold text-[#071629]">{title}</div>
                    <div className="mt-1 text-xs text-muted-foreground leading-relaxed">{copy}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="market-section" aria-labelledby="faq-title">
          <div className="market-container">
            <div className="market-section-heading">
              <div>
                <p className="market-eyebrow">Frequently asked questions</p>
                <h2 id="faq-title" className="text-3xl sm:text-4xl font-black tracking-tight">
                  Everything you wanted to know.
                </h2>
              </div>
            </div>
            <div className="mt-10 space-y-4">
              <Accordion type="single" collapsible>
                {faqs.map(({ q, a }, index) => (
                  <AccordionItem key={q} value={`faq-${index}`}>
                    <AccordionTrigger className="rounded-2xl border border-[#e7eaf0] bg-white text-left p-5 hover:bg-[#fafbfc] transition-colors">
                      {q}
                      <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform" />
                    </AccordionTrigger>
                    <AccordionContent className="rounded-b-2xl border-b border-[#e7eaf0] pb-6 pt-0 text-sm text-muted-foreground leading-relaxed">
                      {a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        <section className="market-section" aria-labelledby="cta-title">
          <div className="market-container">
            <div className="rounded-3xl border border-[#e7eaf0] bg-[#071629] p-10 sm:p-14 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 -translate-y-1/3 translate-x-1/4 w-64 h-64 bg-[#ff681d] rounded-full blur-3xl opacity-20" />
              <div className="relative z-10 max-w-2xl mx-auto text-center">
                <p className="market-eyebrow text-[#ff812f]">Ready to explore?</p>
                <h2 id="cta-title" className="mt-3 text-3xl sm:text-4xl font-black">
                  Start your device journey today.
                </h2>
                <p className="mt-5 text-slate-300 leading-relaxed">
                  Browse devices, find verified stores, or request a repair
                  assessment — all from New Road's most trusted tech
                  marketplace.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-4">
                  <a href="/products" className="market-button">
                    Explore Devices <ArrowRight size={18} aria-hidden />
                  </a>
                  <Link to="/contact-us" className="market-button market-button-outline">
                    Contact Us <ArrowRight size={18} aria-hidden />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
