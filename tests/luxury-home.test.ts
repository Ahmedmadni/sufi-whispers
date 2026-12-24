import {expect,test} from "bun:test";
import {readFileSync,statSync} from "node:fs";
import {nextHomePrayer} from "../src/lib/home-prayer";
import type {RenewalSettings} from "../src/lib/prayer-renewal";
const saved:RenewalSettings={point:{latitude:24.7136,longitude:46.6753},options:{method:"umm-al-qura",shadow:1,ramadan:false,zone:"Asia/Riyadh"},enabled:["fajr","dhuhr"],voice:"system",deviceZone:"Asia/Riyadh",lastDay:"2026-12-01",paused:false};
test("home card never invents a location or uses paused travel settings",()=>{
 const now=new Date("2026-12-01T20:00:00Z");
 expect(nextHomePrayer(null,now,"Asia/Riyadh")).toBeNull();
 expect(nextHomePrayer(saved,now,"Africa/Cairo")).toBeNull();
 expect(nextHomePrayer({...saved,paused:true},now,"Asia/Riyadh")).toBeNull();
 const next=nextHomePrayer(saved,now,"Asia/Riyadh");
 expect(next?.prayer).toBe("fajr");expect(next!.remainingMs).toBeGreaterThan(0);
});
test("home identity preserves verified media and uses actual destinations",()=>{
 const ui=readFileSync("src/components/LuxuryHome.tsx","utf8");
 const css=readFileSync("src/rihab-luxury-glass.css","utf8");
 const route=readFileSync("src/routes/index.tsx","utf8");
 for(const value of ["#0E2B24","#1F4D41","#2E6B5D","#D4AA62","#F5F7F4","#FFFFFF"])expect(css).toContain(value);
 expect(ui).toContain('@/assets/green-dome-home-768.webp');
 expect(ui).toContain('@/assets/green-dome-home-1280.webp');
 expect(ui).not.toContain('makkah-prayer');
 expect(ui).toContain('<h1 id="rihab-home-title">');
 expect(ui).toContain('search={{tab:"qibla"}}');
 const resume=readFileSync("src/components/ResumeBar.tsx","utf8");
 expect(resume).toContain('className="luxury-resume mx-auto w-full');
 expect(ui).toContain("<ResumeBar/>");
 expect(ui).toContain('search={{tab:"prayer"}}');
 expect(route).toContain("associationOpened && <HomeHero />");
 expect(css).not.toContain(".mushaf-text");expect(css).not.toContain(".react-pdf__Page");
 expect(readFileSync("mobile/main.tsx","utf8")).toContain("rihab-luxury-glass.css");
 expect(readFileSync("src/routes/__root.tsx","utf8")).toContain("rihab-luxury-glass.css");
});


import {createHomePrayerPoll} from "../src/lib/home-prayer-poll";
test("home polling stops the actual timer while hidden and rejects stale native results",async()=>{
 let tick:(()=>void)|null=null,clears=0,starts=0;
 const checks:(()=>boolean)[]=[],finish:(()=>void)[]=[];
 const poll=createHomePrayerPoll(isCurrent=>new Promise<void>(resolve=>{checks.push(isCurrent);finish.push(resolve);}),{
  set:fn=>{starts++;tick=fn;return starts;},clear:()=>{clears++;tick=null;},
 });
 poll.setVisible(false);expect(starts).toBe(0);
 poll.setVisible(true);expect(starts).toBe(1);expect(checks).toHaveLength(1);
 await poll.refresh();expect(checks).toHaveLength(1);
 poll.setVisible(false);expect(tick).toBeNull();expect(clears).toBe(1);expect(checks[0]()).toBe(false);
 poll.setVisible(true);expect(starts).toBe(2);expect(checks).toHaveLength(1);
 finish[0]();await Promise.resolve();expect(checks).toHaveLength(2);expect(checks[1]()).toBe(true);
 poll.dispose();expect(clears).toBe(2);expect(checks[1]()).toBe(false);
 finish[1]();await Promise.resolve();await poll.refresh();expect(checks).toHaveLength(2);
});
test("foreground polling resumes immediate refresh and does not stack intervals",async()=>{
 let starts=0,clears=0,calls=0;const callbacks:(()=>void)[]=[];
 const poll=createHomePrayerPoll(async current=>{if(current())calls++;},{set:fn=>{callbacks.push(fn);return ++starts;},clear:()=>{clears++;}});
 poll.setVisible(true);await Promise.resolve();poll.setVisible(true);
 expect(starts).toBe(1);expect(calls).toBe(1);
 callbacks[0]();await Promise.resolve();expect(calls).toBe(2);
 poll.setVisible(false);callbacks[0]();expect(calls).toBe(2);
 poll.setVisible(true);await Promise.resolve();expect(calls).toBe(3);expect(starts).toBe(2);
 poll.dispose();expect(clears).toBe(2);
});

test("the responsive opening photo fits its mobile and desktop media budgets",()=>{
 expect(statSync("src/assets/green-dome-home-768.webp").size).toBeLessThan(50*1024);
 expect(statSync("src/assets/green-dome-home-1280.webp").size).toBeLessThan(95*1024);
});
