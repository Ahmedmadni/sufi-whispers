import {test,expect} from "bun:test";
import {addCivilDays,calculatePrayerTimes,civilDate,PRAYERS} from "../src/lib/prayer-times";
import {prayerNoticePlan,replacePrayerNotices,cancelPrayerNotices} from "../src/lib/prayer-notifications";
const point={latitude:30.0444,longitude:31.2357};
const opts={method:"egypt",shadow:1,ramadan:false,zone:"Africa/Cairo"} as const;
test("Egypt winter/summer times ordered, use actual timezone and leap dates",()=>{
 for(const day of ["2026-12-01","2026-06-21","2028-02-29"]){
  const t=calculatePrayerTimes(day,point,opts);
  const dates=[t.fajr,t.sunrise,t.dhuhr,t.asr,t.maghrib,t.isha];
  expect(dates.every(Boolean)).toBe(true);
  expect(dates.map(d=>d!.getTime())).toEqual(dates.map(d=>d!.getTime()).sort((a,b)=>a-b));
  expect(civilDate(t.dhuhr!,opts.zone)).toBe(day);
 }
 expect(addCivilDays("2028-02-28",1)).toBe("2028-02-29");
 expect(()=>addCivilDays("2026-02-30",0)).toThrow();
 expect(civilDate(new Date("2026-06-20T21:30:00Z"),"Africa/Cairo")).toBe("2026-06-21");
});
test("Saudi Ramadan interval, Hanafi later Asr, polar null",()=>{
 const sa={latitude:24.7136,longitude:46.6753};
 const o={...opts,method:"umm-al-qura",zone:"Asia/Riyadh"} as const;
 const t=calculatePrayerTimes("2026-12-01",sa,o);
 const h=calculatePrayerTimes("2026-12-01",sa,{...o,shadow:2,ramadan:true});
 expect(t.isha!.getTime()-t.maghrib!.getTime()).toBe(90*60000);
 expect(h.isha!.getTime()-h.maghrib!.getTime()).toBe(120*60000);
 expect(h.asr!.getTime()).toBeGreaterThan(t.asr!.getTime());
 expect(calculatePrayerTimes("2026-06-21",{latitude:78,longitude:15},{...opts,zone:"Arctic/Longyearbyen"}).sunrise).toBeNull();
});
test("dateline civil date and future-only unique notification IDs",()=>{
 const nz=calculatePrayerTimes("2026-12-01",{latitude:-36.85,longitude:174.76},{...opts,zone:"Pacific/Auckland"});
 expect(civilDate(nz.dhuhr!,"Pacific/Auckland")).toBe("2026-12-01");
 const now=new Date("2026-12-01T12:00:00Z");
 const notices=prayerNoticePlan(point,opts,["asr","isha"],now);
 expect(notices.length).toBeGreaterThan(0);expect(notices.length).toBeLessThanOrEqual(14);
 expect(new Set(notices.map(n=>n.id)).size).toBe(notices.length);
 expect(notices.every(n=>n.schedule.at>now&&!n.isExactNotification&&n.id>=41000)).toBe(true);
});
test("permission refusal preserves old alerts; partial failure clears prayer IDs only",async()=>{
 let pending=[904,922,41000],granted=false;
 const native={checkPermissions:async()=>({display:granted?"granted":"denied"}),requestPermissions:async()=>({display:"denied"}),getPending:async()=>({notifications:pending.map(id=>({id}))}),cancel:async({notifications}:{notifications:{id:number}[]})=>{pending=pending.filter(id=>!notifications.some(n=>n.id===id));},schedule:async()=>{pending.push(41000);}};
 const plan=prayerNoticePlan(point,opts,[...PRAYERS],new Date("2026-12-01T00:00:00Z"));
 await expect(replacePrayerNotices(native,plan)).rejects.toThrow();expect(pending).toEqual([904,922,41000]);
 granted=true;await expect(replacePrayerNotices(native,plan)).rejects.toThrow();expect(pending).toEqual([904,922]);
 await cancelPrayerNotices(native);expect(pending).toEqual([904,922]);
});
