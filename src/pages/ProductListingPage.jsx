// Listing page composition. Single source of truth = URL search params,
// parsed by `parseParams` and written by `useUpdateParams` (plan §4, §4.1c).
//
// State flow (plan §5.2 / §5.4):
//   1. useSearchParams -> parseParams -> parsedFilters
//   2. useCategories() feeds the sidebar
//   3. useProducts(parsedFilters) fetches the right window (server-page when
//      no client filter, full window otherwise; category endpoint when set)
//   4. useMemo(filterProducts(data, parsedFilters)) is the client filter
//   5. useMemo over data derives brandsAvailable (Title Case for display)
//   6. paginate(filtered, page, 12) gives {slice, totalPages, clampedPage}
//   7. If clamped !== requested, write back with { replace: true } (ref-guarded
//      against the React 19 StrictMode double-invoke ping-pong)
//   8. useBrandReconciliation prunes URL brands that no longer exist in data
//
// Mobile: same FilterSidebar mounted inside a <Drawer/> (parallel agent).
// Search submits ALWAYS land on the listing via the navbar SearchBar.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import AppliedFiltersBar from '../components/ui/AppliedFiltersBar';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import Pagination from '../components/ui/Pagination';
import Drawer from '../components/layout/Drawer';
import Navbar from '../components/layout/Navbar';
import SearchBar from '../components/layout/SearchBar';
import FilterSidebar from '../components/filters/FilterSidebar';
import ProductGrid from '../components/product/ProductGrid';

import { useBrandReconciliation } from '../hooks/useBrandReconciliation';
import { useCategories } from '../hooks/useCategories';
import { useProducts } from '../hooks/useProducts';
import { useUpdateParams } from '../hooks/useUpdateParams';
import { filterProducts, paginate } from '../utils/filters';
import { canonicalKey, parseParams } from '../utils/parseParams';

const PAGE_SIZE = 30;
const SKELETON_DELAY_MS = 150;

// Title Case + trim — display canonical per plan §9b.16.
function toTitleCase(s) {
  return String(s)
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function ProductListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const updateParams = useUpdateParams();

  // Parse once per render. canonicalKey is the stable dep for memos/effects.
  const parsedFilters = parseParams(searchParams);
  const filtersKey = canonicalKey(parsedFilters);

  // Data
  const { categories } = useCategories();
  const { data, loading, error } = useProducts(parsedFilters);

  // Client-side filter pipeline. Keyed on filtersKey (string), not the parsed
  // object — the object identity changes every render.
  const filtered = useMemo(
    () => filterProducts(data, parsedFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, filtersKey]
  );

  // Brand list derivation. Display canonical = Title Case + trim; the dedupe
  // key is the lowercased form so "Apple"/"apple"/" Apple " collapse.
  const brandsAvailable = useMemo(() => {
    const seen = new Map(); // lowercased key -> display value
    for (const p of data ?? []) {
      const raw = typeof p.brand === 'string' ? p.brand.trim() : '';
      if (!raw) continue;
      const key = raw.toLowerCase();
      if (!seen.has(key)) seen.set(key, toTitleCase(raw));
    }
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  }, [data]);

  // Pagination + page clamp (plan §4.1b).
  const { slice, totalPages, clampedPage } = paginate(
    filtered,
    parsedFilters.page,
    PAGE_SIZE
  );

  // Write back the clamped page if the URL is past the end. Ref-guard so the
  // effect doesn't ping-pong on the resulting URL change.
  const lastClampedRef = useRef('');
  useEffect(() => {
    if (loading) return;
    if (clampedPage === parsedFilters.page) return;
    const sig = `${filtersKey}::${clampedPage}`;
    if (lastClampedRef.current === sig) return;
    lastClampedRef.current = sig;
    updateParams({ page: clampedPage }, { replace: true });
  }, [clampedPage, parsedFilters.page, filtersKey, loading, updateParams]);

  // Brand reconciliation — prune URL brands that no longer exist in `data`.
  useBrandReconciliation({
    products: data,
    loading,
    parsedBrands: parsedFilters.brands,
    updateParams,
  });

  // ── Handlers ──────────────────────────────────────────────────────────────
  const onCategoryChange = (slug) => {
    updateParams({ category: slug || null, page: 1 });
  };

  const onPriceApply = ({ minPrice, maxPrice }) => {
    updateParams({
      minPrice: minPrice ?? null,
      maxPrice: maxPrice ?? null,
      page: 1,
    });
  };

  const onBrandToggle = (brand, isChecked) => {
    const current = parsedFilters.brands ?? [];
    const lower = brand.trim().toLowerCase();
    const next = isChecked
      ? [...current.filter((b) => b.trim().toLowerCase() !== lower), brand]
      : current.filter((b) => b.trim().toLowerCase() !== lower);
    updateParams({
      brand: next.length ? next.join(',') : null,
      page: 1,
    });
  };

  const onSearch = (q) => {
    updateParams({ q: q || null, page: 1 });
  };

  const onChipRemove = (key, value) => {
    if (key === 'category') {
      updateParams({ category: null, page: 1 });
    } else if (key === 'q') {
      updateParams({ q: null, page: 1 });
    } else if (key === 'price') {
      updateParams({ minPrice: null, maxPrice: null, page: 1 });
    } else if (key === 'minPrice') {
      updateParams({ minPrice: null, page: 1 });
    } else if (key === 'maxPrice') {
      updateParams({ maxPrice: null, page: 1 });
    } else if (key === 'brand' || key === 'brands') {
      const current = parsedFilters.brands ?? [];
      if (value == null) {
        updateParams({ brand: null, page: 1 });
      } else {
        const lower = String(value).trim().toLowerCase();
        const next = current.filter(
          (b) => b.trim().toLowerCase() !== lower
        );
        updateParams({
          brand: next.length ? next.join(',') : null,
          page: 1,
        });
      }
    }
  };

  const clearAll = () => {
    // One of the few places that uses the raw setter — wiping every param is
    // explicit, not a merge (plan §7a).
    setSearchParams(new URLSearchParams());
  };

  const onPageChange = (page) => {
    updateParams({ page });
  };

  // ── Skeleton anti-flicker: only show skeletons after 150ms loading (§8) ──
  // setState calls are deferred to a microtask / timer (not the effect body)
  // to satisfy React 19's react-hooks/set-state-in-effect rule.
  const [showSkeleton, setShowSkeleton] = useState(false);
  useEffect(() => {
    let timer;
    if (!loading) {
      queueMicrotask(() => setShowSkeleton(false));
    } else {
      timer = setTimeout(() => setShowSkeleton(true), SKELETON_DELAY_MS);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [loading]);

  // ── Sidebar visibility ────────────────────────────────────────────────────
  // Two states, one button: on `md+` viewports the hamburger toggles the
  // desktop sidebar; on `<md` it opens the mobile drawer. Matches mockup p.2
  // (collapsed) vs p.3 (expanded).
  const [desktopSidebarVisible, setDesktopSidebarVisible] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggleSidebar = () => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 768px)').matches
    ) {
      setDesktopSidebarVisible((v) => !v);
    } else {
      setDrawerOpen((o) => !o);
    }
  };
  const closeDrawer = () => setDrawerOpen(false);

  // ── Render ───────────────────────────────────────────────────────────────
  const sidebarProps = {
    categories,
    parsedFilters,
    brandsAvailable,
    onCategoryChange,
    onPriceApply,
    onBrandToggle,
  };

  let main;
  if (error) {
    // Re-fetch by nudging the URL — easiest "retry" without a hook handle.
    // We just re-set the same params (replace) which re-keys the effect.
    main = (
      <ErrorState
        onRetry={() => updateParams({ _r: Date.now() }, { replace: true })}
      />
    );
  } else if (loading) {
    main = showSkeleton ? <ProductGrid loading /> : null;
  } else if (filtered.length === 0) {
    main = <EmptyState onClear={clearAll} />;
  } else {
    main = <ProductGrid products={slice} />;
  }

  return (
    <>
      <Navbar onMenuClick={toggleSidebar}>
        <SearchBar onSearch={onSearch} />
      </Navbar>

      <div className="flex min-h-[calc(100vh-3.5rem)]">
        {/* Desktop sidebar — toggled by the hamburger on md+; mockup p.2 vs p.3 */}
        <aside
          className={`sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-4 ${
            desktopSidebarVisible ? 'md:block' : 'md:hidden'
          }`}
        >
          <FilterSidebar {...sidebarProps} />
        </aside>

        {/* Mobile drawer — same sidebar contents */}
        <Drawer open={drawerOpen} onClose={closeDrawer} title="Filters">
          <FilterSidebar {...sidebarProps} />
        </Drawer>

        <main className="min-w-0 flex-1 px-3 py-4 sm:px-4 lg:px-6">
          <div className="mx-auto w-full max-w-7xl">
            <AppliedFiltersBar
              filters={parsedFilters}
              categoryDisplay={
                categories?.find((c) => c.slug === parsedFilters.category)?.name
              }
              totalResults={filtered.length}
              totalAvailable={(data ?? []).length}
              onRemove={onChipRemove}
              onClearAll={clearAll}
            />

            <div className="min-h-[40vh] py-4">{main}</div>

            {!loading && !error && totalPages > 1 ? (
              <Pagination
                page={clampedPage}
                totalPages={totalPages}
                onPageChange={onPageChange}
              />
            ) : null}
          </div>
        </main>
      </div>
    </>
  );
}
