# Figma Concept – Compiled Product Spec (Tech Media + Sell/Exchange)

Source concept board: https://www.figma.com/board/Emexd00ss4WDAosmnDIm1v/Unified-World-Class-Platform-%E2%80%94-Tech-Media---Sell-Exchange--Best-UI-UX---All-Features-?node-id=0-1

This document compiles the product concept (as implied by the board title and intended scope) and maps it onto the current codebase and Supabase schema.

## 1) Concept Summary

Build a unified, modern tech platform that combines:

- Tech media publishing (news, reviews, guides, comparisons)
- Gadget price database (mobile/laptop/other) with search, filters, and detail pages
- Product comparisons
- Lightweight community engagement (polls, comments, wishlists)
- Admin CMS tooling for content and product management
- A future “Sell / Exchange” marketplace module (not implemented in current schema)

## 2) Current App Surfaces (Routes)

### Public

- Home: `/`
- Auth: `/auth`
- News: `/news`
- Reviews: `/reviews`
- Products listing: `/products`
- Price hubs:
  - Mobile: `/mobile-price`
  - Laptop: `/laptop-price`
  - Other: `/other-prices`
- Guides hubs:
  - Mobile: `/mobile-guides`
  - Laptop: `/laptop-guides`
  - Other: `/other-guides`
- Details:
  - Article: `/article/:slug`
  - Guide: `/guide/:slug`
  - Product: `/product/:slug`
- Brand aggregation: `/brand/:brand`
- Compare: `/compare`

### Admin (protected)

- Admin layout root: `/admin`
- Dashboard: `/admin`
- Product manager: `/admin/products`
- Article manager: `/admin/articles`
- Poll manager: `/admin/polls`
- Settings: `/admin/settings`

## 3) Current Data Model (Supabase)

Based on generated types in `src/integrations/supabase/types.ts`.

### Content

- `articles`
  - `category` enum: mobile/laptop/tablet/audio/watch/gaming/news/review/comparison/guide/price
  - `featured`, `published`, `views`, `read_time`, `excerpt`, `image`, `content`
- `comments`
  - article-scoped, basic text comments
- `guides`
  - `guide_type`, `category`, `featured`, `published`, `read_time`, `content`

### Commerce-like catalog

- `products`
  - `brand`, `category`, `price` (string), `price_value` (numeric for sorting), `specs` (JSON), `images` (array)
  - `featured`, `in_stock`, `rating`, `reviews_count`
- `wishlist`
  - `user_id` + `product_id`
- `comparisons`
  - `product1_id` + `product2_id`, `category`, `view_count`

### Engagement

- `polls`
  - `question`, `options` (JSON), `active`, `end_date`
- `poll_votes`
  - `poll_id`, `user_id`, `option_index`
- `poll_results` view and `get_poll_results(p_poll_id)` function for safe aggregation

### Accounts / authorization

- `profiles`
- `user_roles` with `app_role` enum: admin/moderator/user
- RPC: `has_role(_role, _user_id)`

### Newsletter

- `newsletter_subscribers`
- `newsletter_rate_limits`
- Edge function: `newsletter-subscribe`

## 4) Current Server Capabilities (Edge Functions / RPC)

### Edge Functions

- `import-gadgetbyte-products`
  - Imports products from a sitemap URL, requires JWT + admin role (or super-admin email)
  - Uses service role internally; expects function env `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`
- `import-gadgetbyte-articles`
  - Similar import workflow for articles
- `bootstrap-admin`
  - Supports first-time admin bootstrap workflow
- `newsletter-subscribe`
  - Public subscription endpoint (no JWT)

### RPC

- `bootstrap_admin()` (referenced in the admin guard)
- `get_poll_results()`, `has_role()`

## 5) UI/UX & Design System (Current Implementation)

### Typography

- Body font: Inter
- Display font (headings): Outfit

### Theme tokens

Defined via CSS variables in `src/index.css` and consumed through Tailwind config.

- Primary: violet
- Accent: mint/green
- Hero gradient: primary → accent
- Shadows: card/elevated/glow tokens
- Category colors for: mobile/laptop/tablet/audio/watch/gaming

### Existing UI building blocks

Shadcn UI + Tailwind are already used broadly for:

- Buttons, dialogs, tables, tabs, tooltips, inputs, toasts, etc.

## 6) Feature Inventory (What Exists vs. Concept “Sell/Exchange”)

### Implemented today

- Tech media publishing surfaces:
  - Home aggregation, news list, reviews list, article detail, guides
- Product database:
  - Product listing, detail, brand landing pages, featured products carousel
- Compare:
  - Dedicated compare page
- Engagement:
  - Poll section, poll management, comments (schema exists), wishlists (schema exists)
- Admin tooling:
  - Manage articles/products/polls, import via sitemap, settings page scaffolding

### Not implemented yet (Concept scope expansion)

Sell/Exchange requires new features and tables. The current schema has no marketplace entities such as:

- `listings` (sell/exchange post)
- `listing_images`
- `listing_offers` or `swap_requests`
- `listing_messages` (chat), or `threads`
- `listing_reports` / moderation actions
- Location / delivery / condition / price negotiation state

## 7) Gap Analysis (Concept → Build Tasks)

### A) Marketplace module (Sell/Exchange)

Minimum viable structure:

- Listing creation + edit + delete
- Listing states: draft → published → sold/exchanged → archived
- Listing fields:
  - title, description, category, brand, model, condition, asking_price, negotiable
  - location, contact preference, delivery/pickup
  - photos, created_at, updated_at, owner_user_id
- Browse/search with filters, and detail page
- Basic safety:
  - RLS policies
  - report listing
  - rate limits / spam protections

### B) Content parity & SEO

- Consistent category taxonomy for news/reviews/guides/price pages
- Structured meta + open graph
- Canonical URLs and server-side sitemap (if needed later)

### C) Community expansion

- Comment UI (schema exists; UI wiring can be added)
- User profile pages (schema exists; UI wiring can be added)
- Moderation tools for admin/moderator roles

## 8) Proposed Navigation Model (Concept-Level)

- Tech
  - News
  - Reviews
  - Guides
  - Comparisons
- Prices
  - Mobiles
  - Laptops
  - Other
- Marketplace
  - Browse
  - Sell / Post
  - Messages
- Account
  - Wishlist
  - Profile
  - Admin (role-gated)

## 9) What I Need From Figma to Implement Pixel-Accurate UI

Because the board is a FigJam/canvas and does not expose inspectable component metadata in this environment, pixel-accurate implementation requires one of:

- Exported PNGs for key screens (desktop 1440 + mobile 390), OR
- A Figma Design file link (not only the FigJam board) with inspect enabled.

Minimum screens to export:

- Home
- Article list + article detail
- Product list + product detail
- Compare
- Marketplace browse + listing detail + post listing
- Admin dashboard + product import modal

