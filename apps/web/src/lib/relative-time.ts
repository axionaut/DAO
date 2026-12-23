const DAY = 24 * 60 * 60 * 1000;

/** How far `to` is from `from`, in words: "tomorrow", "in 12 days", "3 weeks ago". */
export function relativeTime(from: Date, to: Date): string {
  const days = Math.round((to.getTime() - from.getTime()) / DAY);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const abs = Math.abs(days);
  if (abs >= 60) return rtf.format(Math.round(days / 30), "month");
  if (abs >= 14) return rtf.format(Math.round(days / 7), "week");
  return rtf.format(days, "day");
}
