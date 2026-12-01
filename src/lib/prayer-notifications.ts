import { addCivilDays, calculatePrayerTimes, civilDate, PRAYERS, PRAYER_LABELS, type Prayer, type PrayerOptions } from "./prayer-times";
import type { Coordinates } from "./visit-tools";
const FIRST=41000, DAYS=7;
const ids=Array.from({length:DAYS*5},(_,i)=>FIRST+i);
type Notice={id:number;title:string;body:string;schedule:{at:Date;allowWhileIdle:boolean};isExactNotification:boolean;extra:{prayer:Prayer}};
type Native = {
  checkPermissions():Promise<{display:string}>;
  requestPermissions():Promise<{display:string}>;
  getPending():Promise<{notifications:Array<{id:number}>}>;
  cancel(options:{notifications:Array<{id:number}>}):Promise<void>;
  schedule(options:{notifications:Notice[]}):Promise<unknown>;
};
export function prayerNative(): Native|null {
  if(typeof window==="undefined") return null;
  const cap=(window as Window & {Capacitor?:{getPlatform?:()=>string;Plugins?:{LocalNotifications?:Native};registerPlugin?:(name:string)=>Native}}).Capacitor;
  return cap?.getPlatform?.()==="android" ? cap.Plugins?.LocalNotifications??cap.registerPlugin?.("LocalNotifications")??null:null;
}
export function prayerNoticePlan(point:Coordinates,options:PrayerOptions,enabled:Prayer[],now=new Date()):Notice[]{
  const start=civilDate(now,options.zone), out:Notice[]=[];
  for(let i=0;i<DAYS;i++){
    const times=calculatePrayerTimes(addCivilDays(start,i),point,options);
    PRAYERS.forEach((p,j)=>{
      const at=times[p];
      if(enabled.includes(p)&&at&&at.getTime()>now.getTime()+1000)out.push({id:FIRST+i*5+j,title:"حان وقت صلاة "+PRAYER_LABELS[p],body:"تذكير بالمواقيت الحسابية — رحاب الخليلية",schedule:{at,allowWhileIdle:true},isExactNotification:false,extra:{prayer:p}});
    });
  }
  return out;
}
export async function pendingPrayerCount(native:Pick<Native,"getPending">):Promise<number>{
  return (await native.getPending()).notifications.filter(n=>ids.includes(n.id)).length;
}
export async function cancelPrayerNotices(native:Pick<Native,"cancel">){
  await native.cancel({notifications:ids.map(id=>({id}))});
}
export async function replacePrayerNotices(native:Native,notices:Notice[]){
  if(!notices.length)throw new Error("لا توجد مواقيت مستقبلية قابلة للجدولة.");
  let permission=await native.checkPermissions();
  if(permission.display!=="granted")permission=await native.requestPermissions();
  if(permission.display!=="granted")throw new Error("لم يُمنح إذن الإشعارات؛ لم تتغير التذكيرات.");
  await cancelPrayerNotices(native);
  try{
    await native.schedule({notifications:notices});
    const pending=(await native.getPending()).notifications;
    if(!notices.every(n=>pending.some(p=>p.id===n.id)))throw new Error("Partial schedule");
  }catch{
    try{await cancelPrayerNotices(native);}catch{throw new Error("تعذر تأكيد إزالة الجدولة الجزئية؛ راجع إشعارات التطبيق.");}
    throw new Error("تعذرت الجدولة؛ أُلغيت تذكيرات الصلاة السابقة والجزئية. أعد التفعيل.");
  }
}
