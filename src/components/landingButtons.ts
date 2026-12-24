/** The two buttons of the public home. One solid gold action per area; the rest are outlined. */
const base =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export const landingPrimary = `${base} bg-primary text-primary-foreground hover:bg-primary/90`;
export const landingSecondary = `${base} border border-border bg-transparent text-foreground hover:bg-accent`;
