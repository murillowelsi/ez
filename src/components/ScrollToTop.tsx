import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** A new page opens at the top at once: "instant" overrides the smooth scroll that html has for in-page links. */
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
};

export default ScrollToTop;
