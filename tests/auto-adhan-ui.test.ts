import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {parseExactRenewal} from "../src/lib/exact-adhan";
const valid={latitude:24.7,longitude:46.6,method:"umm-al-qura",shadow:1,zone:"Asia/Riyadh",enabled:["fajr","dhuhr"],voice:"beautiful"};
test("native saved config is validated before restoration",()=>{
 expect(parseExactRenewal(valid)).toEqual(valid);
 for(const input of [null,{...valid,latitude:999},{...valid,zone:"Fake/Zone"},{...valid,enabled:["fajr","fajr"]},{...valid,voice:"bogus"},{...valid,enabled:[]}])expect(parseExactRenewal(input)).toBeNull();
});
test("explicit activation defaults to continuous local renewal, with actual native status and ordinary alerts kept separate",()=>{
 const ui=readFileSync("src/components/PrayerTools.tsx","utf8");
 expect(ui).toContain("[continuousExact,setContinuousExact]=useState(true)");
 expect(ui).toContain("const active=exactRenewing&&exactAllowed&&!needsLocationRefresh&&exactCount>0&&!missingVoices.length");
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
 expect(ui).toContain("الإيقاف القسري يوقف الجدولة حتى فتح التطبيق مجددًا");
 expect(ui).toContain("الفجر تنبيه نظام عادي، وليس أذانًا كاملًا");
});
