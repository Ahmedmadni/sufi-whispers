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

test("editorial interface uses one local Arabic face and readable sizing",()=>{
 const css=readFileSync("src/rihab-luxury-interior.css","utf8").split("/* Editorial Arabic interface")[1];
 expect(css).toContain('--rihab-interface-font:"IBM Plex Sans Arabic"');
 expect(css).toContain("--rihab-ui-body:1rem");
 expect(css).toContain("--rihab-ui-small:.875rem");
 expect(css).not.toContain(".mushaf-text");
 expect(css).not.toContain(".printed-immersive");
 expect(css).not.toContain(".react-pdf__Page");
 const smoke=readFileSync("scripts/smoke-mobile-books.mjs","utf8");
 expect(smoke).toContain("document.fonts.load");
 expect(smoke).toContain("editorial-arabic-typography");
});

test("editorial surfaces unify card geometry without changing reader assets",()=>{
 const css=readFileSync("src/rihab-luxury-interior.css","utf8").split("/* Editorial surfaces:")[1];
 expect(css).toContain("--rihab-card-radius:16px");
 expect(css).toContain("--rihab-control-radius:12px");
 expect(css).toContain("--rihab-card-gap:12px");
 expect(css).toContain("--rihab-dark-surface:#1B453B");
 expect(css).toContain(".luxury-tile::before {background:none;}");
 for(const selector of [".mushaf-text",".printed-immersive",".react-pdf__Page",".hero-approved-scene",".rihab-qibla-dial"])expect(css).not.toContain(selector);
 expect(readFileSync("scripts/smoke-mobile-books.mjs","utf8")).toContain("editorial-surface");
});

test("editorial forms preserve native input semantics and use accessible scoped controls",()=>{
 const css=readFileSync("src/rihab-luxury-interior.css","utf8").split("/* Editorial controls")[1];
 expect(css).toContain("--rihab-control-height:48px");
 expect(css).toContain("outline:2px solid var(--rihab-focus)");
 expect(css).toContain('aria-pressed="true"');
 expect(css).toContain(":disabled");
 expect(css).not.toContain(".printed-immersive");
 expect(css).not.toContain(".mushaf-text");
 expect(css).not.toContain('input[type="range"]');
 for(const path of ["src/routes/visit-tools.tsx","src/components/PrayerTools.tsx"]){
  const ui=readFileSync(path,"utf8");expect(ui).toContain("rihab-editorial-field");expect(ui).toContain("rihab-editorial-action");
 }
 expect(readFileSync("scripts/smoke-mobile-books.mjs","utf8")).toContain("editorial-control");
});

test("final visual acceptance covers settings, dhikr and shaykh without changing religious content",()=>{
 const smoke=readFileSync("scripts/smoke-mobile-books.mjs","utf8");
 for(const route of ["settings","dhikr","shaykh"])expect(smoke).toContain('["'+route+'",".rihab-'+route+'-page main"]');
 expect(smoke).toContain("editorial-final-heading");
 expect(smoke).toContain("editorial-final-settings");
 expect(smoke).toContain("style.contrast<4.5");
 expect(smoke).toContain('page.locator("#backup-paste")');
});
