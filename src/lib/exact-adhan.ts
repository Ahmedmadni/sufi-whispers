import {validVoice} from "./adhan-voices";
import {isRadioVoice} from "./radio-adhan";
import {prayerNoticePlan} from "./prayer-notifications";
import type {Prayer,PrayerOptions} from "./prayer-times";
import {validCoordinates,type Coordinates} from "./visit-tools";
export type ExactEvent={id:number;at:number;voice:string};
export type ExactRenewalConfig=Coordinates & Pick<PrayerOptions,"method"|"shadow"|"zone"> & {enabled:Prayer[];voice:string};
type ExactNative={enableRenewal(options:{config:ExactRenewalConfig}):Promise<{count:number}>;alarmStatus():Promise<{allowed:boolean;count:number;continuous?:boolean;needsLocationRefresh?:boolean;configuredVoices?:string[];missingVoices?:string[];config?:unknown;nextAlarm?:unknown}>;openAlarmSettings():Promise<void>;scheduleAlarms(options:{events:ExactEvent[]}):Promise<{count:number}>;cancelAlarms():Promise<void>};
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

/** Validate a native saved configuration before exposing it as editable UI. */
export function parseExactRenewal(value:unknown):ExactRenewalConfig|null{
 if(!value||typeof value!=="object")return null;
 const x=value as Partial<ExactRenewalConfig>;
 if(typeof x.latitude!=="number"||typeof x.longitude!=="number"||!validCoordinates({latitude:x.latitude,longitude:x.longitude})||!(x.method==="egypt"||x.method==="umm-al-qura"||x.method==="mwl")||!(x.shadow===1||x.shadow===2)||typeof x.zone!=="string"||!Array.isArray(x.enabled)||!x.enabled.length||x.enabled.length>5||new Set(x.enabled).size!==x.enabled.length||!x.enabled.every(p=>["fajr","dhuhr","asr","maghrib","isha"].includes(p))||typeof x.voice!=="string"||(!validVoice(x.voice)&&!isRadioVoice(x.voice)))return null;
 try{new Intl.DateTimeFormat("en",{timeZone:x.zone});}catch{return null;}
 return {latitude:x.latitude,longitude:x.longitude,method:x.method,shadow:x.shadow,zone:x.zone,enabled:[...x.enabled],voice:x.voice};
}
