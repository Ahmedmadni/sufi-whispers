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
