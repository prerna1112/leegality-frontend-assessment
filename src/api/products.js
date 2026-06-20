// Central wrapper around the DummyJSON product endpoints.
// Every fetch composes the caller's AbortSignal with an 8s timeout so
// "slow but not failed" requests surface as a retryable error (plan §9b.21).
// All responses are normalized to { items, total } so callers don't branch
// on endpoint shape (plan §3, §9b.1).

const BASE_URL = 'https://dummyjson.com';

// Slim projection used when we fetch the whole catalogue for client-side
// filtering (plan §9b.1). Keeps the payload down to ~6 card fields.
const LISTING_SELECT =
  'id,title,price,thumbnail,rating,brand,category,stock,discountPercentage';

/**
 * Compose the caller signal (may be undefined) with an 8s timeout signal.
 * Returns a single AbortSignal that fires whichever aborts first.
 */
function withTimeout(userSignal, timeoutMs = 8000) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!userSignal) return timeoutSignal;
  // AbortSignal.any is supported in all modern evergreen browsers + Node 20.
  return AbortSignal.any([userSignal, timeoutSignal]);
}

/**
 * Throw on non-2xx. Lets useProducts distinguish AbortError vs
 * TimeoutError vs real HTTP errors at the call site.
 */
async function request(url, { signal } = {}) {
  const res = await fetch(url, { signal: withTimeout(signal) });
  if (!res.ok) {
    const err = new Error(`Request failed: ${res.status} ${res.statusText}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/**
 * Server-paginated product listing. Use when no client-side filter is
 * active (price/brand/search), so we let the API do the slicing.
 */
export async function getProducts({ limit = 20, skip = 0, signal } = {}) {
  const params = new URLSearchParams({
    limit: String(limit),
    skip: String(skip),
    select: LISTING_SELECT,
  });
  const data = await request(`${BASE_URL}/products?${params}`, { signal });
  return { items: data.products ?? [], total: data.total ?? 0 };
}

/**
 * Fetch-all mode (limit=0 in DummyJSON returns the full set) with a slim
 * select projection — used whenever a client-side filter is active and the
 * UI needs the complete window to filter + paginate locally.
 */
export async function getAllProducts({ signal } = {}) {
  const params = new URLSearchParams({
    limit: '0',
    select: LISTING_SELECT,
  });
  const data = await request(`${BASE_URL}/products?${params}`, { signal });
  return { items: data.products ?? [], total: data.total ?? 0 };
}

/**
 * Category list — DummyJSON returns objects { slug, name, url } per §9b.2.
 */
export async function getCategories({ signal } = {}) {
  const data = await request(`${BASE_URL}/products/categories`, { signal });
  // Defensive: the endpoint used to return strings; today returns objects.
  const items = Array.isArray(data)
    ? data.map((c) =>
        typeof c === 'string' ? { slug: c, name: c, url: '' } : c
      )
    : [];
  return { items, total: items.length };
}

/**
 * All products in a single category. DummyJSON returns the full set by
 * default, so we don't pass limit — we want everything for client filters.
 */
export async function getProductsByCategory(slug, { signal } = {}) {
  const params = new URLSearchParams({ select: LISTING_SELECT, limit: '0' });
  const data = await request(
    `${BASE_URL}/products/category/${encodeURIComponent(slug)}?${params}`,
    { signal }
  );
  return { items: data.products ?? [], total: data.total ?? 0 };
}

/**
 * Single product (detail page). Returns the raw product object, not a
 * { items, total } shape — there's no list to normalize.
 */
export async function getProductById(id, { signal } = {}) {
  return request(`${BASE_URL}/products/${encodeURIComponent(id)}`, { signal });
}
