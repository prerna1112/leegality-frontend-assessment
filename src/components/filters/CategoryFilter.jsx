// Single-select category list (radio behavior — plan §4: category is the only
// server-side filter, exactly one slug active at a time). Categories arrive
// from DummyJSON as `{ slug, name, url }` objects per §9b.2 — render `name`
// for display, use `slug` as the URL value.
//
// "All categories" is the reset option (slug === ''), so the user can always
// get back to the unfiltered window without hunting for an extra button.
//
// The Search input at the top filters the visible category list as the user
// types — matches mockup p.3. Local state only; does not affect URL/products.

import { useId, useMemo, useState } from 'react';

export default function CategoryFilter({ categories, selected, onChange }) {
  const value = selected ?? '';
  const [query, setQuery] = useState('');
  const searchId = useId();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories ?? [];
    return (categories ?? []).filter((cat) => {
      const slug = (cat.slug ?? cat ?? '').toString().toLowerCase();
      const name = (cat.name ?? cat.slug ?? cat ?? '').toString().toLowerCase();
      return name.includes(q) || slug.includes(q);
    });
  }, [categories, query]);

  return (
    <fieldset className="space-y-2">
      <legend className="sr-only">Categories</legend>

      {/* Search input — filters the categories list locally (mockup p.3). */}
      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          Search categories
        </label>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-2 flex items-center text-slate-500"
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </span>
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search"
          className="w-full rounded-md border border-slate-200 bg-white py-2 ps-8 pe-3 text-sm text-navy-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
        />
      </div>

      <p className="mt-3 mb-1 text-sm font-semibold text-navy-900">
        Categories
      </p>

      {/* Nested scroll matches BrandFilter — keeps the sidebar layout stable
          regardless of how many categories the API returns. */}
      <div className="max-h-64 space-y-1 overflow-y-auto pe-1">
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

        {visible.map((cat) => {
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

        {query.trim() && visible.length === 0 ? (
          <p className="py-2 text-xs text-slate-500">No categories match.</p>
        ) : null}
      </div>
    </fieldset>
  );
}
