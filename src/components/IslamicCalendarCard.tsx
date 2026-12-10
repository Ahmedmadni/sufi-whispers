import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { upcomingIslamicEvents, PENDING_OCCASIONS } from "@/data/islamic-events";

export function IslamicCalendarCard() {
  const [data, setData] = useState<{ hijri: string; events: ReturnType<typeof upcomingIslamicEvents> } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let last = "";
    const refresh = () => {
      const now = new Date();
      const key = now.toDateString();
      if (last === key) return;
      last = key;
      try {
        const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { dateStyle: "full" }).format(now);
        setData({ hijri, events: upcomingIslamicEvents(now) });
        setFailed(false);
      } catch { setFailed(true); setData(null); }
    };
    refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  const next = data?.events[0];
  return <section dir="rtl" className="mx-auto w-full max-w-5xl px-3 sm:px-6 py-4" aria-labelledby="islamic-calendar-heading">
    <div className="glass rounded-2xl p-4 sm:p-6 space-y-3">
      <h2 id="islamic-calendar-heading" className="flex items-center gap-2 font-display text-lg text-gold-soft"><CalendarDays size={20} /> التقويم الهجري والمناسبات</h2>
      <p className="font-display text-base">{data?.hijri ?? (failed ? "التقويم غير مدعوم على هذا الجهاز" : "جارٍ عرض التاريخ الهجري…")}</p>
      {next && <div className="rounded-xl border border-gold/25 p-4">
        <p className="text-xs text-muted-foreground">أقرب مناسبة</p>
        <h3 className="font-display text-lg mt-1">{next.event.title}</h3>
        <p className="text-sm text-gold-soft mt-2">{next.days === 0 ? "اليوم" : "متبقي " + next.days.toLocaleString("ar-EG") + " يوم"}</p>
        {next.event.note && <p className="text-xs text-muted-foreground mt-1">{next.event.note}</p>}
      </div>}
      <details>
        <summary className="cursor-pointer text-sm text-gold-soft">المناسبات خلال العام القادم</summary>
        <ul className="mt-3 divide-y divide-border">
          {data?.events.map(({event,date,days}) => <li key={event.id} className="py-3 flex flex-wrap justify-between gap-2">
            <div><p className="text-sm">{event.title}</p>{event.note && <p className="text-xs text-muted-foreground">{event.note}</p>}</div>
            <div className="text-xs text-muted-foreground">{date.toLocaleDateString("ar-EG")} · {days.toLocaleString("ar-EG")} يوم</div>
          </li>)}
        </ul>
      </details>
      <details>
        <summary className="cursor-pointer text-sm text-gold-soft">مناسبات آل البيت والأقطاب والجمعية</summary>
        <p className="text-xs text-muted-foreground mt-2">بانتظار اعتماد مواعيد الاحتفالات من الجمعية؛ لا تُعرض تواريخ تقديرية غير موثقة.</p>
        <ul className="mt-2 space-y-1 text-sm">{PENDING_OCCASIONS.map(name => <li key={name}>{name}</li>)}</ul>
      </details>
      <p className="text-xs text-muted-foreground">وفق تقويم أم القرى، وقد تختلف المواعيد يومًا بحسب رؤية الهلال. يبدأ اليوم الهجري شرعًا من المغرب.</p>
    </div>
  </section>;
}
