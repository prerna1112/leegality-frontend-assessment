// Applied-filter chip bar that sits above the product grid (plan §7a).
//
// Reflects the parsed URL filters into chips + a result count + a "Clear all"
// link. Chips reuse the <Chip /> primitive so the destructive `x` button
// already carries `aria-label="Remove {label} filter"` (plan §9c.5).
//
// Currency is formatted via Intl.NumberFormat — never via `${price}` (plan
// §9c.5 anti-pattern). Result count container is `aria-live="polite"` so
// screen readers announce updates as filters narrow the set.

import Chip from '../ui/Chip.jsx';

// Module-scoped formatter — created once, reused across renders.
const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function formatPriceLabel(minPrice, maxPrice) {
  const hasMin = minPrice != null;
  const hasMax = maxPrice != null;
  if (hasMin && hasMax) {
    return `${currencyFormatter.format(minPrice)} – ${currencyFormatter.format(maxPrice)}`;
  }
  if (hasMin) return `≥ ${currencyFormatter.format(minPrice)}`;
  if (hasMax) return `≤ ${currencyFormatter.format(maxPrice)}`;
  return '';
}

function formatCount(totalResults, totalAvailable) {
  // Plurals matter: "Showing 1 of 194" reads naturally in either direction;
  // we don't append "results" so the singular case doesn't need a plural rule.
  return `Showing ${totalResults} of ${totalAvailable}`;
}

export default function AppliedFiltersBar({
  filters,
  categoryDisplay,
  totalResults,
  totalAvailable,
  onRemove,
  onClearAll,
}) {
  const { category, brands, minPrice, maxPrice, q } = filters;

  const hasCategory = Boolean(category);
  const hasPrice = minPrice != null || maxPrice != null;
  const hasSearch = Boolean(q);
  const hasBrands = brands.length > 0;
  const hasAnyFilter = hasCategory || hasPrice || hasSearch || hasBrands;

  const priceLabel = formatPriceLabel(minPrice, maxPrice);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 py-3">
      {/* Result count — aria-live so SRs announce updates after filter changes. */}
      <p
        aria-live="polite"
        aria-atomic="true"
        className="me-2 text-sm text-slate-500"
      >
        {formatCount(totalResults, totalAvailable)}
      </p>

      {/* Chips. Each chip's onRemove maps to a single param removal so the
          page resets to 1 in the parent's updateParams call. */}
      {hasCategory ? (
        <Chip
          label={categoryDisplay || category}
          onRemove={() => onRemove('category')}
        />
      ) : null}

      {brands.map((brand) => (
        <Chip
          key={brand}
          label={brand}
          onRemove={() => onRemove('brand', brand)}
        />
      ))}

      {hasPrice ? (
        <Chip label={priceLabel} onRemove={() => onRemove('price')} />
      ) : null}

      {hasSearch ? (
        <Chip label={`search: "${q}"`} onRemove={() => onRemove('q')} />
      ) : null}

      {/* Clear all — only when at least one filter is active. Pushed to the
          far right via ms-auto so the chips group keeps natural left alignment. */}
      {hasAnyFilter ? (
        <button
          type="button"
          onClick={onClearAll}
          className="ms-auto inline-flex h-11 min-w-11 items-center justify-center rounded-md px-2 text-sm font-medium text-blue-600 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Clear all
        </button>
      ) : null}
    </div>
  );
}
