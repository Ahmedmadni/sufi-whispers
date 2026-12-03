import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {createRadioWatchdog,RADIO_CONNECTION_TIMEOUT_MS} from "../src/lib/live-radio-watchdog";
function fixture(){
 let id=0,expired=0;
 const callbacks=new Map<number,()=>void>(),cancelled:number[]=[];
 const watchdog=createRadioWatchdog((callback,delay)=>{
  expect(delay).toBe(20000);const key=id++;callbacks.set(key,callback);return key;
 },key=>{cancelled.push(key);});
 const arm=()=>watchdog.arm(()=>{expired++;});
 return {watchdog,callbacks,cancelled,arm,expired:()=>expired};
}
test("initial connection and later buffering each have a bounded independent deadline",()=>{
 const f=fixture();expect(RADIO_CONNECTION_TIMEOUT_MS).toBe(20000);
 f.arm();f.arm();expect(f.callbacks.size).toBe(1);
 f.watchdog.clear();expect(f.cancelled).toEqual([0]);
 f.arm();f.arm();expect(f.callbacks.size).toBe(2);
 f.callbacks.get(0)!();expect(f.expired()).toBe(0);
 f.callbacks.get(1)!();expect(f.expired()).toBe(1);
 f.callbacks.get(1)!();expect(f.expired()).toBe(1);
});
test("stop, station change, FM switch or successful playback invalidate even a queued stale timeout",()=>{
 const f=fixture();f.arm();f.watchdog.clear();f.watchdog.clear();
 f.callbacks.get(0)!();expect(f.expired()).toBe(0);
 f.arm();f.watchdog.clear();f.arm();
 f.callbacks.get(1)!();expect(f.expired()).toBe(0);
 f.callbacks.get(2)!();expect(f.expired()).toBe(1);
});
test("player re-arms only while buffering and clears on playback, disconnect and unmount",()=>{
 const ui=readFileSync("src/components/LiveRadio.tsx","utf8");
 expect(ui).toContain('setStatus("connecting");armTimeout();');
 expect(ui).toContain('clearTimer();setStatus("playing")');
 expect(ui).toContain("attempt.current++;clearTimer();");
 expect(ui).toContain("attempt.current++;connection.clear();");
 expect(ui).toContain('if(id===attempt.current){disconnect();setStatus("error");}');
 expect(ui).toContain('if(audio.current?.getAttribute("src")&&audio.current.ended)');
});
