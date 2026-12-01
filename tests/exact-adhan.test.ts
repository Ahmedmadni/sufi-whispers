import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {exactAdhanPlan} from "../src/lib/exact-adhan";
import {enforceInexactAndroidReminders} from "../scripts/android-manifest-permissions.mjs";
import {addExactAdhanManifest} from "../scripts/android-adhan-service.mjs";
test("exact permission explicitly added; USE_EXACT_ALARM still forbidden",()=>{
 const xml=enforceInexactAndroidReminders('<manifest><application></application></manifest>');
 const result=addExactAdhanManifest(xml);
 expect(result).toContain('<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />');
 expect(result).toContain('android:name="android.permission.USE_EXACT_ALARM" tools:node="remove"');
 expect(result).toContain('android:name=".RihabAdhanAlarmReceiver" android:exported="false"');
});
test("bounded native schedule excludes Fajr, uses separate IDs, future only",()=>{
 const point={latitude:30,longitude:31},opts={method:"egypt",shadow:1,ramadan:false,zone:"Africa/Cairo"} as const,now=new Date("2026-12-01T00:00:00Z");
 expect(exactAdhanPlan(point,opts,["fajr"],"azan",now)).toEqual([]);
 const events=exactAdhanPlan(point,opts,["fajr","dhuhr","asr","maghrib","isha"],"azan",now);
 expect(events.length).toBe(28);
 expect(events.every(e=>e.id>=42000&&e.id<42035&&e.id%5!==0&&e.at>now.getTime())).toBe(true);
 expect(()=>exactAdhanPlan(point,opts,["asr"],"invalid",now)).toThrow();
});
test("boot restores only; stale and duplicate alarms are guarded",()=>{
 const receiver=readFileSync("scripts/native/android/RihabAdhanAlarmReceiver.java","utf8");
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 expect(receiver).toContain("RihabAdhanAlarms.restore(c);return;");
 expect(receiver).toContain("RihabAdhanAlarms.consume");
 expect(alarms).toContain("setExactAndAllowWhileIdle");
 expect(alarms).toContain("MAX_LATE");
 expect(alarms).toContain("if(at!=expectedAt||now<at){remaining.put(e);continue;}");
 expect(alarms).toContain("setAndAllowWhileIdle");
 expect(alarms).toContain("remaining.toString()");
});
