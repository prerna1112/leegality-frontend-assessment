// 5-star renderer. Inline SVG (emoji rendering varies per OS — plan brief).
// Partial fill uses a clipped overlay so 4.3 looks like 4.3, not 4 or 5.
// The wrapping span carries the human-readable aria-label; the stars are
// aria-hidden so AT users get one clear announcement.

const STAR_PATH =
  'M12 2l2.95 6.66 7.05.62-5.36 4.78 1.64 6.94L12 17.27 5.72 21l1.64-6.94L2 9.28l7.05-.62L12 2z';

function Star({ filled }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      className={filled ? 'text-amber-500' : 'text-slate-200'}
      fill="currentColor"
    >
      <path d={STAR_PATH} />
    </svg>
  );
}

export default function RatingStars({ value = 0, count }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const fullFraction = v / 5;
  const display = v.toFixed(1);

  return (
    <span
      role="img"
      aria-label={
        count != null
          ? `Rating ${display} out of 5, ${count} reviews`
          : `Rating ${display} out of 5`
      }
      className="inline-flex items-center gap-1 align-middle"
    >
      {/* Two-layer trick: grey base + clipped gold overlay = pixel-accurate
          partial fill without per-star arithmetic. */}
      <span className="relative inline-flex">
        <span aria-hidden="true" className="inline-flex">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={`empty-${i}`} filled={false} />
          ))}
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-0 inline-flex overflow-hidden"
          style={{ width: `${fullFraction * 100}%` }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={`full-${i}`} filled />
          ))}
        </span>
      </span>
      <span className="text-xs text-slate-500">
        ({display}
        {count != null ? ` · ${count} reviews` : ''})
      </span>
    </span>
  );
}
