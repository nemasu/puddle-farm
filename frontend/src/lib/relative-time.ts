import { utcDate } from "./display-preferences";
import type { Language } from "./site-preferences";

const DAY = 24 * 60 * 60 * 1000;
const units = [
  ["year", 365 * DAY],
  ["month", 30 * DAY],
  ["week", 7 * DAY],
  ["day", DAY],
  ["hour", 60 * 60 * 1000],
  ["minute", 60 * 1000],
] as const;

export function formatRelativeTime(
  timestamp: string,
  language: Language,
  now: number,
): string {
  const date = utcDate(timestamp);
  if (!date) return timestamp;

  const elapsed = Math.max(0, now - date.getTime());
  const [unit, duration] = units.find(([, size]) => elapsed >= size) ?? [
    "second",
    1000,
  ];
  const amount = Math.floor(elapsed / duration);
  const numeric = amount === 0 ? "auto" : "always";
  return new Intl.RelativeTimeFormat(language, { numeric }).format(
    -amount,
    unit,
  );
}
