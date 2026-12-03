import {createFileRoute,Link} from "@tanstack/react-router";
import {ArrowRight,Clock} from "lucide-react";
import {SiteHeader} from "@/components/SiteHeader";
import {SiteFooter} from "@/components/SiteFooter";
import {LiveRadio} from "@/components/LiveRadio";
export const Route=createFileRoute("/radio")({
 head:()=>({meta:[{title:"إذاعة القرآن الكريم — رحاب الخليلية"},{name:"description",content:"استماع مباشر عبر الإنترنت دون تحميل التسجيلات."}]}),
 component:RadioPage,
});
function RadioPage(){
 return <div className="rihab-radio-page min-h-screen flex flex-col" dir="rtl">
  <SiteHeader/>
  <main className="radio-page-main">
   <div className="radio-page-heading"><Link to="/" className="radio-back"><ArrowRight size={18} aria-hidden="true"/> الرئيسية</Link><h1>الإذاعة</h1></div>
   <LiveRadio/>
   <Link className="radio-prayer-link" to="/visit-tools" search={{tab:"prayer"}}><Clock size={20} aria-hidden="true"/> مواقيت الصلاة وإعدادات الأذان</Link>
  </main>
  <SiteFooter/>
 </div>;
}
