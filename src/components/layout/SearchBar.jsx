// Navbar search — single source per plan §6 ("one search location").
// Reads `q` from URL, keeps a local draft, fires onSearch(value) after a 300ms
// debounce when the draft diverges from the URL. The parent owns the URL write
// (via the §4.1c updateParams helper) — this component stays pure.
//
// Cursor-jump guard (plan §9b.14): when q changes from an *external* source
// (Back, Clear all), reconcile draft to match; never mid-typing.

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from '../../hooks/useDebounce';

export default function SearchBar({ onSearch }) {
  const [searchParams] = useSearchParams();
  const urlQ = searchParams.get('q') ?? '';

  const [draft, setDraft] = useState(urlQ);
  const debounced = useDebounce(draft, 300);

  // Reconcile draft when URL `q` changes externally (Back, Clear all, etc.).
  // Skip if the change came from our own typing landing in the URL.
  const lastSentRef = useRef(urlQ);
  useEffect(() => {
    if (urlQ !== lastSentRef.current && urlQ !== draft) {
      setDraft(urlQ);
    }
  }, [urlQ, draft]);

  // Fire onSearch when debounced draft differs from URL.
  useEffect(() => {
    if (debounced !== urlQ) {
      lastSentRef.current = debounced;
      onSearch?.(debounced);
    }
  }, [debounced, urlQ, onSearch]);

  const submit = (e) => {
    e.preventDefault();
    lastSentRef.current = draft;
    onSearch?.(draft);
  };

  const clear = () => {
    setDraft('');
    lastSentRef.current = '';
    onSearch?.('');
  };

  return (
    <form
      role="search"
      onSubmit={submit}
      className="relative flex w-full items-center"
    >
      <label htmlFor="navbar-search" className="sr-only">
        Search products
      </label>

      {/* Leading search icon */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute start-3 text-slate-500"
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </span>

      <input
        id="navbar-search"
        type="search"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Search products..."
        aria-label="Search products"
        autoComplete="off"
        // `search` inputs render a native clear in some browsers; we ship our own.
        className="h-10 w-full rounded-full bg-white ps-10 pe-10 text-sm text-navy-900 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900 [&::-webkit-search-cancel-button]:appearance-none"
      />

      {draft.length > 0 && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="absolute end-1 inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:text-navy-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </form>
  );
}
