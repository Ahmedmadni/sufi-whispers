import {test,expect} from "bun:test";
import {khatmaPartPages} from "../src/lib/khatma-part-pages";
test("ranges cover all 604 pages without gaps and only intended shared pages",()=>{
 let previousEnd=0;
 for(let p=1;p<=30;p++){
  const r=khatmaPartPages(p);
  expect(r.start).toBe(previousEnd+(p===7||p===26?0:1));
  expect(r.end).toBeGreaterThanOrEqual(r.start);
  previousEnd=r.end;
 }
 expect(previousEnd).toBe(604);
 expect(khatmaPartPages(30)).toEqual({start:582,end:604});
});
test("verified fallback includes all pages at audited boundary differences",()=>{
 expect(khatmaPartPages(6)).toEqual({start:102,end:121});
 expect(khatmaPartPages(7)).toEqual({start:121,end:141});
 expect(khatmaPartPages(10)).toEqual({start:182,end:201});
 expect(khatmaPartPages(11)).toEqual({start:202,end:221});
 expect(khatmaPartPages(25)).toEqual({start:482,end:502});
 expect(khatmaPartPages(26)).toEqual({start:502,end:521});
});
test("rejects invalid parts",()=>{for(const p of [0,31,1.5,NaN])expect(()=>khatmaPartPages(p)).toThrow();});
