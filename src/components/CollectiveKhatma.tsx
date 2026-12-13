import {useEffect,useState} from "react";
import {KHATMA_PARTS,khatmaConfigured,khatmaRpc,khatmaInvite,validOwnerParts,type Khatma} from "@/lib/collective-khatma";
const KEY="rihab:khatma-token:v1";
export function CollectiveKhatma(){
 const [rows,setRows]=useState<Khatma[]>([]),[name,setName]=useState(""),[reason,setReason]=useState(""),[parts,setParts]=useState<number[]>([]),[comment,setComment]=useState(""),[active,setActive]=useState(""),[token,setToken]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [mine,setMine]=useState<Record<string,number[]>>({});
 const refresh=async()=>{const next=await khatmaRpc<Khatma[]>("list",{p_id:null});setRows(next);setMine(old=>{const live=Object.fromEntries(Object.entries(old).filter(([id])=>next.some(r=>r.id===id)));try{localStorage.setItem(KEY+":parts",JSON.stringify(live));}catch{}return live;});};
 useEffect(()=>{if(!khatmaConfigured)return;try{let t=localStorage.getItem(KEY);if(!t){t=crypto.randomUUID();localStorage.setItem(KEY,t);}setToken(t);setMine(JSON.parse(localStorage.getItem(KEY+":parts")||"{}"));setActive(new URLSearchParams(location.search).get("khatma")||"");}catch{setMessage("تعذر حفظ هوية المشاركة على الجهاز.");}const load=()=>void refresh().catch(()=>setMessage("تعذر الاتصال بخدمة الختمات."));load();const timer=window.setInterval(load,15000);return()=>window.clearInterval(timer);},[]);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setMessage("");try{await fn();await refresh();}catch(e){setMessage(e instanceof Error?e.message:"تعذر تنفيذ الطلب.");}finally{setBusy(false);}};
 const remember=(id:string,p:number[])=>{const next={...mine,[id]:[...(mine[id]||[]),...p]};localStorage.setItem(KEY+":parts",JSON.stringify(next));setMine(next);};
 const selected=rows.find(r=>r.id===active);
 const button="rounded-lg border border-gold/40 px-3 py-2 disabled:opacity-50";
 const input="w-full rounded-lg border bg-background p-2";
 return <section id="collective-khatma" dir="rtl" className="mx-auto w-full max-w-5xl p-4 space-y-4">
 <h2 className="font-display text-xl text-gold-soft">الختمة القرآنية</h2>
 {!khatmaConfigured?<p>الختمات الجماعية غير متاحة حالياً. يمكنك متابعة ختمتك الفردية.</p>:<>
 <p>تُحذف الختمة وتعليقاتها بعد سبعة أيام. الاسم والسبب والتعليقات ظاهرة للمشاركين؛ تجنب المعلومات الخاصة.</p>
 <label>اسم المشاركة<input className={input} maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
 <details><summary>طلب ختمة قرآنية</summary><label>سبب الطلب<textarea className={input} maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/></label>
 <p>اختر ثلاثة أجزاء على الأقل لتلتزم بقراءتها بنفسك.</p><div className="grid grid-cols-6 gap-2">{KHATMA_PARTS.map(p=><button key={p} className={button} aria-pressed={parts.includes(p)} onClick={()=>setParts(s=>s.includes(p)?s.filter(x=>x!==p):[...s,p])}>{parts.includes(p)?"✓ ":""}{p}</button>)}</div>
 <button className={button} disabled={busy||!token||!name.trim()||!reason.trim()||!validOwnerParts(parts)} onClick={()=>void run(async()=>{const id=await khatmaRpc<string>("create",{p_name:name,p_reason:reason,p_parts:parts,p_token:token});remember(id,parts);setActive(id);setParts([]);setReason("");})}>نشر الختمة</button></details>
 <h3>الختمات المتاحة ومشاركاتي</h3><div className="space-y-2">{rows.map(r=><button key={r.id} className={button+" block w-full text-right"} onClick={()=>setActive(r.id)}>{r.reason} — {r.parts.filter(p=>p.completed).length}/30 {mine[r.id]?.length?" · مشاركتي":""}</button>)}</div>
 {selected&&<article className="border rounded-xl p-3 space-y-3"><h3>{selected.reason}</h3><p>صاحب الطلب: {selected.name} · تنتهي {new Date(selected.expires_at).toLocaleString("ar")}</p><button className={button} onClick={()=>void (async()=>{try{const url=khatmaInvite(selected.id);if(navigator.share)await navigator.share({title:"الختمة القرآنية",url});else await navigator.clipboard.writeText(url);setMessage("تمت المشاركة أو نسخ الرابط.");}catch{setMessage("تعذر مشاركة الرابط.");}})()}>مشاركة الرابط</button>
 <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">{KHATMA_PARTS.map(p=>{const part=selected.parts.find(x=>x.part===p),own=mine[selected.id]?.includes(p);return <div key={p} className="border rounded-lg p-2 text-sm"><strong>الجزء {p}</strong><p>{part?part.completed?"مكتمل":part.name:"متاح"}</p>{!part?<button className={button} disabled={busy||!name.trim()||!token} onClick={()=>void run(async()=>{await khatmaRpc("claim",{p_id:selected.id,p_part:p,p_name:name,p_token:token});remember(selected.id,[p]);})}>حجز</button>:own&&!part.completed?<button className={button} disabled={busy} onClick={()=>{if(confirm("هل أتممت قراءة الجزء؟"))void run(async()=>{await khatmaRpc("complete",{p_id:selected.id,p_part:p,p_token:token});});}}>تمت القراءة</button>:null}</div>;})}</div>
 <h4>الدعوات والتعليقات</h4>{selected.comments.map((c,i)=><p key={i}><strong>{c.name}: </strong>{c.body}</p>)}<textarea className={input} maxLength={500} value={comment} onChange={e=>setComment(e.target.value)}/><button className={button} disabled={busy||!mine[selected.id]?.length||!comment.trim()||!name.trim()} onClick={()=>void run(async()=>{await khatmaRpc("comment",{p_id:selected.id,p_name:name,p_body:comment,p_token:token});setComment("");})}>إرسال تعليق</button></article>}
 </>}{message&&<p role="status">{message}</p>}</section>;
}
