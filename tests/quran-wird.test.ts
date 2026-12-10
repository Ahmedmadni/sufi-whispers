import { expect, test } from "bun:test";
import { initialQuranWird, wirdRange, completeQuranWird, validateQuranWird } from "../src/lib/quran-wird";
test("daily page is bounded and stable", () => {
  const state = initialQuranWird();
  const day = "2026-12-10";
  const range = wirdRange(state, day);
  expect(range.start).toBeGreaterThanOrEqual(1);
  expect(range.end).toBeLessThanOrEqual(604);
  expect(wirdRange(completeQuranWird(state,day),day).done).toBe(true);
});
test("khatma completes once per day and never exceeds 604", () => {
  const state = {...initialQuranWird(), mode:"khatma" as const, completed:600, pagesPerDay:20};
  const next = completeQuranWird(state,"2026-12-10");
  expect(next.completed).toBe(604);
  expect(completeQuranWird(next,"2026-12-11")).toEqual(next);
});
test("invalid backup progress is rejected", () => {
  expect(()=>validateQuranWird({...initialQuranWird(),completed:605})).toThrow();
});

test("completed khatma range stays stable even when quota changes",()=>{
 const day="2026-12-10"; const state=completeQuranWird({...initialQuranWird(),mode:"khatma",pagesPerDay:5},day);
 expect(wirdRange({...state,pagesPerDay:10},day)).toEqual({start:1,end:5,done:true});
});
test("daily page and khatma completion are independent",()=>{
 const day="2026-12-10"; const daily=completeQuranWird(initialQuranWird(),day);
 const khatma={...daily,mode:"khatma" as const}; expect(wirdRange(khatma,day).done).toBe(false);
 const both=completeQuranWird(khatma,day); expect(wirdRange({...both,mode:"daily"},day).done).toBe(true);
});
