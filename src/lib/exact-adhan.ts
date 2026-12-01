import {validVoice} from "./adhan-voices";
import {isRadioVoice} from "./radio-adhan";
import {prayerNoticePlan} from "./prayer-notifications";
import type {Prayer,PrayerOptions} from "./prayer-times";
import type {Coordinates} from "./visit-tools";
export type ExactEvent={id:number;at:number;voice:string};
export type ExactRenewalConfig=Coordinates & Pick<PrayerOptions,"method"|"shadow"|"zone"> & {enabled:Prayer[];voice:string};
type ExactNative={enableRenewal(options:{config:ExactRenewalConfig}):Promise<{count:number}>;alarmStatus():Promise<{allowed:boolean;count:number;continuous?:boolean;needsLocationRefresh?:boolean;configuredVoices?:string[];missingVoices?:string[]}>;openAlarmSettings():Promise<void>;scheduleAlarms(options:{events:ExactEvent[]}):Promise<{count:number}>;cancelAlarms():Promise<void>};
export function exactAdhan():ExactNative|null{
 if(typeof window==="undefined")return null;
 const cap=(window as Window&{Capacitor?:{getPlatform?:()=>string;Plugins?:{RihabAdhan?:ExactNative};registerPlugin?:(name:string)=>ExactNative}}).Capacitor;
 return cap?.getPlatform?.()==="android"?cap.Plugins?.RihabAdhan??cap.registerPlugin?.("RihabAdhan")??null:null;
}
export function exactAdhanPlan(point:Coordinates,options:PrayerOptions,enabled:Prayer[],voice:string,now=new Date()):ExactEvent[]{
 if(!validVoice(voice)&&!isRadioVoice(voice))throw new Error("Unknown recording");
 // Fajr remains on the ordinary reminder path until an authentic Fajr voice is approved.
 return prayerNoticePlan(point,options,enabled.filter(p=>p!=="fajr"),now,isRadioVoice(voice)?undefined:voice)
 .filter(n=>n.schedule.at.getTime()>now.getTime()+30000)
 .map(n=>({id:n.id+1000,at:n.schedule.at.getTime(),voice}));
}
