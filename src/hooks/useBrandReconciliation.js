// Prune the URL `brand` list when the product window changes such that
// some selected brands no longer exist (plan §4.1, §9b.7).
//
// Example: user selects "Apple" inside smartphones, then switches category
// to groceries — "Apple" is silently removed instead of producing the
// "no products match" dead-end.
//
// Implementation notes (these matter — see plan §4.1):
//   * `lastReconciledRef` guards against React 18/19 StrictMode's double
//     effect-invoke, which would otherwise re-fire the URL write.
//   * The dep is a stable id-key string, NOT the products array — array
//     identity churns every render even when contents are identical.
//   * Brand comparison is case-insensitive (Apple == apple == APPLE),
//     but the casing the user originally entered is preserved in the URL
//     for kept brands.
//   * `{ replace: true }` so filter switches don't pollute browser history.

import { useEffect, useRef } from 'react';

export function useBrandReconciliation({
  products,
  loading,
  parsedBrands,
  updateParams,
}) {
  const lastReconciledRef = useRef('');

  useEffect(() => {
    if (loading) return;
    if (!products || products.length === 0) return;
    if (!parsedBrands || parsedBrands.length === 0) return;

    // Stable id-key survives StrictMode + array-identity churn.
    const idsKey = products.map((p) => p.id).join(',');
    if (lastReconciledRef.current === idsKey) return;
    lastReconciledRef.current = idsKey;

    const available = new Set(
      products
        .map((p) => (typeof p.brand === 'string' ? p.brand.trim() : ''))
        .filter(Boolean)
        .map((b) => b.toLowerCase())
    );

    const kept = parsedBrands.filter((b) =>
      available.has(b.trim().toLowerCase())
    );

    // No change => no URL write (avoids effect ping-pong).
    if (kept.length === parsedBrands.length) return;

    updateParams(
      { brand: kept.length ? kept.join(',') : null },
      { replace: true }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.map((p) => p.id).join(','), loading]);
}
