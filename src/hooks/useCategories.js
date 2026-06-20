// One-shot fetch of the category list on mount. Used by the sidebar
// CategoryFilter. AbortController cleans up if the component unmounts
// mid-flight (e.g. fast route switch).

import { useEffect, useState } from 'react';
import { getCategories } from '../api/products.js';

export function useCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const ac = new AbortController();

    // Defer the loading/error reset out of the synchronous effect body to
    // satisfy React 19's react-hooks/set-state-in-effect rule. The
    // microtask runs before any network response can resolve.
    queueMicrotask(() => {
      if (ac.signal.aborted) return;
      setLoading(true);
      setError(null);
    });

    getCategories({ signal: ac.signal })
      .then(({ items }) => {
        if (ac.signal.aborted) return;
        setCategories(items);
      })
      .catch((e) => {
        if (e?.name === 'AbortError') return;
        if (ac.signal.aborted) return;
        setError(e);
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });

    return () => ac.abort();
  }, []);

  return { categories, loading, error };
}
