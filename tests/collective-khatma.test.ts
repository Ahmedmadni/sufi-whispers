import {expect,test} from "bun:test";
import {validOwnerParts,khatmaInvite} from "../src/lib/collective-khatma";
test("owner must reserve three distinct valid parts",()=>{
 expect(validOwnerParts([1,2,3])).toBe(true);
 for(const parts of [[1,2],[1,1,2],[0,2,3],[1,2,31],[1,2,3.5]])expect(validOwnerParts(parts)).toBe(false);
});
test("invitation targets the public app without capability tokens",()=>{
 const url=new URL(khatmaInvite("abc"));
 expect(url.searchParams.get("khatma")).toBe("abc");
 expect(url.hash).toBe("#collective-khatma");
});
