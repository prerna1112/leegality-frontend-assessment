// Grid card per plan §6. The entire card is a single <Link> so
// middle-click / cmd-click / screen readers all behave (plan §9c.5
// anti-pattern: `<div onClick>` for navigation is banned).
//
// Currency is formatted via Intl.NumberFormat (never `$${price}` — also a
// plan anti-pattern). Discount badge appears when discountPercentage >= 5;
// "Out of stock" overlay greys the card when stock === 0.
//
// Image hygiene: aspect-square wrapper holds layout, `loading="lazy"` defers
// offscreen images, and a `useState` flag swaps to a grey-box fallback on
// the first onError (plan §9b.12) — without the flag, a broken placeholder
// re-fires onError infinitely.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import RatingStars from '../ui/RatingStars';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export default function ProductCard({ product }) {
  const [imageBroken, setImageBroken] = useState(false);

  if (!product) return null;

  const {
    id,
    title,
    price = 0,
    thumbnail,
    rating,
    reviews,
    stock,
    discountPercentage,
  } = product;

  const hasDiscount =
    typeof discountPercentage === 'number' && discountPercentage >= 5;
  const discountInt = hasDiscount ? Math.round(discountPercentage) : 0;
  const originalPrice = hasDiscount
    ? price / (1 - discountPercentage / 100)
    : null;
  const outOfStock = stock === 0;

  return (
    <Link
      to={`/product/${id}`}
      aria-label={title}
      className="group relative flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white motion-safe:transition-shadow motion-safe:hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
    >
      {/* Image */}
      <div className="relative aspect-square w-full bg-slate-200/40">
        {hasDiscount ? (
          <span className="absolute left-2 top-2 z-10 rounded bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
            -{discountInt}%
          </span>
        ) : null}

        {imageBroken || !thumbnail ? (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center text-slate-500"
          >
            <svg
              viewBox="0 0 24 24"
              width="36"
              height="36"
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
            src={thumbnail}
            alt={title}
            width="320"
            height="320"
            loading="lazy"
            onError={() => setImageBroken(true)}
            className="h-full w-full object-contain"
          />
        )}

        {outOfStock ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center bg-white/70"
          >
            <span className="rounded bg-navy-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
              Out of stock
            </span>
          </div>
        ) : null}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-2 text-sm font-medium text-navy-900">
          {title}
        </h3>

        <div className="flex items-baseline gap-2">
          <span className="text-base font-semibold text-navy-900">
            {currency.format(price)}
          </span>
          {originalPrice ? (
            <span className="text-xs text-slate-500 line-through">
              {currency.format(originalPrice)}
            </span>
          ) : null}
        </div>

        <RatingStars
          value={rating}
          count={Array.isArray(reviews) ? reviews.length : undefined}
        />
      </div>
    </Link>
  );
}
