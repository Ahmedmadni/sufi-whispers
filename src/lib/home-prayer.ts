import {addCivilDays,calculatePrayerTimes,civilDate,PRAYERS,type Prayer} from "./prayer-times";
import type {RenewalSettings} from "./prayer-renewal";
/** Home never guesses a location or displays mock design times. */
export function nextHomePrayer(settings:RenewalSettings|null,now:Date,deviceZone:string):{prayer:Prayer;at:Date;zone:string;remainingMs:number}|null{
 if(!settings||settings.paused||settings.deviceZone!==deviceZone)return null;
 try{
  const today=civilDate(now,settings.options.zone);
  const candidates=[today,addCivilDays(today,1)].flatMap(day=>{
   const times=calculatePrayerTimes(day,settings.point,settings.options);
   return PRAYERS.flatMap(prayer=>{const at=times[prayer];return at&&at.getTime()>now.getTime()?[{prayer,at,zone:settings.options.zone,remainingMs:at.getTime()-now.getTime()}]:[];});
  });
  return candidates.sort((a,b)=>a.at.getTime()-b.at.getTime())[0]??null;
 }catch{return null;}
}

export type HomeAlarmStatus={allowed:boolean;count:number;continuous?:boolean;needsLocationRefresh?:boolean;configuredVoices?:string[];missingVoices?:string[];nextAlarm?:unknown};
/** A saved exact schedule wins over estimated ordinary prayer times, even if
 * permission or an unavailable recording prevents the next alarm from playing. */
export function hasNativeSchedule(status:HomeAlarmStatus):boolean{
 return !!(status.continuous||status.needsLocationRefresh||status.count>0||status.configuredVoices?.length||status.missingVoices?.length);
}
/** Native schedule is authoritative; do not approximate a scheduled alarm in JS. */
export function nextNativeHomePrayer(status:HomeAlarmStatus,now:Date):({prayer:Prayer;at:Date;zone:string;remainingMs:number;system:boolean})|null{
 if(!status.allowed||status.needsLocationRefresh||!(status.count>0)||status.missingVoices?.length)return null;
 const v=status.nextAlarm;
 if(!v||typeof v!=="object")return null;
 const x=v as {prayer?:Prayer;at?:number;zone?:string;system?:boolean};
 if(!x.prayer||!PRAYERS.includes(x.prayer)||typeof x.at!=="number"||!Number.isFinite(x.at)||x.at<=now.getTime()||x.at>now.getTime()+8*86400000||typeof x.zone!=="string"||typeof x.system!=="boolean")return null;
 try{civilDate(now,x.zone);}catch{return null;}
 return {prayer:x.prayer,at:new Date(x.at),zone:x.zone,remainingMs:x.at-now.getTime(),system:x.system};
}
