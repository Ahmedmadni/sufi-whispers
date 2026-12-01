import {useEffect,useRef,useState} from "react";
import {Volume2} from "lucide-react";
import {ADHAN_VOICES,saveVoice,voiceAudioUrl} from "@/lib/adhan-voices";
export function AdhanVoicePicker({voice,onVoiceChange,disabled=false}:{voice:string;onVoiceChange:(id:string)=>void;disabled?:boolean}){
 const [ready,setReady]=useState(false),[playing,setPlaying]=useState(false),[message,setMessage]=useState("");
 const audio=useRef<HTMLAudioElement|null>(null);
 const bundled=import.meta.env.VITE_MOBILE==="true";
 useEffect(()=>()=>{audio.current?.pause();},[]);
 const info=ADHAN_VOICES.find(v=>v.id===voice)!;
 function select(id:string){audio.current?.pause();setReady(false);setPlaying(false);setMessage("");onVoiceChange(id);try{saveVoice(localStorage,id);}catch{setMessage("تعذر حفظ اختيار الصوت.");}}
 return <section className="md:col-span-2 rounded-2xl border border-gold/20 p-4 space-y-3">
 <h2 className="font-display text-lg text-gold-soft flex items-center gap-2"><Volume2 size={20}/> مكتبة أصوات الأذان</h2>
 <label className="block text-sm">اختيار التسجيل<select className="mt-1 min-h-12 w-full rounded-xl border border-gold/30 bg-background px-3" value={voice} disabled={disabled} onChange={e=>select(e.target.value)}>{ADHAN_VOICES.map(v=><option key={v.id} value={v.id}>{v.title}</option>)}</select></label>
 <button className="min-h-12 rounded-xl border border-gold/30 px-4 text-gold-soft" onClick={()=>{if(ready){audio.current?.pause();setReady(false);setPlaying(false);}else{setReady(true);setMessage("");}}}>{ready?"إغلاق المشغل":bundled?"فتح المشغل":"فتح المشغل (اتصال بالإنترنت)"}</button>
 {ready&&<audio key={voice} ref={audio} className="w-full" controls preload="none" src={voiceAudioUrl(voice,bundled)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>{setPlaying(false);setMessage("تعذر تشغيل التسجيل. تحقق من توفر الملف.");}}/>}
 {playing&&<p className="text-sm" role="status">يعمل التسجيل المختار</p>}
 {message&&<p className="text-sm" role="status">{message}</p>}
 <p className="text-xs text-muted-foreground">نشر التسجيل: <span dir="ltr">{info.author}</span> — <a className="underline" href={info.source} target="_blank" rel="noreferrer">المصدر</a> · <a className="underline" href={info.licenseUrl} target="_blank" rel="noreferrer">{info.license}</a>. التسجيل الأصلي دون تعديل؛ لا يُنسب إلى مؤذن معروف دون تحقق.</p>
 <p className="text-xs text-muted-foreground">يمكن استخدام هذا الاختيار لصوت الإشعار بعد تفعيل الخيار أعلاه وإعادة الجدولة. تسجيل الفجر الخاص والتشغيل الكامل في الخلفية قيد التطوير.</p>
 </section>;
}
