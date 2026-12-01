import {mkdirSync,readFileSync,copyFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {verifyAdhanBytes} from "./prepare-adhan-audio.mjs";
const voices=JSON.parse(readFileSync(new URL("../src/data/adhan-voices.json",import.meta.url),"utf8"));
export function installAndroidAdhanAudio(source=resolve("dist-mobile/audio/adhan"),destination=resolve("android/app/src/main/res/raw")){
 mkdirSync(destination,{recursive:true});
 for(const voice of voices){
  if(!/^[a-z][a-z0-9_]*$/.test(voice.id))throw new Error("Invalid native resource name");
  const path=join(source,voice.id+".ogg");
  verifyAdhanBytes(readFileSync(path),voice);
  const target=join(destination,"rihab_adhan_"+voice.id+".ogg");
  copyFileSync(path,target);
  verifyAdhanBytes(readFileSync(target),voice);
 }
}
