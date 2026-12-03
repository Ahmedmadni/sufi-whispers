/** Bounded initial connection and rebuffering; never retries or restarts audio. */
export const RADIO_CONNECTION_TIMEOUT_MS=20000;
export function createRadioWatchdog(schedule:(callback:()=>void,delay:number)=>number,cancel:(id:number)=>void){
 let timer:number|undefined;
 let generation=0;
 function clear(){
  generation++;
  if(timer!==undefined){cancel(timer);timer=undefined;}
 }
 function arm(onTimeout:()=>void){
  // Repeated waiting events cannot extend the original buffering deadline.
  if(timer!==undefined)return;
  const token=++generation;
  timer=schedule(()=>{
   if(token!==generation)return;
   timer=undefined;generation++;
   onTimeout();
  },RADIO_CONNECTION_TIMEOUT_MS);
 }
 return {arm,clear};
}
