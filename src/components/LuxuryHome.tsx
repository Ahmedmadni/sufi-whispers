import { WebpPicture } from "@/components/WebpPicture";
import { domeWebp } from "@/lib/responsive-artwork";
import {useEffect,useState} from "react";
import {Link} from "@tanstack/react-router";
import {BookOpen,BookMarked,Compass,MapPin,AudioLines,Sun,ChevronLeft} from "lucide-react";
import {TasbihIcon} from "@/components/TasbihIcon";
import mosque from "@/assets/green-dome.jpg";
import makkah from "@/assets/makkah-prayer.webp.asset.json";
import {readRenewal} from "@/lib/prayer-renewal";
import {hasNativeSchedule,nextHomePrayer,nextNativeHomePrayer} from "@/lib/home-prayer";
import {exactAdhan} from "@/lib/exact-adhan";
import {PRAYER_LABELS,prayerClock} from "@/lib/prayer-times";
import {createHomePrayerPoll} from "@/lib/home-prayer-poll";
import {ResumeBar} from "@/components/ResumeBar";
import {IslamicCalendarCard} from "@/components/IslamicCalendarCard";
import {IslamicDivider} from "@/components/IslamicDivider";
import {QuranWirdCard} from "@/components/QuranWirdCard";
import {CollectiveKhatma} from "@/components/CollectiveKhatma";
export function LuxuryHome(){
 const [period,setPeriod]=useState("night");
 useEffect(()=>{const refresh=()=>{const h=new Date().getHours();setPeriod(h>=4&&h<7?"dawn":h>=7&&h<17?"day":h>=17&&h<19?"sunset":"night");};refresh();const timer=window.setInterval(refresh,60000);window.addEventListener("focus",refresh);return()=>{window.clearInterval(timer);window.removeEventListener("focus",refresh);};},[]);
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
  <div className="luxury-masthead">
   <WebpPicture srcSet={domeWebp} sizes="100vw"><img src={mosque} alt="" aria-hidden="true" width={1920} height={1080} fetchPriority="high"/></WebpPicture>
   <div className="luxury-masthead-copy"><h2>رحاب الخليلية</h2><p>منبر للذكر والعلم وآل البيت</p></div>
   <div className="luxury-welcome">السلام عليكم<br/><span>أهلًا بعودتكم</span></div>
  </div>
  <div className="luxury-bento">
   <Link to="/visit-tools" search={{tab:"prayer"}} className="luxury-tile luxury-prayer" data-period={period} aria-label="الصلاة القادمة وإعدادات الأذان">
    <div className="luxury-prayer-art" aria-hidden="true"><img src={makkah.url} alt="" loading="lazy" decoding="async" title="الحرم المكي — تصوير GusJuned، CC BY-SA 3.0" /><span><ChevronLeft size={18}/></span></div>
    <div className="luxury-prayer-content"><div className="luxury-prayer-label"><Sun size={27} aria-hidden="true"/><span>{next&&"system" in next?"التنبيه القادم":"الصلاة القادمة"}</span></div>
     {next?<><strong>{PRAYER_LABELS[next.prayer]}</strong><time dir="ltr">{prayerClock(next.at,next.zone)}</time><small>{"system" in next?(next.system?"تنبيه مجدول":"أذان مجدول"):"موعد تقريبي"} · متبقي {Math.ceil(next.remainingMs/60000).toLocaleString("ar")} دقيقة</small></>:<><strong>مواقيت الصلاة</strong><small>{ready?(hint||"اضبط موقعك وطريقة الحساب لعرض الموعد"):"جارٍ قراءة الإعدادات…"}</small></>}
    </div>
   </Link>
   <Link to="/quran/printed" search={{page:1}} className="luxury-tile luxury-shortcut"><BookMarked aria-hidden="true"/><span>المصحف</span></Link>
   <Link to="/dhikr" className="luxury-tile luxury-shortcut"><TasbihIcon/><span>الأوراد والأذكار</span></Link>
   <Link to="/library" className="luxury-tile luxury-shortcut"><BookOpen aria-hidden="true"/><span>المكتبة</span></Link>
   <Link to="/visit-tools" search={{tab:"visit"}} className="luxury-tile luxury-shortcut"><MapPin aria-hidden="true"/><span>زيارة آل البيت</span></Link>
   <Link to="/visit-tools" search={{tab:"qibla"}} className="luxury-tile luxury-shortcut"><Compass aria-hidden="true"/><span>القبلة</span></Link>
   <Link to="/radio" className="luxury-tile luxury-shortcut"><AudioLines aria-hidden="true"/><span>الإذاعة والأذان</span></Link>
   <ResumeBar/>
  </div>
  <IslamicDivider/>
  <QuranWirdCard/>
  <CollectiveKhatma/>
  <IslamicDivider/>
  <IslamicCalendarCard/>
  </main>;
}
