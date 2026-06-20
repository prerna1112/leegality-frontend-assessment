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
import RatingStars from '../components/ui/RatingStars';
import SkeletonDetail from '../components/ui/SkeletonDetail';
import { getProductById } from '../api/products';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

function formatReviewDate(value) {
  if (!value) return 'Recent';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return dateFormatter.format(d);
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [imageBroken, setImageBroken] = useState(false);
  const h1Ref = useRef(null);

  useEffect(() => {
    const ac = new AbortController();

    // Defer setState out of the synchronous effect body — React 19's
    // react-hooks/set-state-in-effect rule. Same pattern as useProducts.
    queueMicrotask(() => {
      if (ac.signal.aborted) return;
      setImageBroken(false);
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
          <article className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
            {/* Image */}
            <div className="relative aspect-square w-full overflow-hidden rounded-md border border-slate-200 bg-white">
              {imageBroken || !product.thumbnail ? (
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
              ) : (
                <img
                  src={product.images?.[0] || product.thumbnail}
                  alt={product.title}
                  width="600"
                  height="600"
                  loading="eager"
                  onError={() => setImageBroken(true)}
                  className="h-full w-full object-contain"
                />
              )}
            </div>

            {/* Info */}
            <div className="space-y-4">
              <h1
                ref={h1Ref}
                tabIndex={-1}
                className="text-2xl font-semibold text-navy-900 focus:outline-none"
              >
                {product.title}
              </h1>

              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-semibold text-navy-900">
                  {currency.format(product.price ?? 0)}
                </span>
                {product.discountPercentage >= 5 ? (
                  <span className="rounded bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
                    -{Math.round(product.discountPercentage)}%
                  </span>
                ) : null}
              </div>

              <RatingStars
                value={product.rating}
                count={
                  Array.isArray(product.reviews)
                    ? product.reviews.length
                    : undefined
                }
              />

              <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="font-medium text-slate-500">Brand</dt>
                <dd className="text-navy-900">
                  {product.brand?.trim() ? product.brand : 'N/A'}
                </dd>

                <dt className="font-medium text-slate-500">Category</dt>
                <dd className="capitalize text-navy-900">
                  {product.category ?? 'N/A'}
                </dd>
              </dl>

              <div>
                <h2 className="mb-1 text-sm font-semibold text-navy-900">
                  Description
                </h2>
                <p className="text-sm leading-relaxed text-slate-500">
                  {product.description}
                </p>
              </div>
            </div>

            {/* Reviews — full width */}
            {Array.isArray(product.reviews) && product.reviews.length > 0 ? (
              <section className="md:col-span-2">
                <h2 className="mb-3 text-lg font-semibold text-navy-900">
                  Reviews
                </h2>
                <ul className="space-y-4">
                  {product.reviews.map((r, idx) => (
                    // Array index is the only stable key here — DummyJSON
                    // review entries have no id. Documented per plan §9b.18.
                    <li
                      key={idx}
                      className="rounded-md border border-slate-200 bg-white p-4"
                    >
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-navy-900">
                          {r.reviewerName || 'Anonymous'}
                        </span>
                        <span className="text-xs text-slate-500">
                          {formatReviewDate(r.date)}
                        </span>
                      </div>
                      <RatingStars value={r.rating} />
                      <p className="mt-2 text-sm text-slate-500">
                        {r.comment}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </article>
        )}
      </main>
    </>
  );
}
