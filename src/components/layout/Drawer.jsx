// Mobile slide-in drawer wrapper for the FilterSidebar (plan §6, §8, §10).
//
// We deliberately skip a heavy focus-trap library — per plan §10 the trade-off
// is initial focus + ESC + outside-click + the native HTML `inert` attribute
// on the background <main>. `inert` removes tab stops and pointer events for
// every element behind the dialog in all modern browsers, which is the
// 90/10 of a real focus trap.
//
// Animations are gated behind Tailwind's `motion-safe:` variant so
// prefers-reduced-motion users get an instant open/close (plan §8).

import { useEffect, useId, useRef } from 'react';

export default function Drawer({ open, onClose, title = 'Filters', children }) {
  const titleId = useId();
  const closeButtonRef = useRef(null);
  // Captured on open so we can restore focus on close (plan §8 focus mgmt).
  const previouslyFocusedRef = useRef(null);

  // ESC key closes. Listener is attached only while open so we don't pay
  // a global keydown cost on every page when the drawer is dormant.
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // Body scroll lock — idempotent: snapshot the previous value on open and
  // restore it on close, rather than clearing to ''. Survives nested locks
  // (e.g. drawer over a modal) without leaking.
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Background `inert` — removes tab stops + pointer events for <main> while
  // the drawer is open. Plan §10 explicitly substitutes this for a focus-trap
  // library. Cleanup restores prior state.
  useEffect(() => {
    if (!open) return undefined;
    const main = document.querySelector('main');
    if (!main) return undefined;
    const hadInert = main.hasAttribute('inert');
    main.setAttribute('inert', '');
    return () => {
      if (!hadInert) main.removeAttribute('inert');
    };
  }, [open]);

  // Focus management — on open: capture the currently focused element,
  // then move focus to the close button. On close: restore focus to whoever
  // had it (typically the navbar hamburger).
  useEffect(() => {
    if (!open) return undefined;
    previouslyFocusedRef.current = document.activeElement;
    // Defer focus to after paint so the slide-in transition starts cleanly
    // and the close button is actually in the DOM/visible.
    const id = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(id);
      const previous = previouslyFocusedRef.current;
      if (previous && typeof previous.focus === 'function') {
        previous.focus();
      }
    };
  }, [open]);

  // Render nothing when closed so the backdrop/panel don't intercept clicks
  // and so screen readers don't see hidden dialog content in the tree.
  if (!open) return null;

  return (
    <div className="md:hidden">
      {/* Backdrop — clicking closes. role="presentation" because the close
          affordance is the dedicated button inside the panel; the scrim is
          a visual layer, not a button SRs should announce. */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-black/40 motion-safe:transition-opacity"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed inset-y-0 start-0 z-50 flex h-full w-80 max-w-[85vw] translate-x-0 flex-col bg-white shadow-xl motion-safe:transition-transform"
      >
        {/* Header — title + close. 44x44 close button per plan §8a. */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2
            id={titleId}
            className="text-base font-semibold text-navy-900"
          >
            {title}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-navy-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable content. Filter list can exceed viewport height on
            small phones — independent scroll keeps the header pinned. */}
        <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
      </aside>
    </div>
  );
}
