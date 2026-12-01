import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {RADIO_ADHAN,isRadioVoice} from "../src/lib/radio-adhan";
import {exactAdhanPlan} from "../src/lib/exact-adhan";
import {validVoice} from "../src/lib/adhan-voices";
test("three official Egyptian radio recordings, separate from distributed assets",()=>{
 expect(RADIO_ADHAN.map(v=>v.id)).toEqual(["radio_refaat","radio_ismail","radio_minshawi"]);
 for(const v of RADIO_ADHAN){
  expect(new URL(v.source).hostname).toBe("misrquran.gov.eg");
  expect(isRadioVoice(v.id)).toBe(true);
  expect(validVoice(v.id)).toBe(false);
  expect(v).not.toHaveProperty("url");
 }
 expect(isRadioVoice("../private")).toBe(false);
});
test("imported voices can be selected for exact playback, without constructing fake raw resource channels",()=>{
 const point={latitude:30,longitude:31},options={method:"egypt",zone:"Africa/Cairo",shadow:1,ramadan:false} as const;
 const events=exactAdhanPlan(point,options,["fajr","dhuhr"],"radio_refaat",new Date("2026-12-01T00:00:00Z"));
 expect(events.length).toBe(7);
 expect(events.every(e=>e.voice==="radio_refaat"&&e.id%5===1)).toBe(true);
});
test("native local audio uses private no-backup files, scoped picker and bounded audio-only validation",()=>{
 const storage=readFileSync("scripts/native/android/RihabRadioAdhan.java","utf8");
 const plugin=readFileSync("scripts/native/android/RihabAdhanPlugin.java","utf8");
 const service=readFileSync("scripts/native/android/RihabAdhanService.java","utf8");
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 expect(storage).toContain("getNoBackupFilesDir()");
 expect(storage).toContain("MAX_BYTES=8L*1024*1024");
 expect(storage).toContain('mime.startsWith("audio/")');
 expect(storage).toContain("RihabAdhanAlarms.usesVoice(c,id)");
 expect(plugin).toContain("Intent.ACTION_OPEN_DOCUMENT");
 expect(plugin).toContain('call.getBoolean("authorized")');
 expect(service).toContain("RihabRadioAdhan.file(this,voice)");
 expect(alarms).toContain("RihabAdhanService.available(c,voice)");
 expect(storage).not.toContain("http://");
});
