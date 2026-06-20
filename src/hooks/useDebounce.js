// Generic value debounce. Cleans up on unmount AND on value change so
// fast unmount-during-typing doesn't emit a trailing setState (plan §9b.13).

import { useEffect, useState } from 'react';

/**
 * @template T
 * @param {T} value
 * @param {number} [delay=300]
 * @returns {T} the value, delayed by `delay` ms after the last change.
 */
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
