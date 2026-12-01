import {useEffect,useRef,useState} from "react";
import {nativeAdhan,playbackLabels,type PlaybackState} from "@/lib/native-adhan";
import {Volume2} from "lucide-react";
import {ADHAN_VOICES,saveVoice,voiceAudioUrl} from "@/lib/adhan-voices";
export function AdhanVoicePicker({voice,onVoiceChange,disabled=false}:{voice:string;onVoiceChange:(id:string)=>void;disabled?:boolean}){
 const [ready,setReady]=useState(false),[playing,setPlaying]=useState(false),[message,setMessage]=useState("");
 const [nativeAvailable,setNativeAvailable]=useState(false),[nativeState,setNativeState]=useState<PlaybackState>("idle"),[nativeBusy,setNativeBusy]=useState(false);
 const audio=useRef<HTMLAudioElement|null>(null);
 const bundled=import.meta.env.VITE_MOBILE==="true";
 useEffect(()=>()=>{audio.current?.pause();},[]);
 useEffect(()=>{
  const native=nativeAdhan();if(!native)return;
  setNativeAvailable(true);
  let mounted=true;
  const refresh=()=>{void native.status().then(s=>{if(mounted)setNativeState(s.state);}).catch(()=>{if(mounted)setNativeState("error");});};
  refresh();const timer=window.setInterval(refresh,750);
  return()=>{mounted=false;window.clearInterval(timer);};
 },[]);
 async function fullPlayback(stop=false){
  const native=nativeAdhan();if(!native)return;
  setNativeBusy(true);setMessage("");
  try{if(stop){await native.stop();setNativeState("idle");}else{audio.current?.pause();setReady(false);await native.play({voice});setNativeState("starting");}}
  catch{setMessage("تعذر تشغيل خدمة الصوت؛ تحقق من السماح بالإشعارات وإيقاف وضع عدم الإزعاج.");}
  finally{setNativeBusy(false);}
 }
 const info=ADHAN_VOICES.find(v=>v.id===voice)!;
 function select(id:string){audio.current?.pause();setReady(false);setPlaying(false);setMessage("");onVoiceChange(id);try{saveVoice(localStorage,id);}catch{setMessage("تعذر حفظ اختيار الصوت.");}}
 return <section className="md:col-span-2 rounded-2xl border border-gold/20 p-4 space-y-3">
 <h2 className="font-display text-lg text-gold-soft flex items-center gap-2"><Volume2 size={20}/> مكتبة أصوات الأذان</h2>
 <label className="block text-sm">اختيار التسجيل<select className="mt-1 min-h-12 w-full rounded-xl border border-gold/30 bg-background px-3" value={voice} disabled={disabled||nativeBusy||nativeState==="playing"||nativeState==="starting"} onChange={e=>select(e.target.value)}>{ADHAN_VOICES.map(v=><option key={v.id} value={v.id}>{v.title}</option>)}</select></label>
 <button disabled={nativeState==="playing"||nativeState==="starting"} className="min-h-12 rounded-xl border border-gold/30 px-4 text-gold-soft" onClick={()=>{if(ready){audio.current?.pause();setReady(false);setPlaying(false);}else{setReady(true);setMessage("");}}}>{ready?"إغلاق المشغل":bundled?"فتح المشغل":"فتح المشغل (اتصال بالإنترنت)"}</button>
 {ready&&<audio key={voice} ref={audio} className="w-full" controls preload="none" src={voiceAudioUrl(voice,bundled)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>{setPlaying(false);setMessage("تعذر تشغيل التسجيل. تحقق من توفر الملف.");}}/>}
 {nativeAvailable&&<div className="space-y-2 rounded-xl border border-gold/20 p-3">
 <h3 className="font-display text-gold-soft">مشغل Android الكامل</h3>
 <p className="text-xs text-muted-foreground">ابدأ يدويًا ثم اقفل الشاشة لاختبار استمرار التسجيل. يمكنك إيقافه من الإشعار أو من هذه الصفحة. لا يبدأ تلقائيًا عند موعد الصلاة في هذه المرحلة.</p>
 <div className="flex flex-wrap gap-2"><button className="min-h-12 rounded-xl border border-gold/30 px-4" disabled={nativeBusy||disabled||nativeState==="playing"||nativeState==="starting"} onClick={()=>void fullPlayback()}>تشغيل التسجيل الكامل</button><button className="min-h-12 rounded-xl border border-gold/30 px-4" disabled={nativeBusy} onClick={()=>void fullPlayback(true)}>إيقاف</button></div>
 <p role="status" className="text-sm">{playbackLabels[nativeState]}</p>
 </div>}
 {playing&&<p className="text-sm" role="status">يعمل التسجيل المختار</p>}
 {message&&<p className="text-sm" role="status">{message}</p>}
 <p className="text-xs text-muted-foreground">نشر التسجيل: <span dir="ltr">{info.author}</span> — <a className="underline" href={info.source} target="_blank" rel="noreferrer">المصدر</a> · <a className="underline" href={info.licenseUrl} target="_blank" rel="noreferrer">{info.license}</a>. التسجيل الأصلي دون تعديل؛ لا يُنسب إلى مؤذن معروف دون تحقق.</p>
 <p className="text-xs text-muted-foreground">يمكن استخدام هذا الاختيار لصوت الإشعار بعد تفعيل الخيار أعلاه وإعادة الجدولة. تسجيل الفجر الخاص وبدء التشغيل الكامل تلقائيًا عند الموعد قيد التطوير.</p>
 </section>;
}
