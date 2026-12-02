import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
test("hourly Wird and library search use explicit contrast colors despite legacy light-mobile theme",()=>{
 const ui=readFileSync("src/components/DhikrCard.tsx","utf8");
 const css=readFileSync("src/rihab-luxury-interior.css","utf8").split("/* Visual acceptance polish:")[1].split("/* User-approved Cairo")[0];
 expect(ui).toContain("rihab-home-wird-card");
 expect(ui).toContain("rihab-home-wird-cta");
 expect(css).toContain("--foreground:#F5F7F4");
 expect(css).toContain("--muted-foreground:#D9E8DF");
 expect(css).toContain(".rihab-library-search .rihab-library-search__icon");
 expect(css).not.toContain(".printed-immersive__original");
});
test("actual evidence waits for local images, not just element visibility",()=>{
 const smoke=readFileSync("scripts/smoke-mobile-books.mjs","utf8");
 expect(smoke).toContain("img.naturalWidth>0");
 expect(smoke).toContain('img.classList.contains("opacity-100")');
 expect(smoke).toContain("await img.decode()");
 expect(smoke).toContain("requestAnimationFrame(()=>requestAnimationFrame(resolve))");
 expect(smoke).toContain("Hourly Wird contrast regressed");
});
