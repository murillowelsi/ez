/**
 * Fills a translated text: {{n}} takes the value, and {{n|workout|workouts}} the word that goes
 * with it, so no screen has to say "1 workout(s)".
 */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text
    .replace(/\{\{(\w+)\|([^|}]*)\|([^}]*)\}\}/g, (all, key: string, one: string, other: string) =>
      key in values ? (Number(values[key]) === 1 ? one : other) : all
    )
    .replace(/\{\{(\w+)\}\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
