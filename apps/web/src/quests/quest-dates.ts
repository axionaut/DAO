interface DayStyle {
  /** "UTC" when the dates are timestamps: they are read as UTC days (ADR 0010). */
  timeZone?: "UTC";
  /** Names the day of the week too, "Sat, Dec 26, 2026". */
  weekday?: "short";
}

const formatDay = (date: Date, style: DayStyle = {}): string =>
  date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...style,
  });

/** A quest's first and last day, "Dec 19" and "Dec 26, 2026": the first one's year only when it is another. */
export function formatDays(
  start: Date,
  end: Date,
  style: DayStyle = {},
): { first: string; last: string } {
  const yearOf = (date: Date) =>
    date.toLocaleDateString(undefined, {
      year: "numeric",
      timeZone: style.timeZone,
    });
  return {
    first:
      yearOf(start) === yearOf(end)
        ? start.toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            ...style,
          })
        : formatDay(start, style),
    last: formatDay(end, style),
  };
}
