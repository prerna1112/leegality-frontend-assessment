// Pure filter pipeline + paginate helper.
// Plan §4.1a: predicate-registry pattern — assemble an array of predicate
// factories, then run `every` over them. Adding a new filter (rating range,
// in-stock, "newer than X") becomes a one-line registration here, not a
// pipeline rewrite. Each predicate is independently unit-testable.
//
// NOTE: `category` is NOT a client-side predicate — the listing fetches via
// `/products/category/{slug}` when a category is active (plan §4). It is
// intentionally absent from the registry.

/**
 * Filter a product array against the parsed URL filter state.
 *
 * @param {Array<object>} products - The fetched product set.
 * @param {object} filters - Parsed URL state (see parseParams.js).
 * @param {number} [filters.minPrice]
 * @param {number} [filters.maxPrice]
 * @param {string[]} [filters.brands]
 * @param {string} [filters.q]
 * @returns {Array<object>}
 */
export function filterProducts(products, filters = {}) {
  if (!Array.isArray(products)) return [];

  // Normalize the brand match set once (case-insensitive) — see plan §9b.16.
  const brandMatch =
    filters.brands && filters.brands.length
      ? new Set(filters.brands.map((b) => String(b).trim().toLowerCase()))
      : null;

  // Pre-trim + lowercase the query so the predicate body is cheap.
  const qNorm =
    filters.q && filters.q.trim() ? filters.q.trim().toLowerCase() : '';

  const predicates = [
    filters.minPrice != null && ((p) => p.price >= filters.minPrice),
    filters.maxPrice != null && ((p) => p.price <= filters.maxPrice),
    brandMatch &&
      ((p) => {
        // Products without a brand field never match an active brand filter
        // (plan §9b.16). `p.brand?.trim()` returns undefined for missing/blank.
        const b = p.brand?.trim().toLowerCase();
        return b ? brandMatch.has(b) : false;
      }),
    qNorm && ((p) => p.title.toLowerCase().includes(qNorm)),
  ].filter(Boolean);

  if (predicates.length === 0) return products.slice();

  return products.filter((p) => predicates.every((fn) => fn(p)));
}

/**
 * Slice an items array for a 1-indexed page, clamping `page` into range.
 * Plan §4.1b — `clampedPage = Math.max(1, Math.min(parsedPage, totalPages))`.
 *
 * @param {Array} items
 * @param {number} page - 1-indexed.
 * @param {number} pageSize - items per page (> 0).
 * @returns {{ slice: Array, totalPages: number, clampedPage: number }}
 */
export function paginate(items, page, pageSize) {
  const list = Array.isArray(items) ? items : [];
  const size = Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 1;
  const totalPages = Math.max(1, Math.ceil(list.length / size));
  const requested = Number.isFinite(page) ? Math.floor(page) : 1;
  const clampedPage = Math.max(1, Math.min(requested, totalPages));
  const start = (clampedPage - 1) * size;
  const slice = list.slice(start, start + size);
  return { slice, totalPages, clampedPage };
}
