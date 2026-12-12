import type { LucideIcon } from "lucide-react";
import { PackageSearch } from "lucide-react";
import type { ReactNode } from "react";

export function PageState({
  title,
  description,
  icon: Icon = PackageSearch,
  children,
  error = false,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  children?: ReactNode;
  error?: boolean;
}) {
  return (
    <div className="market-page-state" role={error ? "alert" : "status"}>
      <span className="market-state-icon">
        <Icon size={30} aria-hidden />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {children && <div className="market-state-actions">{children}</div>}
    </div>
  );
}
