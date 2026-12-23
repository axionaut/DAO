import { describe, expect, it } from "vitest";

import { dayName, timeAgo } from "./relative-time";

const NOW = new Date(2026, 11, 23, 15, 0).getTime();
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ago = (ms: number) => timeAgo(new Date(NOW - ms), NOW);

describe("timeAgo", () => {
  it.each([
    [0, "just now"],
    [59 * SECOND, "just now"],
    [MINUTE, "1 min. ago"],
    // never "60 min. ago"
    [59.7 * MINUTE, "59 min. ago"],
    [HOUR, "1 hr. ago"],
    [23.9 * HOUR, "23 hr. ago"],
    [DAY, "yesterday"],
    [29 * DAY, "29 days ago"],
  ])("says %i ms as “%s”", (ms, words) => {
    expect(ago(ms)).toBe(words);
  });

  it("gives the date once a month has passed, with its year when it is another", () => {
    expect(ago(40 * DAY)).toBe("Nov 13");
    expect(ago(400 * DAY)).toBe("Nov 18, 2025");
  });

  it("doesn't speak of the future when a clock runs behind the chain's", () => {
    expect(ago(-5 * SECOND)).toBe("just now");
  });
});

describe("dayName", () => {
  it.each([
    [new Date(2026, 11, 23, 0, 1), "Today"],
    [new Date(2026, 11, 22, 23, 59), "Yesterday"],
    [new Date(2026, 11, 21, 12), "Monday, December 21"],
    [new Date(2025, 11, 23, 12), "Tuesday, December 23, 2025"],
  ])("names %s “%s”", (day, name) => {
    expect(dayName(day, NOW)).toBe(name);
  });

  it("knows yesterday across a month and a year", () => {
    const newYear = new Date(2027, 0, 1, 8).getTime();
    expect(dayName(new Date(2026, 11, 31, 20), newYear)).toBe("Yesterday");
  });
});
