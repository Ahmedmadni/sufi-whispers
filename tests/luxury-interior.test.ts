import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {books,CATEGORY_LABELS} from "../src/data/books";
test("interior library uses only source-backed book categories and preserves all eight original volumes",()=>{
 const page=readFileSync("src/routes/library.tsx","utf8");
 expect(books).toHaveLength(8);
 expect(page).toContain("CATEGORY_LABELS");
 expect(page).toContain("book.category === activeCategory");
 expect(page).toContain('book.id === "nafahat"');
 expect(page).toContain("Object.entries(CATEGORY_LABELS)");
 expect(Object.values(CATEGORY_LABELS)).toHaveLength(5);
});
test("luxury theme is wired into both web and Android without touching printed source pages",()=>{
 const root=readFileSync("src/routes/__root.tsx","utf8");
 const mobile=readFileSync("mobile/main.tsx","utf8");
 const css=readFileSync("src/rihab-luxury-interior.css","utf8");
 expect(root).toContain("rihab-luxury-app");
 expect(root).toContain("rihab-luxury-interior.css");
 expect(mobile).toContain("rihab-luxury-interior.css");
 for(const color of ["#0E2B24","#1F4D41","#2E6B5D","#D4AA62","#F5F7F4","#FFFFFF"]) expect(css).toContain(color);
 expect(css).not.toContain(".mushaf-text");
 expect(css).not.toContain(".printed-immersive__page-image");
 expect(css).not.toContain(".react-pdf__Page");
});
test("visit, qibla, prayer, dhikr and settings keep their original functional components",()=>{
 const visit=readFileSync("src/routes/visit-tools.tsx","utf8");
 const prayer=readFileSync("src/components/PrayerTools.tsx","utf8");
 const dhikr=readFileSync("src/routes/dhikr.tsx","utf8");
 const settings=readFileSync("src/routes/settings.tsx","utf8");
 expect(visit).toContain("qiblaBearing");
 expect(visit).toContain("nativeCompass");
 expect(visit).toContain("Google Maps");
 expect(prayer).toContain("RadioAdhanLibrary");
 expect(prayer).toContain("rihab-prayer-tools");
 expect(prayer).toContain("scheduleFull");
 expect(dhikr).toContain("d.addToName");
 expect(settings).toContain("exportPersonalBackup");
 expect(settings).toContain("restorePersonalBackup");
});

test("absolute BookCover layers are confined to their own links and both entry paths are exercised",()=>{
 const css=readFileSync("src/rihab-luxury-interior.css","utf8");
 const smoke=readFileSync("scripts/smoke-mobile-books.mjs","utf8");
 expect(css).toContain(".library-book-card__cover{position:relative;");
 expect(css).toContain(".library-featured-book__cover{position:relative;");
 expect(css).toContain(".library-book-card__cta{display:inline-flex;align-items:center;min-height:44px;");
 expect(smoke).toContain("await cover.click({trial:true,timeout:30000})");
 expect(smoke).toContain("await cta.click({trial:true,timeout:30000})");
 expect(smoke).toContain("failed-library-entry-");
 expect(smoke.split("\n").some(line=>line.trim()==="const link = size.width === 360 ? cover : cta;")).toBe(true);
});
