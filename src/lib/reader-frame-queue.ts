/** Keep only the newest pending scroll target; one frame per display tick.
 * Clock injection lets lifecycle and cancelled-frame behavior be tested. */
export function createReaderFrameQueue(clock:{
 request:(callback:()=>void)=>number;
 cancel:(id:number)=>void;
}){
 let frame:number|null=null,latest:(()=>void)|null=null,generation=0;
 return {
  enqueue(callback:()=>void){
   latest=callback;
   if(frame!==null)return;
   const epoch=++generation;
   frame=clock.request(()=>{
    if(epoch!==generation)return;
    frame=null;const run=latest;latest=null;run?.();
   });
  },
  cancel(){
   generation++;
   if(frame!==null)clock.cancel(frame);
   frame=null;latest=null;
  },
 };
}
export const createBrowserReaderFrameQueue=()=>createReaderFrameQueue({
 request:callback=>requestAnimationFrame(callback),
 cancel:id=>cancelAnimationFrame(id),
});
