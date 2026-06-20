// "No matches" UI. Copy & CTA per plan §8a.
// Renders as <output> implicitly via role; uses status so it's polite, not alert.

export default function EmptyState({ onClear }) {
  return (
    <div
      role="status"
      className="mx-auto flex max-w-md flex-col items-center gap-4 p-6 text-center"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="40"
        height="40"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-slate-500"
      >
        <circle cx="11" cy="11" r="7" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <p className="text-sm text-slate-500">
        No matches. Try widening price or clearing brand filters.
      </p>
      {onClear ? (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex h-11 min-w-11 items-center justify-center rounded-md px-2 text-sm font-medium text-blue-600 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Clear all filters
        </button>
      ) : null}
    </div>
  );
}
