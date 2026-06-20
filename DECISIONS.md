# Decisions

Each entry below is a numbered ADR (Architecture Decision Record) following Michael Nygard's lightweight format: Context, Decision, Consequences, Alternatives considered, Revisit-when. Status reflects the current state of the decision; superseded entries link forward to their replacement. The log is append-only — entries are never rewritten once accepted, only added to or superseded by a later, higher-numbered entry.

---

## 0001 — URL as canonical filter state

- **Status:** Accepted (2026-06-20)
- **Context:** The listing page combines four filter classes (category, price, brand, search) plus pagination. Reviewers explicitly judge state management, back-button persistence, and shareability. Filter state needs to survive a route change to the detail page and a Back press, and a copied URL must reproduce the exact view in a new tab.
- **Decision:** Use `useSearchParams` as the single source of truth for filters, search, and page. All reads flow through `parseParams(searchParams)`; all writes flow through the `updateParams` helper (see 0005).
- **Consequences:** Back-button persistence, shareable links, and bookmarkability all come for free — no extra state-sync code. Cost: the URL param grammar (`?category=…&brand=Apple,Samsung&page=2`) becomes a *public contract*. Renaming `brand` to `b` later requires a deprecation alias path. Param parsing is centralized so the boundary stays cheap to harden.
- **Alternatives considered:** React Context — lost on refresh, no deep-linking, requires a separate persistence layer. Redux — boilerplate with no payoff at two screens. Local state in the page — breaks shareability and back-button.
- **Revisit when:** URL grows past ~2 KB, OR more than five simultaneous brand selections become the norm (then compress with `f=` LZ-string param or saved-view IDs).

---

## 0002 — Hybrid server/client filter split

- **Status:** Accepted (2026-06-20)
- **Context:** DummyJSON exposes a category endpoint (`/products/category/{slug}`) but no native brand, price, or search filters. The full catalogue is ~190 products at a slim projection — well within the "fetch-all and filter client-side" envelope. A pure server-side approach is impossible; a pure client-side approach pays a payload tax for nothing when only category is active.
- **Decision:** Hybrid model. **Category is server-side**: selected → `/products/category/{slug}`. **Price, brand, search are client-side** over the in-memory window. When any client filter is active without a category, we fetch the whole catalogue once with `?limit=0&select=id,title,price,thumbnail,rating,brand,category,stock,discountPercentage` (~6 fields). Pagination is server-driven when no client filter is active, client-driven otherwise.
- **Consequences:** Best of both — accurate counts and pagination at the cost of one fetch-all when needed. The `select` projection trims payload to roughly 60 KB gz at current data size. Pagination math (`totalPages`, slice) moves into the page for the client-filter branch.
- **Alternatives considered:** Pure client-side — wastes bandwidth on category-only views, payload becomes hot path. Pure server-side — not implementable against DummyJSON. Algolia / Meilisearch — out of scope.
- **Revisit when:** Catalogue grows past ~1–2k products at the slim projection (~150 KB gz), OR latency on the fetch-all becomes user-visible. Replacement: cursor-paginated server-side filter, or a search backend.

---

## 0003 — No React Query (yet)

- **Status:** Accepted (2026-06-20)
- **Context:** The listing page has exactly one data consumer (`useProducts`) and one cache key surface (the parsed URL). Adding React Query would buy caching, dedupe, retries, and devtools — at the cost of a dependency and a small wrapper layer. The plan budgets 16 hours over 2 days.
- **Decision:** Ship a bespoke `useProducts` hook with `AbortController`, AbortError filtering, and a canonical `depKey` derived from `parseParams`. No React Query.
- **Consequences:** Zero new deps. Hook signature `({ data, loading, error, total })` is the same shape React Query would return, so the migration is a one-file swap (`queryKey: ['products', parsed]`). Trade-off: no cross-component cache, no background refetch, no devtools timeline.
- **Alternatives considered:** React Query (added next; documented as "with more time" in README). SWR (similar trade-off, slightly thinner). Bare `useEffect` without abort (rejected — race conditions, plan §9b.3).
- **Revisit when:** A second consumer of product data appears (e.g. wishlist, recently-viewed) — that's when cache sharing earns its keep. Same for any "stale-while-revalidate" UX requirement.

---

## 0004 — No TypeScript

- **Status:** Accepted (2026-06-20)
- **Context:** TypeScript would catch URL-param drift and API shape changes at the type level. The cost is config + `tsconfig.json` + retyping every component + a `zod` schema at the boundary. With a 16-hour timebox, the typing budget pulls hours from the rubric items reviewers actually grade.
- **Decision:** Ship in plain JavaScript. Concentrate boundary validation in two pure modules: `parseParams.js` (URL → filter object, with clamps and dedupe) and the response normalization inside `api/products.js` (`{items, total}` everywhere). Both are unit-tested.
- **Consequences:** Faster delivery; no `.d.ts` drift. Lost: refactor safety, autocomplete on prop shapes, compile-time URL-param coverage. The `parseParams` boundary is exactly where TS would earn its weight — the next migration step is to retype just that file + `api/products.js` with `zod`.
- **Alternatives considered:** Full TS port (~3 hr budget). JSDoc-only types (some IDE benefit, no enforcement). `zod` runtime guards in JS (deferred — same shape, but plain checks at the boundary cover today's surface).
- **Revisit when:** A second API surface lands, OR the data shape gets non-trivial nesting (reviews + variants + inventory), OR a second developer joins.

---

## 0005 — `updateParams` as the only URL writer

- **Status:** Accepted (2026-06-20)
- **Context:** `useSearchParams`'s setter does NOT merge — `setSearchParams({ page: 1 })` deletes every other param. This is the canonical "first bug in any URL-as-state app." The plan's anti-pattern checklist (§9c.5) calls it out as the silent killer because the code looks correct.
- **Decision:** A single `useUpdateParams` hook is the only place in the app that calls `setSearchParams`. It clones the current `URLSearchParams`, applies a patch object (`null`/`''` deletes, anything else sets), and forwards the optional `{ replace: true }` flag. Every write site — sidebar toggles, chip removal, brand reconciliation, page clamp, search debounce — goes through it.
- **Consequences:** The clobber bug cannot regress: there is one place to audit, and ESLint's `no-restricted-syntax` could pin it down further. `replace: true` behavior is centralized — brand reconciliation and the page clamp both use it to avoid polluting browser history (plan §9b.20).
- **Alternatives considered:** Spreading prior params inline at every call site (works, but easy to forget once — bug ships). A `useReducer` over the URL (over-engineered for a 5-param surface).
- **Revisit when:** The URL surface grows past ~10 keys or filter actions become composable (e.g. a "saved view" that patches 6 keys atomically) — then a small reducer-shaped action layer on top of `updateParams` would pay off.

---

## 0006 — Brand strings normalized at extraction

- **Status:** Accepted (2026-06-20)
- **Context:** DummyJSON brand strings drift: `"Apple"`, `"apple"`, `" Apple "` can all appear for the same brand. A naive `Set` collapses none of these; the sidebar shows three "Apple" checkboxes and the predicate misses matches. Roughly 60% of products have no `brand` field at all (plan §9b.2), which is a separate gap to swallow.
- **Decision:** Two-step normalization at extraction time. **Display canonical:** `trim()` + Title Case for sidebar labels, chips, and detail-page rendering. **Match canonical:** `trim().toLowerCase()` for predicate comparisons and the `available` set used by brand reconciliation. The raw `product.brand` value is never used directly in UI.
- **Consequences:** Resilient to upstream casing/whitespace drift. Brand pruning across category changes (plan §4.1) compares lowercased keys, so `"Apple"` in the URL still matches `"apple"` in the new product set and stays checked. Cost: two-layer mental model — anyone touching brand code must reach for the right canonical form.
- **Alternatives considered:** Raw strings (rejected — duplicates ship). Match-only normalization (rejected — display would still drift). A separate `brands.json` whitelist (over-engineered for ~30 brands).
- **Revisit when:** A real brand contains a comma (current URL format is comma-joined — see plan §9b.17). Mitigation already documented: switch to repeated `?brand=a&brand=b` params; `parseParams` already accepts both forms.

---

## 0007 — `sessionStorage` for Prev/Next product pager NOT implemented

- **Status:** Accepted — deferred (2026-06-20)
- **Context:** Plan §6 (detail page) and §9b.15 spec a Prev/Next product pager on the detail page that walks the *filtered* product list — using `sessionStorage` keyed on the listing's query string to survive refresh on the detail page. The implementation requires try/catch wrappers (Safari private mode + quota-exceeded both throw), a key invalidation rule, and a hidden state on direct-load. Plan §11 (in-day cut list) does NOT name this as a "never cut" item.
- **Decision:** Cut from scope. The detail page renders without a Prev/Next pager. Back falls back to `/` when `location.key === 'default'` (direct-load) — that hardening *is* kept. README documents the gap under "Known limitations."
- **Consequences:** ~1.5 hours of integration + edge-case code saved. Detail page is simpler (no `sessionStorage` access, no key invalidation). UX cost: a user on the detail page who wants to move to the next filtered product must hit Back and click the next card — one extra click, no functional regression.
- **Alternatives considered:** Implementing it but only for the happy path (rejected — Safari private-mode crash is a disqualifying event). Stashing the list in URL state on the detail page (rejected — URL pollution).
- **Revisit when:** A real product team would build this if click-through metrics show users frequently hitting Back → next-card. Reintroduce by reading from `sessionStorage` with the existing parsed query string as the key.

---

## 0008 — AI tools used during build

- **Status:** Accepted (2026-06-20)
- **Context:** Cursor (Claude) and the Anthropic API were used during planning and implementation. This needs to be disclosed up front — reviewers asking "did you write this?" deserve an honest answer, and the discipline used matters more than the tool used.
- **Decision:** AI was used for (a) boilerplate generation (component scaffolds, test fixtures, JSDoc blocks), (b) architecture brainstorming (the plan document itself was iterated with Claude), and (c) rubber-ducking edge cases (StrictMode double-invoke, AbortError filtering, race in §13a). Review discipline: **anything not explainable in 30 seconds during a live walkthrough was rewritten by hand**. Tests were authored before the page implementation landed (see 0001 — URL contract).
- **Consequences:** Faster scaffolding, especially for repetitive accessibility patterns (focus rings, ARIA labels, touch targets). Risk: AI-generated patterns can carry subtle bugs (e.g. `setSearchParams({...})` clobbering — explicitly defended against by decision 0005). Mitigation already in place: every URL write goes through one helper, AbortError is filtered, brand reconciliation has a `lastReconciledRef` guard. The integration test in `src/pages/ProductListingPage.test.jsx` covers the most-likely-to-ship bug (§13a race) — proves the discipline ran end-to-end.
- **Alternatives considered:** No-AI build (rejected — slower, no quality gain at this scope). Vibe-coding with no review (rejected — silent bugs are disqualifying). Disclosing only in README (rejected — DECISIONS.md is the honest place).
- **Revisit when:** Not applicable — disclosure is per-submission, not a recurring decision.
