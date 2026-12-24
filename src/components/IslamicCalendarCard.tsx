import { useEffect, useState } from "react";
import { CalendarDays, MapPin } from "lucide-react";
import {
  ANNOUNCED_OCCASIONS, HIJRI_OFFSET_KEY, PENDING_OCCASIONS, upcomingIslamicEvents, validHijriOffset,
} from "@/data/islamic-events";

type Offset = -1 | 0 | 1;
type CalendarData = { weekday: string; day: string; month: string; year: string; events: ReturnType<typeof upcomingIslamicEvents> };

function readOffset(): Offset {
  try { return validHijriOffset(Number(localStorage.getItem(HIJRI_OFFSET_KEY))); } catch { return 0; }
}
const countdown = (days: number) => days === 0 ? "اليوم" : days === 1 ? "غدًا" : "بعد " + days.toLocaleString("ar-EG") + " يومًا";

export function IslamicCalendarCard() {
  const [data, setData] = useState<CalendarData | null>(null);
  const [failed, setFailed] = useState(false);
  const [offset, setOffset] = useState<Offset>(0);
  useEffect(() => { setOffset(readOffset()); }, []);
  useEffect(() => {
    let last = "";
    const refresh = () => {
      const now = new Date();
      const key = now.toDateString();
      if (last === key) return;
      last = key;
      try {
        const shifted = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
        const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", options).format(shifted);
        setData({
          weekday: new Intl.DateTimeFormat("ar-EG", { weekday: "long" }).format(now),
          day: part({ day: "numeric" }), month: part({ month: "long" }), year: part({ year: "numeric" }),
          events: upcomingIslamicEvents(now, undefined, offset),
        });
        setFailed(false);
      } catch { setFailed(true); setData(null); }
    };
    refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [offset]);
  const changeOffset = (next: Offset) => {
    setOffset(next);
    try { localStorage.setItem(HIJRI_OFFSET_KEY, String(next)); } catch { /* preference stays for this visit */ }
  };
  const next = data?.events[0];
  const soon = data?.events.slice(1, 4) ?? [];
  return <section dir="rtl" className="mx-auto w-full max-w-5xl px-3 sm:px-6 py-4" aria-labelledby="islamic-calendar-heading">
    <div className="rihab-home-calendar glass rounded-2xl p-4 sm:p-6 space-y-4">
      <h2 id="islamic-calendar-heading" className="flex items-center gap-2 font-display text-lg text-gold-soft"><CalendarDays size={20} aria-hidden="true" /> التقويم الهجري والمناسبات</h2>
      {data ? <div className="hijri-today">
        <span className="hijri-today__day font-display" aria-hidden="true">{data.day}</span>
        <p className="min-w-0">
          <span className="block font-display text-lg leading-8">{data.weekday}، <span className="sr-only">{data.day} </span>{data.month}</span>
          <span className="block text-sm text-muted-foreground">{data.year}</span>
        </p>
      </div> : <p className="font-display text-base">{failed ? "التقويم غير مدعوم على هذا الجهاز" : "جارٍ عرض التاريخ الهجري…"}</p>}
      {next && <div className="hijri-next rounded-xl border border-gold/30 p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">أقرب مناسبة</p>
            <h3 className="font-display text-lg leading-8 mt-1">{next.event.title}</h3>
          </div>
          <span className="hijri-badge shrink-0">{countdown(next.days)}</span>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{next.date.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" })}</p>
        {next.event.note && <p className="text-xs text-muted-foreground mt-1 leading-6">{next.event.note}</p>}
      </div>}
      {soon.length > 0 && <ul className="space-y-2">
        {soon.map(({ event, days }) => <li key={event.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
          <span className="min-w-0">{event.title}</span>
          <span className="shrink-0 text-xs text-gold-soft">{countdown(days)}</span>
        </li>)}
      </ul>}
      <details>
        <summary className="cursor-pointer min-h-11 flex items-center text-sm text-gold-soft">كل مناسبات العام الهجري</summary>
        <ul className="mt-1 divide-y divide-border">
          {data?.events.map(({ event, date, days }) => <li key={event.id} className="py-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <div className="min-w-0"><p className="text-sm">{event.title}</p>{event.note && <p className="text-xs text-muted-foreground leading-6">{event.note}</p>}</div>
            <div className="shrink-0 text-xs text-muted-foreground text-left">{date.toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" })}<br />{countdown(days)}</div>
          </li>)}
        </ul>
      </details>
      <details>
        <summary className="cursor-pointer min-h-11 flex items-center text-sm text-gold-soft">موالد السادة الخليلية والأقطاب وآل البيت</summary>
        <p className="text-xs text-muted-foreground mt-1 leading-6">هذه الموالد يُعلن موعدها كل عام، فلا يُحسب لها عدّ تنازلي؛ راجع إعلان الجمعية والمشيخة العامة للطرق الصوفية.</p>
        <ul className="mt-2 divide-y divide-border">
          {ANNOUNCED_OCCASIONS.map(o => <li key={o.id} className="py-3">
            <p className="text-sm">{o.title}</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={13} aria-hidden="true" /> {o.place} · {o.season}</p>
            <p className="text-xs text-muted-foreground mt-1">آخر موعد معلن: {o.lastAnnounced}</p>
          </li>)}
        </ul>
        <p className="text-xs text-muted-foreground mt-3 leading-6">بانتظار اعتماد مواعيدها من الجمعية: {PENDING_OCCASIONS.join("، ")}.</p>
      </details>
      <div className="flex flex-wrap items-center gap-2 text-xs" role="group" aria-label="تصحيح التاريخ الهجري حسب رؤية الهلال">
        <span className="text-muted-foreground">تصحيح حسب رؤية الهلال:</span>
        {([[-1, "يوم أقل"], [0, "كما هو"], [1, "يوم أكثر"]] as const).map(([value, label]) =>
          <button key={value} type="button" aria-pressed={offset === value} onClick={() => changeOffset(value)}
            className={"min-h-11 rounded-lg border px-3 " + (offset === value ? "border-gold bg-gold/20 text-gold-soft" : "border-border")}>{label}</button>)}
      </div>
      <p className="text-xs text-muted-foreground leading-6">وفق تقويم أم القرى. يبدأ اليوم الهجري شرعًا من المغرب.</p>
    </div>
  </section>;
}
