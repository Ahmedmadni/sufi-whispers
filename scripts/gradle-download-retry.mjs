import {spawn} from "node:child_process";
import {setTimeout as delay} from "node:timers/promises";

// Match the actual Gradle/Maven diagnostics, not an arbitrary HTTP status.
const transient=/(?:Received status code (?:429|50[0-4]) from server|HTTP response code: (?:429|50[0-4])|HTTPError: Response code (?:429|50[0-4])|Read timed out|Connection reset|ECONNRESET|ETIMEDOUT)/i;
export function gradleDownloadFailure(text){return transient.test(text);}
export async function retryGradleDownloads(run,{sleep=delay,warn=console.warn}={}){
 for(let attempt=1;attempt<=3;attempt++){
  const result=await run();
  if(result.status===0)return 0;
  if(result.signal||!result.transient||attempt===3)return result.status||1;
  warn("Transient Gradle download failure; retrying Gradle only ("+(attempt+1)+"/3).");
  await sleep(15000*attempt);
 }
 return 1;
}
export function spawnGradleAttempt(command,args,cwd){
 return new Promise((resolve,reject)=>{
  console.log("> "+command+" "+args.join(" "));
  const child=spawn(command,args,{cwd,shell:process.platform==="win32",stdio:["inherit","pipe","pipe"]});
  let temporary=false;
  for(const [stream,destination] of [[child.stdout,process.stdout],[child.stderr,process.stderr]]){
   let tail="";
   stream.setEncoding("utf8");
   stream.on("data",chunk=>{
    destination.write(chunk);
    const joined=tail+chunk;
    if(gradleDownloadFailure(joined))temporary=true;
    // Keep only a short rolling boundary, never a retained build log or credentials.
    tail=joined.slice(-256);
   });
  }
  child.once("error",reject);
  child.once("close",(status,signal)=>resolve({status,signal,transient:temporary}));
 });
}
