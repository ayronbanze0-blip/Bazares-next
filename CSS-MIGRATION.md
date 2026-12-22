# CSS migration: Vanilla → Next.js

## CSS assets already ported in this phase

The Next.js app already carries the vanilla design-system stylesheet as `app/legacy.css` (byte-identical to `www/css/style.css` in the APK archive). The global layout also imports the matching identity, landing-hero and splash stylesheets. Page-specific styles that were already ported remain in their existing route/component CSS files (profile, home, products, wallet, dashboard, friends, menu, comparison, search, legal pages, creation flows, etc.).

## Changes completed in this pass

- Loaded `app/anuncios/novo/vanilla.css` on both post creation and post editing routes, and scoped the corresponding page roots with `.pg-an`. This restores the vanilla-derived `.ann-qt` quick-tag styling that the current editor still uses.
- Added `app/encomendas/[id]/order.css`, scoped to `.pg-order`, from the inline rules in `www/order-detail.html`. It styles the delivery timeline, status dots, summary rows, address and action row used by `EncomendaView`.
- Added `app/premium/premium.css`, scoped to `.pg-premium`, for the bar chart retained by `PremiumAnalytics` (`.prem-bar-row` and `.prem-bar`).

## Intentionally not force-applied

Several vanilla page-level style blocks target DOM classes that the Next.js implementation no longer uses because those screens have been redesigned with the Next component system (for example, the old chat, community-detail, store and product-pricing-form layouts). Those obsolete selectors are not forced onto unrelated Next markup. Their source stylesheets remain in the project for reference where present.
