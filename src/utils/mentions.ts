/** Splits a text on the known @names (longest first, so "Ana Beatriz" wins over "Ana"). */
export function splitMentions(text: string, mentions: { name: string }[]): { text: string; mention: boolean }[] {
  const names = mentions.map((m) => m.name).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!names.length) return text ? [{ text, mention: false }] : [];
  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text
    .split(new RegExp(`(@(?:${escaped.join("|")}))`, "g"))
    // With one group, split() puts the matches at the odd places
    .map((chunk, i) => ({ text: chunk, mention: i % 2 === 1 }))
    .filter((part) => part.text);
}
