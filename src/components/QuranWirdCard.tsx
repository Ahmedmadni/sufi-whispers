import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { localDateKey } from "@/lib/local-calendar";
import { QURAN_WIRD_KEY, initialQuranWird, validateQuranWird, wirdRange, completeQuranWird, type QuranWird } from "@/lib/quran-wird";

export function QuranWirdCard() {
  const [state, setState] = useState<QuranWird>(initialQuranWird);
  const [day, setDay] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const refresh = () => {
      setDay(localDateKey());
      try { const raw = localStorage.getItem(QURAN_WIRD_KEY); setState(raw ? validateQuranWird(JSON.parse(raw)) : initialQuranWird()); }
      catch { setError("تعذر قراءة تقدم الورد المحفوظ."); }
    };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => { window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); window.clearInterval(timer); };
  }, []);
  const save = (next: QuranWird) => {
    try { localStorage.setItem(QURAN_WIRD_KEY, JSON.stringify(next)); setState(next); setError(""); }
    catch { setError("تعذر حفظ تقدم الورد على الجهاز."); }
  };
  const range = day ? wirdRange(state, day) : null;
  const khatmaLabel = state.completed === 604 ? "عرض الختمة المكتملة" : state.completed ? "تابع ختمتك الفردية" : "ابدأ ختمتك الفردية";
  return <section id="individual-khatma" tabIndex={-1} dir="rtl" className="scroll-mt-24 mx-auto w-full max-w-5xl px-3 sm:px-6 py-4">
    <div className="rihab-home-wird-card glass rounded-2xl p-4 sm:p-6 space-y-3">
      <h2 className="rihab-home-wird-heading flex items-center gap-2 font-display text-lg text-gold-soft"><BookOpen size={20}/> الورد القرآني اليومي</h2>
      <label className="flex flex-wrap items-center gap-2 text-sm">نظام القراءة
        <select disabled={!day} value={state.mode} onChange={e => save({...state, mode: e.target.value === "khatma" ? "khatma" : "daily"})} className="min-h-11 rounded-lg border border-border bg-background px-3">
          <option value="daily">صفحة اليوم</option><option value="khatma">متابعة الختمة</option>
        </select>
      </label>
      {state.mode === "daily" && <button type="button" disabled={!day}
        className="min-h-11 rounded-lg glass-gold px-4 disabled:opacity-50"
        onClick={() => save({ ...state, mode: "khatma" })}>{khatmaLabel}</button>}
      {state.mode === "khatma" && <>
        <label className="flex items-center gap-2 text-sm">عدد الصفحات يوميًا
          <select disabled={!day} value={state.pagesPerDay} onChange={e => save({...state,pagesPerDay:Number(e.target.value)})} className="min-h-11 rounded-lg border border-border bg-background px-3">
            {[...new Set([1,2,5,10,20,30,state.pagesPerDay])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <progress className="w-full" max={604} value={state.completed} aria-label="تقدم الختمة"/>
        <p className="text-sm">{state.completed.toLocaleString("ar-EG")} من ٦٠٤ صفحة</p>
        {state.completed === 604 && <button className="min-h-11 rounded-lg glass-gold px-4" onClick={()=>{if(window.confirm("بدء ختمة جديدة؟")) save({...state,completed:0,lastDay:"",khatmaDay:"",khatmaStart:undefined});}}>بدء ختمة جديدة</button>}
      </>}
      {range && !(state.mode === "khatma" && state.completed === 604) && <>
        <p className="font-display">ورد اليوم: {range.start === range.end ? "صفحة " + range.start : "الصفحات " + range.start + " – " + range.end}</p>
        <div className="flex flex-wrap gap-2">
          <Link to="/quran/printed" search={{page:range.start}} className="rihab-home-wird-cta min-h-11 inline-flex items-center rounded-lg glass-gold px-4">{state.mode === "khatma" && !range.done ? (state.completed ? "تابع القراءة" : "ابدأ القراءة") : "فتح المصحف"}</Link>
          <button disabled={range.done} onClick={()=>{if(window.confirm("هل أتممت قراءة الورد المحدد؟")) save(completeQuranWird(state,day));}} className="min-h-11 rounded-lg bg-primary text-primary-foreground px-4 disabled:opacity-50">{range.done?"تم ورد اليوم":"تأكيد إتمام الورد"}</button>
        </div>
      </>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">يُحفظ التقدم على جهازك. لا تُحتسب القراءة بمجرد فتح المصحف.</p>
    </div>
  </section>;
}
