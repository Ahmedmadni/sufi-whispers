import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {parseExactRenewal} from "../src/lib/exact-adhan";
import {nextNativeHomePrayer} from "../src/lib/home-prayer";
const valid={latitude:24.7,longitude:46.6,method:"umm-al-qura",shadow:1,zone:"Asia/Riyadh",enabled:["fajr","dhuhr"],voice:"beautiful"};
test("next native alarm is shown for both continuous and one-shot schedules",()=>{
 const now=new Date("2026-12-03T12:00:00.000Z");
 const nextAlarm={prayer:"isha",at:now.getTime()+2*3600000,zone:"Asia/Riyadh",system:false};
 const result=nextNativeHomePrayer({allowed:true,count:5,continuous:false,nextAlarm},now);
 expect(result).toEqual({prayer:"isha",at:new Date(nextAlarm.at),zone:"Asia/Riyadh",remainingMs:2*3600000,system:false});
 expect(nextNativeHomePrayer({allowed:true,count:5,continuous:true,nextAlarm},now)).toEqual(result);
});

test("next native alarm rejects stale, missing, unplayable or invalid native status",()=>{
 const now=new Date("2026-12-03T12:00:00.000Z");
 const valid={prayer:"isha",at:now.getTime()+3600000,zone:"Asia/Riyadh",system:true};
 expect(nextNativeHomePrayer({allowed:false,count:1,nextAlarm:valid},now)).toBeNull();
 expect(nextNativeHomePrayer({allowed:true,count:0,nextAlarm:valid},now)).toBeNull();
 expect(nextNativeHomePrayer({allowed:true,count:1,needsLocationRefresh:true,nextAlarm:valid},now)).toBeNull();
 expect(nextNativeHomePrayer({allowed:true,count:1,missingVoices:["missing"],nextAlarm:valid},now)).toBeNull();
 expect(nextNativeHomePrayer({allowed:true,count:1,nextAlarm:{...valid,at:now.getTime()}},now)).toBeNull();
 expect(nextNativeHomePrayer({allowed:true,count:1,nextAlarm:{...valid,prayer:"unknown"}},now)).toBeNull();
 expect(nextNativeHomePrayer({allowed:true,count:1,nextAlarm:{...valid,zone:"Not/AZone"}},now)).toBeNull();
});

test("native saved config is validated before restoration",()=>{
 expect(parseExactRenewal(valid)).toEqual(valid);
 for(const input of [null,{...valid,latitude:999},{...valid,zone:"Fake/Zone"},{...valid,enabled:["fajr","fajr"]},{...valid,voice:"bogus"},{...valid,enabled:[]}])expect(parseExactRenewal(input)).toBeNull();
});
test("explicit activation defaults to continuous local renewal, with actual native status and ordinary alerts kept separate",()=>{
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(ui).toContain("[continuousExact,setContinuousExact]=useState(true)");
 expect(ui).toContain("const active=statusKnown&&exactRenewing&&exactAllowed&&!needsLocationRefresh&&exactCount>0&&!missingVoices.length");
 expect(ui).toContain("parseExactRenewal(s.config)");
 expect(ui).toContain("onClick={restoreExactSettings}");
 expect(ui).toContain("onClick={()=>void scheduleFull()}");
 expect(ui).toContain("التنبيهات العادية واختبار الإشعار");
 expect(ui).toContain('continuousExact?enabled.length:enabled.some(p=>p!=="fajr")');
 expect(ui).toContain("الفجر تنبيه عادي");
 expect(readFileSync("scripts/native/android/RihabAdhanPlugin.java","utf8")).toContain('result.put("config",config)');
});

test("automatic adhan screen shows the next native alarm and states delivery limits plainly",()=>{
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(ui).toContain("nextNativeHomePrayer(s,new Date())");
 expect(ui).toContain("الموعد التالي المحفوظ");
 expect(ui).toContain("الإيقاف القسري يوقف المنبّهات؛ عند فتح التطبيق يحاول Android استعادة المواعيد المستقبلية المحفوظة");
 expect(ui).toContain("الفجر تنبيه نظام عادي، وليس أذانًا كاملًا");
});

test("native status refresh is guarded around all exact schedule mutations and failures are visible",()=>{
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(ui).toContain("gate.beginRead()");
 expect(ui).toContain("if(!gate.accepts(ticket))return;");
 expect(ui).toContain("setStatusKnown(false);setStatusError(true);setNextExactAlarm(null)");
 expect(ui).toContain("تعذر التحقق من حالة Android");
 expect(ui.match(/!startExactMutation\(\)/g)?.length).toBe(3);
 expect(ui.match(/finishExactMutation\(\);setBusy\(false\)/g)?.length).toBe(3);
 expect(ui).toContain("gate.dispose()");
});

test("unknown status permits explicit cancellation and missing bridge is a visible failure",()=>{
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(ui).toContain('if(!exact)throw new Error("Native status unavailable")');
 expect(ui).toContain("disabled={busy||(statusKnown&&!exactRenewing&&!exactCount&&!count)}");
 expect(ui).toContain("if(!statusKnown||!savedExact||needsLocationRefresh)return");
});
