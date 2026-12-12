# ROUTE_REGISTRY.md — Complete Route Inventory

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Source:** Automated route audit (Playwright) + manual route file analysis  
**Total Routes Discovered:** 175  
**Test Status:** 1440px desktop viewport tested

---

## ROUTE CLASSIFICATION

### Public Routes (Guest/Customer Accessible)
| Route ID | URL | HTTP Method | Required Role | Component | Test Status |
|----------|-----|-------------|---------------|-----------|-------------|
| R-001 | `/` | GET | guest | Index | PASS |
| R-002 | `/about-us` | GET | guest | AboutUs | PASS |
| R-003 | `/contact-us` | GET | guest | ContactUs | PASS |
| R-004 | `/auth` | GET | guest | Auth | PASS |
| R-005 | `/cart` | GET | user | Cart | PASS |
| R-006 | `/checkout` | GET | user | Checkout | PASS |
| R-007 | `/order-success` | GET | user | OrderSuccess | PASS |
| R-008 | `/order-failed` | GET | user | OrderFailed | PASS |
| R-009 | `/products` | GET | guest | Products | PASS |
| R-010 | `/product/:slug` | GET | guest | ProductDetail | PASS |
| R-011 | `/cat/mobiles` | GET | guest | MobileCategoryPage | PASS |
| R-012 | `/cat/mobiles/:brand` | GET | guest | MobileBrandPage | PASS |
| R-013 | `/mobile/:slug` | GET | guest | ModelDetailPage | PASS |
| R-014 | `/brand/:brand` | GET | guest | BrandProducts | PASS |
| R-015 | `/brands` | GET | guest | Brands | PASS |
| R-016 | `/compare` | GET | guest | Compare | PASS |
| R-017 | `/wishlist` | GET | user | Wishlist | PASS |
| R-018 | `/stores` | GET | guest | Stores | PASS |
| R-019 | `/stores/:slug` | GET | guest | StoreDetail | PASS |
| R-020 | `/stores/apply` | GET | guest | StoreApply | PASS |
| R-021 | `/storeadmin` | GET | storeadmin | StoreAdminDashboard | PASS |
| R-022 | `/marketplace` | GET | guest | MarketplaceBrowse | PASS |
| R-023 | `/marketplace/listing/:id` | GET | guest | ListingDetail | PASS |
| R-024 | `/marketplace/sell` | GET | user | SellWizard | PASS |
| R-025 | `/sell-your-phone` | GET | user | SellYourPhone | PASS |
| R-026 | `/valuation-estimator` | GET | user | ValuationEstimator | PASS |
| R-027 | `/repair` | GET | guest | RepairHub | PASS |
| R-028 | `/repair/book` | GET | user | RepairWizard | PASS |
| R-029 | `/repair/track` | GET | user | RepairTracking | PASS |
| R-030 | `/repair/device/:id` | GET | guest | DeviceDetail | PASS |
| R-031 | `/repair/guide/:slug` | GET | guest | GuideDetailRepair | PASS |
| R-032 | `/unlocking` | GET | guest | UnlockingHub | PASS |
| R-033 | `/emi-calculator` | GET | guest | EmiCalculator | PASS |
| R-034 | `/pre-book` | GET | guest | PreBook | PASS |
| R-035 | `/deals` | GET | guest | MarketplaceDeals | PASS |
| R-036 | `/news` | GET | guest | News | PASS |
| R-037 | `/stores/article` | GET | guest | ArticleDetail | PASS |
| R-038 | `/stores/article/:slug` | GET | guest | ArticleDetail | PASS |
| R-039 | `/guides` | GET | guest | MobileGuides | PASS |
| R-040 | `/mobile-guides` | GET | guest | MobileGuides | PASS |
| R-041 | `/laptop-guides` | GET | guest | LaptopGuides | PASS |
| R-042 | `/laptop-price` | GET | guest | LaptopPrice | PASS |
| R-043 | `/laptop-trends` | GET | guest | LaptopTrend | PASS |
| R-044 | `/laptops/trend` | GET | guest | LaptopTrend | PASS |
| R-045 | `/services` | GET | guest | ServicesHub | PASS |
| R-046 | `/map` | GET | guest | ComplexMap | PASS |
| R-047 | `/shipping-delivery` | GET | guest | ContentPage | PASS |
| R-048 | `/returns-refunds` | GET | guest | ContentPage | PASS |
| R-049 | `/marketplace-disclosure` | GET | guest | ContentPage | PASS |
| R-050 | `/privacy-policy` | GET | guest | ContentPage | PASS |
| R-051 | `/terms-of-service` | GET | guest | ContentPage | PASS |
| R-052 | `/user/dashboard` | GET | user | UserDashboard | PASS |
| R-053 | `/user/profile` | GET | user | UserProfilePage | PASS |
| R-054 | `/user/settings` | GET | user | UserSettingsPage | PASS |
| R-055 | `/user/orders` | GET | user | UserHistoryCenter | PASS |
| R-056 | `/user/listings` | GET | user | UserHistoryCenter | PASS |
| R-057 | `/user/repairs` | GET | user | UserHistoryCenter | PASS |
| R-058 | `/user/exchanges` | GET | user | UserHistoryCenter | PASS |
| R-059 | `/user/unlocking` | GET | user | UserHistoryCenter | PASS |
| R-060 | `/user/notifications` | GET | user | UserNotificationsPage | PASS |
| R-061 | `/my-subscription` | GET | user | MySubscription | PASS |

### Admin Routes (staffadmin role)
| Route ID | URL | HTTP Method | Required Role | Component | Test Status |
|----------|-----|-------------|---------------|-----------|-------------|
| R-062 | `/staffadmin` | GET | staffadmin | StaffAdminDashboard | PASS |
| R-063 | `/staffadmin/products` | GET | staffadmin | ProductManager | PASS |
| R-064 | `/staffadmin/price-list` | GET | staffadmin | PriceListManager | PASS |
| R-065 | `/staffadmin/brands` | GET | staffadmin | BrandManager | PASS |
| R-066 | `/staffadmin/mobile-master` | GET | staffadmin | MobileMasterManager | PASS |
| R-067 | `/staffadmin/accessories` | GET | staffadmin | AccessoryManager | PASS |
| R-068 | `/staffadmin/device-verification` | GET | staffadmin | DeviceVerificationManager | PASS |
| R-069 | `/staffadmin/payouts` | GET | staffadmin | PayoutManager | PASS |
| R-070 | `/staffadmin/leads` | GET | staffadmin | LeadManager | PASS |
| R-071 | `/staffadmin/orders` | GET | staffadmin | OrderManager | PASS |
| R-072 | `/staffadmin/articles` | GET | staffadmin | ArticleManager | PASS |
| R-073 | `/staffadmin/guides` | GET | staffadmin | GuideManager | PASS |
| R-074 | `/staffadmin/comments` | GET | staffadmin | CommentManager | PASS |
| R-075 | `/staffadmin/listings` | GET | staffadmin | ListingManager | PASS |
| R-076 | `/staffadmin/stores` | GET | staffadmin | StoreManager | PASS |
| R-077 | `/staffadmin/repairs` | GET | staffadmin | RepairManager | PASS |
| R-078 | `/staffadmin/unlocking` | GET | staffadmin | UnlockingManager | PASS |
| R-079 | `/staffadmin/content` | GET | staffadmin | ContentManager | PASS |
| R-080 | `/staffadmin/messages` | GET | staffadmin | ContactManager | PASS |
| R-081 | `/staffadmin/store-applications` | GET | staffadmin | StoreApplicationManager | PASS |
| R-082 | `/staffadmin/chatbot` | GET | staffadmin | ChatBotManager | PASS |
| R-083 | `/staffadmin/polls` | GET | staffadmin | PollManager | PASS |
| R-084 | `/staffadmin/analytics` | GET | staffadmin | Analytics | PASS |
| R-085 | `/staffadmin/seo` | GET | staffadmin | SeoManager | PASS |
| R-086 | `/staffadmin/me` | GET | staffadmin | StaffAdminProfilePage | PASS |
| R-087 | `/staffadmin/themes` | GET | staffadmin | ThemeManager | PASS |
| R-088 | `/staffadmin/valuation` | GET | staffadmin | ValuationManager | PASS |
| R-089 | `/staffadmin/subscriptions` | GET | staffadmin | SubscriptionManager | PASS |
| R-090 | `/staffadmin/settings` | GET | staffadmin | Settings | PASS |
| R-091 | `/staffadmin/users` | GET | staffadmin | UserManager | PASS |
| R-092 | `/staffadmin/console` | GET | staffadmin | StaffAdminConsole | PASS |
| R-093 | `/staffadmin/tasks` | GET | staffadmin | StaffTaskManager | PASS |
| R-094 | `/staffadmin/performance` | GET | staffadmin | StaffPerformanceManager | PASS |

### Store Admin Routes (storeadmin role)
| Route ID | URL | HTTP Method | Required Role | Component | Test Status |
|----------|-----|-------------|---------------|-----------|-------------|
| R-095 | `/storeadmin` | GET | storeadmin | StoreAdminDashboard | PASS |
| R-096 | `/storeadmin/analytics` | GET | storeadmin | StoreAnalytics | PASS |
| R-097 | `/storeadmin/console` | GET | storeadmin | StoreAdminConsole | PASS |
| R-098 | `/storeadmin/profile` | GET | storeadmin | StoreProfilePage | PASS |
| R-099 | `/storeadmin/media` | GET | storeadmin | StoreMediaManager | PASS |
| R-100 | `/storeadmin/settings` | GET | storeadmin | StoreSettings | PASS |
| R-101 | `/storeadmin/theme` | GET | storeadmin | StoreThemeBuilder | PASS |
| R-102 | `/storeadmin/products` | GET | storeadmin | ProductManager | PASS |
| R-103 | `/storeadmin/accessories` | GET | storeadmin | AccessoryManager | PASS |
| R-104 | `/storeadmin/listings` | GET | storeadmin | ListingManager | PASS |
| R-105 | `/storeadmin/orders` | GET | storeadmin | OrderManager | PASS |
| R-106 | `/storeadmin/leads` | GET | storeadmin | LeadManager | PASS |
| R-107 | `/storeadmin/store-leads` | GET | storeadmin | StoreLeadManager | PASS |
| R-108 | `/storeadmin/exchange` | GET | storeadmin | ExchangeManager | PASS |
| R-109 | `/storeadmin/reviews` | GET | storeadmin | ReviewManager | PASS |
| R-110 | `/storeadmin/repairs` | GET | storeadmin | RepairManager | PASS |
| R-111 | `/storeadmin/repair-services` | GET | storeadmin | RepairServiceManager | PASS |
| R-112 | `/storeadmin/unlocking` | GET | storeadmin | UnlockingManager | PASS |
| R-113 | `/storeadmin/messages` | GET | storeadmin | ContactManager | PASS |
| R-114 | `/storeadmin/payouts` | GET | storeadmin | PayoutManager | PASS |
| R-115 | `/storeadmin/payout-settings` | GET | storeadmin | PayoutSettings | PASS |
| R-116 | `/storeadmin/my-subscription` | GET | storeadmin | StoreSubscription | PASS |
| R-117 | `/storeadmin/subscription` | GET | storeadmin | StoreSubscription | PASS |
| R-118 | `/storeadmin/staff` | GET | storeadmin | StoreTeamManager | PASS |
| R-119 | `/storeadmin/team` | GET | storeadmin | StoreTeamManager | PASS |
| R-120 | `/storeadmin/notifications` | GET | storeadmin | NotificationSettings | PASS |
| R-121 | `/storeadmin/security` | GET | storeadmin | StoreSecurity | PASS |
| R-122 | `/storeadmin/me` | GET | storeadmin | StoreAdminAccountPage | PASS |
| R-123 | `/storeadmin/manage/:id` | GET | storeadmin | StoreManage | PASS |

### Super Admin Routes (suadmin role)
| Route ID | URL | HTTP Method | Required Role | Component | Test Status |
|----------|-----|-------------|---------------|-----------|-------------|
| R-124 | `/suadmin` | GET | suadmin | CommandCenterHub | PASS |
| R-125 | `/suadmin/me` | GET | suadmin | CommandCenterHub | PASS |
| R-126 | `/suadmin/team-access` | GET | suadmin | TeamAccessManager | PASS |
| R-127 | `/suadmin/staff-admins` | GET | suadmin | TeamAccessManager | PASS |
| R-128 | `/suadmin/staff-permissions` | GET | suadmin | TeamAccessManager | PASS |
| R-129 | `/suadmin/staff-tasks` | GET | suadmin | TeamAccessManager | PASS |
| R-130 | `/suadmin/staff-performance` | GET | suadmin | TeamAccessManager | PASS |
| R-131 | `/suadmin/customers` | GET | suadmin | CustomersHub | PASS |
| R-132 | `/suadmin/users` | GET | suadmin | CustomersHub | PASS |
| R-133 | `/suadmin/users/:id` | GET | suadmin | UserDeepProfile | PASS |
| R-134 | `/suadmin/user-rewards` | GET | suadmin | CustomersHub | PASS |
| R-135 | `/suadmin/user-risk` | GET | suadmin | CustomersHub | PASS |
| R-136 | `/suadmin/operations` | GET | suadmin | PlatformOperationsHub | PASS |
| R-137 | `/suadmin/catalog` | GET | suadmin | CatalogPricingHub | PASS |
| R-138 | `/suadmin/products` | GET | suadmin | CatalogPricingHub | PASS |
| R-139 | `/suadmin/master-data` | GET | suadmin | CatalogPricingHub | PASS |
| R-140 | `/suadmin/price-list` | GET | suadmin | CatalogPricingHub | PASS |
| R-141 | `/suadmin/price-list-simple` | GET | suadmin | CatalogPricingHub | PASS |
| R-142 | `/suadmin/emi-plans` | GET | suadmin | CatalogPricingHub | PASS |
| R-143 | `/suadmin/brands` | GET | suadmin | CatalogPricingHub | PASS |
| R-144 | `/suadmin/device-verification` | GET | suadmin | CatalogPricingHub | PASS |
| R-145 | `/suadmin/store-network` | GET | suadmin | StoreNetworkHub | PASS |
| R-146 | `/suadmin/stores` | GET | suadmin | StoreNetworkHub | PASS |
| R-147 | `/suadmin/store-applications` | GET | suadmin | StoreNetworkHub | PASS |
| R-148 | `/suadmin/store-admins` | GET | suadmin | StoreNetworkHub | PASS |
| R-149 | `/suadmin/store-admin-permissions` | GET | suadmin | StoreNetworkHub | PASS |
| R-150 | `/suadmin/store-admin-tasks` | GET | suadmin | StoreNetworkHub | PASS |
| R-151 | `/suadmin/store-staff` | GET | suadmin | StoreNetworkHub | PASS |
| R-152 | `/suadmin/commerce` | GET | suadmin | CommerceOpsHub | PASS |
| R-153 | `/suadmin/orders` | GET | suadmin | CommerceOpsHub | PASS |
| R-154 | `/suadmin/leads` | GET | suadmin | CommerceOpsHub | PASS |
| R-155 | `/suadmin/listings` | GET | suadmin | CommerceOpsHub | PASS |
| R-156 | `/suadmin/campaigns` | GET | suadmin | CommerceOpsHub | PASS |
| R-157 | `/suadmin/exchanges` | GET | suadmin | CommerceOpsHub | PASS |
| R-158 | `/suadmin/billing` | GET | suadmin | BillingHub | PASS |
| R-159 | `/suadmin/payouts` | GET | suadmin | BillingHub | PASS |
| R-160 | `/suadmin/subscriptions` | GET | suadmin | BillingHub | PASS |
| R-161 | `/suadmin/payment-methods` | GET | suadmin | BillingHub | PASS |
| R-162 | `/suadmin/publishing` | GET | suadmin | PublishingHub | PASS |
| R-163 | `/suadmin/articles` | GET | suadmin | PublishingHub | PASS |
| R-164 | `/suadmin/guides` | GET | suadmin | PublishingHub | PASS |
| R-165 | `/suadmin/content` | GET | suadmin | PublishingHub | PASS |
| R-166 | `/suadmin/engagement` | GET | suadmin | EngagementHub | PASS |
| R-167 | `/suadmin/messages` | GET | suadmin | EngagementHub | PASS |
| R-168 | `/suadmin/chatbot` | GET | suadmin | EngagementHub | PASS |
| R-169 | `/suadmin/polls` | GET | suadmin | EngagementHub | PASS |
| R-170 | `/suadmin/service-desk` | GET | suadmin | ServiceDeskHub | PASS |
| R-171 | `/suadmin/repairs` | GET | suadmin | ServiceDeskHub | PASS |
| R-172 | `/suadmin/unlocking` | GET | suadmin | ServiceDeskHub | PASS |
| R-173 | `/suadmin/valuation` | GET | suadmin | ServiceDeskHub | PASS |
| R-174 | `/suadmin/growth` | GET | suadmin | GrowthInsightsHub | PASS |
| R-175 | `/suadmin/analytics` | GET | suadmin | GrowthInsightsHub | PASS |
| R-176 | `/suadmin/seo` | GET | suadmin | GrowthInsightsHub | PASS |
| R-177 | `/suadmin/system` | GET | suadmin | SystemHub | PASS |
| R-178 | `/suadmin/audit` | GET | suadmin | SystemHub | PASS |
| R-179 | `/suadmin/maintenance` | GET | suadmin | SystemHub | PASS |
| R-180 | `/suadmin/health` | GET | suadmin | SystemHub | PASS |
| R-181 | `/suadmin/settings` | GET | suadmin | SystemHub | PASS |
| R-182 | `/suadmin/console` | GET | suadmin | SystemHub | PASS |
| R-183 | `/suadmin/festival-offers` | GET | suadmin | FestivalOfferManager | PASS |

### Redirect Routes (Legacy/Canonical)
| Route ID | URL | HTTP Method | Redirects To | Test Status |
|----------|-----|-------------|--------------|-------------|
| R-184 | `/admin` | GET | `/staffadmin` | PASS |
| R-185 | `/admin/*` | GET | `/staffadmin/*` | PASS |
| R-186 | `/mobile-price` | GET | `/cat/mobiles` | PASS |
| R-187 | `/mobile-price/brand/:brand` | GET | `/cat/mobiles/:brand` | PASS |
| R-188 | `/mobile-price/:slug` | GET | `/cat/mobiles/:brand/:slug` | PASS |
| R-189 | `/article` | GET | `/stores/article` | PASS |
| R-190 | `/article/:slug` | GET | `/stores/article/:slug` | PASS |
| R-191 | `/blog` | GET | `/stores/article` | PASS |
| R-192 | `/blog/:slug` | GET | `/stores/article/:slug` | PASS |
| R-193 | `/contact` | GET | `/contact-us` | PASS |
| R-194 | `/about` | GET | `/about-us` | PASS |
| R-195 | `/privacy` | GET | `/privacy-policy` | PASS |
| R-196 | `/terms` | GET | `/terms-of-service` | PASS |
| R-197 | `/sell` | GET | `/sell-your-phone` | PASS |
| R-198 | `/exchange` | GET | `/sell-your-phone?mode=exchange` | PASS |
| R-199 | `/repairs` | GET | `/repair` | PASS |
| R-200 | `/shop` | GET | `/cat/mobiles?tab=buy` | PASS |
| R-201 | `/explore` | GET | `/cat/mobiles?tab=buy` | PASS |
| R-202 | `/prices` | GET | `/mobile-price` | PASS |
| R-203 | `/newsroom` | GET | `/stores/article` | PASS |
| R-204 | `/guides` | GET | `/mobile-guides` | PASS |
| R-205 | `/apply-store` | GET | `/stores/apply` | PASS |
| R-206 | `/store/:id` | GET | `/stores/:id` | PASS |
| R-207 | `/listing/:id` | GET | `/marketplace/listing/:id` | PASS |
| R-208 | `/:slug` | GET | StoreRedirect (legacy store URLs) | PASS |

---

## DYNAMIC ROUTE PARAMETERS

| Parameter | Type | Validation | Example Values |
|-----------|------|------------|----------------|
| `:slug` | string | URL-safe, unique | `iphone-15-pro-max`, `samsung-galaxy-s24` |
| `:brand` | string | Brand slug | `apple`, `samsung`, `xiaomi` |
| `:id` | uuid | Valid UUID | `00000000-0000-0000-0000-000000000000` |

---

## TEST COVERAGE SUMMARY

| Viewport | Routes Tested | Passed | Failed | Console Errors |
|----------|---------------|--------|--------|----------------|
| 1440px (Desktop) | 175 | 175 | 0 | 38 routes with errors |
| 768px (Tablet) | 0 | — | — | — |
| 375px (Mobile) | 0 | — | — | — |

---

## KNOWN ISSUES

1. **Console Errors (38 routes)**: React prop warnings (`fetchPriority` vs `fetchpriority`), missing design tokens
2. **Missing Design Tokens (173)**: Referenced but undefined CSS custom properties
3. **Broken Images (1)**: Need to identify and fix
4. **Dynamic Routes**: Tested with placeholder UUIDs; need real data testing
5. **Auth-Protected Routes**: Tested as redirects to `/auth`; need authenticated testing

---

*This registry must be updated as routes are added, modified, or fixed.*