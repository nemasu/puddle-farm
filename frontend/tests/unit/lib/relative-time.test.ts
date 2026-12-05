import { formatRelativeTime } from "../../../src/lib/relative-time";

const now = Date.UTC(2026, 11, 5, 12);
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ago = (elapsed: number) => new Date(now - elapsed).toISOString();

test.each([
  [45 * 1000, "45 seconds ago"],
  [MINUTE, "1 minute ago"],
  [20 * MINUTE, "20 minutes ago"],
  [HOUR - 1, "59 minutes ago"],
  [HOUR, "1 hour ago"],
  [67 * MINUTE, "1 hour ago"],
  [DAY - 1, "23 hours ago"],
  [DAY, "1 day ago"],
  [2 * DAY, "2 days ago"],
  [7 * DAY - 1, "6 days ago"],
  [7 * DAY, "1 week ago"],
  [14 * DAY, "2 weeks ago"],
  [30 * DAY - 1, "4 weeks ago"],
  [30 * DAY, "1 month ago"],
  [60 * DAY, "2 months ago"],
  [365 * DAY - 1, "12 months ago"],
  [365 * DAY, "1 year ago"],
  [900 * DAY, "2 years ago"],
])("uses one complete unit for an age of %i ms", (elapsed, expected) => {
  expect(formatRelativeTime(ago(elapsed), "en", now)).toBe(expected);
});

test("uses the absolute instant regardless of timestamp offset", () => {
  expect(formatRelativeTime("2026-12-05 11:00:00", "en", now)).toBe(
    "1 hour ago",
  );
  expect(formatRelativeTime("2026-12-05T20:00:00+09:00", "en", now)).toBe(
    "1 hour ago",
  );
});

test("localizes the label using the page language", () => {
  expect(formatRelativeTime(ago(HOUR), "ko", now)).toBe("1시간 전");
  expect(formatRelativeTime(ago(HOUR), "ja", now)).toBe("1 時間前");
});

test("handles an immediate match, future clock skew and unavailable dates", () => {
  expect(formatRelativeTime(ago(0), "en", now)).toBe("now");
  expect(formatRelativeTime(ago(-MINUTE), "en", now)).toBe("now");
  expect(formatRelativeTime("N/A", "en", now)).toBe("N/A");
});
