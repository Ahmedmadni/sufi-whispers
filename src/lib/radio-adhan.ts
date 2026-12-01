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
