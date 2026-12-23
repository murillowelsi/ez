import { useEffect, useState } from "react";

/** The workout, and the library (or the open step) beside it */
export const EDITOR_SPLIT = "grid grid-cols-[minmax(0,1fr)_minmax(20rem,25rem)]";

/** The same, with the preview as a third column */
export const EDITOR_SPLIT_WIDE = "grid grid-cols-[minmax(0,1fr)_25rem_25rem]";

const useMinWidth = (px: number) => {
  const media = `(min-width: ${px}px)`;
  const [matches, setMatches] = useState(() => window.matchMedia(media).matches);
  useEffect(() => {
    const query = window.matchMedia(media);
    const update = () => setMatches(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [media]);
  return matches;
};

/** Room for a second column beside the workout */
export const useEditorSplit = () => useMinWidth(900);

/** Room for a third one */
export const useEditorWide = () => useMinWidth(1360);
