// Single-select category list (radio behavior — plan §4: category is the only
// server-side filter, exactly one slug active at a time). Categories arrive
// from DummyJSON as `{ slug, name, url }` objects per §9b.2 — render `name`
// for display, use `slug` as the URL value.
//
// "All categories" is the reset option (slug === ''), so the user can always
// get back to the unfiltered window without hunting for an extra button.

export default function CategoryFilter({ categories, selected, onChange }) {
  const value = selected ?? '';

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-semibold text-navy-900">
        Categories
      </legend>

      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-navy-900">
        <input
          type="radio"
          name="category"
          value=""
          checked={value === ''}
          onChange={() => onChange?.('')}
          className="h-4 w-4 accent-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        />
        <span>All categories</span>
      </label>

      {categories?.map((cat) => {
        const slug = cat.slug ?? cat;
        const name = cat.name ?? cat.slug ?? cat;
        return (
          <label
            key={slug}
            className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-navy-900"
          >
            <input
              type="radio"
              name="category"
              value={slug}
              checked={value === slug}
              onChange={() => onChange?.(slug)}
              className="h-4 w-4 accent-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            />
            <span className="capitalize">{name}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
