import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  Search,
  UserRound,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { categoryDestination, marketplaceCategories } from "./catalog";
import { useWishlist } from "@/hooks/useWishlist";
import { useAuth } from "@/hooks/useAuth";
import { useProductsQuery } from "@/hooks/useProducts";
import { useDebounce } from "@/hooks/useDebounce";
import { CartSheet } from "@/components/cart/CartSheet";
import { UserMenuDropdown } from "@/components/layout/UserMenuDropdown";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import "@/styles/marketplace.css";

const navigation = [
  ["Marketplace", "/marketplace"],
  ["Stores", "/stores"],
  ["Deals", "/deals"],
  ["Exchange", "/exchange"],
  ["Repairs", "/repairs"],
  ["Unlocking", "/unlocking"],
  ["Pre-Book", "/pre-book"],
];

export function MarketplaceHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const debouncedQuery = useDebounce(query.trim(), 250);
  const { data } = useProductsQuery({ search: debouncedQuery, pageSize: 5 });
  const { count } = useWishlist();
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim()) {
      navigate(`/products?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
    }
  };

  return (
    <>
      <div className="market-announcement">
        <div className="market-container">
          <Link to="/stores">
            <MapPin size={13} />
            <span>
              NEW ROAD, KATHMANDU <b>·</b> NEPAL’S TECH MARKETPLACE
            </span>
          </Link>
          <nav aria-label="Quick links">
            <Link to="/about">About</Link>
            <Link to="/stores">Our Stores</Link>
            <Link to="/blog">Blog</Link>
            <Link to="/contact">Contact</Link>
          </nav>
        </div>
      </div>
      <header className="market-header">
        <div className="market-container market-header-inner">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                className="market-icon-button market-menu-button"
                aria-label="Open navigation"
              >
                <Menu size={22} />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="market-mobile-menu">
              <SheetHeader>
                <SheetTitle>
                  <BrandLogo />
                </SheetTitle>
                <SheetDescription>
                  Your tech. Your marketplace.
                </SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile shop navigation">
                <p>SHOP BY CATEGORY</p>
                {marketplaceCategories.map(({ name, slug, icon: Icon }) => (
                  <Link
                    key={slug}
                    to={categoryDestination(slug)}
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon size={20} />
                    {name}
                    <ArrowRight size={16} />
                  </Link>
                ))}
                <p>EXPLORE TAMRAKAR</p>
                {navigation.map(([label, href]) => (
                  <Link
                    key={href}
                    to={href}
                    onClick={() => setMobileOpen(false)}
                  >
                    {label}
                    <ArrowRight size={16} />
                  </Link>
                ))}
                <Link to="/compare" onClick={() => setMobileOpen(false)}>
                  Compare devices
                  <ArrowRight size={16} />
                </Link>
                <Link to="/account" onClick={() => setMobileOpen(false)}>
                  Your account
                  <ArrowRight size={16} />
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
          <BrandLogo />
          <nav className="market-desktop-nav" aria-label="Main navigation">
            <DropdownMenu>
              <DropdownMenuTrigger className="market-shop-trigger">
                Shop <ChevronDown size={13} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="market-shop-menu">
                {marketplaceCategories.map(({ name, slug, icon: Icon }) => (
                  <DropdownMenuItem key={slug} asChild>
                    <Link to={categoryDestination(slug)}>
                      <Icon size={18} />
                      {name}
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem asChild>
                  <Link to="/products">
                    All products <ArrowRight size={16} />
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {navigation.map(([label, href]) => (
              <Link
                key={href}
                to={href}
                className={
                  location.pathname === href ? "is-current" : undefined
                }
              >
                {label}
              </Link>
            ))}
          </nav>
          <div
            className="market-search-wrap"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node))
                setSearchOpen(false);
            }}
          >
            <form
              className="market-search"
              role="search"
              onSubmit={submitSearch}
            >
              <Search size={17} aria-hidden="true" />
              <label className="sr-only" htmlFor="market-search-input">
                Search phones, shops and accessories
              </label>
              <input
                id="market-search-input"
                type="search"
                placeholder="Search phones, shops & accessories…"
                autoComplete="off"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSearchOpen(false);
                }}
                aria-controls={
                  searchOpen && query.trim().length > 1
                    ? "market-search-results"
                    : undefined
                }
              />
              <button type="submit" aria-label="Submit search">
                <ArrowRight size={17} />
              </button>
            </form>
            {searchOpen && query.trim().length > 1 && (
              <div
                className="market-search-results"
                id="market-search-results"
                role="region"
                aria-label="Search suggestions"
              >
                <p>PRODUCTS</p>
                {data?.items.slice(0, 4).map((product) => (
                  <Link
                    key={product.id}
                    to={`/product/${product.slug}`}
                    onClick={() => setSearchOpen(false)}
                  >
                    <span>{product.name}</span>
                    <ArrowRight size={15} />
                  </Link>
                ))}
                <Link to={`/products?q=${encodeURIComponent(query.trim())}`}>
                  See all results for “{query.trim()}”<ArrowRight size={15} />
                </Link>
                <Link to={`/stores?search=${encodeURIComponent(query.trim())}`}>
                  Search stores
                  <ArrowRight size={15} />
                </Link>
              </div>
            )}
          </div>
          <div className="market-header-actions">
            <Link to="/map" className="market-location">
              <MapPin size={19} />
              <span>Kathmandu</span>
              <ChevronDown size={12} />
            </Link>
            {user ? (
              <UserMenuDropdown
                user={user}
                onSignOut={signOut}
                triggerClassName="market-account"
              />
            ) : (
              <Link
                to="/auth"
                state={{ from: `${location.pathname}${location.search}` }}
                className="market-account"
                aria-label="Sign in to your account"
              >
                <UserRound size={20} />
                <span>Account</span>
              </Link>
            )}
            <Link
              to="/wishlist"
              className="market-icon-button"
              aria-label={`Wishlist${count ? `, ${count} items` : ""}`}
            >
              <Heart size={21} />
              {count > 0 && <span className="market-count">{count}</span>}
            </Link>
            <CartSheet triggerClassName="market-icon-button" />
          </div>
        </div>
      </header>
    </>
  );
}
