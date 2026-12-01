import {useEffect,useState} from "react";
import {RADIO_ADHAN} from "@/lib/radio-adhan";
import {nativeAdhan} from "@/lib/native-adhan";
const action="inline-flex min-h-11 items-center justify-center rounded-xl border border-gold/30 px-3 py-2 text-sm text-gold-soft";
export function RadioAdhanLibrary({selected,onSelect,disabled=false}:{selected:string;onSelect:(id:string)=>void;disabled?:boolean}){
 const [native,setNative]=useState(false),[ids,setIds]=useState<string[]>([]),[loaded,setLoaded]=useState(false),[authorized,setAuthorized]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{const bridge=nativeAdhan();if(!bridge)return;setNative(true);let mounted=true;void bridge.listRadioVoices().then(s=>{if(mounted){setIds(s.ids);setLoaded(true);}}).catch(()=>{if(mounted)setMessage("استيراد التسجيلات يتطلب إصدار Android الداعم لهذه الميزة.");});return()=>{mounted=false;};},[]);
 async function run(kind:"import"|"remove"|"play"|"stop",id:string){
  const bridge=nativeAdhan();if(!bridge)return;
  setBusy(true);setMessage("");
  try{
   if(kind==="import"){if(!authorized)return;await bridge.importRadioVoice({id,authorized});}
   else if(kind==="remove"){await bridge.removeRadioVoice({id});if(selected===id)onSelect("");}
   else if(kind==="play"){await bridge.play({voice:id});}
   else await bridge.stop();
   setIds((await bridge.listRadioVoices()).ids);setLoaded(true);
   if(kind==="import")setMessage("حُفظ الملف محليًا. استمع إليه للتحقق من القارئ واكتمال الأذان قبل اعتماده.");
   if(kind==="remove")setMessage("أزيل الملف المحلي.");
   if(kind==="import")setAuthorized(false);
  }catch{setMessage("تعذر تنفيذ العملية أو أُلغيت. أوقف التشغيل والجدولة قبل استبدال ملف مستخدم، واختر ملفًا صوتيًا صالحًا لا يتجاوز ٨ ميبيبايت (٢٠ ثانية إلى ١٠ دقائق).");}
  finally{setBusy(false);}
 }
 return <section className="md:col-span-2 rounded-2xl border border-gold/20 p-4 space-y-3">
  <h2 className="font-display text-lg text-gold-soft">أصوات الإذاعة المصرية</h2>
  <p className="text-xs text-muted-foreground">روابط التسجيلات الأصلية المنشورة في إذاعة القرآن الكريم. الاستماع من المصدر يحتاج إلى الإنترنت. لا تتضمن حزمة التطبيق هذه الملفات؛ يمكنك إضافة نسخ مأذون بها على Android دون رفعها إلى أي خادم.</p>
  {native&&<label className="flex gap-2 items-start min-h-11 text-sm"><input type="checkbox" checked={authorized} disabled={busy||disabled} onChange={e=>setAuthorized(e.target.checked)}/> أقرّ بأن لدي الحق في استخدام الملف الذي سأستورده، وسأتحقق من اسم القارئ ومحتوى التسجيل.</label>}
  {native&&loaded&&selected&&!ids.includes(selected)&&<p role="alert" className="text-sm">التسجيل المختار سابقًا غير موجود على الجهاز. استورده مجددًا أو <button className="underline" onClick={()=>onSelect("")}>ألغِ الاختيار</button>؛ لن يُستبدل صوته تلقائيًا عند الجدولة.</p>}
  <div className="grid gap-3 sm:grid-cols-2">
  {RADIO_ADHAN.map(v=><article key={v.id} className="rounded-xl border border-gold/20 p-3 space-y-2">
   <h3 className="font-display text-gold-soft">{v.title}</h3><p className="text-xs text-muted-foreground">{v.note}</p>
   <a className={action} href={v.source} target="_blank" rel="noopener noreferrer">الاستماع من الإذاعة</a>
   {native&&<><p className="text-xs">{ids.includes(v.id)?"ملف محلي مستورد (نسبة القارئ يتحقق منها المستخدم)":"لم يُستورد ملف محلي"}</p>
    <div className="flex flex-wrap gap-2">
    <button className={action} disabled={!authorized||busy||disabled} onClick={()=>void run("import",v.id)}>{ids.includes(v.id)?"استبدال الملف":"استيراد ملف مأذون به"}</button>
    {ids.includes(v.id)&&<><button className={action} disabled={busy||disabled} onClick={()=>void run("play",v.id)}>استماع محلي</button><button className={action} disabled={busy||disabled} onClick={()=>void run("remove",v.id)}>حذف الملف</button>
    <button className={action} aria-pressed={selected===v.id} disabled={busy||disabled} onClick={()=>onSelect(selected===v.id?"":v.id)}>{selected===v.id?"إلغاء اختيار الأذان الكامل":"اختيار للأذان الكامل"}</button></>}
    </div></>}
  </article>)}
  </div>
  {native&&<button className={action} disabled={busy} onClick={()=>void run("stop","")}>إيقاف المشغل الأصلي</button>}
  {message&&<p role="status" className="text-sm">{message}</p>}
 </section>;
}
