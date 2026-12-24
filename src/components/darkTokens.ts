import type { CSSProperties } from "react";

/**
 * Tailwind resolves the --color-* tokens at :root, so `.dark` on an inner element
 * changes nothing by itself: a section that stays dark in both themes resolves them again.
 */
export const darkTokens = Object.fromEntries(
  ["background", "foreground", "border", "accent", "ring"].map((name) => [`--color-${name}`, `hsl(var(--${name}))`])
) as CSSProperties;
