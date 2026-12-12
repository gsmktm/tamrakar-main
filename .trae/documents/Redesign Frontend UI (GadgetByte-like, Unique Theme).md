## Goals
- Keep all existing routes, data loading, admin tools, and functionality exactly the same.
- Redesign the public-facing UI to feel “GadgetByte-inspired” (two-level header, strong search, content grid), but with a different color system, typography, spacing, and component styling so it’s clearly unique.

## Visual Direction (Unique)
- **New palette (different from current teal)**: deep navy background + electric violet primary + mint accent (still “tech”, but not the same cyan look).
- **Sharper layout rhythm**: denser headline grid, clearer section headers, card borders + soft shadows, more defined hover states.
- **Typography refresh**: keep Inter/Outfit but adjust weights/sizes/line-heights for a more “newsroom” feel.

## Theme/System Changes
- Update core design tokens in [index.css](file:///Users/sc/Downloads/tamrakar-main/src/index.css):
  - `--primary/--accent/--ring`, background/foreground, border/input, shadows, hero gradient, selection colors.
  - Adjust category badge colors to match the new palette.
- Keep Tailwind token mapping intact (it already uses CSS variables) via [tailwind.config.ts](file:///Users/sc/Downloads/tamrakar-main/tailwind.config.ts), so the redesign stays centralized.

## Header (GadgetByte-like Structure, Unique Styling)
- Refactor [Header.tsx](file:///Users/sc/Downloads/tamrakar-main/src/components/layout/Header.tsx) into a **two-row header** (same links/functions):
  - **Top row**: logo + large pill search + login/wishlist/theme.
  - **Second row (sticky)**: Explore dropdown + category links (Home/News/Reviews/Prices/Guides).
- Improve mobile UX:
  - Keep current mobile menu behavior, but redesign spacing, tap targets, and add “quick category chips”.

## Home Page Layout Updates (Function Same)
- Redesign [HeroSection.tsx](file:///Users/sc/Downloads/tamrakar-main/src/components/sections/HeroSection.tsx) layout:
  - Keep featured slider + trending list, but change composition to a more editorial grid.
  - Improve slider controls (progress indicator, better hover/focus states).
- Adjust supporting home sections to match the new card system and section headers:
  - [LatestNewsSection.tsx](file:///Users/sc/Downloads/tamrakar-main/src/components/sections/LatestNewsSection.tsx)
  - [FeaturedGadgetsSection.tsx](file:///Users/sc/Downloads/tamrakar-main/src/components/sections/FeaturedGadgetsSection.tsx)
  - [GuidesSection.tsx](file:///Users/sc/Downloads/tamrakar-main/src/components/sections/GuidesSection.tsx)

## Cards + Lists (Consistent New Look)
- Update shared card styling used across the site:
  - [ArticleCard.tsx](file:///Users/sc/Downloads/tamrakar-main/src/components/articles/ArticleCard.tsx)
  - [ProductCard.tsx](file:///Users/sc/Downloads/tamrakar-main/src/components/products/ProductCard.tsx)
- Goal: consistent borders, hover lift, tighter metadata rows, better image cropping, and a clearer “badge” system.

## Search UI
- Keep the existing search dialog logic but redesign its visual:
  - [SearchDialog.tsx](file:///Users/sc/Downloads/tamrakar-main/src/components/search/SearchDialog.tsx)
  - Update input styling, result rows, and keyboard hint presentation.

## Page-Level Polish (No Logic Changes)
- Apply the new styling consistently to:
  - News/Reviews pages: [News.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/News.tsx), [Reviews.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/Reviews.tsx)
  - Price/Guide listing pages: [MobilePrice.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/MobilePrice.tsx), [LaptopPrice.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/LaptopPrice.tsx), [OtherPrices.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/OtherPrices.tsx), [MobileGuides.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/MobileGuides.tsx), [LaptopGuides.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/LaptopGuides.tsx), [OtherGuides.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/OtherGuides.tsx)
  - Detail pages: [ArticleDetail.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/ArticleDetail.tsx), [ProductDetail.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/ProductDetail.tsx), [GuideDetail.tsx](file:///Users/sc/Downloads/tamrakar-main/src/pages/GuideDetail.tsx)

## Accessibility + Responsiveness
- Ensure nav/search are keyboard accessible (focus rings, aria labels) and maintain contrast in both light/dark modes.
- Verify breakpoints: mobile (single column), tablet (2 cols), desktop (3 cols + sidebar).

## Verification
- Run typecheck/build and open the dev preview to verify:
  - Navigation works the same.
  - Search works the same.
  - All pages render with new theme and no layout regressions.

## Notes (Important)
- I will use the GadgetByte site only as a **visual reference** (layout patterns). I will not copy/paste their HTML/CSS/JS; the implementation will be original styling using your current React + Tailwind + shadcn setup.
