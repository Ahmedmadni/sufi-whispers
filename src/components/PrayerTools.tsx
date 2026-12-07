import {RadioAdhanLibrary} from "@/components/RadioAdhanLibrary";
import {radioTitle,readRadioChoice,saveRadioChoice,describeVoiceSchedule} from "@/lib/radio-adhan";
import {nativeAdhan} from "@/lib/native-adhan";
import {exactAdhan,exactAdhanPlan,type ExactRenewalConfig,parseExactRenewal} from "@/lib/exact-adhan";
import {nextNativeHomePrayer} from "@/lib/home-prayer";
import {useEffect,useRef,useState} from "react";
import {createExactStatusGate} from "@/lib/exact-status-gate";
import {ADHAN_VOICES,readVoice} from "@/lib/adhan-voices";
import {readRenewal,writeRenewal,RENEWAL_KEY,serializePrayer} from "@/lib/prayer-renewal";
import {SYSTEM_SOUND} from "@/lib/adhan-channels";
import {AdhanVoicePicker} from "@/components/AdhanVoicePicker";
import {Bell,Clock} from "lucide-react";
import {calculatePrayerTimes,civilDate,PRAYERS,PRAYER_LABELS,prayerClock,type Prayer,type Method,type PrayerOptions} from "@/lib/prayer-times";
import {cancelPrayerNotices,pendingPrayerCount,prayerNative,prayerNoticePlan,replacePrayerNotices,scheduleAdhanTest,cancelAdhanTest} from "@/lib/prayer-notifications";
import type {Coordinates} from "@/lib/visit-tools";
const control="rihab-editorial-field min-h-12 w-full rounded-xl border border-gold/30 bg-background px-3 py-2 text-foreground";
const action="rihab-editorial-action inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gold/40 px-4 py-2 text-gold-soft hover:bg-gold/10";
const cities=[
 {name:"القاهرة",latitude:30.0444,longitude:31.2357,zone:"Africa/Cairo",method:"egypt"},
 {name:"بني سويف",latitude:29.0661,longitude:31.0994,zone:"Africa/Cairo",method:"egypt"},
 {name:"الإسكندرية",latitude:31.2001,longitude:29.9187,zone:"Africa/Cairo",method:"egypt"},
 {name:"الرياض",latitude:24.7136,longitude:46.6753,zone:"Asia/Riyadh",method:"umm-al-qura"},
 {name:"مكة المكرمة",latitude:21.3891,longitude:39.8579,zone:"Asia/Riyadh",method:"umm-al-qura"},
 {name:"المدينة المنورة",latitude:24.4672,longitude:39.6111,zone:"Asia/Riyadh",method:"umm-al-qura"},
 {name:"جدة",latitude:21.4858,longitude:39.1925,zone:"Asia/Riyadh",method:"umm-al-qura"},
 {name:"الدمام",latitude:26.4207,longitude:50.0888,zone:"Asia/Riyadh",method:"umm-al-qura"},
 {name:"طنطا",latitude:30.7865,longitude:31.0004,zone:"Africa/Cairo",method:"egypt"},
] as const;
export function PrayerTools({point,choosePoint}:{point:Coordinates|null;choosePoint:(p:Coordinates,name:string)=>void}){
 const [method,setMethod]=useState<Method>("egypt"),[shadow,setShadow]=useState<1|2>(1),[ramadan,setRamadan]=useState(false);
 const [zone,setZone]=useState("device"),[now,setNow]=useState<Date|null>(null),[deviceZone,setDeviceZone]=useState("UTC");
 const [enabled,setEnabled]=useState<Prayer[]>([...PRAYERS]),[count,setCount]=useState(0),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[nativeAvailable,setNativeAvailable]=useState(false);
 const [voice,setVoice]=useState(ADHAN_VOICES[0].id),[useRecording,setUseRecording]=useState(false);
 const [autoRenew,setAutoRenew]=useState(false),[savedLabel,setSavedLabel]=useState("");
 const [exactCount,setExactCount]=useState(0),[exactAllowed,setExactAllowed]=useState(false),[continuousExact,setContinuousExact]=useState(true),[exactRenewing,setExactRenewing]=useState(false),[needsLocationRefresh,setNeedsLocationRefresh]=useState(false);
 const [radioVoice,setRadioVoice]=useState("");
 const [savedExact,setSavedExact]=useState<ExactRenewalConfig|null>(null),[statusKnown,setStatusKnown]=useState(false);
 const [nextExactAlarm,setNextExactAlarm]=useState<ReturnType<typeof nextNativeHomePrayer>>(null);
 const gate=useRef(createExactStatusGate()).current;
 const [statusError,setStatusError]=useState(false);
 const [configuredVoices,setConfiguredVoices]=useState<string[]|null>(null),[missingVoices,setMissingVoices]=useState<string[]>([]);
 const voiceSchedule=describeVoiceSchedule(configuredVoices??[],radioVoice||voice,missingVoices);
 const selectedSound=useRecording?voice:SYSTEM_SOUND;
 const fullVoice=radioVoice||voice;
 function chooseRadioVoice(id:string){
   setRadioVoice(id);
   try{saveRadioChoice(localStorage,id);}catch{setMessage("تعذر حفظ اختيار التسجيل الإذاعي على الجهاز.");}
 }
 async function refreshExact(){
   const ticket=gate.beginRead();if(ticket===null)return;
   try{
    const exact=exactAdhan();if(!exact)throw new Error("Native status unavailable");
    const s=await exact.alarmStatus();if(!gate.accepts(ticket))return;
    setExactCount(s.count);setExactAllowed(s.allowed);setExactRenewing(!!s.continuous);setNeedsLocationRefresh(!!s.needsLocationRefresh);setConfiguredVoices(Array.isArray(s.configuredVoices)?s.configuredVoices:null);setMissingVoices(Array.isArray(s.missingVoices)?s.missingVoices:[]);setSavedExact(parseExactRenewal(s.config));setNextExactAlarm(nextNativeHomePrayer(s,new Date()));setStatusError(false);setStatusKnown(true);
   }catch{if(gate.accepts(ticket)){setStatusKnown(false);setStatusError(true);setNextExactAlarm(null);}}
 }
 function startExactMutation(){
   if(!gate.beginMutation())return false;
   setStatusKnown(false);setStatusError(false);setNextExactAlarm(null);return true;
 }
 function finishExactMutation(){gate.finishMutation();void refreshExact();}
 useEffect(()=>{
   gate.mount();
   setVoice(readVoice(localStorage));
   setRadioVoice(readRadioChoice(localStorage));
   setDeviceZone(Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC");
   setNow(new Date());
   const saved=readRenewal(localStorage);
   if(saved){setAutoRenew(true);setMethod(saved.options.method);setShadow(saved.options.shadow);setRamadan(saved.options.ramadan);setZone(saved.options.zone);setEnabled(saved.enabled);setUseRecording(saved.voice!==SYSTEM_SOUND);if(saved.voice!==SYSTEM_SOUND)setVoice(saved.voice);setSavedLabel(saved.paused?"الجدولة معلّقة لتغيّر توقيت الجهاز. أعد تحديد موقعك والجدولة.":"توجد إعدادات تجديد محفوظة. استعد الموقع المحفوظ أو حدد موقعك الحالي.");}

   refreshExact();
   const refreshClock=()=>{setDeviceZone(Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC");setNow(new Date());};
   const onFocus=()=>{refreshClock();refreshExact();};
   window.addEventListener("focus",onFocus);
   const timer=window.setInterval(()=>{refreshClock();refreshExact();},30000);
   const native=prayerNative();setNativeAvailable(!!native);
   if(native)void pendingPrayerCount(native).then(setCount).catch(()=>setMessage("تعذر قراءة حالة التنبيهات."));
   const onRenewal=(event:Event)=>{
    const result=(event as CustomEvent<string>).detail;
    if(native)void pendingPrayerCount(native).then(setCount).catch(()=>{});
    if(result==="travel")setSavedLabel("الجدولة معلّقة لتغيّر توقيت الجهاز. أعد تحديد موقعك والجدولة.");
    if(result==="renewed")setSavedLabel("جُددت التنبيهات تلقائيًا من الموقع المحفوظ.");
    if(result==="permission"||result==="error")setSavedLabel("تعذر التجديد؛ تحقق من الإذن أو أعد الجدولة.");
   };
   window.addEventListener("rihab:prayer-renewal",onRenewal);
   return()=>{gate.dispose();window.clearInterval(timer);window.removeEventListener("rihab:prayer-renewal",onRenewal);window.removeEventListener("focus",onFocus);};
 },[]);
 const options:PrayerOptions={method,shadow,ramadan,zone:zone==="device"?deviceZone:zone};
 const day=now?civilDate(now,options.zone):"";
 let times:ReturnType<typeof calculatePrayerTimes>|null=null;
 try{if(point&&day)times=calculatePrayerTimes(day,point,options);}catch{/* Invalid location/time zone is shown explicitly below. */}
 const next=times&&now?PRAYERS.find(p=>times?.[p]&&times[p]!.getTime()>now.getTime()):undefined;
 const active=statusKnown&&exactRenewing&&exactAllowed&&!needsLocationRefresh&&exactCount>0&&!missingVoices.length;
 function restoreExactSettings(){
   if(!statusKnown||!savedExact||needsLocationRefresh)return;
   choosePoint({latitude:savedExact.latitude,longitude:savedExact.longitude},"موقع الأذان المحفوظ");
   setMethod(savedExact.method);setShadow(savedExact.shadow);setZone(savedExact.zone);setEnabled([...savedExact.enabled]);
   if(ADHAN_VOICES.some(v=>v.id===savedExact.voice)){setVoice(savedExact.voice);chooseRadioVoice("");}
   else chooseRadioVoice(savedExact.voice);
   setMessage("استُعيدت إعدادات الأذان المحفوظة. لم تتغير الجدولة.");
 }

 async function schedule(){
   const native=prayerNative();if(!native||!point||!startExactMutation())return;
   setBusy(true);setMessage("");
   try{
    await serializePrayer(async()=>{
      // Do not resurrect old settings if an explicit replacement fails.
      await exactAdhan()?.cancelAlarms();setExactCount(0);setExactRenewing(false);setContinuousExact(true);setNeedsLocationRefresh(false);setSavedExact(null);setNextExactAlarm(null);setConfiguredVoices([]);setMissingVoices([]);
      localStorage.removeItem(RENEWAL_KEY);
      const scheduledAt=new Date();
      await replacePrayerNotices(native,prayerNoticePlan(point,options,enabled,scheduledAt,selectedSound),selectedSound);
      if(autoRenew)writeRenewal(localStorage,{point,options,enabled,voice:selectedSound,deviceZone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",lastDay:civilDate(scheduledAt,options.zone),paused:false});
    });
    setSavedLabel(autoRenew?"تم حفظ إعدادات التجديد على الجهاز.":"التجديد التلقائي غير مفعّل.");
    setMessage("تمت جدولة التنبيهات بالصوت المختار للأيام السبعة بدءًا من اليوم. قد يؤخر Android التنبيه بسبب البطارية.");
   }
   catch(e){setMessage(e instanceof Error?e.message:"تعذرت الجدولة.");}
   finally{try{setCount(await pendingPrayerCount(native));}catch{setMessage("تعذر تأكيد حالة التنبيهات.");}finishExactMutation();setBusy(false);}
 }
 async function cancel(){
   const native=prayerNative();if(!native||!startExactMutation())return;
   setBusy(true);try{await serializePrayer(async()=>{localStorage.removeItem(RENEWAL_KEY);await exactAdhan()?.cancelAlarms();setExactCount(0);setExactRenewing(false);setContinuousExact(true);setNeedsLocationRefresh(false);setSavedExact(null);setNextExactAlarm(null);setConfiguredVoices([]);setMissingVoices([]);await cancelPrayerNotices(native);});setAutoRenew(false);setSavedLabel("");setCount(await pendingPrayerCount(native));setMessage("أُلغيت تنبيهات الصلاة والتجديد التلقائي فقط.");}
   catch{setMessage("تعذر إلغاء التنبيهات.");}finally{finishExactMutation();setBusy(false);}
 }
 async function scheduleFull(){
   const exact=exactAdhan(),native=prayerNative();if(!exact||!native||!point||!startExactMutation())return;
   setBusy(true);setMessage("");setNextExactAlarm(null);
   try{
    if(!(await exact.alarmStatus()).allowed){await exact.openAlarmSettings();setMessage("اسمح بالمنبّهات الدقيقة من إعدادات Android، ثم ارجع واضغط تفعيل مرة أخرى.");return;}
    if(radioVoice&&!(await nativeAdhan()?.listRadioVoices())?.ids.includes(radioVoice))throw new Error("الملف الإذاعي المحلي غير متاح. استورده أولًا.");
    const events=exactAdhanPlan(point,options,enabled,fullVoice);
    if(!continuousExact&&!events.length)throw new Error("اختر صلاة غير الفجر ولها موعد مستقبلي.");
    let permission=await native.checkPermissions();if(permission.display!=="granted")permission=await native.requestPermissions();
    if(permission.display!=="granted")throw new Error("اسمح بالإشعارات أولًا.");
    await serializePrayer(async()=>{
      localStorage.removeItem(RENEWAL_KEY);
      // Do not allow two audible schedules for the same prayers.
      await cancelPrayerNotices(native);
      await exact.cancelAlarms();
      try{
        const result=continuousExact?await exact.enableRenewal({config:{latitude:point.latitude,longitude:point.longitude,method:options.method,shadow:options.shadow,zone:options.zone,enabled,voice:fullVoice}}):await exact.scheduleAlarms({events});
        if(continuousExact?result.count<=0:result.count!==events.length)throw new Error("تعذر تأكيد المنبّهات الدقيقة.");
        setExactRenewing(continuousExact);setNeedsLocationRefresh(false);setSavedExact(continuousExact?{latitude:point.latitude,longitude:point.longitude,method:options.method,shadow:options.shadow,zone:options.zone,enabled:[...enabled],voice:fullVoice}:null);
        if(!continuousExact&&enabled.includes("fajr")){
          const fajr=prayerNoticePlan(point,options,["fajr"],new Date(),SYSTEM_SOUND);
          if(fajr.length)await replacePrayerNotices(native,fajr,SYSTEM_SOUND);
        }
        setExactCount(result.count);setConfiguredVoices([fullVoice]);setMissingVoices([]);
      }catch(e){await exact.cancelAlarms();await cancelPrayerNotices(native);setExactCount(0);setConfiguredVoices([]);setMissingVoices([]);setExactRenewing(false);setSavedExact(null);setNextExactAlarm(null);throw e;}
    });
    setAutoRenew(false);setSavedLabel("");setMessage(continuousExact?"فُعّل التجديد المستمر على Android. حدّث موقعك عند السفر؛ الفجر تنبيه عادي.":"جُدول الأذان الكامل لمدة سبعة أيام؛ الفجر تنبيه عادي. عند انتهاء المدة أو السفر أعد الجدولة.");
   }catch(e){setMessage(e instanceof Error?e.message:"تعذر جدولة الأذان الكامل.");}
   finally{try{setCount(await pendingPrayerCount(native));}catch{}finishExactMutation();setBusy(false);}
 }
 async function testSound(stop=false){
   const native=prayerNative();if(!native)return;
   setBusy(true);setMessage("");
   try{if(stop){await cancelAdhanTest(native);setMessage("أُلغي إشعار الاختبار.");}else{await scheduleAdhanTest(native,selectedSound);setMessage("تمت جدولة اختبار مستقل بعد ٣٠ ثانية تقريبًا. يمكنك قفل الشاشة. قد يتأخر التنبيه.");}}
   catch(e){setMessage(e instanceof Error?e.message:"تعذر اختبار الصوت.");}finally{setBusy(false);}
 }
 return <section className="rihab-prayer-tools grid gap-4 md:grid-cols-2">
  <div className="space-y-3 rounded-2xl border border-gold/20 bg-card p-4">
   <h2 className="font-display text-lg text-gold-soft">إعدادات المواقيت</h2>
   <label className="block text-sm">مدينة تقريبية<select className={control} defaultValue="" onChange={e=>{const c=cities.find(x=>x.name===e.target.value);if(c){choosePoint(c,"مركز "+c.name+" (تقريبي)");setZone(c.zone);setMethod(c.method);}}}><option value="">اختر مدينة أو استخدم الموقع أعلاه</option>{cities.map(c=><option key={c.name}>{c.name}</option>)}</select></label>
   <label className="block text-sm">طريقة الحساب<select className={control} value={method} onChange={e=>setMethod(e.target.value as Method)}><option value="egypt">الهيئة المصرية العامة للمساحة (تقريبي)</option><option value="umm-al-qura">أم القرى (تقريبي)</option><option value="mwl">رابطة العالم الإسلامي (تقريبي)</option></select></label>
   <details className="rounded-xl border border-gold/20 p-3 space-y-3"><summary className="min-h-11 cursor-pointer font-semibold">إعدادات الحساب المتقدمة</summary><label className="block text-sm">المنطقة الزمنية<select className={control} value={zone} onChange={e=>setZone(e.target.value)}><option value="device">توقيت الجهاز ({deviceZone})</option><option value="Africa/Cairo">مصر</option><option value="Asia/Riyadh">السعودية</option>{!["device","Africa/Cairo","Asia/Riyadh"].includes(zone)&&<option value={zone}>{zone}</option>}</select></label>
   <label className="block text-sm">حساب العصر<select className={control} value={shadow} onChange={e=>setShadow(e.target.value==="2"?2:1)}><option value="1">الجمهور (ظل المثل)</option><option value="2">الحنفي (ظل المثلين)</option></select></label>
   {method==="umm-al-qura"&&<label className="flex gap-2 items-center min-h-11"><input type="checkbox" checked={ramadan} onChange={e=>setRamadan(e.target.checked)}/> رمضان: العشاء بعد المغرب بـ١٢٠ دقيقة (تحديد يدوي)</label>}</details>
   <p className="text-xs text-muted-foreground">هذه مواقيت فلكية تقديرية وليست جدولًا رسميًا. تحقق من تقويم المسجد المحلي؛ لا نقدّر مواقيت الشفق غير المتاحة في المناطق القطبية.</p>
  </div>
  <div className="space-y-3 rounded-2xl border border-gold/20 p-4">
   <h2 className="font-display text-lg text-gold-soft flex gap-2 items-center"><Clock size={20}/> مواقيت اليوم <span className="text-sm" dir="ltr">{day}</span></h2>
   {!times?<p role="status">{point?"تعذر الحساب لهذا الموقع والتوقيت.":"حدد موقعك أو اختر مدينة."}</p>:<div className="divide-y divide-gold/15">{(["fajr","sunrise","dhuhr","asr","maghrib","isha"] as const).map(p=><div key={p} className={"flex justify-between items-center py-3 "+(next===p?"text-gold-soft font-semibold":"")}><span>{PRAYER_LABELS[p]} {next===p&&"· التالية"}</span><span dir="ltr">{prayerClock(times[p],options.zone)}</span></div>)}</div>}
  </div>
  <div className="md:col-span-2 rounded-2xl border border-gold/20 p-4 space-y-3">
   <h2 className="font-display text-lg text-gold-soft flex gap-2 items-center"><Bell size={20}/> الأذان التلقائي</h2>
   <div className="flex flex-wrap gap-3">{PRAYERS.map(p=><label key={p} className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={enabled.includes(p)} onChange={e=>setEnabled(old=>e.target.checked?[...old,p]:old.filter(x=>x!==p))}/>{PRAYER_LABELS[p]}</label>)}</div>
   <p className="text-sm text-muted-foreground">اختر الموقع والصلوات والصوت ثم فعّل الأذان. بعد التفعيل تُحفظ المواعيد محليًا ولا تحتاج إلى الإنترنت أو فتح التطبيق يوميًا. يلزم إذن المنبّهات الدقيقة والإشعارات؛ وقد تؤخر قيود البطارية التنبيه. الإيقاف القسري يوقف المنبّهات؛ عند فتح التطبيق يحاول Android استعادة المواعيد المستقبلية المحفوظة. تحقق من الحالة بعد العودة. الفجر تنبيه نظام عادي، وليس أذانًا كاملًا.</p>
   {nativeAvailable?<><div className="space-y-2 rounded-xl border border-gold/25 p-3">
   <div className="rounded-xl border border-[#D4AA62]/50 bg-[#F5F7F4] p-3 text-[#0E2B24] space-y-2">
    <h3 className="font-display font-bold">حالة الأذان التلقائي</h3>
    <p role="status" className="font-semibold">{!statusKnown?(statusError?"تعذر التحقق من حالة Android":"جارٍ التحقق من Android…"):active?"مفعّل · التجديد المستمر":needsLocationRefresh?"معلّق · حدّث موقعك":!exactAllowed?"يحتاج إذن المنبّهات الدقيقة":exactCount>0?"جدول مؤقت محفوظ":"غير مفعّل"}</p>
    <p className="text-sm">المواعيد المستقبلية المحفوظة: {statusKnown?exactCount:"—"}</p>
    {statusKnown&&nextExactAlarm&&<p className="text-sm font-semibold">الموعد التالي المحفوظ: {PRAYER_LABELS[nextExactAlarm.prayer]} · {prayerClock(nextExactAlarm.at,nextExactAlarm.zone)} · {nextExactAlarm.system?"تنبيه النظام":"تشغيل الأذان الكامل"}</p>}
    {statusKnown&&savedExact&&!needsLocationRefresh&&<button type="button" className="min-h-11 rounded-lg border border-[#1F4D41] px-3 text-[#0E2B24]" disabled={busy} onClick={restoreExactSettings}>استعادة إعدادات الأذان المحفوظة</button>}
    {statusError&&<button type="button" className={action} disabled={busy} onClick={()=>void refreshExact()}>إعادة التحقق</button>}
   </div>
   <p className="text-xs text-muted-foreground">التفعيل يستبدل التنبيهات السابقة. يستخدم مستوى صوت المنبّه ويحترم عدم الإزعاج. حدّث الموقع عند السفر.</p>
   <details className="rounded-xl border border-gold/20 p-3 space-y-2"><summary className="min-h-11 cursor-pointer">خيارات الجدولة المتقدمة</summary><label className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={continuousExact} disabled={busy} onChange={e=>setContinuousExact(e.target.checked)}/> التجديد المستمر دون فتح التطبيق (حفظ الإحداثيات محليًا)</label>
   <p className="text-xs text-muted-foreground">عند تفعيل التجديد المستمر يُحسب رمضان تلقائيًا بتقويم أم القرى للجداول السعودية، بدل خيار رمضان اليدوي. لا تُطلب إحداثيات جديدة في الخلفية؛ عند السفر حدّث الموقع يدويًا.</p></details>
   {statusKnown&&exactRenewing&&<p className="text-sm">{needsLocationRefresh?"إعداد التجديد محفوظ لكن الجدولة متوقفة حتى تحديث الموقع.":"التجديد المستمر محفوظ على الجهاز."}</p>}
   {statusKnown&&needsLocationRefresh&&<p role="alert" className="text-sm text-amber-600">أُوقفت الجدولة تلقائيًا بعد تغيير المنطقة الزمنية. حدّث موقعك وتحقق من طريقة الحساب ثم أعد تفعيل التجديد؛ لن تُستخدم إحداثيات قديمة لإطلاق أذان في توقيت غير موثوق.</p>}
   {statusKnown&&exactRenewing&&!exactAllowed&&<p role="alert" className="text-sm text-amber-600">إذن المنبّهات الدقيقة غير متاح حاليًا؛ لن تعمل الجدولة حتى إعادة منحه من إعدادات Android.</p>}
   <p className="text-sm">إذن المنبّهات الدقيقة: {statusKnown?(exactAllowed?"مسموح":"غير مسموح"):"غير مؤكد"} · المواعيد المحفوظة: {statusKnown?exactCount:"—"}</p>
   {statusKnown&&configuredVoices!==null&&<p className="text-sm">التسجيل المحفوظ في الجدولة: {voiceSchedule.labels.join("، ")||"لا يوجد"}</p>}
   {statusKnown&&voiceSchedule.different&&<p role="status" className="text-sm text-amber-600">الاختيار الجديد لا يغير الجدولة الحالية إلا بعد الضغط على تفعيل / تحديث الأذان الكامل.</p>}
   {statusKnown&&voiceSchedule.missing.length>0&&<p role="alert" className="text-sm text-amber-600">ملف صوت الجدولة غير متاح: {voiceSchedule.missing.join("، ")}. ألغِ الجدولة ثم استورد الملف وأعد التفعيل؛ لن يُشغّل صوت آخر بدلًا منه.</p>}
   <p className="text-sm">صوت الأذان الكامل عند التفعيل: {radioTitle(radioVoice)||ADHAN_VOICES.find(v=>v.id===voice)?.title}</p>
   <div className="flex flex-wrap gap-2"><button className="min-h-12 rounded-xl bg-[#D4AA62] px-4 py-2 font-bold text-[#0E2B24] disabled:opacity-50" disabled={busy||!times||!(continuousExact?enabled.length:enabled.some(p=>p!=="fajr"))} onClick={()=>void scheduleFull()}>{active?"تحديث الأذان التلقائي":"تفعيل الأذان التلقائي"}</button><button className={action} disabled={busy||(statusKnown&&!exactRenewing&&!exactCount&&!count)} onClick={()=>void cancel()}>إيقاف الأذان</button></div>
   </div><details className="rounded-xl border border-gold/20 p-3 space-y-3"><summary className="min-h-11 cursor-pointer">التنبيهات العادية واختبار الإشعار</summary><label className="flex items-center gap-2 min-h-11"><input type="checkbox" disabled={busy} checked={autoRenew} onChange={e=>{const checked=e.target.checked;setAutoRenew(checked);if(!checked){void serializePrayer(async()=>{localStorage.removeItem(RENEWAL_KEY);}).then(()=>setSavedLabel("أُوقف التجديد؛ تبقى التنبيهات الحالية حتى انتهاء مدتها.")).catch(()=>setMessage("تعذر إيقاف التجديد."));}}}/> تجديد الجدولة عند فتح التطبيق (حفظ الموقع محليًا)</label>
   <p className="text-xs text-muted-foreground">يُجدد جدول سبعة أيام عند فتح التطبيق أو العودة إليه وفي أثناء استخدامه. لا يعمل تحديد الموقع في الخلفية. عند السفر داخل المنطقة الزمنية نفسها، حدّث موقعك يدويًا.</p>
   {savedLabel&&<p role="status" className="text-sm">{savedLabel}</p>}
   {autoRenew&&<button className={action} disabled={busy} onClick={()=>{const saved=readRenewal(localStorage);if(saved&&!saved.paused){choosePoint(saved.point,"موقع الصلاة المحفوظ");setSavedLabel("استُعيد الموقع المحفوظ.");}else setSavedLabel("لا يوجد موقع صالح للاستعادة. اختر موقعًا جديدًا.");}}>استعادة موقع الصلاة المحفوظ</button>}
   <label className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={useRecording} disabled={busy} onChange={e=>setUseRecording(e.target.checked)}/> استخدام التسجيل المختار كصوت إشعار الصلاة</label><p className="text-xs text-muted-foreground">يتحكم Android في صوت القناة ومدتها ووضع عدم الإزعاج؛ ليس مضمونًا تشغيل الأذان كاملًا. يمكن تعديل القنوات من إعدادات الإشعارات.</p><div className="flex flex-wrap gap-2"><button className={action} disabled={busy} onClick={()=>void testSound()}>اختبار الصوت بعد ٣٠ ثانية</button><button className={action} disabled={busy} onClick={()=>void testSound(true)}>إلغاء الاختبار</button></div><p className="text-sm">التنبيهات المجدولة: {count}</p><div className="flex flex-wrap gap-2"><button className={action} disabled={busy||!times||!enabled.length} onClick={()=>void schedule()}>جدولة / تحديث التنبيهات</button><button className={action} disabled={busy} onClick={()=>void cancel()}>إلغاء تنبيهات الصلاة</button></div></details></>:<p className="text-sm">افتح نسخة Android لتفعيل التنبيهات المحلية.</p>}
   {message&&<p role="status" className="text-sm">{message}</p>}
  </div>
  <AdhanVoicePicker voice={voice} onVoiceChange={id=>{setVoice(id);chooseRadioVoice("");}} disabled={busy} />
  <details className="md:col-span-2 rounded-2xl border border-gold/20 p-3"><summary className="min-h-11 cursor-pointer font-display text-gold-soft">أصوات الأذان الأرشيفية الاختيارية</summary><RadioAdhanLibrary selected={radioVoice} onSelect={chooseRadioVoice} disabled={busy} /></details>
 </section>;
}
