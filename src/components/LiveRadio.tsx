import {useEffect,useRef,useState} from "react";
import {AudioLines,ExternalLink,Play,Radio,SkipBack,SkipForward,Square,Volume2,VolumeX,RefreshCw} from "lucide-react";
import {LIVE_STATIONS,liveSource,stepStation} from "@/data/live-radio";
import {nativeAdhan} from "@/lib/native-adhan";
import {nativeFmRadio} from "@/lib/native-fm-radio";
import {createRadioWatchdog} from "@/lib/live-radio-watchdog";
import {createRadioSessionGate} from "@/lib/live-radio-session";
type Status="idle"|"connecting"|"playing"|"paused"|"error"|"unsupported";
const labels:Record<Status,string>={idle:"جاهز للاستماع",connecting:"جارٍ الاتصال بالبث…",playing:"البث قيد التشغيل",paused:"متوقف مؤقتًا",error:"تعذّر الاتصال بالبث",unsupported:"البث غير مدعوم في هذا المتصفح؛ افتح المصدر الرسمي"};
export function LiveRadio(){
 const audio=useRef<HTMLAudioElement|null>(null),attempt=useRef(0);
 const session=useRef(createRadioSessionGate<HTMLAudioElement>()).current;
 const watchdog=useRef<ReturnType<typeof createRadioWatchdog>|null>(null);
 if(!watchdog.current)watchdog.current=createRadioWatchdog((callback,delay)=>window.setTimeout(callback,delay),id=>window.clearTimeout(id));
 const connection=watchdog.current;
 const [index,setIndex]=useState(0),[status,setStatus]=useState<Status>("idle"),[relay,setRelay]=useState(false),[muted,setMuted]=useState(false),[volume,setVolume]=useState(1);
 const station=LIVE_STATIONS[index];
 const [mode,setMode]=useState<"online"|"fm">("online"),[fm,setFm]=useState<"checking"|"available"|"unavailable"|"unknown"|"web">("checking"),[fmMessage,setFmMessage]=useState(""),[opening,setOpening]=useState(false);
 function clearTimer(){connection.clear();}
 function armTimeout(){const id=attempt.current;connection.arm(()=>{if(id===attempt.current){disconnect();setStatus("error");}});}
 function disconnect(){attempt.current++;clearTimer();session.clear();const el=audio.current;audio.current=null;if(el){el.pause();el.removeAttribute("src");el.load();}}
 useEffect(()=>()=>{disconnect();},[]);
 useEffect(()=>{const bridge=nativeAdhan();if(!bridge)return;let mounted=true;let reading=false;const timer=window.setInterval(()=>{const el=audio.current;if(!el||reading)return;reading=true;void bridge.status().then(s=>{if(mounted&&session.isCurrent(el)&&(s.state==="playing"||s.state==="starting")&&!el.paused){disconnect();setStatus("paused");}}).catch(()=>{}).finally(()=>{reading=false;});},1000);return()=>{mounted=false;window.clearInterval(timer);};},[]);
 useEffect(()=>{
  let alive=true;
  async function refresh(){
   const bridge=nativeFmRadio();
   if(!bridge){if(alive)setFm("web");return;}
   try{const s=await bridge.status();if(alive)setFm(s.available?"available":"unavailable");}catch{if(alive)setFm("unknown");}
  }
  void refresh();window.addEventListener("focus",refresh);
  document.addEventListener("visibilitychange",refresh);
  return()=>{alive=false;window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);};
 },[]);
 function switchMode(next:"online"|"fm"){if(next===mode)return;disconnect();setStatus("idle");setFmMessage("");setMode(next);}
 async function openFm(){
  const bridge=nativeFmRadio();if(!bridge||fm!=="available"||opening)return;
  disconnect();setStatus("idle");setOpening(true);setFmMessage("");
  try{await bridge.open();setFmMessage("تم طلب فتح راديو الجهاز. اختر التردد من تطبيق الراديو، وقد تحتاج إلى سماعة سلكية.");}
  catch{setFmMessage("تعذر فتح راديو الجهاز. تحقق من تطبيق FM المثبت أو استخدم راديو الإنترنت.");}
  finally{setOpening(false);}
 }
 function start(next=index,forceRelay=false){
  disconnect();setIndex(next);
  // A fresh element per explicit connection isolates queued events from the old stream.
  const el=new Audio();el.preload="none";
  const source=liveSource(next,!!el.canPlayType("application/vnd.apple.mpegurl"),forceRelay);
  if(!source){setRelay(false);setStatus("unsupported");return;}
  const id=attempt.current;audio.current=el;session.replace(el);setRelay(source.relay);setStatus("connecting");
  el.addEventListener("playing",()=>{if(session.isCurrent(el)&&!el.paused){clearTimer();setStatus("playing");}});
  el.addEventListener("waiting",()=>{if(session.isCurrent(el)&&!el.paused){setStatus("connecting");armTimeout();}});
  el.addEventListener("error",()=>{if(session.isCurrent(el)&&el.error){disconnect();setStatus("error");}});
  el.addEventListener("ended",()=>{if(session.isCurrent(el)&&el.ended){disconnect();setStatus("error");}});
  el.src=source.url;el.volume=volume;el.muted=muted;
  armTimeout();
  void el.play().catch(()=>{if(id===attempt.current&&session.isCurrent(el)){disconnect();setStatus("error");}});
 }
 function select(next:number){if(next===index)return;const running=status==="playing"||status==="connecting";if(running)start(next);else{disconnect();setIndex(next);setRelay(false);setStatus("idle");}}
 function stop(){disconnect();setStatus("idle");}
 function pause(){disconnect();setStatus("paused");}
 return <section className="rihab-classic-radio rihab-live-radio" dir="rtl" aria-label="الإذاعة المباشرة">
  <header className="radio-console"><div className="radio-console__copy"><span className="radio-eyebrow"><Radio size={16} aria-hidden="true"/> الراديو الإسلامي</span><h2>إذاعة القرآن الكريم</h2><p>بث مباشر · إنترنت أو FM محلي</p><div className="radio-dial" aria-hidden="true"><span/><i/><i/><i/><i/><i/><i/><span/></div><p className="radio-console__note">بلا تنزيل أو حفظ التسجيلات على الجهاز</p></div><div className="radio-speaker" aria-hidden="true"><div className="radio-speaker__grille"><AudioLines size={39}/></div><div className="radio-speaker__knobs"><i/><i/></div></div></header>
  <div className="radio-live-stations" role="group" aria-label="نوع الراديو">
   <button type="button" aria-pressed={mode==="online"} onClick={()=>switchMode("online")}><Radio size={20}/><span>راديو الإنترنت</span></button>
   <button type="button" aria-pressed={mode==="fm"} onClick={()=>switchMode("fm")}><Radio size={20}/><span>راديو FM بدون إنترنت</span></button>
  </div>
  {mode==="fm"&&<div className="radio-live-player" aria-label="راديو FM المحلي">
   <h3>استقبال المحطات المحلية</h3>
   <p role="status">{fm==="checking"?"جارٍ البحث عن تطبيق FM المدمج…":fm==="available"?"يوجد تطبيق FM مدمج يمكن فتحه":fm==="unavailable"?"لم يُعثر على تطبيق FM مدمج مدعوم":fm==="web"?"ميزة FM تتطلب تطبيق Android على جهاز يدعم الاستقبال":"تعذر التحقق من دعم FM في هذه النسخة"}</p>
   <p>يعتمد الاستقبال الفعلي على شريحة FM وتغطية المحطة. قد تحتاج إلى توصيل سماعة سلكية كهوائي. يتم ضبط التردد والصوت والإيقاف في تطبيق الراديو الخاص بالجهاز، وليس من خلال رحاب الخليلية.</p>
   {fm==="available"&&<button type="button" className="radio-action radio-action--primary" disabled={opening} onClick={()=>void openFm()}><Radio size={18}/>{opening?"جارٍ الفتح…":"فتح راديو FM المدمج"}</button>}
   <button type="button" className="radio-action" onClick={()=>switchMode("online")}>العودة إلى راديو الإنترنت</button>
   {fmMessage&&<p role="status">{fmMessage}</p>}
  </div>}
  <div hidden={mode!=="online"}>
  <div className="radio-live-player">
   <span className="radio-eyebrow">{station.country} · إذاعة مباشرة</span><h3>{station.title}</h3><p role="status">{labels[status]}</p>
   {relay&&<p className="radio-live-note">مصدر بث وسيط (طرف ثالث)</p>}
   <div className="radio-live-controls">
    <button type="button" aria-label="المحطة السابقة" onClick={()=>select(stepStation(index,-1))}><SkipBack size={22}/></button>
    {status==="playing"||status==="connecting"?<button className="radio-live-main" type="button" aria-label="إيقاف مؤقت" onClick={pause}>Ⅱ</button>:<button className="radio-live-main" type="button" aria-label="تشغيل البث" onClick={()=>start()}><Play size={27}/></button>}
    <button type="button" aria-label="المحطة التالية" onClick={()=>select(stepStation(index,1))}><SkipForward size={22}/></button>
    <button type="button" aria-label="إيقاف البث" onClick={stop}><Square size={19}/></button>
   </div>
   <div className="radio-live-volume"><button type="button" aria-label={muted?"إلغاء كتم الصوت":"كتم الصوت"} aria-pressed={muted} onClick={()=>{if(audio.current)audio.current.muted=!muted;setMuted(!muted);}}>{muted?<VolumeX size={20}/>:<Volume2 size={20}/>}</button><input type="range" aria-label="مستوى الصوت" min={0} max={1} step={.05} value={volume} onChange={e=>{const v=Number(e.target.value);setVolume(v);if(audio.current)audio.current.volume=v;}}/></div>
   {status==="error"&&station.mp3&&!relay&&<button type="button" className="radio-action" onClick={()=>start(index,true)}><RefreshCw size={16}/> تجربة المصدر البديل</button>}
   <a className="radio-action" href={station.official} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/> فتح البث من المصدر الرسمي</a>
  </div>
  <div className="radio-live-stations" role="group" aria-label="المحطات">{LIVE_STATIONS.map((item,i)=><button key={item.id} type="button" aria-pressed={index===i} onClick={()=>select(i)}><Radio size={20}/><span>{item.title}</span></button>)}</div>
  <p className="radio-caption">يحتاج هذا الوضع إلى الإنترنت. التوقف يعيد الاتصال عند التشغيل إلى البث الحالي، لا إلى تسجيل سابق. قد يتغير عنوان البث؛ عند تعذر التشغيل استخدم الموقع الرسمي. لا يُستخدم الراديو لتنبيه الصلاة.</p>
  </div>
 </section>;
}
