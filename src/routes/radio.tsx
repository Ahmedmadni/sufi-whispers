import {useEffect,useState} from "react";
import {createFileRoute,Link} from "@tanstack/react-router";
import {ArrowRight,Clock} from "lucide-react";
import {SiteHeader} from "@/components/SiteHeader";
import {SiteFooter} from "@/components/SiteFooter";
import {RadioAdhanLibrary} from "@/components/RadioAdhanLibrary";
import {readRadioChoice,saveRadioChoice} from "@/lib/radio-adhan";
export const Route=createFileRoute("/radio")({
 head:()=>({meta:[{title:"أصوات الإذاعة المصرية — رحاب الخليلية"},{name:"description",content:"أرشيف تسجيلات الأذان المصرية والاستماع إلى النسخ المحلية المأذون بها."}]}),
 component:RadioPage,
});
function RadioPage(){
 const [selected,setSelected]=useState(""),[message,setMessage]=useState("");
 useEffect(()=>{try{setSelected(readRadioChoice(localStorage));}catch{/* unavailable storage */}},[]);
 function choose(id:string){try{saveRadioChoice(localStorage,id);setSelected(id);setMessage(id?"حُفظ اختيار المؤذن للتفعيل القادم. أعد تفعيل الأذان الكامل من إعدادات الصلاة.":"أُلغي الاختيار للتفعيل القادم، دون تغيير الجدولة الحالية.");}catch{setMessage("تعذر حفظ الاختيار على الجهاز.");}}
 return <div className="rihab-radio-page min-h-screen flex flex-col" dir="rtl">
  <SiteHeader/>
  <main className="radio-page-main">
   <div className="radio-page-heading"><Link to="/" className="radio-back"><ArrowRight size={18} aria-hidden="true"/> الرئيسية</Link><h1>الإذاعة</h1></div>
   <RadioAdhanLibrary selected={selected} onSelect={choose}/>
   {message&&<p className="radio-notice" role="status">{message}</p>}
   <Link className="radio-prayer-link" to="/visit-tools" search={{tab:"prayer"}}><Clock size={20} aria-hidden="true"/> مواقيت الصلاة وإعدادات الأذان</Link>
  </main>
  <SiteFooter/>
 </div>;
}
