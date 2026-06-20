// The ONE URL-writer for the whole app (plan §4.1c, §9c.5).
//
// `useSearchParams`'s setter does NOT merge — calling
// `setSearchParams({ page: 1 })` clobbers every other param. Every write
// site goes through this helper so that bug can't regress.

import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Returns a stable `updateParams(patch, { replace })` callback.
 *
 * - Clones current params (never clobbers existing keys).
 * - `null` or empty-string value => delete that key.
 * - Anything else => set the stringified value.
 * - `{ replace: true }` swaps the history entry instead of pushing one —
 *   load-bearing for brand reconciliation + page clamp (plan §4.1, §4.1b)
 *   so filter bursts don't pollute history.
 */
export function useUpdateParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  return useCallback(
    (patch, { replace = false } = {}) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(patch ?? {})) {
        if (value == null || value === '') {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      setSearchParams(next, { replace });
    },
    [searchParams, setSearchParams]
  );
}
