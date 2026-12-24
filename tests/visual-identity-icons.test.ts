import { describe, expect, test } from "bun:test";
import { readFileSync, statSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

describe("Rihab app visual identity v2", () => {
  test("preserves the five native destinations and improves navigation glyphs", () => {
    const nav = read("src/components/BottomNav.tsx");
    expect((nav.match(/<Link\s/g) ?? []).length).toBe(5);
    for (const dest of ['to="/"', 'to="/quran/printed"', 'to="/dhikr"', 'to="/library"', 'to="/shaykh"']) {
      expect(nav).toContain(dest);
    }
    for (const name of ["الرئيسية", "المصحف", "الذكر", "المكتبة", "الطريق"]) {
      expect(nav).toContain(name);
    }
    expect(nav).toContain('aria-label="التنقّل السريع"');
    expect(nav).toContain('className="bottom-nav lg:hidden"');
    expect(nav).toContain('strokeWidth={2.25}');
    expect(nav).toContain('className="h-[22px] w-[22px]"');
    expect(nav).toContain('className="rihab-nav-item__icon"');
    expect(nav).toContain("TasbihIcon");
  });

  test("keeps the approved authentic logo and fixes hidden desktop navigation", () => {
    const header = read("src/components/SiteHeader.tsx");
    expect(header).toContain('import logo from "@/assets/rihab-header-logo.webp"');
    expect(statSync("src/assets/rihab-header-logo.webp").size).toBeLessThan(24 * 1024);
    expect(header).toContain('alt="شعار الجمعية الخليلية الإسلامية"');
    expect(header).toContain('hidden lg:inline-flex');
    expect(header).toContain('aria-label="التنقل الرئيسي"');
    expect(header).toContain('aria-label="الإعدادات والنسخ الاحتياطي"');
    expect(header).toContain('h-[22px] w-[22px]');
    expect(header).toContain('h-[44px] w-[44px]');
  });

  test("Facebook group uses a clear filled mark across phone, tablet and website", () => {
    const icon = read("src/components/FacebookGroupIcon.tsx");
    expect(icon).toContain('fill="#0866FF"');
    expect(icon).toContain('fill="#fff"');
    for (const file of ["src/components/SiteHeader.tsx", "src/components/SiteFooter.tsx", "src/routes/index.tsx"]) {
      expect(read(file)).toContain("<FacebookGroupIcon");
      expect(read(file)).not.toContain("<Facebook ");
    }
    const header = read("src/components/SiteHeader.tsx");
    expect(header).toContain('aria-label="مجموعة الجمعية على فيسبوك"');
    // Both header actions now share the same 44px touch target and 22px glyph.
    const facebook = header.match(/<a\s[^>]*aria-label="مجموعة الجمعية على فيسبوك"[\s\S]*?<\/a>/)?.[0] ?? "";
    const settings = header.match(/<Link to="\/settings"[\s\S]*?<\/Link>/)?.[0] ?? "";
    for (const action of [facebook, settings]) {
      expect(action).toContain("rihab-header-action inline-flex h-[44px] w-[44px] shrink-0");
      expect(action).toContain("h-[22px] w-[22px] shrink-0");
    }
    expect(facebook).toContain('<FacebookGroupIcon');
    expect(settings).toContain('<Settings2');
    expect(header).toContain('https://www.facebook.com/groups/alkhaleelih/');
  });

  test("web SSR and packaged Android load the same offline-safe style last", () => {
    const root = read("src/routes/__root.tsx");
    const mobile = read("mobile/main.tsx");
    expect(root).toContain('import identityCss from "../rihab-identity.css?url"');
    expect(root).toContain('{ rel: "stylesheet", href: identityCss }');
    expect(root.indexOf('{ rel: "stylesheet", href: daylightCss }')).toBeLessThan(root.indexOf('{ rel: "stylesheet", href: identityCss }'));
    expect(mobile.indexOf('import "../src/rihab-daylight.css"')).toBeLessThan(mobile.indexOf('import "../src/rihab-identity.css"'));
    const style = read("src/rihab-identity.css");
    expect(style).not.toMatch(/@import|https?:\/\//);
    expect(style).toContain("--rihab-ui-emerald");
    expect(style).toContain("--rihab-ui-brass");
  });

  test("active navigation has shape AND contrast; all focusable icons have visible keyboard focus", () => {
    const style = read("src/rihab-identity.css");
    expect(style).toContain('.rihab-nav-item[data-status="active"] .rihab-nav-item__icon');
    expect(style).toContain('.rihab-nav-item[data-status="active"] .rihab-nav-item__label');
    expect(style).toContain('.rihab-nav-item[aria-current="page"]');
    expect(style).toContain('min-height: 68px');
    expect(style).toContain('.rihab-header-link, .rihab-header-action, .site-header__brand):focus-visible');
    expect(style).toContain('.rihab-nav-item:focus-visible');
    expect(style).toContain('.rihab-dialog-close:focus-visible');
    expect(style).toContain('@media (prefers-reduced-motion: reduce)');
  });

  test("clearer library search and book entry cards preserve real covers", () => {
    const lib = read("src/routes/library.tsx");
    const home = read("src/routes/index.tsx");
    const luxuryHome = read("src/components/LuxuryHome.tsx");
    const style = read("src/rihab-identity.css");
    expect(lib).toContain("rihab-library-search__icon");
    expect(lib).toContain("rihab-library-search__count");
    expect(lib).toContain("library-book-card__cta");
    expect(lib).toContain("library-book-card__cover");
    expect(lib).toContain('aria-label="البحث في الكتب"');
    expect(lib).toContain("<BookCover");
    // The approved Bento shortcuts now live in the dedicated LuxuryHome component;
    // keep checking the new component instead of the previous inline-grid class.
    expect(luxuryHome).toContain('className="luxury-tile luxury-shortcut"');
    for (const destination of ['to="/quran/printed"', 'to="/dhikr"', 'to="/library"', 'to="/visit-tools"']) {
      expect(luxuryHome).toContain(destination);
    }
    expect(home).toContain("rihab-book-tile");
    expect(style).toContain("min-height: 58px");
    expect(style).toContain(".reader-floating-index");
    expect(style).toContain(".printed-immersive__button svg");
    expect(style).not.toContain(".mushaf-sheet");
    expect(style).not.toContain(".mushaf-text");
    expect(style).not.toContain(".react-pdf__Page");
  });

  test("Cairo titles and Tajawal interface body are approved", () => {
    const source = read("src/styles.css");
    expect(source).toContain('--font-display: "Cairo", "IBM Plex Sans Arabic"');
    expect(source).toContain('--font-body: "Tajawal", "IBM Plex Sans Arabic"');
    expect(source).toContain('--font-uthmani: "UthmanicHafs"');
  });
});
