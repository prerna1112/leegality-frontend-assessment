// Multi-select brand checkboxes. Brands arrive normalized from the parent
// (display canonical: trimmed + Title Case for the label, lowercase for the
// match key) per plan §9b.16. Each toggle calls `onChange(brand, isChecked)` —
// the page composes the next list and writes the URL via updateParams.

export default function BrandFilter({ brands, selected, onChange }) {
  const selectedSet = new Set(
    (selected ?? []).map((b) => String(b).trim().toLowerCase())
  );

  return (
    <fieldset className="space-y-1">
      <legend className="mb-2 text-sm font-semibold text-navy-900">
        Brands
      </legend>

      {!brands || brands.length === 0 ? (
        <p className="text-xs text-slate-500">No brands in current set</p>
      ) : (
        <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
          {brands.map((brand) => {
            const key = brand.trim().toLowerCase();
            const checked = selectedSet.has(key);
            return (
              <label
                key={key}
                className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-navy-900"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onChange?.(brand, e.target.checked)}
                  className="h-4 w-4 accent-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                />
                <span>{brand}</span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
