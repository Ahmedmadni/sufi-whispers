import {expect,test} from "bun:test";
import {calculatePrayerTimes} from "../src/lib/prayer-times";
// Egyptian General Authority for Survey, daily table for 2026-12-01,
// https://www.esa.gov.eg/praytimes.aspx (retrieved 2026-12-01).
// Independent historical snapshot; not a live official timetable.
const fixtures=[
 {city:"Cairo",latitude:30.0444,longitude:31.2357,official:[301,393,704,875,1015,1097]},
 {city:"Alexandria",latitude:31.2001,longitude:29.9187,official:[308,401,709,878,1017,1100]},
 {city:"Beni Suef",latitude:29.0661,longitude:31.0994,official:[301,392,705,878,1017,1099]},
 {city:"Tanta",latitude:30.7865,longitude:31.0004,official:[303,396,705,875,1014,1097]},
];
const fmt=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
test("Egyptian official daily reference: six times in four cities within one minute",()=>{
 for(const f of fixtures){
  const times=calculatePrayerTimes("2026-12-01",f,{method:"egypt",shadow:1,ramadan:false,zone:"Africa/Cairo"});
  const values=["fajr","sunrise","dhuhr","asr","maghrib","isha"] as const;
  values.forEach((p,i)=>{
   expect(times[p]).not.toBeNull();
   const [h,m]=fmt.format(times[p]!).split(":").map(Number);
   expect(Math.abs(h*60+m-f.official[i])).toBeLessThanOrEqual(1);
  });
 }
});
