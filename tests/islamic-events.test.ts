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

test("a customary closing night falls on the last Tuesday of its Hijri month", () => {
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric" });
  const zaynab = ISLAMIC_EVENTS.filter(e => e.id === "zaynab-mawlid-cairo");
  const [hit] = upcomingIslamicEvents(new Date(2026, 11, 14, 12), zaynab);
  expect(hit?.date.getDay()).toBe(2);
  expect(Number(fmt.format(hit!.date))).toBe(7);
  const weekLater = new Date(hit!.date.getFullYear(), hit!.date.getMonth(), hit!.date.getDate() + 7, 12);
  expect(Number(fmt.format(weekLater))).not.toBe(7);
});
test("the sighting correction moves a fixed occasion by exactly one day", () => {
  const now = new Date(2026, 11, 14, 12);
  const isra = ISLAMIC_EVENTS.filter(e => e.id === "isra");
  const base = upcomingIslamicEvents(now, isra)[0]!.days;
  expect(upcomingIslamicEvents(now, isra, 1)[0]!.days).toBe(base - 1);
  expect(upcomingIslamicEvents(now, isra, -1)[0]!.days).toBe(base + 1);
});
