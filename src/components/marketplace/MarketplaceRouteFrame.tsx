import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

export function MarketplaceRouteFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const management =
    /^\/(suadmin|staffadmin|storeadmin|staff|admin)(\/|$)/.test(pathname);
  return (
    <div
      className={
        pathname === "/"
          ? "market-route-home"
          : management
            ? "market-route-management"
            : "market-interior"
      }
    >
      {children}
    </div>
  );
}
