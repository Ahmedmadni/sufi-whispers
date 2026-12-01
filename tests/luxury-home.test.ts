import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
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
 expect(ui).toContain('@/assets/green-dome.jpg');
 expect(ui).toContain('search={{tab:"qibla"}}');
 const resume=readFileSync("src/components/ResumeBar.tsx","utf8");
 expect(resume).toContain('className="luxury-resume mx-auto w-full');
 expect(ui).toContain("<ResumeBar/>");
 expect(ui).toContain('search={{tab:"prayer"}}');
 expect(route).toContain("<HomeHero />");
 expect(css).not.toContain(".mushaf-text");expect(css).not.toContain(".react-pdf__Page");
 expect(readFileSync("mobile/main.tsx","utf8")).toContain("rihab-luxury-glass.css");
 expect(readFileSync("src/routes/__root.tsx","utf8")).toContain("rihab-luxury-glass.css");
});
