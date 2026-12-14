import {expect,test} from "bun:test";
import {khatmaPartBoundaries as boundaries} from "../src/lib/khatma-part-pages";
test("adjacent juz may share a printed page",()=>{
 const verses=[{jozz:1,page:1,sura_no:1,aya_no:1},{jozz:1,page:22,sura_no:2,aya_no:141},{jozz:2,page:22,sura_no:2,aya_no:142}];
 expect(boundaries(verses,1)).toEqual({start:1,end:22,first:{sura:1,aya:1},last:{sura:2,aya:141}});
 expect(boundaries(verses,2).start).toBe(22);
 expect(()=>boundaries(verses,3)).toThrow();
});
