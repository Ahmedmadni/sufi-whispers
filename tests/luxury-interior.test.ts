import {expect,test} from "bun:test";import{readFileSync}from"node:fs";
test("Luxury interior scope covers library, visit, settings and dhikr only",()=>{
 const files=["src/routes/library.tsx","src/routes/visit-tools.tsx","src/routes/settings.tsx","src/routes/dhikr.tsx"];
 const classes=["rihab-luxury-library","rihab-luxury-tools","rihab-luxury-settings","rihab-luxury-dhikr"];
 files.forEach((p,i)=>expect(readFileSync(p,"utf8")).toContain(classes[i]));
 const css=readFileSync("src/rihab-luxury-glass.css","utf8");
 for(const token of ["#0e302b","#d4aa62","backdrop-filter:blur(14px)","prefers-reduced-motion"])expect(css).toContain(token);
 expect(css).not.toContain(".react-pdf__Page");expect(css).not.toContain(".mushaf-text");
});
