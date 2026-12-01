import {useEffect,useState} from "react";
import {Link} from "@tanstack/react-router";
import {BookOpen,BookMarked,Compass,MapPin,AudioLines,Sun,ChevronLeft} from "lucide-react";
import {TasbihIcon} from "@/components/TasbihIcon";
import mosque from "@/assets/green-dome.jpg";
import {readRenewal} from "@/lib/prayer-renewal";
import {nextHomePrayer} from "@/lib/home-prayer";
import {PRAYER_LABELS,prayerClock} from "@/lib/prayer-times";
import {ResumeBar} from "@/components/ResumeBar";
export function LuxuryHome(){
 const [next,setNext]=useState<ReturnType<typeof nextHomePrayer>>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
   function refresh(){try{setNext(nextHomePrayer(readRenewal(localStorage),new Date(),Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"));}catch{setNext(null);}setReady(true);}
   refresh();const timer=window.setInterval(refresh,30000);
   window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);
   return()=>{window.clearInterval(timer);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);};
 },[]);
 return <section className="rihab-luxury-home" dir="rtl" aria-label="الصفحة الرئيسية">
  <div className="luxury-masthead">
   <img src={mosque} alt="" aria-hidden="true" width={1920} height={1080} fetchPriority="high"/>
   <div className="luxury-masthead-copy"><h2>رحاب الخليلية</h2><p>منبر للذكر والعلم وآل البيت</p></div>
   <div className="luxury-welcome">السلام عليكم<br/><span>أهلًا بعودتكم</span></div>
  </div>
  <div className="luxury-bento">
   <Link to="/visit-tools" search={{tab:"prayer"}} className="luxury-tile luxury-prayer" aria-label="الصلاة القادمة وإعدادات الأذان">
    <div className="luxury-prayer-art" aria-hidden="true"><img src={mosque} alt="" /><span><ChevronLeft size={18}/></span></div>
    <div className="luxury-prayer-content"><div className="luxury-prayer-label"><Sun size={27} aria-hidden="true"/><span>الصلاة القادمة</span></div>
     {next?<><strong>{PRAYER_LABELS[next.prayer]}</strong><time dir="ltr">{prayerClock(next.at,next.zone)}</time><small>موعد تقريبي · متبقي {Math.ceil(next.remainingMs/60000).toLocaleString("ar")} دقيقة</small></>:<><strong>مواقيت الصلاة</strong><small>{ready?"اضبط موقعك وطريقة الحساب لعرض الموعد":"جارٍ قراءة الإعدادات…"}</small></>}
    </div>
   </Link>
   <Link to="/quran/printed" search={{page:1}} className="luxury-tile luxury-shortcut"><BookMarked aria-hidden="true"/><span>المصحف</span></Link>
   <Link to="/dhikr" className="luxury-tile luxury-shortcut"><TasbihIcon/><span>الأوراد والأذكار</span></Link>
   <Link to="/library" className="luxury-tile luxury-shortcut"><BookOpen aria-hidden="true"/><span>المكتبة</span></Link>
   <Link to="/visit-tools" search={{tab:"visit"}} className="luxury-tile luxury-shortcut"><MapPin aria-hidden="true"/><span>زيارة آل البيت</span></Link>
   <Link to="/visit-tools" search={{tab:"qibla"}} className="luxury-tile luxury-shortcut"><Compass aria-hidden="true"/><span>القبلة</span></Link>
   <Link to="/visit-tools" search={{tab:"prayer"}} className="luxury-tile luxury-shortcut"><AudioLines aria-hidden="true"/><span>الأذان والصوتيات</span></Link>
   <div className="luxury-resume"><ResumeBar/></div>
  </div>
 </section>;
}
