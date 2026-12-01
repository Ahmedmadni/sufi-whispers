import {expect,test} from "bun:test";
import {ADHAN_VOICES,readVoice,saveVoice,voiceAudioUrl,validVoice} from "../src/lib/adhan-voices";
import {verifyAdhanBytes} from "../scripts/prepare-adhan-audio.mjs";
test("licensed original recordings with fixed metadata and local mobile paths",()=>{
 expect(ADHAN_VOICES.length).toBe(2);
 for(const v of ADHAN_VOICES){
  expect(v.sha1).toMatch(/^[a-f0-9]{40}$/);
  expect(v.bytes).toBeGreaterThan(100000);
  expect(voiceAudioUrl(v.id,true)).toBe("/audio/adhan/"+v.id+".ogg");
  expect(new URL(voiceAudioUrl(v.id,false)).hostname).toBe("upload.wikimedia.org");
  expect(()=>verifyAdhanBytes(Buffer.from("OggS fake recording"),v)).toThrow();
 }
 expect(validVoice("../other")).toBe(false);
 expect(()=>voiceAudioUrl("bad",true)).toThrow();
});
test("voice preference rejects unknown values",()=>{
 let stored="";
 const storage={getItem:()=>stored,setItem:(_key:string,value:string)=>{stored=value;}};
 expect(readVoice(storage)).toBe(ADHAN_VOICES[0].id);
 saveVoice(storage,"azan");expect(readVoice(storage)).toBe("azan");
 expect(()=>saveVoice(storage,"unknown")).toThrow();
});
