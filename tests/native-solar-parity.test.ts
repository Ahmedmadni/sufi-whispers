import {test,expect} from "bun:test";
import {spawnSync} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {calculatePrayerTimes,PRAYERS,type PrayerOptions} from "../src/lib/prayer-times";
test("native Java and TypeScript prayer engines agree across seasons, zones and methods",()=>{
 const javac=spawnSync("javac",["-version"],{encoding:"utf8"});
 if(javac.error&&!process.env.CI){console.warn("JDK unavailable locally; parity required in CI");return;}
 expect(javac.status).toBe(0);
 const dir=mkdtempSync(join(tmpdir(),"rihab-solar-"));
 try{
  const compiled=spawnSync("javac",["-d",dir,"scripts/native/android/RihabSolarTimes.java","tests/java/RihabSolarParity.java"],{encoding:"utf8"});
  if(compiled.status!==0)throw new Error(compiled.stderr||"Java compiler failed");
  const cases=[
   {latitude:30.0444,longitude:31.2357,zone:"Africa/Cairo",method:"egypt"},
   {latitude:24.7136,longitude:46.6753,zone:"Asia/Riyadh",method:"umm-al-qura"},
   {latitude:51.5074,longitude:-.1278,zone:"Europe/London",method:"mwl"},
   {latitude:-36.85,longitude:174.76,zone:"Pacific/Auckland",method:"mwl"},
   {latitude:78,longitude:15,zone:"Arctic/Longyearbyen",method:"mwl"},
  ] as const;
  const fixtures=cases.flatMap(c=>["2026-01-01","2026-03-20","2026-04-24","2026-06-21","2026-10-30","2026-12-31","2028-02-29"].flatMap(day=>([1,2] as const).flatMap(shadow=>[false,true].map(ramadan=>({c,day,shadow,ramadan})))));
  const input=fixtures.map(({c,day,shadow,ramadan})=>[day,c.latitude,c.longitude,c.zone,c.method,shadow,ramadan].join("|")).join("\n")+"\n";
  const java=spawnSync("java",["-cp",dir,"com.rihabalkhaliliyya.app.RihabSolarParity"],{encoding:"utf8",input});
  if(java.status!==0)throw new Error(java.stderr||"Native solar harness failed");
  const rows=java.stdout.trim().split("\n");expect(rows.length).toBe(fixtures.length);
  fixtures.forEach(({c,day,shadow,ramadan},i)=>{
   const options:PrayerOptions={method:c.method,zone:c.zone,shadow,ramadan};
   const expected=calculatePrayerTimes(day,c,options);
   expect(rows[i].split(",").map(Number)).toEqual(PRAYERS.map(p=>expected[p]?.getTime()??-1));
  });
 }finally{rmSync(dir,{recursive:true,force:true});}
},30000);
