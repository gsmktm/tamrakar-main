import { NavLink } from "react-router-dom";
import {
  Bell,
  Heart,
  Landmark,
  LayoutDashboard,
  Package,
  Settings,
  UserRound,
  Wrench,
} from "lucide-react";

const destinations = [
  { to: "/user", label: "Overview", icon: LayoutDashboard },
  { to: "/user/orders", label: "Orders", icon: Package },
  { to: "/user/repairs", label: "Service requests", icon: Wrench },
  { to: "/emi-calculator", label: "Financing inquiries", icon: Landmark },
  { to: "/wishlist", label: "Wishlist", icon: Heart },
  { to: "/user/notifications", label: "Notifications", icon: Bell },
  { to: "/user/me", label: "Profile", icon: UserRound },
  { to: "/user/settings", label: "Settings", icon: Settings },
];
export function AccountNav() {
  return (
    <nav aria-label="My account" className="market-account-nav">
      <div className="container">
        {destinations.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end>
            <Icon size={15} aria-hidden />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
