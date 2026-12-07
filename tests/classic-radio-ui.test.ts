import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {LIVE_STATIONS,liveSource,stepStation} from "../src/data/live-radio";
const read=(p:string)=>readFileSync(p,"utf8");
test("radio route opens live player, not local archive or scheduler",()=>{
 const route=read("src/routes/radio.tsx");expect(route).toContain("<LiveRadio");expect(route).not.toContain("RadioAdhanLibrary");expect(route).not.toContain("scheduleAlarms");expect(route).toContain('search={{tab:"prayer"}}');
 expect(read("src/components/LuxuryHome.tsx")).toContain('to="/radio"');
});
test("stations use HTTPS and choose supported streams without storing audio",()=>{
 expect(LIVE_STATIONS.length).toBe(2);expect(liveSource(0,true)?.url).toBe(LIVE_STATIONS[0].hls);expect(liveSource(0,false)?.relay).toBe(true);expect(liveSource(1,false)).toBeNull();expect(stepStation(0,-1)).toBe(1);expect(stepStation(1,1)).toBe(0);
 for(const s of LIVE_STATIONS){expect(new URL(s.hls).protocol).toBe("https:");expect(new URL(s.official).protocol).toBe("https:");}
 const ui=read("src/components/LiveRadio.tsx");expect(ui).toContain('el.preload="none"');expect(ui).toContain('el.removeAttribute("src")');expect(ui).toContain('el.addEventListener("playing"');expect(ui).toContain("el.play()");expect(ui).not.toContain("localStorage");expect(ui).not.toContain("fetch(");
});
