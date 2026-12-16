/**
 * Hijri occasions. Three kinds, kept apart on purpose:
 *  - fixed Hijri dates (month/day),
 *  - customary closing nights that fall on the last given weekday of a Hijri month,
 *  - celebrations whose date is announced each year (no countdown is computed).
 */
export type IslamicEvent = {
  id: string;
  title: string;
  month: number;
  /** Day of the Hijri month; ignored when lastWeekday is set. */
  day: number;
  /** 0 = Sunday … 6 = Saturday: the last such weekday of the Hijri month. */
  lastWeekday?: number;
  group?: "general" | "ahl-al-bayt";
  note?: string;
};

export const ISLAMIC_EVENTS: IslamicEvent[] = [
  { id: "new-year", title: "رأس السنة الهجرية", month: 1, day: 1 },
  { id: "ashura", title: "عاشوراء وذكرى استشهاد الإمام الحسين", month: 1, day: 10 },
  { id: "mawlid", title: "المولد النبوي الشريف", month: 3, day: 12, note: "التاريخ المتعارف عليه للاحتفال" },
  { id: "husayn-mawlid-cairo", title: "الليلة الختامية لمولد الإمام الحسين بالقاهرة", month: 4, day: 1, lastWeekday: 2, group: "ahl-al-bayt", note: "آخر ثلاثاء من ربيع الآخر عُرفًا، ويُعتمد ما تعلنه المشيخة العامة للطرق الصوفية" },
  { id: "isra", title: "الإسراء والمعراج", month: 7, day: 27, note: "موعد إحياء الذكرى المتعارف عليه، وليس تاريخًا تاريخيًا قطعيًا" },
  { id: "zaynab-mawlid-cairo", title: "الليلة الختامية لمولد السيدة زينب بالقاهرة", month: 7, day: 1, lastWeekday: 2, group: "ahl-al-bayt", note: "آخر ثلاثاء من رجب عُرفًا، ويُعتمد ما تعلنه المشيخة العامة للطرق الصوفية" },
  { id: "husayn-birth", title: "ذكرى مولد الإمام الحسين", month: 8, day: 3, group: "ahl-al-bayt", note: "الثالث من شعبان سنة ٤ هـ على المشهور" },
  { id: "shaban", title: "ليلة النصف من شعبان", month: 8, day: 15 },
  { id: "ramadan", title: "بداية رمضان", month: 9, day: 1 },
  { id: "qadr", title: "ليلة السابع والعشرين من رمضان", month: 9, day: 27, note: "ليلة القدر تُلتمس في العشر الأواخر ولا يُجزم بموعدها" },
  { id: "fitr", title: "عيد الفطر", month: 10, day: 1 },
  { id: "arafa", title: "يوم عرفة", month: 12, day: 9 },
  { id: "adha", title: "عيد الأضحى", month: 12, day: 10 },
];

/** Celebrations announced every year; the season is customary, the day is not fixed. */
export type AnnouncedOccasion = { id: string; title: string; place: string; season: string; lastAnnounced: string };
export const ANNOUNCED_OCCASIONS: AnnouncedOccasion[] = [
  { id: "abu-khalil", title: "مولد العارف بالله سيدي محمد أبو خليل", place: "الزقازيق", season: "في الصيف (يوليو – أغسطس)", lastAnnounced: "الليلة الختامية الأربعاء ١٥ يوليو ٢٠٢٦" },
  { id: "badawi", title: "مولد سيدي أحمد البدوي", place: "طنطا", season: "في أكتوبر، والليلة الختامية يوم خميس", lastAnnounced: "الليلة الختامية الخميس ٢٢ أكتوبر ٢٠٢٦" },
  { id: "dusuqi", title: "مولد سيدي إبراهيم الدسوقي", place: "دسوق", season: "في الأسبوع التالي لمولد البدوي", lastAnnounced: "الليلة الختامية الخميس ٢٩ أكتوبر ٢٠٢٦" },
  { id: "nafisa", title: "مولد السيدة نفيسة", place: "القاهرة", season: "في جمادى الآخرة", lastAnnounced: "الليلة الختامية الأربعاء ١٨ نوفمبر ٢٠٢٦" },
  { id: "rifai", title: "مولد سيدي أحمد الرفاعي", place: "القاهرة", season: "في جمادى الآخرة", lastAnnounced: "الليلة الختامية الخميس ٢٦ نوفمبر ٢٠٢٦" },
];

/** Still waiting for dates approved by the association; never shown with a guessed date. */
export const PENDING_OCCASIONS = ["مولد الإمام علي", "مولد السيدة فاطمة الزهراء", "ذكرى سيدي عبد القادر الجيلاني", "مناسبات الجمعية الخليلية الأخرى"];

export const HIJRI_OFFSET_KEY = "rihab:hijri-offset:v1";
/** Moon-sighting correction: only -1, 0 or +1 day is accepted. */
export function validHijriOffset(value: unknown): -1 | 0 | 1 {
  return value === -1 || value === 1 ? value : 0;
}

function hijriParts(fmt: Intl.DateTimeFormat, date: Date) {
  const parts = fmt.formatToParts(date);
  return { month: Number(parts.find(p => p.type === "month")?.value), day: Number(parts.find(p => p.type === "day")?.value) };
}

/** `offset` shifts the Hijri date shown for a civil day (sighting differences). */
export function upcomingIslamicEvents(now: Date, events = ISLAMIC_EVENTS, offset: -1 | 0 | 1 = 0) {
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric", day: "numeric" });
  if (fmt.resolvedOptions().calendar !== "islamic-umalqura") throw new Error("Unsupported calendar");
  const civil = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12);
  const found = new Map<string, { event: IslamicEvent; date: Date; days: number }>();
  for (let days = 0; days <= 385; days++) {
    const date = civil(days);
    const hijri = hijriParts(fmt, civil(days + offset));
    for (const event of events) {
      if (found.has(event.id) || event.month !== hijri.month) continue;
      const match = event.lastWeekday === undefined
        ? event.day === hijri.day
        : date.getDay() === event.lastWeekday && hijriParts(fmt, civil(days + offset + 7)).month !== event.month;
      if (match) found.set(event.id, { event, date, days });
    }
    if (found.size === events.length) break;
  }
  return [...found.values()].sort((a, b) => a.days - b.days);
}
