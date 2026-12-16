import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Play,
  Pause,
  RotateCcw,
  Timer,
  Flame,
  CalendarDays,
  Hourglass,
  TrendingUp,
  Undo2,
  Check,
  Clock,
  Volume2,
  VolumeX,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  DHIKR_NAMES,
  NAME_TARGET,
  currentWird,
  WIRD_SALAWAT,
  WIRD_ISTIGHFAR,
  WIRD_ASMA,
  namePace,
} from "@/data/dhikr";
import { localDateKey } from "@/lib/local-calendar";
import { useDhikr, formatDuration, formatNumber, MILESTONES } from "@/lib/dhikr-store";
import { TasbihIcon } from "@/components/TasbihIcon";
import { DHIKR_SOUND_PREF, playDhikrTap } from "@/lib/dhikr-sound";
import {
  APPROXIMATE_TIMES, clearPrayerTimes, readPrayerTimes, savePrayerTimes, wirdTimeWindowLabel,
  type PrayerTimeSettings,
} from "@/lib/wird-times";

const TITLE = "لوحة الذكر — الجمعية الخليلية الإسلامية";
const DESCRIPTION =
  "لوحة متابعة أوراد الطريق الخليلي: الصلاة على النبي ﷺ من الفجر إلى العصر، والاستغفار من العصر إلى المغرب، والذكر بأسماء الله الحسنى مائة ألف مرة لكل اسم مع عدّاد ومؤشرات أداء.";

export const Route = createFileRoute("/dhikr")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
  }),
  component: DhikrPage,
});

function DhikrPage() {
  const d = useDhikr();
  const [wird, setWird] = useState(() => currentWird(new Date(2000, 0, 1, 12)));
  const [manual, setManual] = useState("");
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimeSettings | null>(null);
  const [timeDraft, setTimeDraft] = useState<PrayerTimeSettings>(APPROXIMATE_TIMES);
  const [timeError, setTimeError] = useState("");
  const [soundOn, setSoundOn] = useState(true);
  useEffect(() => {
    try { setSoundOn(localStorage.getItem(DHIKR_SOUND_PREF) !== "off"); } catch { /* optional */ }
  }, []);
  const changeSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    try { localStorage.setItem(DHIKR_SOUND_PREF, next ? "on" : "off"); } catch { /* optional */ }
    if (next) playDhikrTap();
  };
  const lastMilestone = useRef(0);

  useEffect(() => {
    const saved = readPrayerTimes();
    setPrayerTimes(saved);
    if (saved) setTimeDraft(saved);
  }, []);

  useEffect(() => {
    const refresh = () => setWird(currentWird(new Date(), prayerTimes));
    refresh();
    const id = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [prayerTimes]);

  const updateTimeDraft = (key: keyof PrayerTimeSettings, value: string) => {
    setTimeDraft(previous => ({ ...previous, [key]: value }));
    setTimeError("");
  };
  const applyPrayerTimes = () => {
    try {
      const saved = savePrayerTimes(timeDraft);
      setPrayerTimes(saved);
      setWird(currentWird(new Date(), saved));
      setTimeError("");
      toast.success("تم حفظ مواقيت الأوراد على هذا الجهاز.");
    } catch (error) {
      setTimeError(error instanceof Error ? error.message : "تعذّر حفظ المواقيت.");
    }
  };
  const resetPrayerTimes = () => {
    try {
      clearPrayerTimes();
      setPrayerTimes(null);
      setTimeDraft(APPROXIMATE_TIMES);
      setWird(currentWird());
      setTimeError("");
      toast("عادت أوقات الأوراد التقريبية.");
    } catch {
      setTimeError("تعذّر تعديل المواقيت المحفوظة على الجهاز.");
    }
  };

  const pct = d.activeProgress.count / NAME_TARGET;

  useEffect(() => {
    if (!d.hydrated) return;
    const reached = MILESTONES.filter((m) => pct >= m).pop() ?? 0;
    if (reached > lastMilestone.current) {
      lastMilestone.current = reached;
      if (reached < 1) {
        toast("بارك الله فيك", {
          description: `بلغتَ ${Math.round(reached * 100)}٪ من ذكر اسم «${d.active.name}» — واصِل على بركة الله.`,
        });
      }
    }
  }, [pct, d.hydrated, d.active.name]);

  function recordName(n: number) {
    const before = d.activeProgress.count;
    d.addToName(n);
    if (before < NAME_TARGET && before + n >= NAME_TARGET) {
      lastMilestone.current = 0;
      toast("تمّ إتمام الاسم", {
        description: `أتممتَ ذكر «${d.active.name}» مائة ألف مرة. انتقل إلى الاسم التالي.`,
        duration: 9000,
      });
    }
  }

  function bump(n: number) {
    if (wird.phase === "asma") {
      recordName(n);
    } else {
      d.addDaily(wird.phase === "salawat" ? "salawat" : "istighfar", n);
    }
    if (soundOn) playDhikrTap();
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(12);
  }

  const dailyCount = wird.phase === "salawat" ? d.state.daily.salawat : d.state.daily.istighfar;

  const pace = namePace(d.activeProgress.count, d.hydrated ? d.activeProgress.startedAt : null, Date.now());
  const todayKey = localDateKey();
  const todayOnName = (d.state.manualHistory ?? [])
    .filter((entry) => entry.nameId === d.active.id && localDateKey(new Date(entry.at)) === todayKey)
    .reduce((sum, entry) => sum + entry.amount, 0);
  const nextName = DHIKR_NAMES[d.state.activeIndex + 1];
  const nameDone = d.stats.remaining === 0;

  return (
    <div className="min-h-screen flex flex-col rihab-dhikr-page" dir="rtl">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl px-3 sm:px-6 py-5 sm:py-8 space-y-5">
        <header className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full glass-gold px-4 py-1.5 text-[11px] font-body text-gold-soft">
            <TasbihIcon className="w-3.5 h-3.5" />
            أوراد الطريق الخليلي
          </span>
          <h1 className="mt-3 font-display text-2xl sm:text-3xl text-gradient-gold leading-[1.6]">
            لوحة الذكر
          </h1>
        </header>

        {/* الاسم الحالي: متابعة السبحة اليدوية */}
        <section className="glass dhikr-name-hero rounded-2xl p-4 sm:p-6 text-center" aria-label="متابعة السبحة اليدوية">
          <p className="text-xs font-body text-muted-foreground">
            الاسم الذي تذكر به الآن · {formatNumber(d.state.activeIndex + 1)} من {formatNumber(DHIKR_NAMES.length)}
          </p>
          <h2 className="dhikr-name-hero__name font-display text-gold-soft">{d.active.name}</h2>
          <p className="text-sm font-body text-foreground/85">{d.active.meaning} — {d.active.note}</p>

          <div className="mt-5 flex items-baseline justify-center gap-2">
            <span lang="en" dir="ltr" className="font-display text-3xl sm:text-4xl tabular-nums text-foreground">
              {d.activeProgress.count.toLocaleString("en-US")}
            </span>
            <span className="text-sm font-body text-muted-foreground">من {formatNumber(NAME_TARGET)}</span>
          </div>
          <div className="mt-3 h-3 w-full rounded-full bg-foreground/10 overflow-hidden" role="progressbar"
            aria-label={`تقدّم ذكر ${d.active.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(Math.min(1, pct) * 100)}>
            <motion.div className="h-full rounded-full bg-gold" animate={{ width: `${Math.min(100, pct * 100)}%` }} transition={{ duration: 0.4 }} />
          </div>
          <p className="mt-2 text-sm font-body text-foreground/85">
            {nameDone
              ? "تمّ العدد بحمد الله"
              : `أتممتَ ${formatNumber(Math.floor(pct * 100))}٪ — المتبقّي ${formatNumber(d.stats.remaining)}`}
          </p>

          <p className="mt-5 text-sm font-body text-foreground/90">سجّل ما أتممته على سبحتك</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[1000, 5000, 10000].map((n) => (
              <button key={n} type="button" disabled={!d.hydrated || nameDone} onClick={() => recordName(n)}
                className="min-h-12 rounded-xl glass-gold px-2 py-2 font-display text-base text-gold-soft disabled:opacity-40">
                +{formatNumber(n)}
              </button>
            ))}
          </div>
          <form className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(e) => {
            e.preventDefault();
            const n = Number(manual);
            if (Number.isSafeInteger(n) && n > 0 && n <= d.stats.remaining) { recordName(n); setManual(""); }
            else toast.error("أدخل عددًا صحيحًا موجبًا لا يتجاوز المتبقي.");
          }}>
            <input aria-label="عدد الذكر اليدوي" inputMode="numeric" value={manual} onChange={(e) => setManual(e.target.value)}
              className="min-h-12 min-w-0 rounded-xl border border-gold/30 bg-background px-3 text-base text-foreground" placeholder="عدد آخر" />
            <button type="submit" disabled={!d.hydrated || nameDone}
              className="min-h-12 rounded-xl bg-primary px-5 text-primary-foreground disabled:opacity-40">تسجيل</button>
          </form>

          {nameDone && nextName && (
            <button type="button" disabled={d.running}
              onClick={() => { if (window.confirm("هل تؤكد الانتقال إلى الاسم التالي؟")) d.completeAndAdvance(); }}
              className="mt-3 min-h-12 w-full rounded-xl bg-primary px-4 text-primary-foreground">
              إتمام الاسم والانتقال إلى «{nextName.name}»
            </button>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2.5 text-center">
            <Stat icon={CalendarDays} label="بدأتَ هذا الاسم"
              value={d.hydrated && d.activeProgress.startedAt ? new Date(d.activeProgress.startedAt).toLocaleDateString("ar-EG", { day: "numeric", month: "long" }) : "لم تبدأ بعد"} />
            <Stat icon={Hourglass} label="مدّة الذكر به" value={pace.days ? `${formatNumber(pace.days)} يومًا` : "—"} />
            <Stat icon={TrendingUp} label="متوسّطك اليومي" value={pace.dailyAverage ? formatNumber(pace.dailyAverage) : "—"} />
            <Stat icon={Clock} label="المتوقّع لإتمامه" value={pace.daysLeft ? `${formatNumber(pace.daysLeft)} يومًا` : "—"} />
            <Stat icon={Check} label="سجّلتَ اليوم" value={formatNumber(todayOnName)} />
            <Stat icon={Flame} label="أيام متتابعة" value={formatNumber(d.state.streak)} />
          </div>

          <p className="mt-4 text-sm font-body text-foreground/85">
            {nextName ? <>الاسم التالي: <span className="font-display text-gold-soft">{nextName.name}</span></> : "هذا آخر الأسماء الثلاثة عشر"}
            {" · "}مجموع ما ذكرته: {formatNumber(d.stats.totalCount)}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button type="button" disabled={!d.state.manualHistory?.length}
              onClick={() => { if (window.confirm("هل تريد التراجع عن آخر تسجيل؟")) d.undoLastManualBatch(); }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-gold/30 px-4 text-sm disabled:opacity-40">
              <Undo2 className="h-4 w-4" /> التراجع عن آخر تسجيل
            </button>
          </div>
          <details className="mt-2 text-right">
            <summary className="cursor-pointer min-h-11 flex items-center text-sm text-gold-soft">آخر عمليات التسجيل</summary>
            <ul className="space-y-2 text-xs">
              {(d.state.manualHistory ?? []).slice(-10).reverse().map((entry, i) => (
                <li key={i}>{DHIKR_NAMES.find((n) => n.id === entry.nameId)?.name} — {formatNumber(entry.amount)} — {new Date(entry.at).toLocaleString("ar-EG")}</li>
              ))}
              {!d.state.manualHistory?.length && <li className="text-muted-foreground">لا توجد عمليات مسجّلة بعد.</li>}
            </ul>
          </details>
        </section>

        {/* ورد الوقت الحالي */}
        <section className="glass rounded-2xl p-4 sm:p-6 text-center">
          <div className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground font-body">
            <Clock className="w-3.5 h-3.5" />
            <span>{wirdTimeWindowLabel(wird.phase, prayerTimes)}{!prayerTimes ? " (توقيت تقريبي)" : " (وفق الأوقات المحفوظة)"}</span>
          </div>
          <h2 className="mt-1.5 font-display text-gold-soft text-lg sm:text-xl leading-[1.6]">
            ورد هذه الساعة: {wird.label}
          </h2>
          <p className="mt-2 font-display text-sm sm:text-base leading-9 text-foreground/90">
            {wird.phase === "asma" ? `الذكر باسم «${d.active.name}»` : wird.text}
          </p>
          <p className="mt-1 text-xs text-muted-foreground font-body">{wird.hint}</p>
        </section>

        {/* عدّاد اللمس: اختياري لمن يذكر على الهاتف */}
        <section className="glass dhikr-stage rounded-2xl p-4 sm:p-6 text-center">
          <details>
            <summary className="cursor-pointer min-h-11 flex items-center justify-center gap-2 font-display text-gold-soft text-base">
              <TasbihIcon className="h-4 w-4" /> عدّاد اللمس على الهاتف (اختياري)
            </summary>
            <p className="mt-2 text-xs text-muted-foreground font-body">
              {wird.phase === "asma" ? `يُضاف العدّ إلى اسم «${d.active.name}»` : `يُضاف العدّ إلى ورد ${wird.label} لهذا اليوم`}
            </p>
            <button type="button" onClick={changeSound} aria-pressed={soundOn}
              className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-gold/30 px-3 py-1.5 text-xs font-body text-gold-soft">
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              {soundOn ? "صوت اللمس: يعمل" : "صوت اللمس: مغلق"}
            </button>

            <div
              className="dhikr-dial mt-6"
              style={{
                "--dhikr-progress": `${wird.phase === "asma" ? Math.min(100, Math.max(0, pct * 100)) : 0}%`,
              } as CSSProperties}
            >
              <button
                type="button"
                onClick={() => bump(1)}
                className="dhikr-dial__button"
                aria-label="زيادة العدّ مرة واحدة"
              >
                <TasbihIcon className="h-6 w-6 opacity-80" />
                <span lang="en" dir="ltr" className="dhikr-dial__number font-display text-2xl sm:text-3xl">
                  {(wird.phase === "asma" ? d.activeProgress.count : dailyCount).toLocaleString("en-US")}
                </span>
                <span className="dhikr-dial__hint">اضغط للتسبيح</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {[10, 33, 100].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => bump(n)}
                  className="rounded-lg border border-gold/25 px-3 py-1.5 text-xs font-body text-foreground/85 hover:text-gold-soft hover:border-gold/60 transition-colors"
                >
                  +{formatNumber(n)}
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={d.running ? d.stopSession : d.startSession}
                className="inline-flex items-center gap-1.5 rounded-lg glass-gold px-4 py-2 text-sm font-body text-gold-soft"
              >
                {d.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {d.running ? "إيقاف الجلسة" : "بدء الجلسة"}
              </button>
              <span className="inline-flex items-center gap-1.5 text-sm font-body text-foreground/80 tabular-nums">
                <Timer className="w-4 h-4 text-gold-soft" />
                {formatDuration(d.sessionMs)}
              </span>
            </div>
          </details>
        </section>

        {/* الأسماء الثلاثة عشر */}
        <section className="glass rounded-2xl p-4 sm:p-6">
          <h3 className="font-display text-gold-soft text-base sm:text-lg">الأسماء الثلاثة عشر</h3>
          <p className="mt-1 text-[11px] text-muted-foreground font-body leading-6">
            {WIRD_ASMA.text}
          </p>
          <ul className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {DHIKR_NAMES.map((n, i) => {
              const p = d.state.names[n.id];
              const done = (p?.count ?? 0) >= NAME_TARGET;
              const isActive = i === d.state.activeIndex;
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => d.setActiveIndex(i)}
                    className={`w-full rounded-xl border p-2.5 text-right transition-colors ${
                      isActive ? "border-gold/60 bg-gold/10" : "border-gold/15 hover:border-gold/40"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span className="font-display text-sm text-gold-soft truncate">{n.name}</span>
                      {done && <Check className="w-3.5 h-3.5 text-gold shrink-0" />}
                    </span>
                    <span className="mt-1 block text-[10px] text-muted-foreground font-body truncate">
                      {n.meaning}
                    </span>
                    <span className="mt-1.5 block h-1 w-full rounded-full bg-foreground/10 overflow-hidden">
                      <span
                        className="block h-full rounded-full bg-gold/70"
                        style={{ width: `${Math.min(100, ((p?.count ?? 0) / NAME_TARGET) * 100)}%` }}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* جدول الأوراد */}
        <section className="glass rounded-2xl p-4 sm:p-6" aria-label="إعداد مواعيد الأوراد">
          <h3 className="font-display text-gold-soft text-base sm:text-lg">مواعيد الأوراد اليومية</h3>
          <p className="mt-1.5 text-xs font-body leading-7 text-muted-foreground">
            الأوقات الافتراضية تقريبية ولا تعتمد على موقعك. أدخل مواعيد الفجر والعصر والمغرب لمدينتك،
            وحدثها عند تغيّر المواقيت. جميع الأوقات محلية لجهازك وتعمل دون إنترنت.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {([
              ["fajr", "الفجر"], ["asr", "العصر"], ["maghrib", "المغرب"],
            ] as const).map(([key, name]) => (
              <label key={key} className="flex flex-col gap-2 text-xs text-foreground/90 font-body">
                <span>{name}</span>
                <input type="time" lang="en-GB" dir="ltr" step={60} value={timeDraft[key]} onChange={event => updateTimeDraft(key, event.target.value)}
                  className="w-full min-w-0 min-h-11 rounded-lg border border-gold/30 bg-background/70 px-3 py-2.5 text-base text-foreground tabular-nums"
                  aria-label={`موعد ${name} بنظام 24 ساعة`}/>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground" dir="ltr" aria-live="polite">
            {timeDraft.fajr} → {timeDraft.asr} → {timeDraft.maghrib} (24h)
          </p>
          {timeError && <p className="mt-3 text-sm text-destructive" role="alert">{timeError}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={applyPrayerTimes}
              className="rounded-lg glass-gold px-4 py-2 text-sm font-body text-gold-soft">حفظ المواقيت</button>
            <button type="button" onClick={resetPrayerTimes}
              className="rounded-lg border border-gold/25 px-4 py-2 text-sm font-body text-foreground/80">العودة للأوقات التقريبية</button>
          </div>
        </section>

        <section className="glass rounded-2xl p-4 sm:p-6">
          <h3 className="font-display text-gold-soft text-base sm:text-lg">جدول الأوراد اليومي</h3>
          <ul className="mt-3 space-y-3">
            {[WIRD_SALAWAT, WIRD_ISTIGHFAR, WIRD_ASMA].map((w) => (
              <li
                key={w.phase}
                className={`rounded-xl border p-3 ${
                  w.phase === wird.phase ? "border-gold/50 bg-gold/5" : "border-gold/15"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm text-gold-soft">{w.label}</span>
                  <span className="text-[10px] text-muted-foreground font-body shrink-0">
                    {w.window}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-body leading-7 text-foreground/85">{w.text}</p>
                <p className="mt-1 text-[10px] text-muted-foreground font-body">{w.hint}</p>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between gap-2 text-[11px] font-body text-muted-foreground">
            <span>
              اليوم: صلاة {formatNumber(d.state.daily.salawat)} — استغفار{" "}
              {formatNumber(d.state.daily.istighfar)}
            </span>
            <button
              type="button"
              onClick={() => {
                if (!window.confirm("هل تريد حذف جميع بيانات تقدم الذكر؟")) return;
                d.reset();
                lastMilestone.current = 0;
                toast("تمت إعادة الضبط");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-gold/25 px-2.5 py-1.5 hover:text-gold-soft transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              إعادة الضبط
            </button>
          </div>
        </section>

      </main>

      <SiteFooter />
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Flame;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-gold/15 p-2.5">
      <Icon className="mx-auto w-4 h-4 text-gold-soft" />
      <p className="mt-1 font-display text-sm text-foreground/90 tabular-nums">{value}</p>
      <p className="text-[10px] text-muted-foreground font-body">{label}</p>
    </div>
  );
}
