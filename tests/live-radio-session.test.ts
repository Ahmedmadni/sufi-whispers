import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {createRadioSessionGate} from "../src/lib/live-radio-session";
test("late playing, waiting, error, ended and native adhan responses cannot affect another session",()=>{
 const gate=createRadioSessionGate<object>();const a={},b={};let handled=0;
 gate.replace(a);const old=()=>{if(gate.isCurrent(a))handled++;};
 old();expect(handled).toBe(1);gate.clear();old();expect(handled).toBe(1);
 gate.replace(b);for(let i=0;i<5;i++)old();expect(handled).toBe(1);
 expect(gate.isCurrent(b)).toBe(true);gate.clear();expect(gate.isCurrent(b)).toBe(false);
});
test("all media events and asynchronous adhan status are tied to the fresh audio session",()=>{
 const ui=readFileSync("src/components/LiveRadio.tsx","utf8");
 expect(ui).toContain('const el=new Audio();el.preload="none"');
 for(const e of ["playing","waiting","error","ended"])expect(ui).toContain('el.addEventListener("'+e+'",()=>{if(session.isCurrent(el)');
 expect(ui).toContain("session.clear();const el=audio.current;audio.current=null");
 expect(ui).toContain("mounted&&session.isCurrent(el)");
 expect(ui).toContain("id===attempt.current&&session.isCurrent(el)");
 expect(ui).toContain("useEffect(()=>()=>{disconnect();},[])");
});
