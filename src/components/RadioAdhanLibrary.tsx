import {useEffect,useRef,useState} from "react";
import {AudioLines,Check,ExternalLink,FolderOpen,Headphones,Play,Radio,Square,Trash2} from "lucide-react";
import {RADIO_ADHAN,radioTitle} from "@/lib/radio-adhan";
import {nativeAdhan,playbackLabels,type PlaybackState} from "@/lib/native-adhan";

export function RadioAdhanLibrary({selected,onSelect,disabled=false}:{selected:string;onSelect:(id:string)=>void;disabled?:boolean}){
 const [native,setNative]=useState(false),[ids,setIds]=useState<string[]>([]),[loaded,setLoaded]=useState(false),[authorized,setAuthorized]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [playback,setPlayback]=useState<PlaybackState|null>(null);
 const lock=useRef(false);
 const active=playback==="playing"||playback==="starting";
 useEffect(()=>{
  const bridge=nativeAdhan();if(!bridge)return;
  setNative(true);let mounted=true,checking=false;
  const files=()=>{void bridge.listRadioVoices().then(s=>{if(mounted){setIds(s.ids.filter(id=>RADIO_ADHAN.some(v=>v.id===id)));setLoaded(true);}}).catch(()=>{if(mounted){setLoaded(false);setMessage("تعذر قراءة التسجيلات المحلية. تحقق من إصدار Android.");}});};
  const refresh=()=>{if(checking||document.visibilityState==="hidden")return;checking=true;void bridge.status().then(s=>{if(mounted)setPlayback(s.state);}).catch(()=>{if(mounted)setPlayback(null);}).finally(()=>{checking=false;});};
  const focus=()=>{files();refresh();};
  focus();const timer=window.setInterval(refresh,1000);
  window.addEventListener("focus",focus);document.addEventListener("visibilitychange",focus);
  return()=>{mounted=false;window.clearInterval(timer);window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",focus);};
 },[]);
 async function run(kind:"import"|"remove"|"play"|"stop",id:string){
  const bridge=nativeAdhan();if(!bridge||lock.current)return;
  if(kind!=="stop"&&(disabled||active||!loaded))return;
  if(kind==="import"&&!authorized)return;
  lock.current=true;setBusy(true);setMessage("");
  try{
   if(kind==="import"){await bridge.importRadioVoice({id,authorized});setAuthorized(false);setMessage("حُفظ الملف محليًا. استمع إليه للتحقق من القارئ واكتمال الأذان قبل اعتماده.");}
   else if(kind==="remove"){await bridge.removeRadioVoice({id});if(selected===id)onSelect("");setMessage("أزيل الملف المحلي.");}
   else if(kind==="play"){await bridge.play({voice:id});}
   else await bridge.stop();
   const [files,status]=await Promise.all([bridge.listRadioVoices(),bridge.status()]);
   setIds(files.ids.filter(id=>RADIO_ADHAN.some(v=>v.id===id)));setLoaded(true);setPlayback(status.state);
  }catch{setMessage(kind==="import"?"تعذر استيراد الملف أو أُلغيت العملية. اختر تسجيلًا مأذونًا به لا يتجاوز ٨ ميبيبايت، ومدته ٢٠ ثانية إلى ١٠ دقائق.":kind==="remove"?"تعذر حذف التسجيل. أوقف تشغيله وألغِ الجدولة التي تستخدمه أولًا.":"تعذر التحكم في المشغل. تحقق من إعدادات الصوت والإشعارات وعدم الإزعاج.");}
  finally{lock.current=false;setBusy(false);}
 }
 return <section className="rihab-classic-radio md:col-span-2" dir="rtl" aria-labelledby="radio-archive-title">
  <header className="radio-console">
   <div className="radio-console__copy">
    <span className="radio-eyebrow"><Radio size={15} aria-hidden="true"/> من تراث الإذاعة المصرية</span>
    <h2 id="radio-archive-title">أصوات من الزمن الجميل</h2>
    <p>أرشيف الأذان · إذاعة القرآن الكريم</p>
    <div className="radio-dial" aria-hidden="true"><span/><i/><i/><i/><i/><i/><i/><i/><span/></div>
    <p className="radio-console__note">تسجيلات أرشيفية، وليست بثًا مباشرًا.</p>
   </div>
   <div className="radio-speaker" aria-hidden="true"><div className="radio-speaker__grille"><AudioLines size={39}/></div><div className="radio-speaker__knobs"><i/><i/></div></div>
  </header>
  <div className="radio-console-status">
   <div className="radio-status-icon"><Headphones size={22} aria-hidden="true"/></div>
   <div className="radio-status-copy">
    <small>{native?"حالة مشغل الأذان على Android":"مكتبة الاستماع"}</small>
    <strong role="status">{native?(playback?playbackLabels[playback]:"الحالة غير متاحة"):"استمع إلى التسجيل الأصلي من المصدر"}</strong>
    {native&&selected&&<p>الاختيار للتفعيل القادم: {radioTitle(selected)??"غير معروف"}</p>}
   </div>
   {native&&<button type="button" className="radio-stop" disabled={busy||!active} onClick={()=>void run("stop","")}><Square size={15} aria-hidden="true"/> إيقاف</button>}
  </div>
  <div className="radio-section-heading"><h3>أصوات الإذاعة المصرية</h3><span>{RADIO_ADHAN.length.toLocaleString("ar")} تسجيلات</span></div>
  <p className="radio-caption">روابط التسجيلات المنشورة في الأرشيف الرسمي. الاستماع من المصدر يحتاج الإنترنت؛ الاستماع المحلي متاح بعد استيراد نسخة مأذون بها على Android.</p>
  {native&&loaded&&selected&&!ids.includes(selected)&&<p role="alert" className="radio-notice">التسجيل المختار سابقًا غير موجود. استورده مجددًا أو <button type="button" className="underline" disabled={busy||disabled} onClick={()=>onSelect("")}>ألغِ الاختيار</button>؛ لن يُستبدل تلقائيًا عند الجدولة.</p>}
  <div className="radio-recordings">
   {RADIO_ADHAN.map((v,index)=><article key={v.id} className="radio-recording" data-selected={selected===v.id}>
    <div className="radio-recording__heading"><div className="radio-recording__icon" aria-hidden="true"><Radio size={24}/></div><div><span className="radio-recording__number">التسجيل {String(index+1).padStart(2,"0")}</span><h4>{v.title}</h4></div></div>
    <p>{v.note}</p>
    <div className="radio-recording__state">{native&&loaded&&ids.includes(v.id)?"نسخة محلية · يتحقق المستخدم من نسبتها":native&&loaded?"من الأرشيف · لا توجد نسخة محلية":"رابط المصدر الرسمي"}</div>
    <a className="radio-action radio-action--primary" href={v.source} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden="true"/> الاستماع من الإذاعة</a>
    {native&&loaded&&ids.includes(v.id)&&<div className="radio-recording__buttons">
     <button type="button" className="radio-action" disabled={busy||disabled||active} onClick={()=>void run("play",v.id)}><Play size={16} aria-hidden="true"/> استماع محلي</button>
     <button type="button" className="radio-action" aria-pressed={selected===v.id} disabled={busy||disabled} onClick={()=>onSelect(selected===v.id?"":v.id)}><Check size={16} aria-hidden="true"/>{selected===v.id?"إلغاء الاختيار":"اختيار للأذان"}</button>
    </div>}
   </article>)}
  </div>
  {native&&<details className="radio-management"><summary><FolderOpen size={19} aria-hidden="true"/> إدارة التسجيلات المحلية</summary>
   <p>لا تحتوي حزمة التطبيق على تسجيلات الإذاعة الثلاثة. يمكنك استيراد ملفات مصرح لك باستخدامها وحفظها على الجهاز دون رفعها إلى أي خادم.</p>
   <label className="radio-authorization"><input type="checkbox" checked={authorized} disabled={busy||disabled||active||!loaded} onChange={e=>setAuthorized(e.target.checked)}/> أقرّ بأن لدي الحق في استخدام الملف، وسأتحقق من اسم القارئ ومحتوى التسجيل.</label>
   {RADIO_ADHAN.map(v=><div key={v.id} className="radio-manage-row"><span>{v.title}</span><div className="radio-recording__buttons"><button type="button" className="radio-action" disabled={!authorized||busy||disabled||active||!loaded} onClick={()=>void run("import",v.id)}>{ids.includes(v.id)?"استبدال الملف":"استيراد ملف"}</button>{ids.includes(v.id)&&<button type="button" className="radio-action" disabled={busy||disabled||active||!loaded} onClick={()=>void run("remove",v.id)}><Trash2 size={15} aria-hidden="true"/> حذف</button>}</div></div>)}
   <p>اختيار مؤذن جديد لا يغيّر الجدولة الحالية؛ أعد التفعيل من إعدادات الصلاة. الفجر يبقى تنبيه النظام.</p>
  </details>}
  {message&&<p role="status" className="radio-notice">{message}</p>}
 </section>;
}
