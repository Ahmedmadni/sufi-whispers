export type PlaybackState="idle"|"starting"|"playing"|"completed"|"interrupted"|"blocked"|"error";
type NativeAdhan={listRadioVoices():Promise<{ids:string[]}>;importRadioVoice(options:{id:string;authorized:boolean}):Promise<void>;removeRadioVoice(options:{id:string}):Promise<void>;play(options:{voice:string}):Promise<void>;stop():Promise<void>;status():Promise<{state:PlaybackState}>};
export function nativeAdhan():NativeAdhan|null{
 if(typeof window==="undefined")return null;
 const cap=(window as Window & {Capacitor?:{getPlatform?:()=>string;Plugins?:{RihabAdhan?:NativeAdhan};registerPlugin?:(name:string)=>NativeAdhan}}).Capacitor;
 return cap?.getPlatform?.()==="android"?cap.Plugins?.RihabAdhan??cap.registerPlugin?.("RihabAdhan")??null:null;
}
export const playbackLabels:Record<PlaybackState,string>={
 idle:"متوقف",starting:"جارٍ بدء التشغيل",playing:"يعمل التسجيل الكامل",completed:"انتهى التسجيل",interrupted:"توقف بسبب فقدان التركيز الصوتي",blocked:"التشغيل محجوب بسبب إعدادات الصوت أو الإشعارات",error:"تعذر التشغيل",
};
