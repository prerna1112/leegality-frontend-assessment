// Pure presentational composition of the three filter widgets. All state
// (URL, parsedFilters, brand-list derivation) lives in the parent page; this
// component is dumb on purpose so it slots identically into the desktop
// `<aside>` and the mobile <Drawer/> without behavior drift.

import BrandFilter from './BrandFilter';
import CategoryFilter from './CategoryFilter';
import PriceRangeFilter from './PriceRangeFilter';

export default function FilterSidebar({
  categories,
  parsedFilters,
  brandsAvailable,
  onCategoryChange,
  onPriceApply,
  onBrandToggle,
}) {
  return (
    <div className="space-y-6">
      <h2 className="text-base font-semibold text-navy-900">
        <span aria-hidden="true">🔍</span> Filters
      </h2>

      <CategoryFilter
        categories={categories}
        selected={parsedFilters?.category ?? ''}
        onChange={onCategoryChange}
      />

      <hr className="border-slate-200" />

      <PriceRangeFilter
        min={parsedFilters?.minPrice}
        max={parsedFilters?.maxPrice}
        onApply={onPriceApply}
      />

      <hr className="border-slate-200" />

      <BrandFilter
        brands={brandsAvailable}
        selected={parsedFilters?.brands ?? []}
        onChange={onBrandToggle}
      />
    </div>
  );
}
