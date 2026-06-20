// Responsive product grid: 1 / 2 / 3 / 4 columns at xs/sm/md/lg.
// During loading, 8 skeleton cards hold the layout to avoid CLS. Empty
// state is rendered by the parent — this component never decides "no data."
// `aria-busy` flips on the grid while loading so screen readers stay quiet.

import SkeletonCard from '../ui/SkeletonCard';
import ProductCard from './ProductCard';

const SKELETON_COUNT = 8;

export default function ProductGrid({ products, loading }) {
  return (
    <div
      aria-busy={loading || undefined}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
    >
      {loading
        ? Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <SkeletonCard key={`sk-${i}`} />
          ))
        : (products ?? []).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
    </div>
  );
}
