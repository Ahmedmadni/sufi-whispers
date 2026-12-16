import { expect, test } from "bun:test";
import { NAME_TARGET, namePace } from "../src/data/dhikr";

const DAY = 86_400_000;
test("each name targets one hundred thousand", () => {
  expect(NAME_TARGET).toBe(100000);
  expect(namePace(0, null, 0)).toEqual({ remaining: 100000, days: 0, dailyAverage: 0, daysLeft: null });
});
test("pace counts calendar days since the name was started", () => {
  const now = 10 * DAY;
  expect(namePace(20000, now - 3 * DAY, now)).toEqual({ remaining: 80000, days: 4, dailyAverage: 5000, daysLeft: 16 });
});
test("a completed name has nothing remaining and no estimate", () => {
  const pace = namePace(100000, 0, 5 * DAY);
  expect(pace.remaining).toBe(0);
  expect(pace.daysLeft).toBeNull();
});
