// Data hook for the listing page. Single responsibility: fetch + abort +
// loading/error (plan §9b.3, §9b.11, §9b.21).
//
// What this hook decides:
//   * `getProductsByCategory` when category is set — returns the full category.
//   * `getAllProducts` (limit=0 + slim select) otherwise — returns the full
//     catalogue so the page can paginate over the complete set.
//
// We always fetch the full window (per plan §9b.1 — small dataset, slim
// select). This unifies pagination across filtered/unfiltered states and
// fixes the bug where server-paginated mode showed a tiny `total` instead
// of the real catalogue size.
//
// What this hook does NOT do: filter, paginate, write URL params. Those
// belong to the page (`useMemo` over `filterProducts(...)`) and to
// `useUpdateParams`.

import { useEffect, useMemo, useState } from 'react';
import {
  getAllProducts,
  getProductsByCategory,
} from '../api/products.js';
import { canonicalKey } from '../utils/parseParams.js';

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

    const promise = filters.category
      ? getProductsByCategory(filters.category, { signal: ac.signal })
      : getAllProducts({ signal: ac.signal });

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
