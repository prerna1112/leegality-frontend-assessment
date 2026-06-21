# Leegality Frontend Assessment — Product Listing & Detail

Two-screen Amazon-style product browser built on the DummyJSON API. React 19 + Vite + Tailwind + React Router 7. All filter and pagination state lives in the URL — combined filtering, Back-button persistence, and pagination reset all fall out of that one decision.

**Demo:** https://leegality-frontend-assessment-steel.vercel.app
**Repo:** https://github.com/prerna1112/leegality-frontend-assessment

---

## Setup instructions

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # vitest, ~40+ tests
npm run lint
npm run build
```

Requires Node 20 (see `.nvmrc`).

---

## Architectural decisions

(One paragraph per item — terse.)

- **URL as single source of truth for view state.** `useSearchParams` + a parsed-and-validated filter object. Free Back-button persistence, shareable links, no Redux ceremony. See `DECISIONS.md` for the full ADR log.
- **Hybrid filtering.** Category server-side (`/products/category/{slug}`); price + brand + search client-side over a slim `select` projection. Trade-off documented; flips to server-side filtering past ~150KB gz payload.
- **One URL writer.** `useUpdateParams` is the only API that touches the URL — prevents the `setSearchParams({...})` clobber bug from regressing in six places.
- **Pure filter pipeline.** `filterProducts(products, filters)` is a predicate registry (`utils/filters.js`) — adding a 4th or 5th filter is one-line registration. 23 unit tests cover it.
- **Race-condition safety.** `AbortController` in every fetching hook, `AbortError` filtered from error state, dep keyed on canonical sorted JSON (not the `URLSearchParams` object) so order-difference doesn't trigger spurious re-fetches.
- **Brand reconciliation.** Switching category re-derives the available brand set and prunes the URL `brand` param to brands that exist in the new set — avoids the "Apple checked, no matches" dead-end. Implemented with `lastReconciledRef` to survive React 18/19 StrictMode double-invoke.
- **Page clamp.** When a filter narrows the set below the current page, the page is clamped and the URL is rewritten with `replace: true`.
- **Component layering.** `api/` → `hooks/` → `utils/` (pure) → `components/{layout,filters,product,ui}/` → `pages/`. Pages compose; everything below is reusable.
- **Accessibility.** Semantic landmarks, focus-visible rings, 44×44 touch targets, `aria-current` pagination, `aria-modal` + `inert` drawer, focus moved to detail-page `<h1>` on mount, `motion-safe:` animation gating. Goal: axe-clean.
- **No heavy UI library.** Tailwind for utilities; all components hand-built. Brief's constraint honored.

---

## Assumptions made

- Price + brand + search filtering runs client-side over the full DummyJSON product set with a slim `select` projection (~6 fields/product). Acceptable at this scale; the README under "Known limitations" lists the threshold.
- Brand list is derived from products that have a `brand` field — many DummyJSON products don't, so the brand filter has lower coverage than category.
- Navbar cart / smiley / user icons are decorative — no cart in scope.
- Detail-page image gallery navigates via Prev/Next pagination below the image (matches the mockup's pagination strip). Hidden when the product has only one image.
- Search is title-only (case-insensitive).
- Pagination shows a sliding 5-page window centered on the current page, with `← Previous` / `Next →` controls (matches mockup pagination).
- The mockup's "🔍 Filters" label appears inline with the applied-filter chips, not in the sidebar.

---

## Known limitations

- Fetch-all strategy holds to ~1–2k products; beyond that, price/brand/search would move server-side.
- No Prev/Next *product* pager (i.e., navigate between products at the detail page) — only the *image* gallery pager exists. Cross-product navigation would require `sessionStorage` of the filtered ID list.
- No infinite scroll / virtualization (not needed at current scale).
- No TypeScript — `parseParams` + API responses are the boundaries it would earn its weight at.
- No CI (`.github/workflows/ci.yml` is documented but not wired — would run lint + test + build on push).
- No production observability (Sentry/web-vitals); seams documented in DECISIONS.md.

---

## Improvements if given more time

- React Query for caching/dedupe/retries (hook signature already stable — drop-in migration).
- Cart with optimistic updates + multi-tab sync via `BroadcastChannel`.
- TypeScript + zod at API and URL boundaries.
- RTL component tests for the filter sidebar; Playwright smoke test gating deploys.
- Server-side filtering against an Algolia/Meilisearch index for scale.
- Next.js App Router port if SEO matters (RSC for listing, ISR for product detail).
- Discount badge + out-of-stock visuals on cards (light touches already in place).
- Brand-list facet counts (`Apple (12)`); price histogram for the range filter.
- Loom walkthrough recorded against the deployed URL.

---

## Project structure

```
src/
├── api/products.js                    # DummyJSON endpoints + timeout + normalization
├── hooks/
│   ├── useProducts.js                 # fetch + abort + canonical-key dep
│   ├── useCategories.js
│   ├── useUpdateParams.js             # the ONLY URL writer
│   ├── useDebounce.js
│   └── useBrandReconciliation.js
├── utils/
│   ├── parseParams.js + .test.js      # boundary validation + canonicalKey
│   └── filters.js + .test.js          # predicate registry + paginate
├── components/
│   ├── layout/{Navbar, SearchBar, Drawer}.jsx
│   ├── filters/{CategoryFilter, PriceRangeFilter, BrandFilter, FilterSidebar}.jsx
│   ├── product/{ProductCard, ProductGrid}.jsx
│   └── ui/{RatingStars, SkeletonCard, SkeletonDetail, Pagination, Chip, AppliedFiltersBar, ErrorState, EmptyState, ErrorBoundary}.jsx
└── pages/
    ├── ProductListingPage.jsx + .test.jsx
    └── ProductDetailPage.jsx
```
