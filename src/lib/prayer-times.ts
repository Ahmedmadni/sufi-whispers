import { validCoordinates, type Coordinates } from "./visit-tools";
export const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
export type Prayer = typeof PRAYERS[number];
export const PRAYER_LABELS: Record<Prayer | "sunrise", string> = {fajr:"الفجر",sunrise:"الشروق",dhuhr:"الظهر",asr:"العصر",maghrib:"المغرب",isha:"العشاء"};
export type Method = "egypt" | "umm-al-qura" | "mwl";
export type PrayerOptions = { method: Method; shadow: 1 | 2; ramadan: boolean; zone: string };
export type PrayerTimes = Record<Prayer | "sunrise", Date | null>;
const DAY = 86400000, MIN = 60000, rad = Math.PI / 180;
export function civilDate(now: Date, zone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {timeZone:zone,calendar:"gregory",numberingSystem:"latn",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const part = (name: string) => parts.find(p => p.type === name)?.value ?? "";
  return part("year")+"-"+part("month")+"-"+part("day");
}
export function addCivilDays(day: string, count: number): string {
  const d = new Date(day+"T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==day || !Number.isInteger(count)) throw new Error("Invalid civil date");
  return new Date(d.getTime()+count*DAY).toISOString().slice(0,10);
}
// Low-order astronomical approximation, not an official mosque timetable.
// Fractional-year solar position / equation of time: NOAA solar calculator.
function solar(t: number) {
  const d = new Date(t), year = d.getUTCFullYear();
  const first = Date.UTC(year,0,1), days = (Date.UTC(year+1,0,1)-first)/DAY;
  const g = 2*Math.PI/days*((t-first)/DAY-0.5);
  const eq = 229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  const dec = 0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  return {eq,dec};
}
export function calculatePrayerTimes(day: string, point: Coordinates, options: PrayerOptions): PrayerTimes {
  if (!validCoordinates(point) || !["egypt","umm-al-qura","mwl"].includes(options.method) || ![1,2].includes(options.shadow)) throw new Error("Invalid prayer settings");
  const nominal = Date.parse(addCivilDays(day,0)+"T00:00:00Z");
  const lat = point.latitude*rad;
  function transit(base: number) {
    let t = base+(720-4*point.longitude)*MIN;
    for(let i=0;i<3;i++) t = base+(720-4*point.longitude-solar(t).eq)*MIN;
    return t;
  }
  // The selected local civil date can straddle a UTC date near the dateline.
  const matchingBase = [nominal,nominal-DAY,nominal+DAY].find(b=>civilDate(new Date(transit(b)),options.zone)===day);
  if (matchingBase===undefined) throw new Error("No solar transit for selected local date");
  const base: number = matchingBase;
  const noon = transit(base);
  function event(altitude: (dec:number)=>number, direction: -1|1): Date|null {
    let t=noon;
    for(let i=0;i<4;i++){
      const {eq,dec}=solar(t);
      const ratio=(Math.sin(altitude(dec))-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec));
      if(!Number.isFinite(ratio)||ratio < -1||ratio > 1) return null;
      t=base+(720-4*point.longitude-eq+direction*4*Math.acos(ratio)/rad)*MIN;
    }
    return new Date(Math.round(t/MIN)*MIN);
  }
  const dawn = options.method==="egypt"?19.5:options.method==="umm-al-qura"?18.5:18;
  const dusk = options.method==="egypt"?17.5:17;
  const sunrise=event(()=>-0.833*rad,-1), maghrib=event(()=>-0.833*rad,1);
  return {
    fajr:event(()=>-dawn*rad,-1), sunrise,
    dhuhr:new Date(Math.ceil(noon/MIN)*MIN),
    asr:event(dec=>Math.atan(1/(options.shadow+Math.tan(Math.abs(lat-dec)))),1),
    maghrib, isha:options.method==="umm-al-qura"?(maghrib?new Date(maghrib.getTime()+(options.ramadan?120:90)*MIN):null):event(()=>-dusk*rad,1),
  };
}
export function prayerClock(time: Date|null, zone: string): string {
  return time ? new Intl.DateTimeFormat("ar",{timeZone:zone,hour:"2-digit",minute:"2-digit",hour12:false,numberingSystem:"arab"}).format(time) : "غير متاح";
}
