import { useEffect, useRef, useState } from 'react';

/**
 * Tracks desktop (>= 1024px) vs mobile/tablet breakpoint and automatically
 * collapses side drawers on initial narrow-viewport loads.
 */
export function useResponsiveWorkspace({ onNarrowInit } = {}) {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const didAutoCollapseRef = useRef(false);
  const onNarrowInitRef = useRef(onNarrowInit);
  onNarrowInitRef.current = onNarrowInit;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleViewport = (matches) => {
      setIsDesktop(matches);
      if (!matches && !didAutoCollapseRef.current) {
        didAutoCollapseRef.current = true;
        onNarrowInitRef.current?.(window.innerWidth);
      }
    };
    handleViewport(mq.matches);
    const onChange = (e) => handleViewport(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return isDesktop;
}
