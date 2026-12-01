import {expect,test} from "bun:test";
import {adhanChannel,ensureAdhanChannel,SYSTEM_SOUND} from "../src/lib/adhan-channels";
import {prayerNoticePlan,scheduleAdhanTest,cancelAdhanTest,ADHAN_TEST_ID} from "../src/lib/prayer-notifications";
test("immutable separate channels map to native files and reject unknown sound",()=>{
 const a=adhanChannel("beautiful"),b=adhanChannel("azan");
 expect(a.id).not.toBe(b.id);
 expect(a.sound).toBe("rihab_adhan_beautiful.ogg");
 expect(adhanChannel(SYSTEM_SOUND).sound).toBeUndefined();
 expect(()=>adhanChannel("../unsafe")).toThrow();
});
test("selected sound applies except Fajr, diagnostic ID reserved",()=>{
 const plan=prayerNoticePlan({latitude:30,longitude:31},{method:"egypt",zone:"Africa/Cairo",ramadan:false,shadow:1},["fajr","dhuhr"],new Date("2026-12-01T00:00:00Z"),"azan");
 expect(plan.length).toBeGreaterThan(0);
 for(const n of plan){
  expect(n.channelId).toBe(adhanChannel(n.extra.prayer==="fajr"?SYSTEM_SOUND:"azan").id);
  expect(n.id).not.toBe(ADHAN_TEST_ID);
 }
});
test("disabled channel fails closed and test does not touch prayer/Wird IDs",async()=>{
 let pending=[904,922,41000],channelId="",importance=0;
 const native={checkPermissions:async()=>({display:"granted"}),requestPermissions:async()=>({display:"granted"}),createChannel:async(c:{id:string})=>{channelId=c.id;},listChannels:async()=>({channels:[{id:channelId,importance}]}),getPending:async()=>({notifications:pending.map(id=>({id}))}),cancel:async({notifications}:{notifications:{id:number}[]})=>{pending=pending.filter(id=>!notifications.some(n=>n.id===id));},schedule:async({notifications}:{notifications:{id:number}[]})=>{pending.push(...notifications.map(n=>n.id));}};
 await expect(ensureAdhanChannel(native,"azan")).rejects.toThrow();
 importance=4;
 await scheduleAdhanTest(native,"azan");
 expect(pending).toEqual([904,922,41000,ADHAN_TEST_ID]);
 await cancelAdhanTest(native);
 expect(pending).toEqual([904,922,41000]);
});
