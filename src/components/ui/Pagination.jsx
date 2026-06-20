// Windowed pagination — shows at most WINDOW_SIZE page numbers centered on
// the current page, with Prev/Next arrows. Matches the mockup behaviour:
// pages 1–5 visible initially; as the user advances past the centre of the
// window, the window slides forward to keep the current page in view.
//
// Example (total = 25, WINDOW_SIZE = 5):
//   page 1 → [1 2 3 4 5] →
//   page 3 → [1 2 3 4 5] →
//   page 5 → [3 4 5 6 7] →
//   page 23 → [21 22 23 24 25]
//
// Hides itself when totalPages <= 1.

const WINDOW_SIZE = 5;

function buildWindow(current, total) {
  if (total <= WINDOW_SIZE) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  let start = current - Math.floor(WINDOW_SIZE / 2);
  if (start < 1) start = 1;
  if (start + WINDOW_SIZE - 1 > total) start = total - WINDOW_SIZE + 1;
  return Array.from({ length: WINDOW_SIZE }, (_, i) => start + i);
}

export default function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const safePage = Math.max(1, Math.min(page, totalPages));
  const go = (p) => {
    if (p < 1 || p > totalPages || p === safePage) return;
    onPageChange?.(p);
  };

  const window = buildWindow(safePage, totalPages);

  const baseBtn =
    'inline-flex items-center justify-center min-h-11 min-w-11 px-3 text-sm font-medium rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';
  const inactiveBtn =
    'border border-slate-200 bg-white text-navy-900 hover:bg-slate-200/40 disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-center gap-1 py-4"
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

      {window.map((p) => {
        const active = p === safePage;
        return (
          <button
            key={p}
            type="button"
            onClick={() => go(p)}
            aria-label={active ? undefined : `Go to page ${p}`}
            aria-current={active ? 'page' : undefined}
            className={`${baseBtn} ${
              active ? 'bg-blue-600 text-white' : inactiveBtn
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
