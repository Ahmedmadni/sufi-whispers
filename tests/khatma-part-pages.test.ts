import {test,expect} from "bun:test";
import {khatmaPartPages} from "../src/lib/khatma-part-pages";
test("ranges cover all 604 pages without gaps",()=>{
 let next=1;
 for(let p=1;p<=30;p++){const r=khatmaPartPages(p);expect(r.start).toBe(next);expect(r.end).toBeGreaterThanOrEqual(r.start);next=r.end+1;}
 expect(next).toBe(605);
 expect(khatmaPartPages(30)).toEqual({start:582,end:604});
});
test("rejects invalid parts",()=>{for(const p of [0,31,1.5,NaN])expect(()=>khatmaPartPages(p)).toThrow();});
