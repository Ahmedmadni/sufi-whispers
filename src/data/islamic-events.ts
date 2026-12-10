export type IslamicEvent = { id: string; title: string; month: number; day: number; note?: string };
export const ISLAMIC_EVENTS: IslamicEvent[] = [
  { id: "new-year", title: "رأس السنة الهجرية", month: 1, day: 1 },
  { id: "ashura", title: "عاشوراء وذكرى استشهاد الإمام الحسين", month: 1, day: 10 },
  { id: "mawlid", title: "المولد النبوي الشريف", month: 3, day: 12, note: "التاريخ المتعارف عليه للاحتفال" },
  { id: "isra", title: "الإسراء والمعراج", month: 7, day: 27, note: "موعد إحياء الذكرى المتعارف عليه، وليس تاريخًا تاريخيًا قطعيًا" },
  { id: "shaban", title: "ليلة النصف من شعبان", month: 8, day: 15 },
  { id: "ramadan", title: "بداية رمضان", month: 9, day: 1 },
  { id: "qadr", title: "ليلة السابع والعشرين من رمضان", month: 9, day: 27, note: "ليلة القدر تُلتمس في العشر الأواخر ولا يُجزم بموعدها" },
  { id: "fitr", title: "عيد الفطر", month: 10, day: 1 },
  { id: "arafa", title: "يوم عرفة", month: 12, day: 9 },
  { id: "adha", title: "عيد الأضحى", month: 12, day: 10 },
];
export const PENDING_OCCASIONS = ["السيدة زينب", "السيدة نفيسة", "الإمام علي", "السيدة فاطمة الزهراء", "السيد أحمد الرفاعي", "السيد عبد القادر الجيلاني", "السيد أحمد البدوي", "السيد إبراهيم الدسوقي", "مناسبات الجمعية الخليلية والشيخ صالح أبو خليل"];
export function upcomingIslamicEvents(now: Date, events = ISLAMIC_EVENTS) {
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric", day: "numeric" });
  if (fmt.resolvedOptions().calendar !== "islamic-umalqura") throw new Error("Unsupported calendar");
  const found = new Map<string, { event: IslamicEvent; date: Date; days: number }>();
  for (let days = 0; days <= 385; days++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12);
    const parts = fmt.formatToParts(date);
    const month = Number(parts.find(p => p.type === "month")?.value);
    const day = Number(parts.find(p => p.type === "day")?.value);
    for (const event of events) if (event.month === month && event.day === day && !found.has(event.id)) found.set(event.id, { event, date, days });
    if (found.size === events.length) break;
  }
  return [...found.values()];
}
