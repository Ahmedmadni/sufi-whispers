import voices from "../data/adhan-voices.json";
export const ADHAN_VOICES=voices;
const KEY="rihab:adhan-preview-voice:v1";
export function validVoice(id:unknown){return typeof id==="string"&&voices.some(v=>v.id===id);}
export function readVoice(storage:Pick<Storage,"getItem">):string {
 try{const id=storage.getItem(KEY);return validVoice(id)?id!:voices[0].id;}catch{return voices[0].id;}
}
export function saveVoice(storage:Pick<Storage,"setItem">,id:string){
 if(!validVoice(id))throw new Error("Unknown adhan voice");
 storage.setItem(KEY,id);
}
export function voiceAudioUrl(id:string,offline:boolean):string{
 const v=voices.find(v=>v.id===id);if(!v)throw new Error("Unknown adhan voice");
 return offline?"/audio/adhan/"+v.id+".ogg":v.url;
}
