// Applied-filter chip bar that sits above the product grid.
//
// Reflects the parsed URL filters into chips. Chips reuse the <Chip /> primitive
// so the destructive `x` button already carries `aria-label="Remove {label} filter"`.
//
// Leading "🔍 Filters" label sits inline with the chips (not in the sidebar).
// Hides entirely when no filter is active — no empty bar, no result count
// (count was not in the mockup).
//
// Currency is formatted via Intl.NumberFormat — never via `${price}`.

import Chip from '../ui/Chip.jsx';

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

export default function AppliedFiltersBar({
  filters,
  categoryDisplay,
  onRemove,
  onClearAll,
}) {
  const { category, brands, minPrice, maxPrice, q } = filters;

  const hasCategory = Boolean(category);
  const hasPrice = minPrice != null || maxPrice != null;
  const hasSearch = Boolean(q);
  const hasBrands = brands.length > 0;
  const hasAnyFilter = hasCategory || hasPrice || hasSearch || hasBrands;

  if (!hasAnyFilter) return null;

  const priceLabel = formatPriceLabel(minPrice, maxPrice);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 py-3">
      {/* Inline "🔍 Filters" label — only visible when at least one filter
          is active (otherwise the bar is hidden entirely). */}
      <span className="me-1 inline-flex items-center gap-1 text-sm font-semibold text-navy-900">
        <span aria-hidden="true">🔍</span> Filters
      </span>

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

      {/* Clear all — pushed right via ms-auto. */}
      <button
        type="button"
        onClick={onClearAll}
        className="ms-auto inline-flex h-11 min-w-11 items-center justify-center rounded-md px-2 text-sm font-medium text-blue-600 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        Clear all
      </button>
    </div>
  );
}
