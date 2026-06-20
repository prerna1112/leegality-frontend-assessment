// Sticky navy navbar — see plan §6 & §8a (navy-900 token, h-14, sticky top).
// Parent owns drawer state & passes <SearchBar/> into the centered slot.
// Cart/smiley/user icons are decorative per plan README assumption; they keep
// 44x44 touch targets anyway so a future "Profile" action drops in cleanly.

export default function Navbar({ children, onMenuClick }) {
  return (
    <header className="sticky top-0 z-40 w-full bg-navy-900 text-white">
      <nav
        aria-label="primary"
        className="mx-auto flex h-14 items-center gap-2 px-3 sm:px-4"
      >
        {/* Hamburger — visible all sizes. On <md it opens the filter drawer;
            on md+ it toggles the desktop sidebar visibility (mockup p.2 vs p.3). */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Toggle filters"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Centered search slot — parent passes the SearchBar. */}
        <div className="flex flex-1 justify-center px-2">
          <div className="w-full max-w-xl">{children}</div>
        </div>

        {/* Decorative action icons (cart / smiley / user). aria-hidden because
            they're non-functional in this scope; still 44x44 for future wiring. */}
        <div className="flex items-center gap-1">
          <span
            role="presentation"
            aria-hidden="true"
            className="hidden h-11 w-11 items-center justify-center rounded-md text-white sm:inline-flex"
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="21" r="1.5" />
              <circle cx="18" cy="21" r="1.5" />
              <path d="M3 4h2l2.4 12.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L22 8H6" />
            </svg>
          </span>
          <span
            role="presentation"
            aria-hidden="true"
            className="hidden h-11 w-11 items-center justify-center rounded-md text-white sm:inline-flex"
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M8 14s1.5 2 4 2 4-2 4-2" />
              <line x1="9" y1="9" x2="9.01" y2="9" />
              <line x1="15" y1="9" x2="15.01" y2="9" />
            </svg>
          </span>
          <span
            role="presentation"
            aria-hidden="true"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-white"
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </span>
        </div>
      </nav>
    </header>
  );
}
