import { differenceInCalendarDays, differenceInWeeks } from "date-fns";

interface CountdownText {
  past: string;
  today: string;
  tomorrow: string;
  days: string;
  weeks: string;
}

/** "6 weeks to event": days up to two weeks before it, weeks further out */
export function eventCountdown(date: Date, text: CountdownText, now = new Date()): string {
  const days = differenceInCalendarDays(date, now);
  if (days < 0) return text.past;
  if (days === 0) return text.today;
  if (days === 1) return text.tomorrow;
  if (days < 14) return text.days.replace("{{count}}", String(days));
  return text.weeks.replace("{{count}}", String(differenceInWeeks(date, now)));
}
