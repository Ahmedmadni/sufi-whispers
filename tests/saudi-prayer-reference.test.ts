import {expect,test} from "bun:test";
import {calculatePrayerTimes} from "../src/lib/prayer-times";
// Independent computed timetable, not an official government publication.
// https://muminapp.com/ar/mawaqit-al-salat/saudi-arabia
// Snapshot retrieved 2026-12-01, Umm al-Qura method, standard Asr.
// Cross-checked against https://ar.assabile.com/prayer-times/saudi-arabia
// Published reference tables differ by up to one minute.
const fixtures=[
 {city:"Riyadh",latitude:24.7136,longitude:46.6753,reference:[298,381,702,884,1024,1114]},
 {city:"Makkah",latitude:21.3891,longitude:39.8579,reference:[321,402,730,916,1057,1147]},
 {city:"Madinah",latitude:24.4672,longitude:39.6111,reference:[326,409,731,912,1053,1143]},
 {city:"Jeddah",latitude:21.4858,longitude:39.1925,reference:[324,405,732,918,1060,1150]},
 {city:"Dammam",latitude:26.4207,longitude:50.0888,reference:[286,370,689,867,1007,1097]},
];
const fmt=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Riyadh",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
test("Umm al-Qura calculated reference: 30 Saudi values within one minute",()=>{
 for(const f of fixtures){
  const times=calculatePrayerTimes("2026-12-01",f,{method:"umm-al-qura",shadow:1,ramadan:false,zone:"Asia/Riyadh"});
  const keys=["fajr","sunrise","dhuhr","asr","maghrib","isha"] as const;
  keys.forEach((p,i)=>{
   expect(times[p]).not.toBeNull();
   const [h,m]=fmt.format(times[p]!).split(":").map(Number);
   expect(Math.abs(h*60+m-f.reference[i])).toBeLessThanOrEqual(1);
  });
 }
});
