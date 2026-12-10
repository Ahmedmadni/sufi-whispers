import { useEffect, useState } from "react";
import { nativeReminders, QURAN_REMINDER_KEY, setQuranReminder } from "@/lib/wird-reminders";
export function QuranReminderSettings() {
  const [available,setAvailable]=useState(false);
  const [time,setTime]=useState("08:00");
  const [enabled,setEnabled]=useState(false);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    setAvailable(!!nativeReminders());
    try { const raw=localStorage.getItem(QURAN_REMINDER_KEY); if(raw){const v=JSON.parse(raw); if(typeof v.time==="string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v.time))setTime(v.time);setEnabled(v.enabled===true);} }catch{setNotice("تعذر قراءة إعداد التذكير.");}
  },[]);
  const save=async(next:boolean)=>{
    setBusy(true);setNotice("");
    try{await setQuranReminder(time,next);setEnabled(next);setNotice(next?"تمت جدولة التذكير اليومي.":"تم إيقاف التذكير.");}
    catch(e){setNotice(e instanceof Error?e.message:"تعذر ضبط التذكير.");}
    finally{setBusy(false);}
  };
  return <section className="glass rounded-2xl p-4 sm:p-6 space-y-3" aria-labelledby="quran-reminder-heading">
    <h2 id="quran-reminder-heading" className="font-display text-lg">تذكير الورد القرآني</h2>
    <label className="flex flex-col gap-2 text-sm">موعد التذكير اليومي
      <input type="time" dir="ltr" value={time} disabled={!available||busy} onChange={e=>setTime(e.target.value)} className="min-h-11 rounded-xl border border-border bg-background px-3"/>
    </label>
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={!available||busy||!time} onClick={()=>void save(true)} className="min-h-11 rounded-xl bg-primary px-4 text-primary-foreground disabled:opacity-40">{enabled?"حفظ الموعد":"تفعيل التذكير"}</button>
      {enabled&&<button type="button" disabled={!available||busy} onClick={()=>void save(false)} className="min-h-11 rounded-xl border border-border px-4 disabled:opacity-40">إيقاف التذكير</button>}
    </div>
    <p className="text-xs text-muted-foreground">{available?"يفتح الإشعار الصفحة الرئيسية. قد يتأخر بسبب توفير البطارية.":"الجدولة متاحة في تطبيق Android فقط؛ لا يضمن المتصفح التذكير عند الإغلاق."}</p>
    {notice&&<p role="status" className="text-sm">{notice}</p>}
  </section>;
}
