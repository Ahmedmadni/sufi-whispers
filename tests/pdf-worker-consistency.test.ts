import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { preparePdfAssets } from "../scripts/prepare-pdf-assets.mjs";
import { readerPdfjsAssets } from "../scripts/reader-pdfjs-paths.mjs";

describe("Book reader PDF.js API/worker integrity", () => {
  test("resolves the PDF worker from react-pdf's own dependency", () => {
    const { workerFile, version } = readerPdfjsAssets();
    expect(existsSync(workerFile)).toBe(true);
    const lock = readFileSync(new URL("../bun.lock", import.meta.url), "utf8");
    expect(lock).toContain(`"react-pdf/pdfjs-dist": ["pdfjs-dist@${version}"`);
  });
  test("reader never imports a different root PDF.js worker", () => {
    const source = readFileSync(new URL("../src/components/PdfBookViewer.tsx", import.meta.url), "utf8");
    expect(source).toContain('workerSrc = "/pdfjs/pdf.worker.min.mjs"');
    expect(source).not.toContain('from "pdfjs-dist/build/pdf.worker');
    expect(source).toContain('"?v=" + encodeURIComponent(pdfjs.version)');
  });
  test("Vite explicitly stages the matching reader assets", () => {
    const config = readFileSync(new URL("../vite.config.ts", import.meta.url), "utf8");
    expect(config).toContain('import { preparePdfAssets } from "./scripts/prepare-pdf-assets.mjs"');
    expect(config).toMatch(/^preparePdfAssets\(\);$/m);
    const destination = mkdtempSync(join(tmpdir(), "rihab-pdf-assets-"));
    try {
      preparePdfAssets(destination);
      const { workerFile } = readerPdfjsAssets();
      const staged = readFileSync(join(destination, "pdf.worker.min.mjs"));
      expect(staged.equals(readFileSync(workerFile))).toBe(true);
      for (const folder of ["cmaps", "standard_fonts"]) {
        expect(existsSync(join(destination, folder))).toBe(true);
      }
    } finally {
      rmSync(destination, { recursive: true, force: true });
    }
  });
});

test("web and Android smoke require actual rendered book content",()=>{
 const web=readFileSync(new URL("../scripts/smoke-web-preview.mjs",import.meta.url),"utf8");
 const mobile=readFileSync(new URL("../scripts/smoke-mobile-books.mjs",import.meta.url),"utf8");
 expect(web).toContain('["x", "--no-install", "vite", "dev"');
 expect(web).toContain("staged.equals(readFileSync(workerFile))");
 expect(web).toContain("web-book-canvas");
 expect(web).toContain("await verifyWebBooks()");
 expect(mobile).toContain("Book content did not render");
 expect(mobile).toContain("img.complete&&img.naturalWidth>0");
});
