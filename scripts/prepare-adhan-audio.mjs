import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync} from "node:fs";
import {join} from "node:path";
const voices=JSON.parse(readFileSync(new URL("../src/data/adhan-voices.json",import.meta.url),"utf8"));
export function verifyAdhanBytes(bytes,voice){
  if(bytes.length!==voice.bytes || bytes.subarray(0,4).toString()!=="OggS" || createHash("sha1").update(bytes).digest("hex")!==voice.sha1) throw new Error("Invalid original adhan recording: "+voice.id);
}
export function verifyAdhanAudio(directory){
  for(const voice of voices)verifyAdhanBytes(readFileSync(join(directory,voice.id+".ogg")),voice);
}
export async function prepareAdhanAudio(directory){
  mkdirSync(directory,{recursive:true});
  for(const voice of voices){
    const dest=join(directory,voice.id+".ogg");
    if(existsSync(dest)){try{verifyAdhanBytes(readFileSync(dest),voice);continue;}catch{/* restore original bytes */}}
    let last;
    for(let i=0;i<3;i++){
      try{
        const response=await fetch(voice.url,{headers:{"User-Agent":"RihabKhaliliyya/1.0 (https://github.com/Ahmedmadni/sufi-whispers)"},signal:AbortSignal.timeout(60000)});
        if(!response.ok)throw new Error("HTTP "+response.status);
        const bytes=Buffer.from(await response.arrayBuffer());
        verifyAdhanBytes(bytes,voice);
        writeFileSync(dest+".tmp",bytes);renameSync(dest+".tmp",dest);last=undefined;break;
      }catch(e){last=e;if(i<2)await new Promise(resolve=>setTimeout(resolve,2000*(i+1)));}
    }
    if(last)throw last;
  }
  verifyAdhanAudio(directory);
  writeFileSync(join(directory,"LICENSES.txt"),voices.map(v=>[v.title,v.author,v.license,v.licenseUrl,v.source,"Unmodified original recording."].join("\n")).join("\n\n")+"\n");
}
