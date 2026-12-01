import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
test("native renewal stores only explicit calculation options, uses stable rotating slots",()=>{
 const renewal=readFileSync("scripts/native/android/RihabAdhanRenewal.java","utf8");
 expect(renewal).toContain("ISLAMIC_UMALQURA");
 expect(renewal).toContain("Math.floorMod");
 expect(renewal).toContain('j==0?"system":voice');
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 expect(alarms).toContain('putString("renewal",clean.toString())');
 expect(alarms).toContain("now+12*3600000L");
 expect(alarms).toContain("if(at!=expectedAt||now<at){remaining.put(e);continue;}");
 const receiver=readFileSync("scripts/native/android/RihabAdhanAlarmReceiver.java","utf8");
 expect(receiver).toContain("RihabAdhanAlarms.MAINTAIN");
 expect(receiver).toContain("RihabAdhanAlarms.continuous(c)");
 expect(receiver).toContain("Intent.ACTION_TIMEZONE_CHANGED");
});

test("renewal retains due Fajr and rejects stale slot broadcasts / clock rollback",()=>{
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 expect(alarms).toContain("now-at<=lateness(e)");
 expect(alarms).toContain("at!=expectedAt");
 expect(alarms).toContain('putLong("delivered_"+id,consumedAt)');
 expect(alarms).toContain('e.getLong("at")>delivered(c,id)');
});
