import {expect,test} from "bun:test";
import {remainingKhatmaMinutes,formatKhatmaRemaining} from "../src/lib/khatma-expiry";
test("expiry hides at exact deadline",()=>{
 const end="2026-12-21T00:00:00Z",t=Date.parse(end);
 expect(remainingKhatmaMinutes(end,t-1)).toBe(1);
 expect(remainingKhatmaMinutes(end,t)).toBe(0);
 expect(remainingKhatmaMinutes(end,t+1)).toBe(0);
 expect(remainingKhatmaMinutes("invalid",t)).toBe(0);
 expect(formatKhatmaRemaining(end,t-86400000)).toBe("1 يوم");
});
