import { expect, test } from "bun:test";
import { ISLAMIC_EVENTS, upcomingIslamicEvents } from "../src/data/islamic-events";

test("each annual occasion appears once in chronological order", () => {
  const events = upcomingIslamicEvents(new Date(2026, 11, 10, 12));
  expect(events.length).toBe(ISLAMIC_EVENTS.length);
  expect(new Set(events.map(x => x.event.id)).size).toBe(events.length);
  expect(events.every((x, i) => x.days >= 0 && (i === 0 || x.days >= events[i-1]!.days))).toBe(true);
});
test("an occasion on the current civil day has zero days remaining", () => {
  const now = new Date(2026, 11, 10, 12);
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric", day: "numeric" });
  const parts = fmt.formatToParts(now);
  const event = { id: "today", title: "Today", month: Number(parts.find(p => p.type === "month")?.value), day: Number(parts.find(p => p.type === "day")?.value) };
  expect(upcomingIslamicEvents(now, [event])[0]?.days).toBe(0);
});
