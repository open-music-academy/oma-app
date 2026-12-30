import { useEffect } from 'react';
import type { RefObject } from 'react';

export function useClickOutside(ref: RefObject<HTMLElement | null>, saveOnOutsideClick: () => void) {
  useEffect(() => {
    const handler = (event: PointerEvent) => {
      // if ref and click is outside
      if (ref.current && !ref.current.contains(event.target as Node)) {
        saveOnOutsideClick();
      }
    };
    // register and cleanup
    document.addEventListener('pointerdown', handler, true);
    return () => document.removeEventListener('pointerdown', handler, true);
  }, [ref, saveOnOutsideClick]);
}
