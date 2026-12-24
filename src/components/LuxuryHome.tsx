import {useEffect,useState} from "react";
import {Link} from "@tanstack/react-router";
import {BookOpen,BookMarked,Compass,MapPin,AudioLines,Clock3,ChevronLeft} from "lucide-react";
import {TasbihIcon} from "@/components/TasbihIcon";
// Responsive WebP crops of the existing green-dome.jpg photo.
import mosqueCompact from "@/assets/green-dome-home-768.webp";
import mosqueWide from "@/assets/green-dome-home-1280.webp";
import {readRenewal} from "@/lib/prayer-renewal";
import {hasNativeSchedule,nextHomePrayer,nextNativeHomePrayer} from "@/lib/home-prayer";
import {exactAdhan} from "@/lib/exact-adhan";
import {PRAYER_LABELS,prayerClock} from "@/lib/prayer-times";
import {createHomePrayerPoll} from "@/lib/home-prayer-poll";
import {ResumeBar} from "@/components/ResumeBar";
import {IslamicCalendarCard} from "@/components/IslamicCalendarCard";
import {QuranWirdCard} from "@/components/QuranWirdCard";
import {CollectiveKhatma} from "@/components/CollectiveKhatma";
export function LuxuryHome(){
 const [next,setNext]=useState<ReturnType<typeof nextHomePrayer>|ReturnType<typeof nextNativeHomePrayer>>(null);
 const [ready,setReady]=useState(false),[hint,setHint]=useState("");
 useEffect(()=>{
   const poll=createHomePrayerPoll(async isCurrent=>{
    try{
      const native=exactAdhan();
      if(native){
        const status=await native.alarmStatus();if(!isCurrent())return;
        if(hasNativeSchedule(status)){
          const alarm=nextNativeHomePrayer(status,new Date());setNext(alarm);
          setHint(status.needsLocationRefresh?"الأذان معلّق · حدّث موقعك":!status.allowed?"تحقق من إذن المنبّهات الدقيقة":status.missingVoices?.length?"ملف صوت الأذان غير متاح":alarm?"":"تعذر قراءة الموعد المحفوظ");
          return;
        }
      }
      if(isCurrent()){setNext(nextHomePrayer(readRenewal(localStorage),new Date(),Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"));setHint("");}
    }catch{if(isCurrent()){setNext(null);setHint("تعذر التحقق من مواقيت الصلاة");}}
    finally{if(isCurrent())setReady(true);}
   },{set:tick=>window.setInterval(tick,30000),clear:id=>window.clearInterval(id)});
   const visibility=()=>poll.setVisible(document.visibilityState!=="hidden");
   const focus=()=>{if(document.visibilityState!=="hidden")void poll.refresh();};
   visibility();
   window.addEventListener("focus",focus);document.addEventListener("visibilitychange",visibility);
   return()=>{poll.dispose();window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",visibility);};
 },[]);
 return <main id="main-content" className="rihab-luxury-home" dir="rtl" aria-label="الصفحة الرئيسية">
  <section className="luxury-masthead" aria-labelledby="rihab-home-title">
   <picture aria-hidden="true">
    <source media="(min-width: 720px)" srcSet={mosqueWide}/>
    <img src={mosqueCompact} alt="" width={768} height={630} fetchPriority="high"/>
   </picture>
   <div className="luxury-masthead-copy">
    <h1 id="rihab-home-title">رحاب الخليلية</h1>
    <p className="luxury-welcome">المصحف الشريف، والأوراد، وكتب الطريق الخليلي.</p>
   </div>
  </section>
  <h2 className="luxury-directory-title">تصفّح الأقسام</h2>
  <div className="luxury-bento">
   <Link to="/quran/printed" search={{page:1}} className="luxury-tile luxury-shortcut luxury-shortcut--lead">
    <BookMarked aria-hidden="true"/><span>المصحف الشريف</span>
   </Link>
   <Link to="/library" className="luxury-tile luxury-shortcut luxury-shortcut--lead">
    <BookOpen aria-hidden="true"/><span>المكتبة</span>
   </Link>
   <Link to="/dhikr" className="luxury-tile luxury-shortcut" aria-label="الأوراد والأذكار">
    <TasbihIcon aria-hidden="true"/><span>الأوراد والأذكار</span>
   </Link>
   <Link to="/radio" className="luxury-tile luxury-shortcut">
    <AudioLines aria-hidden="true"/><span>الإذاعة والأذان</span>
   </Link>
   <Link to="/visit-tools" search={{tab:"visit"}} className="luxury-tile luxury-shortcut">
    <MapPin aria-hidden="true"/><span>دليل الزيارات</span>
   </Link>
   <Link to="/visit-tools" search={{tab:"qibla"}} className="luxury-tile luxury-shortcut">
    <Compass aria-hidden="true"/><span>اتجاه القبلة</span>
   </Link>
   <ResumeBar/>
   <Link to="/visit-tools" search={{tab:"prayer"}} className="luxury-tile luxury-prayer">
    <span className="luxury-prayer-icon" aria-hidden="true"><Clock3 size={21} strokeWidth={1.65}/></span>
    <div className="luxury-prayer-content">
     {next ? <>
      <span className="luxury-prayer-label">{"system" in next ? "التنبيه القادم" : "الصلاة القادمة"}</span>
      <strong>{PRAYER_LABELS[next.prayer]}</strong>
      <small>
       {"system" in next ? (next.system ? "تنبيه مجدول" : "أذان مجدول") : "موعد تقريبي"}
       {" · متبقي "}{Math.ceil(next.remainingMs / 60000).toLocaleString("ar")} دقيقة
      </small>
     </> : <>
      <strong>مواقيت الصلاة</strong>
      <small>{ready ? (hint || "حدّد موقعك لعرض المواقيت") : "جارٍ قراءة الإعدادات…"}</small>
     </>}
    </div>
    {next&&<time className="luxury-prayer-time" dir="ltr">{prayerClock(next.at,next.zone)}</time>}
    <ChevronLeft className="luxury-prayer-chevron" size={17} aria-hidden="true"/>
   </Link>
  </div>
  <div className="rihab-home-sections">
   <QuranWirdCard/>
   <CollectiveKhatma/>
   <IslamicCalendarCard/>
  </div>
  </main>;
}
