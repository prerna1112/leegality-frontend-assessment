// Flat-list pagination per plan §11 cut #1. Truncation can land later
// behind the same prop signature.
//
// Hides itself when totalPages <= 1 — keeps the grid clean and prevents the
// "1 of 1" eyesore from the brief mockup.

export default function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const safePage = Math.max(1, Math.min(page, totalPages));
  const go = (p) => {
    if (p < 1 || p > totalPages || p === safePage) return;
    onPageChange?.(p);
  };

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const baseBtn =
    'inline-flex items-center justify-center min-h-11 min-w-11 px-3 text-sm font-medium rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';
  const inactiveBtn =
    'border border-slate-200 bg-white text-navy-900 hover:bg-slate-200/40 disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1 py-4"
    >
      <button
        type="button"
        onClick={() => go(safePage - 1)}
        disabled={safePage === 1}
        aria-label="Previous page"
        className={`${baseBtn} ${inactiveBtn}`}
      >
        <span aria-hidden="true" className="me-1">
          &larr;
        </span>
        Previous
      </button>

      {pages.map((p) => {
        const active = p === safePage;
        return (
          <button
            key={p}
            type="button"
            onClick={() => go(p)}
            aria-label={active ? undefined : `Go to page ${p}`}
            aria-current={active ? 'page' : undefined}
            className={`${baseBtn} ${
              active
                ? 'bg-blue-600 text-white'
                : inactiveBtn
            }`}
          >
            {p}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => go(safePage + 1)}
        disabled={safePage === totalPages}
        aria-label="Next page"
        className={`${baseBtn} ${inactiveBtn}`}
      >
        Next
        <span aria-hidden="true" className="ms-1">
          &rarr;
        </span>
      </button>
    </nav>
  );
}
