import {remainingKhatmaMinutes,formatKhatmaRemaining} from "@/lib/khatma-expiry";
import {KhatmaPartError} from "@/lib/khatma-part-errors";
import {KhatmaCreateError} from "@/lib/khatma-create-errors";
import {LocalCreationError,pendingCreationStatus,discardPendingCreation,submitKhatmaCreation,type PendingStatus} from "@/lib/khatma-create-operation";
import {browserCreationStore} from "@/lib/khatma-create-store";
import {khatmaInvitationText} from "@/lib/khatma-invitation";
import "./collective-khatma.css";
import {Link} from "@tanstack/react-router";
import {loadQuran,type Aya} from "@/lib/quran";
import {khatmaPartBoundaries,khatmaPartPages} from "@/lib/khatma-part-pages";
import {useCallback,useEffect,useRef,useState} from "react";
import {KHATMA_PARTS,khatmaConfigured,khatmaRpc,khatmaInvite,validOwnerParts,type Khatma} from "@/lib/collective-khatma";
const KEY="rihab:khatma-token:v1";
export function CollectiveKhatma(){
 const [rows,setRows]=useState<Khatma[]>([]),[name,setName]=useState(""),[reason,setReason]=useState(""),[parts,setParts]=useState<number[]>([]),[comment,setComment]=useState(""),[active,setActive]=useState(""),[token,setToken]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [tab,setTab]=useState<"available"|"request"|"mine"|"owned">("available");
 const [owned,setOwned]=useState<string[]>([]);
 const [mine,setMine]=useState<Record<string,number[]>>({});
 const [loaded,setLoaded]=useState(false);
 const [now,setNow]=useState(0);
 useEffect(()=>{if(!khatmaConfigured)return;const tick=()=>setNow(Date.now());tick();const timer=window.setInterval(tick,1000);window.addEventListener("focus",tick);return()=>{window.clearInterval(timer);window.removeEventListener("focus",tick);};},[]);
 const [loadFailed,setLoadFailed]=useState(false);
 const [retrying,setRetrying]=useState(false);
 const [verses,setVerses]=useState<Aya[]|null>(null);
 const [pendingCreate,setPendingCreate]=useState<PendingStatus|null>(null);
 const [pendingStorageFailed,setPendingStorageFailed]=useState(false);
 const syncPending=useCallback(async(t:string)=>{try{setPendingCreate(await pendingCreationStatus(browserCreationStore,t));setPendingStorageFailed(false);}catch{setPendingCreate(null);setPendingStorageFailed(true);}},[]);
 useEffect(()=>{if(!token)return;const sync=()=>void syncPending(token);sync();window.addEventListener("focus",sync);return()=>window.removeEventListener("focus",sync);},[token,syncPending]);
 useEffect(()=>{if(!khatmaConfigured)return;let live=true;void loadQuran().then(data=>{if(live)setVerses(data);}).catch(()=>{});return()=>{live=false;};},[]);
 const refreshSequence=useRef(0);
 const refresh=async(t:string)=>{const sequence=++refreshSequence.current;const [next,personal]=await Promise.all([khatmaRpc<Khatma[]>("list",{p_id:null}),khatmaRpc<{owned:string[];parts:Record<string,number[]>}>("mine",{p_token:t})]);if(sequence!==refreshSequence.current)return;setRows(next);setOwned(personal.owned);setMine(personal.parts);setLoaded(true);setLoadFailed(false);};
 useEffect(()=>{if(!khatmaConfigured)return;let t:string;try{t=localStorage.getItem(KEY)||crypto.randomUUID();localStorage.setItem(KEY,t);localStorage.removeItem(KEY+":owned");localStorage.removeItem(KEY+":parts");setToken(t);setActive(new URLSearchParams(location.search).get("khatma")||"");}catch{setMessage("تعذر حفظ هوية المشاركة على الجهاز.");return;}const load=()=>{const pending=refresh(t);const sequence=refreshSequence.current;void pending.catch(()=>{if(sequence===refreshSequence.current)setLoadFailed(true);});};load();const timer=window.setInterval(load,15000);const onVisible=()=>{if(document.visibilityState==='visible')load();};document.addEventListener('visibilitychange',onVisible);return()=>{++refreshSequence.current;window.clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);};},[]);
 const mutationPending=useRef(false);
 const run=async(fn:()=>Promise<void>)=>{
  if(mutationPending.current||!token)return;
  mutationPending.current=true;setBusy(true);setMessage("");
  try{
   try{await fn();}catch(error){setMessage((error instanceof KhatmaPartError||error instanceof KhatmaCreateError||error instanceof LocalCreationError)?error.message:"تعذر تأكيد العملية. تحقق من حالة الختمة قبل إعادة المحاولة.");try{await refresh(token);}catch{setLoadFailed(true);}return;}
   try{await refresh(token);}catch{setLoadFailed(true);setMessage("تم تنفيذ العملية، لكن تعذر تحديث العرض. أعد تحديث الختمات دون تكرار العملية.");}
  }finally{mutationPending.current=false;setBusy(false);}
 };
 const activeRows=rows.filter(r=>remainingKhatmaMinutes(r.expires_at,now)>0);
 const selected=activeRows.find(r=>r.id===active);
 const visibleRows=activeRows.filter(r=>tab==="mine"?Boolean(mine[r.id]?.length):tab==="owned"?owned.includes(r.id):true);
 const button="rounded-lg border border-gold/40 px-3 py-2 disabled:opacity-50";
 const input="w-full rounded-lg border bg-background p-2";
 return <section id="collective-khatma" dir="rtl" className="mx-auto w-full max-w-5xl p-4 space-y-4">
 <h2 className="font-display text-xl text-gold-soft">الختمة القرآنية</h2>
 {!khatmaConfigured?<div className="space-y-2">
 <p>الختمات الجماعية غير متاحة حاليًا. يمكنك بدء ختمة فردية أو متابعة تقدّمك على جهازك.</p>
 <a href="#individual-khatma" className={button + " inline-flex min-h-11 items-center"}>انتقل إلى ختمتك الفردية</a>
 </div>:<>
 <p>تُحذف الختمة وتعليقاتها بعد سبعة أيام. الاسم والسبب والتعليقات ظاهرة لكل من يفتح قائمة الختمات؛ تجنب المعلومات الخاصة.</p>
 <label>اسم المشاركة<input className={input} maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
 <nav aria-label="أقسام الختمة" className="grid grid-cols-2 sm:grid-cols-4 gap-2">{([["available","الختمات المتاحة"],["request","طلب ختمة"],["mine","مشاركاتي"],["owned","ختماتي"]] as const).map(([id,label])=><button key={id} className={button} aria-pressed={tab===id} onClick={()=>{setTab(id);setActive("");setComment("");}}>{label}</button>)}</nav>
 {tab==="request"&&<div><label>سبب الطلب<textarea className={input} maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/></label>
 <p>اختر ثلاثة أجزاء على الأقل لتلتزم بقراءتها بنفسك. اخترت {parts.length} من 30.</p><div className="grid grid-cols-6 gap-2">{KHATMA_PARTS.map(p=><button key={p} className={button} aria-pressed={parts.includes(p)} onClick={()=>setParts(s=>s.includes(p)?s.filter(x=>x!==p):[...s,p])}>{parts.includes(p)?"✓ ":""}{p}</button>)}</div>
 {pendingStorageFailed&&<div role="status" className="rounded-lg border p-3"><p>تعذر الوصول إلى سجل عمليات النشر على الجهاز. لا يمكن نشر ختمة جديدة بأمان.</p><button className={button} disabled={busy||!token} onClick={()=>void syncPending(token)}>إعادة تهيئة التخزين</button></div>}
 {pendingCreate&&pendingCreate.state!=="none"&&<div role="status" className="rounded-lg border p-3 space-y-2"><p>{pendingCreate.state==="pending"?"لديك محاولة نشر سابقة غير مؤكدة. أعد إدخال الاسم والسبب والأجزاء نفسها لاستكمالها دون إنشاء ختمة مكررة.":"تعذر استكمال المحاولة السابقة بأمان. راجع ختماتك قبل إلغاء المحاولة."}</p><button className={button} disabled={busy} onClick={()=>{setTab("owned");setActive("");setComment("");}}>مراجعة ختماتي</button><button className={button} disabled={busy||!token} onClick={()=>{if(confirm("قد تكون الختمة نُشرت بالفعل. إلغاء المحاولة لا يحذف أي ختمة منشورة. هل راجعت ختماتك وتريد بدء طلب مستقل؟"))void run(async()=>{try{await discardPendingCreation(browserCreationStore,token,pendingCreate);setMessage("أُلغيت المحاولة المحلية. يمكنك بدء طلب مستقل.");}finally{await syncPending(token);}});}}>إلغاء المحاولة السابقة</button></div>}
 <button className={button} disabled={busy||!token||!pendingCreate||pendingStorageFailed||pendingCreate.state==="stale"||pendingCreate.state==="corrupt"||!name.trim()||!reason.trim()||!validOwnerParts(parts)} onClick={()=>{if(pendingStorageFailed||!pendingCreate||(pendingCreate.state!=="none"&&pendingCreate.state!=="pending")||(pendingCreate.state==="pending"&&!pendingCreate.id))return;const expectedPendingId=pendingCreate.id;void run(async()=>{try{const result=await submitKhatmaCreation(browserCreationStore,token,{name,reason,parts},args=>khatmaRpc("create",args),undefined,expectedPendingId);setTab("owned");setActive(result.id);setParts([]);setReason("");setMessage(result.cleanupFailed?"تم نشر الختمة، لكن تعذر تنظيف سجل المحاولة المحلية. لا تكرر النشر.":"تم نشر الختمة بنجاح.");}finally{await syncPending(token);}});}}>{busy?"جارٍ التنفيذ…":pendingCreate?.state==="pending"?"استكمال النشر":"نشر الختمة"}</button></div>}
 {loadFailed&&<div role="status" className="rounded-lg border p-3"><p>تعذر تحديث الختمات. قد تكون البيانات المعروضة قديمة.</p><button className={button} disabled={!token||retrying||busy} onClick={()=>{setRetrying(true);const pending=refresh(token);const sequence=refreshSequence.current;void pending.catch(()=>{if(sequence===refreshSequence.current)setLoadFailed(true);}).finally(()=>setRetrying(false));}}>{retrying?"جارٍ المحاولة…":"إعادة المحاولة"}</button></div>}
 {tab!=="request"&&<div className="space-y-2">{!loaded&&!loadFailed?<p role="status">جارٍ تحميل الختمات…</p>:loaded&&visibleRows.length===0?<p>لا توجد ختمات في هذا القسم حالياً.</p>:null}{loaded&&active&&!selected&&<p role="status">هذه الختمة غير متاحة أو انتهت صلاحيتها.</p>}{visibleRows.map(r=><button key={r.id} className={button+" block w-full text-right"} aria-pressed={active===r.id} onClick={()=>{setActive(r.id);setComment("");}}>{r.reason} — {r.parts.filter(p=>p.completed).length}/30 {mine[r.id]?.length?" · مشاركتي":""}</button>)}</div>}
 {selected&&<article className="border rounded-xl p-3 space-y-3"><h3>{selected.reason}</h3><p>{selected.parts.filter(p=>p.completed).length===30?"اكتملت الختمة بفضل الله":"الختمة قيد القراءة"}</p><p>الوقت المتبقي: {formatKhatmaRemaining(selected.expires_at,now)}</p><label>الأجزاء المكتملة: {selected.parts.filter(p=>p.completed).length} من 30<progress className="block w-full" max={30} value={selected.parts.filter(p=>p.completed).length}/></label><p>صاحب الطلب: {selected.name} · تنتهي {new Date(selected.expires_at).toLocaleString("ar")}</p><button className={button} onClick={()=>void (async()=>{try{const url=khatmaInvite(selected.id);if(navigator.share)await navigator.share({title:"الختمة القرآنية",url});else await navigator.clipboard.writeText(url);setMessage("تمت المشاركة أو نسخ الرابط.");}catch{setMessage("تعذر مشاركة الرابط.");}})()}>مشاركة الرابط</button><div className="flex flex-wrap gap-2"><button className={button} onClick={()=>void navigator.clipboard.writeText(khatmaInvite(selected.id)).then(()=>setMessage("تم نسخ الرابط.")).catch(()=>setMessage("تعذر نسخ الرابط."))}>نسخ الرابط</button><a className={button} href={"https://wa.me/?text="+encodeURIComponent(khatmaInvitationText(selected))} target="_blank" rel="noopener noreferrer">واتساب</a><a className={button} href={"https://t.me/share/url?url="+encodeURIComponent(khatmaInvite(selected.id))+"&text="+encodeURIComponent(khatmaInvitationText(selected,false))} target="_blank" rel="noopener noreferrer">تليجرام</a></div>
 <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">{KHATMA_PARTS.map(p=>{const part=selected.parts.find(x=>x.part===p),own=mine[selected.id]?.includes(p),exact=verses?khatmaPartBoundaries(verses,p):null,pages=exact??khatmaPartPages(p);return <div key={p} className="border rounded-lg p-2 text-sm"><strong>الجزء {p}</strong><p className="text-xs">{exact?"":"تقريباً "}ص {pages.start}–{pages.end}</p>{exact&&<p className="text-xs">من سورة {exact.first.sura} آية {exact.first.aya} إلى سورة {exact.last.sura} آية {exact.last.aya}</p>}{own&&<Link to="/quran/printed" search={{page:pages.start}} className="block underline py-2">فتح المصحف</Link>}<p>{part?part.completed?"مكتمل":part.name:"متاح"}</p>{!part?<button className={button} disabled={busy||!name.trim()||!token} onClick={()=>void run(async()=>{await khatmaRpc("claim",{p_id:selected.id,p_part:p,p_name:name,p_token:token});setMessage("تم حجز الجزء بنجاح.");})}>حجز</button>:own&&!part.completed?<button className={button} disabled={busy} onClick={()=>{if(confirm("هل أتممت قراءة الجزء؟"))void run(async()=>{await khatmaRpc("complete",{p_id:selected.id,p_part:p,p_token:token});setMessage("تم تسجيل إتمام القراءة.");});}}>تمت القراءة</button>:null}</div>;})}</div>
 <h4>الدعوات والتعليقات</h4>{!mine[selected.id]?.length&&<p>احجز جزءاً للمشاركة في التعليقات.</p>}{selected.comments.map((c,i)=><div key={c.id||i}><p><strong>{c.name}: </strong>{c.body}</p>{c.id&&mine[selected.id]?.length? <button className={button} disabled={busy} onClick={()=>{if(confirm("إبلاغ عن هذا التعليق؟"))void run(async()=>{await khatmaRpc("report",{p_id:selected.id,p_comment:c.id,p_token:token});setMessage("تم تسجيل البلاغ.");});}}>إبلاغ</button>:null}</div>)}<textarea aria-label="اكتب دعاءً أو تعليقاً" disabled={!mine[selected.id]?.length||busy} className={input} maxLength={500} value={comment} onChange={e=>setComment(e.target.value)}/><button className={button} disabled={busy||!mine[selected.id]?.length||!comment.trim()||!name.trim()} onClick={()=>void run(async()=>{await khatmaRpc("comment",{p_id:selected.id,p_name:name,p_body:comment,p_token:token});setComment("");})}>إرسال تعليق</button></article>}
 </>}{message&&<p role="status">{message}</p>}</section>;
}
