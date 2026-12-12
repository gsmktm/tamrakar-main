import type { ReactNode } from "react";
import { ChevronRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";

type Crumb = { label: string; to?: string };

/** Shared, compact introduction for every marketplace destination. */
export function PageIntro({
  eyebrow = "TAMRAKAR COMPLEX",
  title,
  description,
  breadcrumbs = [],
  actions,
  image,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  breadcrumbs?: Crumb[];
  actions?: ReactNode;
  image?: string;
  children?: ReactNode;
}) {
  return (
    <section
      className={`market-page-intro${image ? " market-page-intro--image" : ""}`}
    >
      {image && (
        <img
          src={image}
          alt=""
          className="market-page-intro-art"
          fetchPriority="high"
        />
      )}
      <div className="container">
        <nav aria-label="Breadcrumb" className="market-breadcrumb">
          <Link to="/">Home</Link>
          {breadcrumbs.map((crumb, index) => (
            <span key={`${crumb.label}-${index}`}>
              <ChevronRight size={13} aria-hidden />
              {crumb.to ? (
                <Link to={crumb.to}>{crumb.label}</Link>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
        <div className="market-page-intro-row">
          <div className="market-page-intro-copy">
            <p className="market-page-eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            {description && (
              <p className="market-page-description">{description}</p>
            )}
            {children}
          </div>
          {actions && <div className="market-page-actions">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

export function PageSupport() {
  return (
    <aside
      className="market-page-support container"
      aria-label="Marketplace assistance"
    >
      <div>
        <MapPin aria-hidden size={22} />
        <span>
          <strong>Local stores. A real place to visit.</strong>
          <small>
            New Road, Kathmandu · Confirm availability directly with your store.
          </small>
        </span>
      </div>
      <Link to="/stores">
        Find a store <ChevronRight aria-hidden size={16} />
      </Link>
    </aside>
  );
}
