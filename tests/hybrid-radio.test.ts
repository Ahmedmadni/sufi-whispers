import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {FM_PACKAGES,addFmQueries,registerFmActivity} from "../scripts/android-fm-radio.mjs";
const read=(p:string)=>readFileSync(p,"utf8");
test("limited OEM package visibility with idempotent manifest and plugin registration",()=>{
 for(const input of ['<manifest><application></application></manifest>','<manifest><queries><package android:name="com.android.fmradio" /></queries><application/></manifest>']){
  const xml=addFmQueries(input);expect(addFmQueries(xml)).toBe(xml);
  for(const name of FM_PACKAGES)expect(xml).toContain('<package android:name="'+name+'"');
  expect(xml.match(/<queries>/g)?.length).toBe(1);expect(xml).not.toContain("QUERY_ALL_PACKAGES");
 }
 const activity=registerFmActivity("super.onCreate(savedInstanceState);");expect(registerFmActivity(activity)).toBe(activity);
 expect(activity).toContain("registerPlugin(RihabFmRadioPlugin.class)");
});
test("FM handoff only opens preinstalled known enabled apps; no permission or tuner claims",()=>{
 const native=read("scripts/native/android/RihabFmRadioPlugin.java"),ui=read("src/components/LiveRadio.tsx");
 for(const name of FM_PACKAGES)expect(native).toContain('"'+name+'"');
 expect(native).toContain("ApplicationInfo.FLAG_SYSTEM|ApplicationInfo.FLAG_UPDATED_SYSTEM_APP");
 expect(native).toContain("getLaunchIntentForPackage(name)");
 expect(native).not.toContain("getInstalledApplications");
 expect(native).not.toContain("http");
 expect(ui).toContain('disconnect();setStatus("idle");setFmMessage("");setMode(next)');
 expect(ui).toContain('hidden={mode!=="online"}');
 expect(ui).toContain("await bridge.open()");
 expect(read("scripts/android-dev.mjs")).toContain("manifest = addFmQueries(manifest)");
});
