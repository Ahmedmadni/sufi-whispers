import {ADHAN_VOICES} from "./adhan-voices";
export const SYSTEM_SOUND="system";
export type AdhanChannel={id:string;name:string;description:string;importance:4;sound?:string};
export function adhanChannel(voice:string):AdhanChannel{
 const common={description:"تنبيهات مواقيت الصلاة — رحاب الخليلية",importance:4 as const};
 if(voice===SYSTEM_SOUND)return {...common,id:"rihab-prayer-system-v1",name:"الصلاة — صوت النظام"};
 const info=ADHAN_VOICES.find(v=>v.id===voice);
 if(!info)throw new Error("Unknown adhan voice");
 return {...common,id:"rihab-adhan-"+info.id+"-v1",name:info.title,sound:"rihab_adhan_"+info.id+".ogg"};
}
type ChannelNative={
 createChannel(channel:AdhanChannel):Promise<void>;
 listChannels():Promise<{channels:Array<{id:string;importance?:number;sound?:string}>}>;
};
export async function ensureAdhanChannel(native:ChannelNative,voice:string){
 const channel=adhanChannel(voice);
 await native.createChannel(channel);
 const found=(await native.listChannels()).channels.find(c=>c.id===channel.id);
 if(!found)throw new Error("تعذر إنشاء قناة تنبيهات الصلاة.");
 if(found.importance===0)throw new Error("قناة التنبيهات معطلة في إعدادات Android. فعّلها أولًا.");
 return channel;
}
