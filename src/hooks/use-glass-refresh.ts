import { useEffect } from "react";

const repaint = () =>
  document.querySelectorAll("[data-glass-host]").forEach((el) => el.dispatchEvent(new Event("glass-measure")));

/**
 * Liquid glass keeps a picture of what is behind it and takes a new one only when something wakes
 * that glass, so after a page change it could show the previous page. Wake it when content changes.
 */
export function useGlassRefresh() {
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      timer ||= window.setTimeout(() => {
        timer = 0;
        repaint();
      }, 200);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    // Also once things have settled (entry animations move without changing the page)
    const settled = [300, 1000].map((ms) => window.setTimeout(repaint, ms));
    return () => {
      observer.disconnect();
      [timer, ...settled].forEach(clearTimeout);
    };
  }, []);
}
