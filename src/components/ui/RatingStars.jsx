// 5-star renderer. Each star is rendered as its own self-contained
// grey-base + clipped-gold-overlay pair, so partial fills (4.3, 2.7, etc.)
// look exactly right and the layout never depends on logical-CSS classes
// like `start-*` that may not be processed by all Tailwind configs.
//
// The wrapping span carries the human-readable aria-label; the stars are
// aria-hidden so AT users get one clear announcement.
//
// `size` prop controls star + text size so the same component pairs with
// a card price (sm), reviewer rows (sm), or detail-page hero price (md/lg).

const STAR_PATH =
  'M12 2l2.95 6.66 7.05.62-5.36 4.78 1.64 6.94L12 17.27 5.72 21l1.64-6.94L2 9.28l7.05-.62L12 2z';

const SIZES = {
  sm: { star: 16, text: 'text-xs', gap: 'gap-1' },
  md: { star: 20, text: 'text-sm', gap: 'gap-1.5' },
  lg: { star: 24, text: 'text-base', gap: 'gap-2' },
};

function StarSvg({ pixels, gold }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={pixels}
      height={pixels}
      className={gold ? 'text-amber-500' : 'text-slate-300'}
      fill="currentColor"
      // block prevents the SVG sitting on a text baseline and adding ghost
      // height to its parent — keeps each star's bounding box exactly pixels x pixels.
      style={{ display: 'block' }}
    >
      <path d={STAR_PATH} />
    </svg>
  );
}

// One star = grey base + (optional) clipped gold overlay on top.
// fillPercent: 0..100 — controls how much of the gold star is visible.
function Star({ fillPercent, pixels }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-block"
      style={{ width: pixels, height: pixels }}
    >
      <StarSvg pixels={pixels} gold={false} />
      {fillPercent > 0 ? (
        <span
          className="absolute top-0 left-0 overflow-hidden"
          style={{ width: `${fillPercent}%`, height: pixels }}
        >
          <StarSvg pixels={pixels} gold />
        </span>
      ) : null}
    </span>
  );
}

export default function RatingStars({ value = 0, count, size = 'sm' }) {
  const { star: starPx, text: textCls, gap: gapCls } = SIZES[size] ?? SIZES.sm;
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const display = v.toFixed(1);

  // For each index 0..4, the fill % is the portion of that star that should
  // be gold: full if v >= i+1, partial if v sits between i and i+1, else 0.
  const fills = [0, 1, 2, 3, 4].map((i) => {
    const remaining = v - i;
    if (remaining >= 1) return 100;
    if (remaining > 0) return Math.round(remaining * 100);
    return 0;
  });

  return (
    <span
      role="img"
      aria-label={
        count != null
          ? `Rating ${display} out of 5, ${count} reviews`
          : `Rating ${display} out of 5`
      }
      className={`inline-flex items-center align-middle ${gapCls}`}
    >
      <span className="inline-flex gap-0.5">
        {fills.map((pct, i) => (
          <Star key={i} fillPercent={pct} pixels={starPx} />
        ))}
      </span>
      <span className={`${textCls} text-slate-500`}>
        ({display}
        {count != null ? ` · ${count} reviews` : ''})
      </span>
    </span>
  );
}
