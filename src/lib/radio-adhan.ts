import recordings from "../data/egyptian-radio-adhan.json";
export const RADIO_ADHAN=recordings;
export function isRadioVoice(id:unknown):id is string {
 return typeof id==="string"&&RADIO_ADHAN.some(v=>v.id===id);
}
export function radioTitle(id:string){return RADIO_ADHAN.find(v=>v.id===id)?.title;}
