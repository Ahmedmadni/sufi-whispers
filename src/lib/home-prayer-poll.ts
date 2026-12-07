/** One foreground poll at a time. An old native result must never overwrite
 * the fresh view after hiding, resuming or unmounting the home screen. */
export function createHomePrayerPoll(run:(isCurrent:()=>boolean)=>Promise<void>,clock:{
 set: (tick:()=>void)=>number; clear:(id:number)=>void;
}){
 let visible=false,disposed=false,running=false,pending=false,generation=0;
 let timer:number|null=null;
 const stopTimer=()=>{if(timer!==null){clock.clear(timer);timer=null;}};
 const refresh=async():Promise<void>=>{
  if(disposed||!visible||running)return;
  running=true;const epoch=generation;
  try{await run(()=>!disposed&&visible&&epoch===generation);}
  finally{
   running=false;
   if(pending){pending=false;void refresh();}
  }
 };
 return {
  refresh,
  setVisible(next:boolean){
   if(disposed||visible===next)return;
   visible=next;generation++;stopTimer();
   if(next){
    timer=clock.set(()=>{void refresh();});
    if(running)pending=true;else void refresh();
   }else pending=false;
  },
  dispose(){disposed=true;visible=false;pending=false;generation++;stopTimer();},
 };
}
