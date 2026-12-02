import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
const css=readFileSync("src/rihab-luxury-interior.css","utf8").split("/* Phase 3:")[1].split("/* Visit directory:")[0];
const contrast=(a:string,b:string)=>{
 const l=(x:string)=>{const rgb=x.match(/[0-9a-f]{2}/gi)!.map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};
 return (Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05);
};
test("approved reader palette retains AA contrast on opaque control surfaces",()=>{
 for(const [a,b] of [["F5F7F4","1F4D41"],["F5F7F4","2E6B5D"],["D4AA62","0E2B24"],["0E2B24","F5F7F4"],["385E51","F5F7F4"],["1F4D41","E3EEE7"]])expect(contrast(a,b)).toBeGreaterThanOrEqual(4.5);
});
test("reader chrome applies to ordinary and portal controls without page geometry changes",()=>{
 expect(css).toContain(".printed-immersive__top");
 expect(css).toContain(".printed-immersive__drawer");
 expect(css).toContain(".book-reader-layout .reader-floating-index");
 expect(css).toContain(".reader-chrome-rescue__button");
 expect(css).toContain(".wird-audio-player--dock");
 expect(css).toContain("prefers-reduced-motion");
 for(const token of [".printed-immersive__original",".printed-immersive__image",".printed-immersive__viewport",".printed-immersive__arabic",".react-pdf__Page",".offline-book-stage",".book-pdf-stage",".mushaf-text","font-family:","position:","width:","height:","transform:"])expect(css).not.toContain(token);
});
