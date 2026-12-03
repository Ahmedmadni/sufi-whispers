type NativeFm={status():Promise<{available:boolean}>;open():Promise<void>};
export function nativeFmRadio():NativeFm|null{
 if(typeof window==="undefined")return null;
 const cap=(window as Window&{Capacitor?:{getPlatform?:()=>string;Plugins?:{RihabFmRadio?:NativeFm};registerPlugin?:(name:string)=>NativeFm}}).Capacitor;
 return cap?.getPlatform?.()==="android"?cap.Plugins?.RihabFmRadio??cap.registerPlugin?.("RihabFmRadio")??null:null;
}
