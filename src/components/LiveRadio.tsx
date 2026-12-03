import {useEffect,useRef,useState} from "react";
import {AudioLines,ExternalLink,Play,Radio,SkipBack,SkipForward,Square,Volume2,VolumeX,RefreshCw} from "lucide-react";
import {LIVE_STATIONS,liveSource,stepStation} from "@/data/live-radio";
import {nativeAdhan} from "@/lib/native-adhan";
type Status="idle"|"connecting"|"playing"|"paused"|"error"|"unsupported";
const labels:Record<Status,string>={idle:"جاهز للاستماع",connecting:"جارٍ الاتصال بالبث…",playing:"البث قيد التشغيل",paused:"متوقف مؤقتًا",error:"تعذّر الاتصال بالبث",unsupported:"البث غير مدعوم في هذا المتصفح؛ افتح المصدر الرسمي"};
export function LiveRadio(){
 const audio=useRef<HTMLAudioElement>(null),attempt=useRef(0),timeout=useRef<number|undefined>(undefined);
 const [index,setIndex]=useState(0),[status,setStatus]=useState<Status>("idle"),[relay,setRelay]=useState(false),[muted,setMuted]=useState(false),[volume,setVolume]=useState(1);
 const station=LIVE_STATIONS[index];
 function clearTimer(){window.clearTimeout(timeout.current);timeout.current=undefined;}
 function disconnect(){attempt.current++;clearTimer();const el=audio.current;if(el){el.pause();el.removeAttribute("src");el.load();}}
 useEffect(()=>{const el=audio.current;return()=>{attempt.current++;window.clearTimeout(timeout.current);if(el){el.pause();el.removeAttribute("src");el.load();}};},[]);
 useEffect(()=>{const bridge=nativeAdhan();if(!bridge)return;let mounted=true;const timer=window.setInterval(()=>{void bridge.status().then(s=>{if(mounted&&(s.state==="playing"||s.state==="starting")&&audio.current&&!audio.current.paused){disconnect();setStatus("paused");}}).catch(()=>{});},1000);return()=>{mounted=false;window.clearInterval(timer);};},[]);
 function start(next=index,forceRelay=false){
  const el=audio.current;if(!el)return;
  disconnect();setIndex(next);
  const source=liveSource(next,!!el.canPlayType("application/vnd.apple.mpegurl"),forceRelay);
  if(!source){setRelay(false);setStatus("unsupported");return;}
  const id=attempt.current;setRelay(source.relay);setStatus("connecting");
  el.src=source.url;el.volume=volume;el.muted=muted;
  timeout.current=window.setTimeout(()=>{if(id===attempt.current){disconnect();setStatus("error");}},20000);
  void el.play().catch(()=>{if(id===attempt.current){disconnect();setStatus("error");}});
 }
 function select(next:number){if(next===index)return;const running=status==="playing"||status==="connecting";if(running)start(next);else{disconnect();setIndex(next);setRelay(false);setStatus("idle");}}
 function stop(){disconnect();setStatus("idle");}
 function pause(){disconnect();setStatus("paused");}
 return <section className="rihab-classic-radio rihab-live-radio" dir="rtl" aria-label="الإذاعة المباشرة">
  <header className="radio-console"><div className="radio-console__copy"><span className="radio-eyebrow"><Radio size={16} aria-hidden="true"/> الراديو الإسلامي</span><h2>إذاعة القرآن الكريم</h2><p>استماع مباشر عبر الإنترنت</p><div className="radio-dial" aria-hidden="true"><span/><i/><i/><i/><i/><i/><i/><span/></div><p className="radio-console__note">بلا تنزيل أو حفظ التسجيلات على الجهاز</p></div><div className="radio-speaker" aria-hidden="true"><div className="radio-speaker__grille"><AudioLines size={39}/></div><div className="radio-speaker__knobs"><i/><i/></div></div></header>
  <div className="radio-live-player">
   <span className="radio-eyebrow">{station.country} · إذاعة مباشرة</span><h3>{station.title}</h3><p role="status">{labels[status]}</p>
   {relay&&<p className="radio-live-note">مصدر بث وسيط (طرف ثالث)</p>}
   <audio ref={audio} preload="none" onPlaying={()=>{if(audio.current?.getAttribute("src")&&!audio.current.paused){clearTimer();setStatus("playing");}}} onWaiting={()=>{if(audio.current?.getAttribute("src")&&!audio.current.paused)setStatus("connecting");}} onError={()=>{if(audio.current?.getAttribute("src")){disconnect();setStatus("error");}}} onEnded={()=>{disconnect();setStatus("error");}}/>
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
  <p className="radio-caption">يحتاج الراديو إلى الإنترنت. التوقف يعيد الاتصال عند التشغيل إلى البث الحالي، لا إلى تسجيل سابق. قد يتغير عنوان البث؛ عند تعذر التشغيل استخدم الموقع الرسمي. لا يُستخدم الراديو لتنبيه الصلاة.</p>
 </section>;
}
