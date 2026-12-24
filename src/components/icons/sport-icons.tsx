import { Activity, createLucideIcon, type LucideIcon } from "lucide-react";

/**
 * EZ's own sport icons: solid figures on a 24 grid. Drawn in VectorCraft; the source is
 * docs/design/icons/sports.vectorcraft. The only sport icons in the app: use `SportIcon` or these.
 */
export const SwimIcon = createLucideIcon("EzSwim", [
  ["path", { d: "M3 12.9 L11.6 9.5", strokeWidth: "2.8", key: "torso" }],
  ["path", { d: "M11.4 9.3 L13.6 4.1 L19.4 6.1", strokeWidth: "2.2", key: "arm" }],
  ["circle", { cx: "16", cy: "10", r: "2.3", fill: "currentColor", stroke: "none", key: "head" }],
  ["path", { d: "M2 15.9 C3.7 15.9 3.7 17.3 5.3 17.3 C7 17.3 7 15.9 8.7 15.9 C10.3 15.9 10.3 17.3 12 17.3 C13.7 17.3 13.7 15.9 15.3 15.9 C17 15.9 17 17.3 18.7 17.3 C20.3 17.3 20.3 15.9 22 15.9", strokeWidth: "1.8", key: "wave1" }],
  ["path", { d: "M2 19.5 C3.7 19.5 3.7 20.9 5.3 20.9 C7 20.9 7 19.5 8.7 19.5 C10.3 19.5 10.3 20.9 12 20.9 C13.7 20.9 13.7 19.5 15.3 19.5 C17 19.5 17 20.9 18.7 20.9 C20.3 20.9 20.3 19.5 22 19.5", strokeWidth: "1.8", key: "wave2" }],
]);

export const RunIcon = createLucideIcon("EzRun", [
  ["circle", { cx: "15.2", cy: "4.3", r: "2.1", fill: "currentColor", stroke: "none", key: "head" }],
  ["path", { d: "M13 9 L11.2 13.6", strokeWidth: "3.2", key: "torso" }],
  ["path", { d: "M6.4 11.8 L8.4 8.4 L13 8.4 L15.8 11.4 L19.4 10.2", strokeWidth: "2", key: "arms" }],
  ["path", { d: "M3.8 18.4 L8.8 18.2 L11.1 13.8 L15.2 16 L14 21.8", strokeWidth: "2.4", key: "legs" }],
]);

/** Time trial bike: aero helmet, forearms on the bars, disc wheel */
export const BikeIcon = createLucideIcon("EzBike", [
  ["circle", { cx: "5.2", cy: "17.7", r: "2.8", strokeWidth: "3.6", key: "disc" }],
  ["circle", { cx: "18.8", cy: "17.7", r: "3.7", strokeWidth: "1.8", key: "wheel-front" }],
  ["path", { d: "M12.2 4.7 C14 3 16.4 2.4 18.1 2.9 C19.6 3.4 20.3 4.7 20 5.9 C19.6 7.2 18.2 7.8 17 7.3 C16.3 7 15.9 6.5 15.6 5.9 C14.4 5.8 13.2 5.4 12.2 4.7 Z", fill: "currentColor", strokeWidth: "0.4", key: "helmet" }],
  ["path", { d: "M6.2 9.3 L12.6 8.4", strokeWidth: "2.8", key: "torso" }],
  ["path", { d: "M13 8.4 L15.8 11.3 L21.4 10.1", strokeWidth: "1.8", key: "arm" }],
  ["path", { d: "M6 9.5 L12.2 12.6 L11.6 18.1", strokeWidth: "2.2", key: "leg" }],
]);

export const StrengthIcon = createLucideIcon("EzStrength", [
  ["circle", { cx: "12", cy: "8.2", r: "2", fill: "currentColor", stroke: "none", key: "head" }],
  ["path", { d: "M1.2 4.2 L22.8 4.2", strokeWidth: "1.4", key: "bar" }],
  ["path", { d: "M4.4 1.4 L4.4 7 M19.6 1.4 L19.6 7", strokeWidth: "2.6", key: "plates" }],
  ["path", { d: "M8 4.6 L8.2 9.4 L10.4 12 M16 4.6 L15.8 9.4 L13.6 12", strokeWidth: "2", key: "arms" }],
  ["path", { d: "M10.2 12 L13.8 12 L13.2 16 L10.8 16 Z", fill: "currentColor", strokeWidth: "1.4", key: "torso" }],
  ["path", { d: "M11 16 L8 18.4 L8.4 22.6 M13 16 L16 18.4 L15.6 22.6", strokeWidth: "2.4", key: "legs" }],
]);

/** The finish flag: races and other dates an athlete trains for. Source: docs/design/icons/events.vectorcraft */
export const RaceIcon = createLucideIcon("EzRace", [
  ["path", { d: "M4.6 2.4 L4.6 22", strokeWidth: "2.2", key: "pole" }],
  ["path", { d: "M4.6 3.6 C7.8 2 10.6 2.4 13 3.6 C15.6 4.8 18.4 4.8 21.2 3.6 L21.2 13.2 C18.4 14.4 15.6 14.4 13 13.2 C10.6 12 7.8 11.6 4.6 13.2", strokeWidth: "1.8", key: "flag" }],
  ["path", { d: "M4.6 3.6 C7.8 2 10.6 2.4 13 3.6 L13 8.4 C10.6 7.2 7.8 6.8 4.6 8.4 Z M13 8.4 C15.6 9.6 18.4 9.6 21.2 8.4 L21.2 13.2 C18.4 14.4 15.6 14.4 13 13.2 Z", fill: "currentColor", stroke: "none", key: "checks" }],
]);

const BY_TYPE: Record<string, LucideIcon> = {
  running: RunIcon,
  cycling: BikeIcon,
  swimming: SwimIcon,
  strength: StrengthIcon,
};

/** Picks the icon for a workout type ("running", "cycling", …); Activity otherwise. */
export const SportIcon = ({ type, ...props }: { type?: string } & React.ComponentProps<LucideIcon>) => {
  const Icon = (type && BY_TYPE[type]) || Activity;
  return <Icon {...props} />;
};
