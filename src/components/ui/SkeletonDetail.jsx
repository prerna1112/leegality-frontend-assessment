// Detail-page skeleton: large image left, stacked text blocks right.
// Mirrors ProductDetailPage layout to avoid CLS on first paint.

export default function SkeletonDetail() {
  return (
    <div
      role="status"
      aria-label="Loading product"
      className="grid grid-cols-1 gap-6 p-4 md:grid-cols-2 md:gap-8"
    >
      {/* Image block */}
      <div className="aspect-square w-full rounded-md bg-slate-200 motion-safe:animate-pulse" />

      {/* Text column */}
      <div className="space-y-4">
        <div className="h-7 w-2/3 rounded bg-slate-200 motion-safe:animate-pulse" />
        <div className="h-6 w-1/3 rounded bg-slate-200 motion-safe:animate-pulse" />
        <div className="flex gap-3">
          <div className="h-4 w-24 rounded bg-slate-200 motion-safe:animate-pulse" />
          <div className="h-4 w-24 rounded bg-slate-200 motion-safe:animate-pulse" />
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-3 w-full rounded bg-slate-200 motion-safe:animate-pulse" />
          <div className="h-3 w-full rounded bg-slate-200 motion-safe:animate-pulse" />
          <div className="h-3 w-5/6 rounded bg-slate-200 motion-safe:animate-pulse" />
          <div className="h-3 w-4/6 rounded bg-slate-200 motion-safe:animate-pulse" />
        </div>
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
