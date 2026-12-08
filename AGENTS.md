# Project decisions

- Prepare PDF.js assets from React-PDF's own dependency when Vite config loads, because supervised previews can bypass package-script preflight.

- Use Cairo display, Tajawal interface body (approved December 2, 2026), and preserve IBM Plex Sans Arabic Quran-reader fallback and Uthmanic Hafs Quran typefaces; these preserve established reading conventions and the verified Quran text presentation.
- Keep the home opening on existing local mosque, shaykh, and transparent logo assets; this preserves the association's authentic identity and avoids external image dependencies.
- Scope dark hero color tokens to the photographic opening scene so its text remains readable in both site appearance modes.
- Book readers share ContinuousBookStack and reader-continuous geometry; measure the scrolling column's content width and record each PDF page's own viewport ratio, because covers and interior pages can have different dimensions.
- PDF and offline-image readers share a hydration-safe page zoom preference from Settings, and index/fullscreen controls are positioned together over the reading surface so they do not reserve layout space.- Verse cards are painted on a canvas from reader-typed text (book pages are scans without a text layer); couplet parsing lives in a pure module so it stays testable.
