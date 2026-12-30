import { useEffect, useState } from 'react';

// Ignore tiny jitters (trackpad inertia, iOS bounce) and keep chrome visible near the top of the page
const MIN_DELTA = 6;
const TOP_OFFSET = 80;

/** True while the user is scrolling down the page; false again as soon as they scroll back up. */
export const useHideOnScroll = (enabled = true): boolean => {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setHidden(false);
      return;
    }
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < MIN_DELTA) return;
      setHidden(y > lastY && y > TOP_OFFSET);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [enabled]);

  return hidden;
};
