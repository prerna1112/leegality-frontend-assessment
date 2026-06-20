// Layout-shaped skeleton matching ProductCard 1:1 to prevent CLS
// (plan §9c.5 anti-pattern). If ProductCard's structure changes, update
// here in lockstep.

export default function SkeletonCard() {
  return (
    <div
      role="status"
      aria-label="Loading product"
      className="overflow-hidden rounded-md border border-slate-200 bg-white"
    >
      <div className="aspect-square w-full bg-slate-200 motion-safe:animate-pulse" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-3/4 rounded bg-slate-200 motion-safe:animate-pulse" />
        <div className="flex items-center justify-between">
          <div className="h-4 w-1/3 rounded bg-slate-200 motion-safe:animate-pulse" />
          <div className="h-4 w-1/4 rounded bg-slate-200 motion-safe:animate-pulse" />
        </div>
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
