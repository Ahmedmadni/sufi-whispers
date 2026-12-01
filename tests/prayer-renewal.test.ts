import {expect,test} from "bun:test";
import {readRenewal,writeRenewal,renewPrayer,RENEWAL_KEY,type RenewalSettings} from "../src/lib/prayer-renewal";
import {prayerNoticePlan} from "../src/lib/prayer-notifications";
const now=new Date("2026-12-01T00:00:00Z");
const settings:RenewalSettings={point:{latitude:30,longitude:31},options:{method:"egypt",zone:"Africa/Cairo",ramadan:false,shadow:1},enabled:["fajr","dhuhr"],voice:"system",deviceZone:"Africa/Cairo",lastDay:"2026-11-30",paused:false};
function fixture(){
 let raw:string|null=null,pending=[904,922,41035],permission="granted",channel="",requests=0,schedules=0;
 const storage={getItem:()=>raw,setItem:(_k:string,v:string)=>{raw=v;},removeItem:()=>{raw=null;}};
 const native={checkPermissions:async()=>({display:permission}),requestPermissions:async()=>{requests++;return {display:permission};},createChannel:async(c:{id:string})=>{channel=c.id;},listChannels:async()=>({channels:[{id:channel,importance:4}]}),getPending:async()=>({notifications:pending.map(id=>({id}))}),cancel:async({notifications}:{notifications:{id:number}[]})=>{pending=pending.filter(id=>!notifications.some(n=>n.id===id));},schedule:async({notifications}:{notifications:{id:number}[]})=>{schedules++;pending.push(...notifications.map(n=>n.id));}};
 return {storage,native,permission:(v:string)=>{permission=v;},pending:()=>pending,requests:()=>requests,schedules:()=>schedules};
}
test("opt-in only, validates stored data and never saves GPS extras",()=>{
 const f=fixture();
 expect(readRenewal(f.storage)).toBeNull();
 f.storage.setItem(RENEWAL_KEY,"bad");expect(readRenewal(f.storage)).toBeNull();
 expect(()=>writeRenewal(f.storage,{...settings,point:{latitude:100,longitude:31}})).toThrow();
 writeRenewal(f.storage,settings);expect(readRenewal(f.storage)).toEqual(settings);
});
test("renew on new date, recover missing alarms on launch, serialize duplicate attempts",async()=>{
 const f=fixture();writeRenewal(f.storage,settings);
 expect(await Promise.all([renewPrayer(f.native,f.storage,settings.deviceZone,now),renewPrayer(f.native,f.storage,settings.deviceZone,now)])).toEqual(["renewed","unchanged"]);
 expect(f.schedules()).toBe(1);
 expect(f.pending()).toContain(904);expect(f.pending()).toContain(922);expect(f.pending()).toContain(41035);
 const first=prayerNoticePlan(settings.point,settings.options,settings.enabled,now,"system")[0];
 await f.native.cancel({notifications:[{id:first.id}]});
 expect(await renewPrayer(f.native,f.storage,settings.deviceZone,now)).toBe("renewed");
});
test("timezone change suspends renewal, preserves other alerts; no permission prompts",async()=>{
 const f=fixture();writeRenewal(f.storage,settings);
 f.permission("denied");
 expect(await renewPrayer(f.native,f.storage,settings.deviceZone,now)).toBe("permission");expect(f.requests()).toBe(0);
 f.permission("granted");await renewPrayer(f.native,f.storage,settings.deviceZone,now);
 expect(await renewPrayer(f.native,f.storage,"Asia/Riyadh",now)).toBe("travel");
 expect(f.pending()).toEqual([904,922,41035]);expect(readRenewal(f.storage)?.paused).toBe(true);
 expect(await renewPrayer(f.native,f.storage,settings.deviceZone,now)).toBe("travel");
 f.storage.removeItem();expect(await renewPrayer(f.native,f.storage,settings.deviceZone,now)).toBe("disabled");
});
