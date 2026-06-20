// Applied-filter chip — used by the AppliedFiltersBar above the grid
// (plan §7a). The `x` carries a descriptive label so screen readers don't
// just hear "button, x" (plan §9c.5 anti-pattern guard).

export default function Chip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 ps-3 pe-1 py-1 text-xs font-medium text-navy-900">
      <span className="truncate">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-500 hover:bg-white/60 hover:text-navy-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </span>
  );
}
