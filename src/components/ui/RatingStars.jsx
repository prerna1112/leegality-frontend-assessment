// 5-star renderer. Inline SVG (emoji rendering varies per OS — plan brief).
// Partial fill uses a clipped overlay so 4.3 looks like 4.3, not 4 or 5.
// The wrapping span carries the human-readable aria-label; the stars are
// aria-hidden so AT users get one clear announcement.
//
// `size` prop controls star + text size so the same component can pair with
// card-size price (sm), reviewer name (sm), or detail-page hero price (md/lg).

const STAR_PATH =
  'M12 2l2.95 6.66 7.05.62-5.36 4.78 1.64 6.94L12 17.27 5.72 21l1.64-6.94L2 9.28l7.05-.62L12 2z';

const SIZES = {
  sm: { star: 16, text: 'text-xs', gap: 'gap-1' },
  md: { star: 20, text: 'text-sm', gap: 'gap-1.5' },
  lg: { star: 24, text: 'text-base', gap: 'gap-2' },
};

function Star({ filled, pixels }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={pixels}
      height={pixels}
      // slate-300 has noticeably better contrast on white than slate-200
      // without overpowering the gold-filled portion next to it.
      className={filled ? 'text-amber-500' : 'text-slate-300'}
      fill="currentColor"
    >
      <path d={STAR_PATH} />
    </svg>
  );
}

export default function RatingStars({ value = 0, count, size = 'sm' }) {
  const { star: starPx, text: textCls, gap: gapCls } = SIZES[size] ?? SIZES.sm;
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
      className={`inline-flex items-center align-middle ${gapCls}`}
    >
      {/* Two-layer: grey base + clipped gold overlay = pixel-accurate partial fill */}
      <span className="relative inline-flex leading-none">
        <span aria-hidden="true" className="inline-flex">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={`empty-${i}`} filled={false} pixels={starPx} />
          ))}
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-y-0 start-0 inline-flex overflow-hidden"
          style={{ width: `${fullFraction * 100}%` }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={`full-${i}`} filled pixels={starPx} />
          ))}
        </span>
      </span>
      <span className={`${textCls} text-slate-500`}>
        ({display}
        {count != null ? ` · ${count} reviews` : ''})
      </span>
    </span>
  );
}
