import {expect,test} from "bun:test";
import {hasNativeSchedule,nextNativeHomePrayer} from "../src/lib/home-prayer";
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
 expect(home).toContain("nextNativeHomePrayer(status,new Date())");
 expect(home).toContain("if(hasNativeSchedule(status))");
});

test("home gives temporary exact schedules precedence and never falls back to an estimate when blocked",()=>{
 const temporary={...status,continuous:false};
 expect(hasNativeSchedule(temporary)).toBe(true);
 expect(nextNativeHomePrayer(temporary,now)).toEqual(nextNativeHomePrayer(status,now));
 for(const blocked of [
  {allowed:false,count:0,continuous:false,configuredVoices:["beautiful"]},
  {allowed:true,count:0,continuous:false,missingVoices:["beautiful"]},
  {allowed:true,count:0,continuous:true},
  {allowed:true,count:0,needsLocationRefresh:true},
 ]){
  expect(hasNativeSchedule(blocked)).toBe(true);
  expect(nextNativeHomePrayer(blocked,now)).toBeNull();
 }
 expect(hasNativeSchedule({allowed:true,count:0,continuous:false,configuredVoices:[],missingVoices:[]})).toBe(false);
});
