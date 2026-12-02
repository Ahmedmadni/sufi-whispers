import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
test("visit filters and cards have shrinkable tracks, wrapped actions, and no hidden overflow workaround",()=>{
 const route=readFileSync("src/routes/visit-tools.tsx","utf8");
 const css=readFileSync("src/rihab-luxury-interior.css","utf8").split("/* Visit directory:")[1].split("/* Visual acceptance polish:")[0];
 for(const name of ["rihab-visit-directory","rihab-visit-filters","rihab-visit-results","rihab-visit-actions"])expect(route).toContain(name);
 expect(css).toContain("grid-template-columns:minmax(0,1fr)");
 expect(css).toContain("grid-template-columns:repeat(2,minmax(0,1fr))");
 expect(css).toContain("overflow-wrap:anywhere");
 expect(css).not.toContain("overflow:hidden");
 expect(css).not.toContain("overflow-x:hidden");
});
