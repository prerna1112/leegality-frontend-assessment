// Min/Max inputs + Apply button. Local draft state — the URL is only written
// on Apply (plan §4: "Apply triggers the URL write"). Inline validation:
// if min > max, both inputs go `aria-invalid` and Apply disables. We never
// auto-swap — surfacing the validation is more honest UX than silently fixing.
//
// External URL changes (Clear all, chip removal) re-seed the draft via the
// `key` strategy in the parent: we read the URL value as the *initial* state
// and re-derive when the URL changes by comparing against a tracked ref —
// this avoids the React 19 `react-hooks/set-state-in-effect` lint rule.

import { useState } from 'react';

function toDraft(value) {
  if (value == null || Number.isNaN(value)) return '';
  return String(value);
}

export default function PriceRangeFilter({ min, max, onApply }) {
  // Render-time prop-tracker: React's documented pattern for "reset state
  // when a prop changes" without an effect
  // (https://react.dev/reference/react/useState#storing-information-from-previous-renders).
  // The page resets URL params after a chip remove / Clear all, which the
  // tracker detects via prop identity and re-seeds the draft from.
  const [lastMin, setLastMin] = useState(min);
  const [lastMax, setLastMax] = useState(max);
  const [minDraft, setMinDraft] = useState(toDraft(min));
  const [maxDraft, setMaxDraft] = useState(toDraft(max));

  if (min !== lastMin) {
    setLastMin(min);
    setMinDraft(toDraft(min));
  }
  if (max !== lastMax) {
    setLastMax(max);
    setMaxDraft(toDraft(max));
  }

  const minNum = minDraft === '' ? null : Number(minDraft);
  const maxNum = maxDraft === '' ? null : Number(maxDraft);

  const minInvalid = minDraft !== '' && (!Number.isFinite(minNum) || minNum < 0);
  const maxInvalid = maxDraft !== '' && (!Number.isFinite(maxNum) || maxNum < 0);
  const rangeInvalid =
    minNum != null &&
    maxNum != null &&
    Number.isFinite(minNum) &&
    Number.isFinite(maxNum) &&
    minNum > maxNum;

  const hasError = minInvalid || maxInvalid || rangeInvalid;
  const canApply = !hasError && (minDraft !== '' || maxDraft !== '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canApply) return;
    onApply?.({
      minPrice: minDraft === '' ? null : minNum,
      maxPrice: maxDraft === '' ? null : maxNum,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <p className="mb-2 text-sm font-semibold text-navy-900">Price Range</p>

      <div className="flex items-center gap-2">
        <label className="flex-1">
          <span className="sr-only">Minimum price</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="1"
            value={minDraft}
            onChange={(e) => setMinDraft(e.target.value)}
            placeholder="Min"
            aria-label="Minimum price"
            aria-invalid={minInvalid || rangeInvalid || undefined}
            className={`h-10 w-full rounded-md border px-2 text-sm text-navy-900 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
              minInvalid || rangeInvalid
                ? 'border-red-500'
                : 'border-slate-200'
            }`}
          />
        </label>
        <span aria-hidden="true" className="text-slate-500">
          –
        </span>
        <label className="flex-1">
          <span className="sr-only">Maximum price</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="1"
            value={maxDraft}
            onChange={(e) => setMaxDraft(e.target.value)}
            placeholder="Max"
            aria-label="Maximum price"
            aria-invalid={maxInvalid || rangeInvalid || undefined}
            className={`h-10 w-full rounded-md border px-2 text-sm text-navy-900 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
              maxInvalid || rangeInvalid
                ? 'border-red-500'
                : 'border-slate-200'
            }`}
          />
        </label>
      </div>

      {hasError ? (
        <p className="text-xs text-red-600" role="alert">
          {rangeInvalid
            ? 'Min must be less than or equal to Max.'
            : 'Enter a non-negative number.'}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={!canApply}
        className="inline-flex h-10 min-w-11 items-center justify-center rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-600/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Apply
      </button>
    </form>
  );
}
