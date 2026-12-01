import {SYSTEM_SOUND} from "./adhan-channels";
import {validVoice} from "./adhan-voices";
import {PRAYERS,civilDate,type Prayer,type PrayerOptions} from "./prayer-times";
import {cancelPrayerNotices,prayerNative,prayerNoticePlan,replacePrayerNotices,type PrayerNative} from "./prayer-notifications";
import {validCoordinates,type Coordinates} from "./visit-tools";
export const RENEWAL_KEY="rihab:prayer-renewal:v1";
type Store=Pick<Storage,"getItem"|"setItem"|"removeItem">;
export type RenewalSettings={point:Coordinates;options:PrayerOptions;enabled:Prayer[];voice:string;deviceZone:string;lastDay:string;paused:boolean};
export type RenewalResult="disabled"|"unchanged"|"renewed"|"travel"|"permission";
export function validRenewal(value:unknown):value is RenewalSettings{
 if(!value||typeof value!=="object")return false;
 const s=value as RenewalSettings;
 if(!s.point||!validCoordinates(s.point)||!s.options||!["egypt","umm-al-qura","mwl"].includes(s.options.method)||![1,2].includes(s.options.shadow)||typeof s.options.ramadan!=="boolean"||typeof s.options.zone!=="string"||typeof s.deviceZone!=="string"||!Array.isArray(s.enabled)||s.enabled.length===0||s.enabled.length>5||!s.enabled.every(p=>PRAYERS.includes(p))||new Set(s.enabled).size!==s.enabled.length||(s.voice!==SYSTEM_SOUND&&!validVoice(s.voice))||typeof s.lastDay!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s.lastDay)||typeof s.paused!=="boolean")return false;
 try{civilDate(new Date(),s.options.zone);civilDate(new Date(),s.deviceZone);return true;}catch{return false;}
}
export function readRenewal(store:Store):RenewalSettings|null{
 try{const value=JSON.parse(store.getItem(RENEWAL_KEY)??"null");return validRenewal(value)?value:null;}catch{return null;}
}
export function writeRenewal(store:Store,s:RenewalSettings){
 if(!validRenewal(s))throw new Error("Invalid prayer renewal preferences");
 // Copy only the requested fields; never persist extra GPS metadata.
 store.setItem(RENEWAL_KEY,JSON.stringify({...s,point:{latitude:s.point.latitude,longitude:s.point.longitude}}));
}
let queue:Promise<unknown>=Promise.resolve();
export function serializePrayer<T>(work:()=>Promise<T>):Promise<T>{
 const result=queue.then(work,work);queue=result.catch(()=>{});return result;
}
export function renewPrayer(native:PrayerNative,store:Store,deviceZone:string,now=new Date()):Promise<RenewalResult>{
 return serializePrayer(async()=>{
  const s=readRenewal(store);
  if(!s)return "disabled";
  if(s.paused)return "travel";
  if(deviceZone!==s.deviceZone){
   // Never request GPS in the background or continue a known stale travel schedule.
   await cancelPrayerNotices(native);
   writeRenewal(store,{...s,paused:true});
   return "travel";
  }
  if((await native.checkPermissions()).display!=="granted")return "permission";
  const today=civilDate(now,s.options.zone);
  const notices=prayerNoticePlan(s.point,s.options,s.enabled,now,s.voice);
  if(!notices.length)return "unchanged";
  if(s.lastDay===today){
   const pending=new Set((await native.getPending()).notifications.map(n=>n.id));
   if(notices.every(n=>pending.has(n.id)))return "unchanged";
  }
  await replacePrayerNotices(native,notices,s.voice,false);
  writeRenewal(store,{...s,lastDay:today});
  return "renewed";
 });
}
export function startPrayerRenewal(){
 const native=prayerNative();if(!native)return;
 let active=false;
 const run=()=>{
  if(active||document.visibilityState==="hidden")return;
  active=true;
  void renewPrayer(native,localStorage,Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC").then(result=>{
   window.dispatchEvent(new CustomEvent("rihab:prayer-renewal",{detail:result}));
  }).catch(error=>{
   console.warn("Prayer schedule renewal failed",error);
   window.dispatchEvent(new CustomEvent("rihab:prayer-renewal",{detail:"error"}));
  }).finally(()=>{active=false;});
 };
 document.addEventListener("visibilitychange",run);
 window.addEventListener("focus",run);
 window.setInterval(run,15*60*1000);
 run();
}
