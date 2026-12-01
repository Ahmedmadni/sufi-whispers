import {ADHAN_VOICES} from "./adhan-voices";
import recordings from "../data/egyptian-radio-adhan.json";
export const RADIO_ADHAN=recordings;
export function isRadioVoice(id:unknown):id is string {
 return typeof id==="string"&&RADIO_ADHAN.some(v=>v.id===id);
}
export function radioTitle(id:string){return RADIO_ADHAN.find(v=>v.id===id)?.title;}

const RADIO_KEY="rihab:radio-adhan-choice:v1";
export function readRadioChoice(storage:Pick<Storage,"getItem">):string{
 try{const id=storage.getItem(RADIO_KEY);return isRadioVoice(id)?id:"";}catch{return "";}
}
export function saveRadioChoice(storage:Pick<Storage,"setItem"|"removeItem">,id:string){
 if(id===""){storage.removeItem(RADIO_KEY);return;}
 if(!isRadioVoice(id))throw new Error("Unknown radio voice");
 storage.setItem(RADIO_KEY,id);
}

/** Do not silently attribute an unknown persisted id to a famous reciter. */
export function scheduledVoiceLabel(id:string):string{
 return radioTitle(id)??ADHAN_VOICES.find(v=>v.id===id)?.title??"تسجيل غير معروف";
}
export function describeVoiceSchedule(configured:readonly string[],selected:string,missing:readonly string[]){
 const ids=[...new Set(configured)];
 return {labels:ids.map(scheduledVoiceLabel),different:ids.length>0&&(ids.length!==1||ids[0]!==selected),missing:ids.filter(id=>missing.includes(id)).map(scheduledVoiceLabel)};
}
