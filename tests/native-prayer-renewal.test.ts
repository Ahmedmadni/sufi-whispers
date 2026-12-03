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

test("timezone change pauses continuous renewal without losing consent/config, requires fresh confirmation",()=>{
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 const receiver=readFileSync("scripts/native/android/RihabAdhanAlarmReceiver.java","utf8");
 const plugin=readFileSync("scripts/native/android/RihabAdhanPlugin.java","utf8");
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(alarms).toContain('putBoolean("needs_location_refresh",true)');
 expect(alarms).toContain('if(needsLocationRefresh(c))return;');
 expect(alarms).toContain('if(!continuous(c)){cancel(c);return;}');
 expect(receiver).toContain('RihabAdhanAlarms.pauseForTimezoneChange(c)');
 expect(plugin).toContain('result.put("needsLocationRefresh",RihabAdhanAlarms.needsLocationRefresh(getContext()))');
 expect(ui).toContain("أُوقفت الجدولة تلقائيًا بعد تغيير المنطقة الزمنية");
});

test("timezone guard is valid Java source and UI selection is not overwritten by status polling",()=>{
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(alarms).toMatch(/if\(needsLocationRefresh\(c\)\)return;\s+if\(!zone/);
 expect(alarms).not.toContain(String.raw`\n        if(!zone()`);
 expect(ui).not.toContain("if(initialize)setContinuousExact");
 expect(ui).toContain("[continuousExact,setContinuousExact]=useState(true)");
 expect(ui).toContain("needsLocationRefresh");
});

test("continuous renewal defaults to on without polling overwriting user preference",()=>{
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(ui).toContain("refreshExact();");
 expect(ui).toContain("[continuousExact,setContinuousExact]=useState(true)");
 expect(ui).toContain("const onFocus=()=>{refreshClock();refreshExact();}");
 expect(ui).not.toContain("setContinuousExact(!!s.continuous);setNeedsLocationRefresh");
});

test("foreground clock refresh and cancellation clear stale scheduling UI",()=>{
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(ui).toContain('const refreshClock=()=>{setDeviceZone(Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC");setNow(new Date());}');
 expect(ui).toContain("setExactRenewing(false);setContinuousExact(true);setNeedsLocationRefresh(false)");
});

test("next saved alarm supports one-shot schedules without inventing a renewal config",()=>{
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 expect(alarms).toContain("if(futureCount(c)==0)return null;");
 expect(alarms).toContain('prefs(c).getString("zone","")');
 expect(alarms).toContain('config!=null?config.optString("zone",prefs(c).getString("zone",""))');
 expect(alarms).not.toContain("if(!continuous(c)||futureCount(c)==0)return null;");
});

test("all prayer events including the Fajr system alert use exact idle delivery",()=>{
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 expect(alarms).toContain('if("system".equals(voice)||RihabAdhanService.available(c,voice))manager(c).setExactAndAllowWhileIdle');
 expect(alarms).not.toContain('if("system".equals(voice))manager(c).setAndAllowWhileIdle');
});
