import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  X,
  Youtube,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { supabase } from "@/integrations/supabase/client";
import { readThemeSettings, readAppSettings } from "@/lib/siteSettings";
import { usePaymentMethods } from "@/hooks/usePaymentMethods";
import "@/styles/marketplace.css";

const footerGroups = [
  {
    title: "Shop by Category",
    links: [
      ["Smartphones", "/categories/smartphones"],
      ["Laptops", "/categories/laptops"],
      ["Tablets", "/categories/tablets"],
      ["Wearables", "/categories/wearables"],
      ["Accessories", "/categories/accessories"],
      ["Pre-Book", "/pre-book"],
    ],
  },
  {
    title: "Explore Tamrakar",
    links: [
      ["All Stores", "/stores"],
      ["Marketplace", "/marketplace"],
      ["Exchange", "/exchange"],
      ["Repairs", "/repairs"],
      ["Unlocking", "/unlocking"],
      ["Blog & Guides", "/blog"],
      ["About Us", "/about"],
      ["Contact Us", "/contact"],
    ],
  },
  {
    title: "Help & Support",
    links: [
      ["How It Works", "/#how-it-works"],
      ["Compare Devices", "/compare"],
      ["EMI Calculator", "/emi-calculator"],
      ["Track a Repair", "/repair/track"],
      ["Your Orders", "/orders"],
      ["Shipping & Delivery", "/shipping-delivery"],
      ["Returns & Refunds", "/returns-refunds"],
      ["Marketplace Disclosure", "/marketplace-disclosure"],
      ["Terms & Conditions", "/terms"],
      ["Privacy Policy", "/privacy"],
    ],
  },
];

export function MarketplaceFooter() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const contact = readAppSettings().contact_info;
  const { data: paymentMethods = [] } = usePaymentMethods();
  const paymentLabel =
    paymentMethods.length > 0
      ? paymentMethods.map((method) => method.name).join(" · ")
      : "Cash on Delivery";
  const [socials, setSocials] = useState(
    readThemeSettings().footerSettings?.socialLinks,
  );
  useEffect(() => {
    const sync = () =>
      setSocials(readThemeSettings().footerSettings?.socialLinks);
    window.addEventListener("theme-update", sync);
    return () => window.removeEventListener("theme-update", sync);
  }, []);

  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!consent || status === "loading") return;
    setStatus("loading");
    setMessage("");
    try {
      const { error } = await supabase
        .from("newsletter_subscribers")
        .insert({ email: email.trim().toLowerCase() });
      if (error && error.code !== "23505") throw error;
      setStatus("success");
      setMessage(
        error?.code === "23505"
          ? "You’re already on the list. Thanks for being here!"
          : "You’re on the list! Look out for tech updates in your inbox.",
      );
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("We couldn’t subscribe you just now. Please try again.");
    }
  };

  return (
    <footer className="market-footer">
      <section className="market-newsletter">
        <div className="market-container market-newsletter-inner">
          <div>
            <span className="market-eyebrow">A LITTLE TECH IN YOUR INBOX</span>
            <h2>Get Tech Updates & Exclusive Offers</h2>
            <p>
              New discoveries, useful guides and news from your local tech
              community.
            </p>
          </div>
          <div className="market-newsletter-form">
            {status === "success" ? (
              <p className="market-subscribe-success" role="status">
                <CheckCircle2 size={23} />
                {message}
              </p>
            ) : (
              <form onSubmit={subscribe}>
                <div className="market-newsletter-fields">
                  <label htmlFor="market-newsletter-email" className="sr-only">
                    Your email address
                  </label>
                  <input
                    id="market-newsletter-email"
                    type="email"
                    autoComplete="email"
                    maxLength={320}
                    placeholder="Enter your email address"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                  <button
                    className="market-button"
                    type="submit"
                    disabled={status === "loading"}
                  >
                    {status === "loading" ? "Subscribing…" : "Subscribe"}
                    <ArrowRight size={16} />
                  </button>
                </div>
                <label className="market-consent">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                  />
                  <span>
                    I agree to receive email updates. Unsubscribe anytime.
                  </span>
                </label>
                {status === "error" && (
                  <p className="market-form-error" role="alert">
                    {message}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </section>
      <div className="market-container">
        <div className="market-footer-grid">
          <div className="market-footer-about">
            <BrandLogo />
            <p>
              Your neighbourhood, connected. Discover mobile phones, electronics
              and the people who know them best — all at Tamrakar Complex, New
              Road.
            </p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Tamrakar Complex is a marketplace. Products are listed and
              fulfilled by independent, verified stores unless a product page
              identifies Tamrakar Complex as the seller.
            </p>
            <ul className="mt-3 space-y-1.5 text-sm">
              <li>
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-2 hover:text-primary transition-colors"
                >
                  <Mail size={15} aria-hidden="true" />
                  {contact.email}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}
                  className="inline-flex items-center gap-2 hover:text-primary transition-colors"
                >
                  <Phone size={15} aria-hidden="true" />
                  {contact.phone}
                </a>
              </li>
              <li className="inline-flex items-center gap-2 text-muted-foreground">
                <MapPin size={15} aria-hidden="true" />
                New Road, Kathmandu 44600, Nepal
              </li>
            </ul>
            <div className="market-socials">
              {[
                { key: "facebook", icon: Facebook },
                { key: "x", icon: "X" },
                { key: "instagram", icon: Instagram },
                { key: "youtube", icon: Youtube },
                { key: "tiktok", icon: "Music" },
                { key: "whatsapp", icon: "MessageCircle" },
              ].map(({ key, icon: Icon }) => {
                const href = socials?.[key as keyof typeof socials];
                return href && /^https?:\/\//.test(href) ? (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Tamrakar Complex on ${key}`}
                  >
                    <Icon size={19} />
                  </a>
                ) : null;
              })}
            </div>
            <span className="market-made-in-nepal">
              FROM NEW ROAD, WITH POSSIBILITY.
            </span>
          </div>
          {footerGroups.map(({ title, links }) => (
            <div className="market-footer-links" key={title}>
              <h3>{title}</h3>
              <ul>
                {links.map(([label, href]) => (
                  <li key={label}>
                    <Link to={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="market-footer-location">
            <h3>Find Us in New Road</h3>
            <Link to="/map">
              <MapPin size={22} />
              <span>
                <strong>Tamrakar Complex</strong>
                <br />
                New Road, Kathmandu
                <br />
                Nepal
              </span>
            </Link>
            <div className="market-footer-landscape" aria-hidden="true">
              <span>नेपाल</span>
              <img
                src="/marketplace/hero.webp"
                alt=""
                width="380"
                height="150"
                loading="lazy"
              />
            </div>
            <Link className="market-text-link" to="/stores">
              Explore the directory
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
        <div className="market-footer-bottom">
          <p>
            © 2026 <strong>Tamrakar Complex.</strong> All rights reserved.
          </p>
          <p>
            Nepal’s Tech Marketplace <span>·</span> New Road, Kathmandu{" "}
            <span>·</span> अब देश चल्छ टेकमा
          </p>
          <p className="text-xs text-muted-foreground">
            Payments accepted: {paymentLabel}
          </p>
          <button
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                  .matches
                  ? "auto"
                  : "smooth",
              })
            }
            aria-label="Back to top"
          >
            <ArrowUp size={21} />
          </button>
        </div>
      </div>
    </footer>
  );
}
