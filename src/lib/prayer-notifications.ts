import { adhanChannel, ensureAdhanChannel, SYSTEM_SOUND, type AdhanChannel } from "./adhan-channels";
import { addCivilDays, calculatePrayerTimes, civilDate, PRAYERS, PRAYER_LABELS, type Prayer, type PrayerOptions } from "./prayer-times";
import type { Coordinates } from "./visit-tools";
const FIRST=41000, DAYS=7;
const ids=Array.from({length:DAYS*5},(_,i)=>FIRST+i);
export const ADHAN_TEST_ID=41035;
type Notice={id:number;title:string;body:string;schedule:{at:Date;allowWhileIdle:boolean};isExactNotification:boolean;channelId?:string;sound?:string;extra:{prayer:Prayer;test?:boolean}};
export type PrayerNative = {
  createChannel?(channel:AdhanChannel):Promise<void>;
  listChannels?():Promise<{channels:Array<{id:string;importance?:number;sound?:string}>}>;
  checkPermissions():Promise<{display:string}>;
  requestPermissions():Promise<{display:string}>;
  getPending():Promise<{notifications:Array<{id:number}>}>;
  cancel(options:{notifications:Array<{id:number}>}):Promise<void>;
  schedule(options:{notifications:Notice[]}):Promise<unknown>;
};
export function prayerNative(): PrayerNative|null {
  if(typeof window==="undefined") return null;
  const cap=(window as Window & {Capacitor?:{getPlatform?:()=>string;Plugins?:{LocalNotifications?:PrayerNative};registerPlugin?:(name:string)=>PrayerNative}}).Capacitor;
  return cap?.getPlatform?.()==="android" ? cap.Plugins?.LocalNotifications??cap.registerPlugin?.("LocalNotifications")??null:null;
}
export function prayerNoticePlan(point:Coordinates,options:PrayerOptions,enabled:Prayer[],now=new Date(),voice?:string):Notice[]{
  const start=civilDate(now,options.zone), out:Notice[]=[];
  const selected=voice===undefined?undefined:adhanChannel(voice);
  const system=voice===undefined?undefined:adhanChannel(SYSTEM_SOUND);
  for(let i=0;i<DAYS;i++){
    const times=calculatePrayerTimes(addCivilDays(start,i),point,options);
    PRAYERS.forEach((p,j)=>{
      const at=times[p];
      if(enabled.includes(p)&&at&&at.getTime()>now.getTime()+1000)out.push({id:FIRST+i*5+j,title:"حان وقت صلاة "+PRAYER_LABELS[p],body:"تذكير بالمواقيت الحسابية — رحاب الخليلية",schedule:{at,allowWhileIdle:true},isExactNotification:false,...(selected?{channelId:(p==="fajr"?system!:selected).id,sound:p==="fajr"?undefined:selected.sound}:{}),extra:{prayer:p}});
    });
  }
  return out;
}
export async function pendingPrayerCount(native:Pick<PrayerNative,"getPending">):Promise<number>{
  return (await native.getPending()).notifications.filter(n=>ids.includes(n.id)).length;
}
export async function cancelPrayerNotices(native:Pick<PrayerNative,"cancel">){
  await native.cancel({notifications:ids.map(id=>({id}))});
}
export async function replacePrayerNotices(native:PrayerNative,notices:Notice[],voice?:string,requestPermission=true){
  if(!notices.length)throw new Error("لا توجد مواقيت مستقبلية قابلة للجدولة.");
  let permission=await native.checkPermissions();
  if(permission.display!=="granted"&&requestPermission)permission=await native.requestPermissions();
  if(permission.display!=="granted")throw new Error("لم يُمنح إذن الإشعارات؛ لم تتغير التذكيرات.");
  if(voice!==undefined){
    if(!native.createChannel||!native.listChannels)throw new Error("قنوات Android غير متاحة؛ لم تتغير التذكيرات.");
    const channels={createChannel:native.createChannel.bind(native),listChannels:native.listChannels.bind(native)};
    await ensureAdhanChannel(channels,voice);
    if(voice!==SYSTEM_SOUND&&notices.some(n=>n.extra.prayer==="fajr"))await ensureAdhanChannel(channels,SYSTEM_SOUND);
  }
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

/** Standalone diagnostic; never cancels or changes scheduled prayer/Wird notices. */
export async function scheduleAdhanTest(native:PrayerNative,voice:string,now=new Date()){
 let permission=await native.checkPermissions();
 if(permission.display!=="granted")permission=await native.requestPermissions();
 if(permission.display!=="granted")throw new Error("لم يُمنح إذن الإشعارات.");
 if(!native.createChannel||!native.listChannels)throw new Error("قنوات Android غير متاحة.");
 const channel=await ensureAdhanChannel({createChannel:native.createChannel.bind(native),listChannels:native.listChannels.bind(native)},voice);
 await native.cancel({notifications:[{id:ADHAN_TEST_ID}]});
 try{
  await native.schedule({notifications:[{id:ADHAN_TEST_ID,title:"اختبار صوت الأذان",body:"إشعار اختبار مستقل — ليس موعد صلاة",schedule:{at:new Date(now.getTime()+30000),allowWhileIdle:true},isExactNotification:false,channelId:channel.id,sound:channel.sound,extra:{prayer:"dhuhr",test:true}}]});
  if(!(await native.getPending()).notifications.some(n=>n.id===ADHAN_TEST_ID))throw new Error("Pending test not confirmed");
 }catch{await native.cancel({notifications:[{id:ADHAN_TEST_ID}]});throw new Error("تعذر تأكيد إشعار الاختبار.");}
}
export async function cancelAdhanTest(native:Pick<PrayerNative,"cancel">){await native.cancel({notifications:[{id:ADHAN_TEST_ID}]});}
