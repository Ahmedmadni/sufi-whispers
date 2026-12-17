import {clientCreateError} from "./khatma-create-errors";
import {clientPartError} from "./khatma-part-errors";
import {khatmaGatewayEndpoint} from "./khatma-gateway-endpoint";
export type Khatma = {id:string;name:string;reason:string;expires_at:string;parts:{part:number;name:string;completed:boolean}[];comments:{id?:string;name:string;body:string;created_at:string}[]};
export const khatmaConfigured = Boolean(import.meta.env?.VITE_KHATMA_GATEWAY_URL);
export const KHATMA_PARTS = Array.from({length:30},(_,i)=>i+1);
export function validOwnerParts(parts:number[]) {return parts.length>=3 && parts.length<=30 && new Set(parts).size===parts.length && parts.every(p=>Number.isInteger(p)&&p>=1&&p<=30);}
export async function khatmaRpc<T>(method:string,args:Record<string,unknown>):Promise<T>{
 const url=import.meta.env.VITE_KHATMA_GATEWAY_URL;
 if(!url) throw new Error("خدمة الختمات غير مفعلة بعد.");
 const endpoint = khatmaGatewayEndpoint(url,method);
 const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(args),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
 if(!response.ok) {
  const payload:unknown=await response.json().catch(()=>null);
  const known=clientPartError(method,response.status,payload)??clientCreateError(method,response.status,payload);
  if(known) throw known;
  throw new Error("تعذر تنفيذ الطلب. ربما حُجز الجزء أو انتهت صلاحية الختمة.");
 }
 const body=await response.text();
 return (body ? JSON.parse(body) : undefined) as T;
}
export function khatmaInvite(id:string){return "https://sufi-whispers.lovable.app/?khatma="+encodeURIComponent(id)+"#collective-khatma";}
