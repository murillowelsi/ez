/** Rest between sets: 45s, 1min, 1:30 */
export const formatRest = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`;
  const rest = seconds % 60;
  return rest === 0 ? `${seconds / 60}min` : `${Math.floor(seconds / 60)}:${String(rest).padStart(2, "0")}`;
};
