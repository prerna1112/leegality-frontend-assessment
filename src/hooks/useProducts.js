// Data hook for the listing page. Single responsibility: fetch + abort +
// loading/error (plan §9b.3, §9b.11, §9b.21).
//
// What this hook decides:
//   * Server-paginated `getProducts` when there is NO client-side filter
//     (no price, no brand, no search).
//   * `getAllProducts` (limit=0 + slim select) when ANY client-side filter
//     is active — the page needs the whole window to filter + paginate.
//   * `getProductsByCategory` when category is set; if a client filter is
//     also active, we still fetch the full category set (DummyJSON returns
//     it by default — same shape, no special branch needed).
//
// What this hook does NOT do: filter, paginate, write URL params. Those
// belong to the page (`useMemo` over `filterProducts(...)`) and to
// `useUpdateParams`.

import { useEffect, useMemo, useState } from 'react';
import {
  getAllProducts,
  getProducts,
  getProductsByCategory,
} from '../api/products.js';
import { canonicalKey } from '../utils/parseParams.js';

const PAGE_SIZE = 20;

function hasClientFilter(filters) {
  return Boolean(
    filters.minPrice != null ||
      filters.maxPrice != null ||
      (filters.brands && filters.brands.length > 0) ||
      (filters.q && filters.q.length > 0)
  );
}

export function useProducts(filters) {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Stable dep key — avoids spurious re-fires from param re-ordering or
  // from `parseParams` returning a fresh object identity each render.
  const depKey = useMemo(() => canonicalKey(filters), [filters]);

  useEffect(() => {
    const ac = new AbortController();

    const clientFilterActive = hasClientFilter(filters);

    let promise;
    if (filters.category) {
      // Category endpoint returns ALL items in that category, regardless of
      // whether we plan to filter further — perfect for both branches.
      promise = getProductsByCategory(filters.category, { signal: ac.signal });
    } else if (clientFilterActive) {
      // Fetch the whole catalogue (slim projection) to filter client-side.
      promise = getAllProducts({ signal: ac.signal });
    } else {
      // Pure server pagination.
      const skip = (filters.page - 1) * PAGE_SIZE;
      promise = getProducts({
        limit: PAGE_SIZE,
        skip,
        signal: ac.signal,
      });
    }

    // Mark loading/clear-error asynchronously so we don't synchronously
    // setState inside the effect body (React 19 lint rule
    // react-hooks/set-state-in-effect). Queuing a microtask is enough; the
    // network round-trip dwarfs the microtask anyway.
    queueMicrotask(() => {
      if (ac.signal.aborted) return;
      setLoading(true);
      setError(null);
    });

    promise
      .then(({ items, total: t }) => {
        if (ac.signal.aborted) return;
        setData(items);
        setTotal(t);
      })
      .catch((e) => {
        // Abort = expected (user typed again, navigated away). Don't render
        // a fake error. Timeout surfaces as TimeoutError, which is a real
        // error worth showing.
        if (e?.name === 'AbortError') return;
        if (ac.signal.aborted) return;
        setError(e);
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });

    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depKey]);

  return { data, total, loading, error };
}
