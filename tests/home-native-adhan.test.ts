import {expect,test} from "bun:test";
import {nextNativeHomePrayer} from "../src/lib/home-prayer";
import {readFileSync} from "node:fs";
const now=new Date("2026-12-03T04:00:00Z");
const status={allowed:true,count:1,continuous:true,nextAlarm:{prayer:"dhuhr",at:now.getTime()+3600000,zone:"Asia/Riyadh",system:false}};
test("home reports actual native scheduled event, not calculated or fabricated time",()=>{
 expect(nextNativeHomePrayer(status,now)).toEqual({prayer:"dhuhr",at:new Date(now.getTime()+3600000),zone:"Asia/Riyadh",remainingMs:3600000,system:false});
 for(const s of [{...status,allowed:false},{...status,count:0},{...status,needsLocationRefresh:true},{...status,missingVoices:["beautiful"]},{...status,nextAlarm:{...status.nextAlarm,at:now.getTime()-1}},{...status,nextAlarm:{...status.nextAlarm,zone:"Fake/Zone"}}])expect(nextNativeHomePrayer(s,now)).toBeNull();
 expect(nextNativeHomePrayer({...status,nextAlarm:{...status.nextAlarm,prayer:"fajr",system:true}},now)?.system).toBe(true);
});
test("native next alarm is sourced from persisted events and respects delivery guards",()=>{
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 const home=readFileSync("src/components/LuxuryHome.tsx","utf8");
 expect(alarms).toContain("static JSONObject nextAlarm");
 expect(alarms).toContain("at<=delivered(c,id)");
 expect(alarms).toContain("RihabAdhanRenewal.PRAYERS[(id-FIRST)%5]");
 expect(home).toContain("await native.alarmStatus()");
 expect(home).toContain("nextNativeHomePrayer(status,now)");
 expect(home).toContain("if(status.continuous)");
});
