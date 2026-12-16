// Pending creation identity is kept in a separate IndexedDB store. No name,
// reason or capability token is persisted here; the draft is re-entered on reload.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const CREATE_RETRY_MAX_MS=167*60*60*1000; // one-hour safety margin before server expiry
export type CreateDraft={name:string;reason:string;parts:readonly number[]};
export type PendingCreation={id:string;fingerprint:string;createdAt:number;lastAttemptAt:number};
export type PendingStatus={state:"none"|"pending"|"stale"|"corrupt";id?:string};
export type CreationChange<T>={result:T;value?:PendingCreation|null};
export interface CreationStore {
 change<T>(key:string,update:(current:unknown)=>CreationChange<T>):Promise<T>;
}
const localMessages={
 storage:"تعذر حفظ عملية النشر على الجهاز. لم يُرسل طلب جديد؛ أعد محاولة تهيئة التخزين.",
 mismatch:"هناك طلب نشر سابق غير مؤكد ببيانات أخرى. أدخل بياناته نفسها أو تحقق من ختماتك ثم ألغِ المحاولة السابقة.",
 stale:"انتهت المدة الآمنة لإعادة المحاولة. تحقق من ختماتك قبل إلغاء المحاولة السابقة.",
 corrupt:"تعذر قراءة بيانات المحاولة السابقة. تحقق من ختماتك قبل إلغائها.",
 changed:"تغيرت المحاولة في نافذة أخرى. راجع ختماتك قبل إعادة المحاولة.",
 invalid:"بيانات طلب الختمة غير صالحة.",
 uncertain:"تعذر تأكيد النشر. أعد المحاولة بنفس البيانات؛ لن يُعاد إنشاء الختمة إذا نُشرت بالفعل.",
} as const;
export class LocalCreationError extends Error {
 constructor(readonly code:keyof typeof localMessages){super(localMessages[code]);this.name="LocalCreationError";}
}
function validRecord(value:unknown):value is PendingCreation {
 if(!value||typeof value!=="object")return false;
 const v=value as Record<string,unknown>;
 return typeof v.id==="string"&&uuid.test(v.id)&&typeof v.fingerprint==="string"&&/^[0-9a-f]{64}$/.test(v.fingerprint)
 &&typeof v.createdAt==="number"&&Number.isSafeInteger(v.createdAt)&&v.createdAt>=0
 &&typeof v.lastAttemptAt==="number"&&Number.isSafeInteger(v.lastAttemptAt)&&v.lastAttemptAt>=v.createdAt;
}
const stale=(p:PendingCreation,now:number)=>!Number.isSafeInteger(now)||now<p.lastAttemptAt||now-p.createdAt>=CREATE_RETRY_MAX_MS;
async function digest(value:string):Promise<string>{
 try{return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,"0")).join("");}
 catch{throw new LocalCreationError("storage");}
}
async function ownerKey(token:string){
 if(!uuid.test(token))throw new LocalCreationError("invalid");
 return digest("khatma-owner:"+token.toLowerCase());
}
function normalize(draft:CreateDraft){
 const name=draft.name.trim(),reason=draft.reason.trim(),parts=[...draft.parts].sort((a,b)=>a-b);
 if(!name||Array.from(name).length>80||!reason||Array.from(reason).length>300||parts.length<3||parts.length>30||new Set(parts).size!==parts.length||!parts.every(p=>Number.isInteger(p)&&p>=1&&p<=30))throw new LocalCreationError("invalid");
 return {name,reason,parts};
}
async function change<T>(store:CreationStore,key:string,update:(current:unknown)=>CreationChange<T>):Promise<T>{
 try{return await store.change(key,update);}
 catch(error){if(error instanceof LocalCreationError)throw error;throw new LocalCreationError("storage");}
}
export async function pendingCreationStatus(store:CreationStore,token:string,now=Date.now()):Promise<PendingStatus>{
 const key=await ownerKey(token);
 return change<PendingStatus>(store,key,current=>{
  if(current===undefined)return {result:{state:"none"}};
  if(!validRecord(current))return {result:{state:"corrupt"}};
  return {result:{state:stale(current,now)?"stale":"pending",id:current.id}};
 });
}
export async function discardPendingCreation(store:CreationStore,token:string,expected:PendingStatus):Promise<void>{
 const key=await ownerKey(token);
 await change(store,key,current=>{
  if(current===undefined)return {result:undefined};
  if(validRecord(current)?current.id!==expected.id:expected.state!=="corrupt")throw new LocalCreationError("changed");
  return {result:undefined,value:null};
 });
}
async function reserve(store:CreationStore,token:string,draft:ReturnType<typeof normalize>,now:number,expectedPendingId:string|undefined){
 const key=await ownerKey(token);
 const fingerprint=await digest(JSON.stringify([token.toLowerCase(),draft.name,draft.reason,draft.parts]));
 const pending=await change<PendingCreation>(store,key,current=>{
  // A stale Resume button must never mint a replacement UUID after another
  // tab confirmed, discarded or replaced the operation it refers to.
  if(expectedPendingId!==undefined&&(!validRecord(current)||current.id!==expectedPendingId))throw new LocalCreationError("changed");
  if(current!==undefined){
   if(!validRecord(current))throw new LocalCreationError("corrupt");
   if(stale(current,now))throw new LocalCreationError("stale");
   if(current.fingerprint!==fingerprint)throw new LocalCreationError("mismatch");
   const value={...current,lastAttemptAt:now};
   return {result:value,value};
  }
  if(!Number.isSafeInteger(now)||now<0)throw new LocalCreationError("stale");
  const value={id:crypto.randomUUID(),fingerprint,createdAt:now,lastAttemptAt:now};
  return {result:value,value};
 });
 return {key,pending};
}
export async function submitKhatmaCreation(store:CreationStore,token:string,draft:CreateDraft,rpc:(args:Record<string,unknown>)=>Promise<unknown>,now=Date.now(),expectedPendingId?:string){
 const normalized=normalize(draft);
 const {key,pending}=await reserve(store,token,normalized,now,expectedPendingId);
 // The committed local record must exist before dispatch. Any error or malformed
 // success leaves it intact. Never fall back to an unkeyed creation.
 const result=await rpc({p_name:normalized.name,p_reason:normalized.reason,p_parts:normalized.parts,p_token:token,p_operation_id:pending.id});
 if(typeof result!=="string"||!uuid.test(result))throw new LocalCreationError("uncertain");
 let cleanupFailed=false;
 try{
  await change(store,key,current=>({result:undefined,...(validRecord(current)&&current.id===pending.id?{value:null}:{})}));
 }catch{cleanupFailed=true;}
 return {id:result,cleanupFailed};
}
