// Validate and coerce URL search params at the boundary (plan §4.2, §9b.9).
// Garbage URLs (?minPrice=-50&page=NaN&brand=,,,) degrade gracefully to "all
// products" instead of crashing or rendering nonsense.

const MAX_Q_LEN = 100;

function toNonNegativeNumber(raw) {
  if (raw == null || raw === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n;
}

function toIntegerAtLeastOne(raw, fallback = 1) {
  if (raw == null || raw === '') return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return n;
}

/**
 * Parse a `brand` URL param into a trimmed, deduped list.
 * Supports both repeated-param form (?brand=a&brand=b) and the comma-joined
 * form (?brand=a,b) — see plan §9b.17.
 */
function parseBrands(searchParams) {
  const out = [];
  const seen = new Set();

  const push = (raw) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(trimmed);
  };

  // Repeated form first.
  const repeated = searchParams.getAll('brand');
  for (const raw of repeated) {
    // A single repeated value may still be comma-joined; split defensively.
    for (const token of raw.split(',')) push(token);
  }

  // Also handle the comma-joined form via .get() — covered by the above
  // loop when there's exactly one `brand` entry, but kept explicit so
  // both spec forms are obviously honored.
  if (repeated.length === 0) {
    const single = searchParams.get('brand');
    if (single) for (const token of single.split(',')) push(token);
  }

  return out;
}

/**
 * Validate URL params into a stable filter shape.
 * Always returns the same key order so `canonicalKey` produces a stable hash.
 */
export function parseParams(searchParams) {
  const category = (searchParams.get('category') ?? '').trim() || undefined;

  let minPrice = toNonNegativeNumber(searchParams.get('minPrice'));
  let maxPrice = toNonNegativeNumber(searchParams.get('maxPrice'));
  if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const brands = parseBrands(searchParams);

  const qRaw = (searchParams.get('q') ?? '').trim();
  const q = qRaw.length > MAX_Q_LEN ? qRaw.slice(0, MAX_Q_LEN) : qRaw;

  const page = toIntegerAtLeastOne(searchParams.get('page'), 1);

  // NB: key order is fixed. canonicalKey relies on Object.keys(...).sort().
  return {
    category,
    brands,
    minPrice,
    maxPrice,
    q,
    page,
  };
}

/**
 * Stable dependency key for `useEffect` — avoids spurious re-fires when
 * the URL param *order* differs but the logical state is identical
 * (plan §9b.19).
 *
 * `JSON.stringify(parsed, Object.keys(parsed).sort())` uses the
 * second-argument "replacer" form as a whitelist of keys in sorted order,
 * giving us a deterministic string regardless of insertion order.
 */
export function canonicalKey(parsed) {
  return JSON.stringify(parsed, Object.keys(parsed).sort());
}
