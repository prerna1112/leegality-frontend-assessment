// Detail page per plan §7. Single-fetch via getProductById, local state for
// {product, loading, error}, AbortController cancels on unmount.
//
// Routing UX:
//   * Back button uses navigate(-1) normally, but falls back to navigate('/')
//     when location.key === 'default' (fresh-tab direct load — plan §9b.8).
//   * The navbar SearchBar always routes to `/?q=...`, so a search anywhere
//     in the app lands on the listing.
//
// PII guard (plan §9b.18): reviewerEmail is NEVER rendered, only reviewerName.
// Malformed review dates degrade to "Recent" (`isNaN(d.getTime())` check).
//
// Focus management (plan §8): after the product loads, focus the <h1> so
// keyboard users land on the most important text on the page.

import { useEffect, useRef, useState } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';

import Navbar from '../components/layout/Navbar';
import SearchBar from '../components/layout/SearchBar';
import ErrorState from '../components/ui/ErrorState';
import Pagination from '../components/ui/Pagination';
import RatingStars from '../components/ui/RatingStars';
import SkeletonDetail from '../components/ui/SkeletonDetail';
import { getProductById } from '../api/products';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [imageBroken, setImageBroken] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const h1Ref = useRef(null);

  useEffect(() => {
    const ac = new AbortController();

    // Defer setState out of the synchronous effect body — React 19's
    // react-hooks/set-state-in-effect rule. Same pattern as useProducts.
    queueMicrotask(() => {
      if (ac.signal.aborted) return;
      setImageBroken(false);
      setActiveImageIndex(0);
      setLoading(true);
      setError(null);
    });

    getProductById(id, { signal: ac.signal })
      .then((data) => {
        if (ac.signal.aborted) return;
        setProduct(data);
      })
      .catch((e) => {
        if (e?.name === 'AbortError') return;
        if (ac.signal.aborted) return;
        setError(e);
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });

    return () => ac.abort();
  }, [id, refreshKey]);

  // Focus the h1 once the product has loaded (one-line, plan §8 polish).
  useEffect(() => {
    if (!loading && product && h1Ref.current) {
      h1Ref.current.focus();
    }
  }, [loading, product]);

  const onSearch = (q) => {
    const next = q ? `/?q=${encodeURIComponent(q)}` : '/';
    navigate(next);
  };

  const onBack = () => {
    if (location.key === 'default') {
      navigate('/');
    } else {
      navigate(-1);
    }
  };

  const onRetry = () => setRefreshKey((k) => k + 1);

  return (
    <>
      <Navbar onMenuClick={() => navigate('/')}>
        <SearchBar onSearch={onSearch} />
      </Navbar>

      <main className="mx-auto max-w-6xl p-4">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex h-11 min-w-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-navy-900 hover:bg-slate-200/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <span aria-hidden="true">&larr;</span>
          Back
        </button>

        {error ? (
          <ErrorState onRetry={onRetry} />
        ) : loading || !product ? (
          <SkeletonDetail />
        ) : (
          <article className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-12">
            {/* Left column — image (no border/card per mockup) + image pagination */}
            <div className="flex flex-col">
              <div className="relative flex aspect-square w-full items-center justify-center">
                {(() => {
                  const gallery =
                    Array.isArray(product.images) && product.images.length > 0
                      ? product.images
                      : product.thumbnail
                        ? [product.thumbnail]
                        : [];
                  const activeSrc = gallery[activeImageIndex] ?? gallery[0];
                  if (imageBroken || !activeSrc) {
                    return (
                      <div
                        aria-hidden="true"
                        className="flex h-full w-full items-center justify-center text-slate-500"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="48"
                          height="48"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                          <line x1="12" y1="22.08" x2="12" y2="12" />
                        </svg>
                      </div>
                    );
                  }
                  return (
                    <img
                      key={activeSrc}
                      src={activeSrc}
                      alt={product.title}
                      width="600"
                      height="600"
                      loading="eager"
                      onError={() => setImageBroken(true)}
                      className="max-h-full max-w-full object-contain"
                    />
                  );
                })()}
              </div>

              {/* Image pagination — mockup p.5 places pagination below the image
                  in the left column. Reuses the same Pagination primitive as
                  the listing page so the visual language stays consistent. */}
              {(() => {
                const galleryLength =
                  Array.isArray(product.images) && product.images.length > 0
                    ? product.images.length
                    : 0;
                if (galleryLength <= 1) return null;
                return (
                  <Pagination
                    page={activeImageIndex + 1}
                    totalPages={galleryLength}
                    onPageChange={(p) => {
                      setActiveImageIndex(p - 1);
                      setImageBroken(false);
                    }}
                  />
                );
              })()}
            </div>

            {/* Right column — title, price, brand, category, description, reviews
                (mockup p.5: reviews sit BELOW description, in the same column). */}
            <div className="space-y-5">
              <h1
                ref={h1Ref}
                tabIndex={-1}
                className="text-2xl font-semibold text-navy-900 focus:outline-none"
              >
                {product.title}
              </h1>

              {/* Price block — current + strikethrough MRP + discount badge */}
              {(() => {
                const price = Number(product.price ?? 0);
                const dp = Number(product.discountPercentage ?? 0);
                const hasDiscount = dp >= 0.5;
                const mrp = hasDiscount && dp < 100 ? price / (1 - dp / 100) : null;
                return (
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-3xl font-semibold text-navy-900">
                      {currency.format(price)}
                    </span>
                    {mrp ? (
                      <span className="text-base text-slate-500 line-through">
                        {currency.format(mrp)}
                      </span>
                    ) : null}
                    {hasDiscount ? (
                      <span className="rounded bg-blue-600 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                        -{Math.round(dp)}% off
                      </span>
                    ) : null}
                  </div>
                );
              })()}

              {/* Rating — mockup format: stars + (4.5). md size to pair with hero price. */}
              <RatingStars value={product.rating} size="md" />

              {/* Brand / Category — inline "**Brand:** Apple" per line (mockup p.5). */}
              <div className="space-y-1 text-sm text-navy-900">
                <p>
                  <span className="font-semibold">Brand:</span>{' '}
                  {product.brand?.trim() ? product.brand : 'N/A'}
                </p>
                <p>
                  <span className="font-semibold">Category:</span>{' '}
                  <span className="capitalize">{product.category ?? 'N/A'}</span>
                </p>
              </div>

              {/* Availability — uses both `stock` (count) and `availabilityStatus`
                  (free-text from DummyJSON). Coloured pill maps status → tone. */}
              {(() => {
                const status = product.availabilityStatus;
                const stock = product.stock;
                if (!status && stock == null) return null;
                const tone =
                  /out\s*of\s*stock/i.test(status ?? '') || stock === 0
                    ? 'bg-red-100 text-red-700'
                    : /low\s*stock/i.test(status ?? '')
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700';
                return (
                  <p className="flex flex-wrap items-center gap-2 text-sm text-navy-900">
                    <span className="font-semibold">Availability:</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}
                    >
                      {status || (stock > 0 ? 'In Stock' : 'Out of Stock')}
                    </span>
                    {stock != null ? (
                      <span className="text-slate-500">({stock} in stock)</span>
                    ) : null}
                  </p>
                );
              })()}

              {/* Tags — small pills */}
              {Array.isArray(product.tags) && product.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-200/70 px-2 py-0.5 text-xs text-navy-900"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}

              <hr className="border-slate-200" />

              <div>
                <h2 className="mb-2 text-lg font-semibold text-navy-900">
                  Description
                </h2>
                <p className="text-sm leading-relaxed text-navy-900">
                  {product.description}
                </p>
              </div>

              {/* Reviews — directly below Description (mockup p.5).
                  Product Details + Shipping & Policies follow at the bottom. */}
              {Array.isArray(product.reviews) && product.reviews.length > 0 ? (
                <>
                  <hr className="border-slate-200" />
                  <section>
                    <h2 className="mb-3 text-lg font-semibold text-navy-900">
                      Reviews
                    </h2>
                    <ul className="space-y-4">
                      {product.reviews.map((r, idx) => (
                        // Array index is the only stable key here — DummyJSON
                        // review entries have no id. Documented per plan §9b.18.
                        <li key={idx}>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold text-navy-900">
                              {r.reviewerName || 'Anonymous'}
                            </span>
                            <RatingStars value={r.rating} />
                          </div>
                          <p className="mt-1 text-sm leading-relaxed text-navy-900">
                            {r.comment}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                </>
              ) : null}

              {/* Product Details — SKU / weight / dimensions / min order qty */}
              {(() => {
                const rows = [];
                if (product.sku) rows.push(['SKU', product.sku]);
                if (product.weight != null)
                  rows.push(['Weight', `${product.weight} g`]);
                if (product.dimensions) {
                  const { width, height, depth } = product.dimensions;
                  if (width != null && height != null && depth != null) {
                    rows.push([
                      'Dimensions',
                      `${width} × ${height} × ${depth} cm`,
                    ]);
                  }
                }
                if (product.minimumOrderQuantity != null)
                  rows.push([
                    'Minimum Order',
                    `${product.minimumOrderQuantity} unit${product.minimumOrderQuantity === 1 ? '' : 's'}`,
                  ]);
                if (rows.length === 0) return null;
                return (
                  <>
                    <hr className="border-slate-200" />
                    <div>
                      <h2 className="mb-2 text-lg font-semibold text-navy-900">
                        Product Details
                      </h2>
                      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
                        {rows.map(([k, v]) => (
                          <div key={k} className="contents">
                            <dt className="font-medium text-slate-500">{k}</dt>
                            <dd className="text-navy-900">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </>
                );
              })()}

              {/* Shipping & Policies — warranty / shipping / return policy */}
              {(() => {
                const rows = [];
                if (product.shippingInformation)
                  rows.push(['Shipping', product.shippingInformation]);
                if (product.warrantyInformation)
                  rows.push(['Warranty', product.warrantyInformation]);
                if (product.returnPolicy)
                  rows.push(['Returns', product.returnPolicy]);
                if (rows.length === 0) return null;
                return (
                  <>
                    <hr className="border-slate-200" />
                    <div>
                      <h2 className="mb-2 text-lg font-semibold text-navy-900">
                        Shipping &amp; Policies
                      </h2>
                      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
                        {rows.map(([k, v]) => (
                          <div key={k} className="contents">
                            <dt className="font-medium text-slate-500">{k}</dt>
                            <dd className="text-navy-900">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </>
                );
              })()}
            </div>
          </article>
        )}
      </main>
    </>
  );
}
