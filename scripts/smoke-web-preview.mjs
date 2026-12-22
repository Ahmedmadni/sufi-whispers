/**
 * Lovable/TanStack SSR smoke test.
 * A successful TypeScript/build cannot detect an SSR crash in the preview.
 * Start the same Vite dev script used by Lovable, request actual routes,
 * print startup/response diagnostics, and exit with a failure on a 5xx.
 * The optional browser check opens the real PDFs; no source files are modified.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { readerPdfjsAssets } from "./reader-pdfjs-paths.mjs";

const HOST = "127.0.0.1";
const PORT = 4177;
const BASE = `http://${HOST}:${PORT}`;
const DEADLINE_MS = 115_000;
const ROUTES = ["/", "/quran", "/quran/printed?page=1", "/library", "/radio", "/visit-tools?tab=qibla", "/visit-tools?tab=prayer", "/books/nafahat", "/books/ward", "/dhikr", "/settings", "/shaykh", "/about"];
const output = [];
const record = (chunk) => {
  const line = String(chunk);
  process.stdout.write(line);
  output.push(line);
  if (output.length > 100) output.shift();
};

const child = spawn("bun", ["x", "--no-install", "vite", "dev", "--host", HOST, "--port", String(PORT), "--strictPort"], {
  stdio: ["ignore", "pipe", "pipe"],
  detached: process.platform !== "win32",
  env: { ...process.env, CI: "1", BROWSER: "none" },
});
child.stdout.on("data", record);
child.stderr.on("data", record);
let exited = false;
child.on("exit", (code, signal) => {
  exited = true;
  record(`\n[smoke] Dev server exited (code=${code}, signal=${signal})\n`);
});

async function probe(url) {
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 13_000);
  try {
    return await fetch(url, { signal: ctrl.signal, redirect: "follow", cache: "no-store" });
  } finally { clearTimeout(timeout); }
}

async function waitForServer() {
  const until = Date.now() + DEADLINE_MS;
  while (Date.now() < until && !exited) {
    try {
      const response = await probe(BASE + "/");
      if (response.status >= 500) {
        const body = (await response.text()).slice(0, 1800);
        throw new Error(`Homepage SSR returned ${response.status}: ${body}`);
      }
      if (response.ok) return;
    } catch (err) {
      if (err instanceof Error && err.message.startsWith("Homepage SSR returned")) throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, 1800));
  }
  throw new Error(`Preview server didn't start within ${DEADLINE_MS / 1000} seconds. Recent output:\n${output.join("").slice(-4500)}`);
}

async function verifyWebBooks() {
  const {workerFile,version}=readerPdfjsAssets();
  const worker=await probe(BASE+"/pdfjs/pdf.worker.min.mjs?v="+encodeURIComponent(version));
  const staged=Buffer.from(await worker.arrayBuffer());
  if(!worker.ok||!staged.equals(readFileSync(workerFile)))throw Error("Vite did not serve the exact React-PDF worker");
  if(!process.env.RIHAB_BROWSER_TOOLS)return;
  const require=createRequire(join(process.env.RIHAB_BROWSER_TOOLS,"package.json"));
  const {chromium}=require("playwright-core");
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:["--no-sandbox","--disable-dev-shm-usage"]});
  const out="web-book-smoke-results";
  mkdirSync(out,{recursive:true});
  const ids=["nafahat","ward","sirah","kashf","nafahat-khaliliyya","murabbi","manaqib","manahil"];
  try {
    for(const size of [{width:390,height:844},{width:1280,height:800}]){
      const page=await browser.newPage({viewport:size,deviceScaleFactor:1});
      let book="library";
      try {
        // GitHub's local Vite does not host Lovable's object storage route.
        // Proxy only the catalog's existing same-origin asset URLs to the real
        // deployed origin, preserving status and range headers. No fake PDFs.
        await page.route(BASE+"/__l5e/assets-v1/**",async route=>{
          const url=new URL(route.request().url());
          if(!url.pathname.endsWith(".pdf"))return route.continue();
          const response=await route.fetch({url:"https://sufi-whispers.lovable.app"+url.pathname+url.search,timeout:60000});
          await route.fulfill({response});
        });
        await page.goto(BASE+"/library",{waitUntil:"domcontentloaded",timeout:60000});
        for(const id of ids){
          book=id;
          const link=page.locator('.library-book-card__'+(size.width===390?"cover":"cta")+'[href$="/books/'+id+'"]');
          await link.click({timeout:60000});
          await page.waitForURL("**/books/"+id,{timeout:60000});
          await page.waitForFunction(()=>{
            return [...document.querySelectorAll(".react-pdf__Page canvas")].some(c=>c.width>0&&c.height>0&&c.getBoundingClientRect().height>0&&getComputedStyle(c).visibility!=="hidden");
          },null,{timeout:90000});
          console.log(JSON.stringify({check:"web-book-canvas",book:id,size}));
          await page.locator('a[href$="/library"]:visible').first().click({timeout:60000});
          await page.waitForURL("**/library",{timeout:60000});
        }
      }catch(error){
        await page.screenshot({path:join(out,"failed-"+size.width+"-"+book+".png")}).catch(()=>{});
        console.error("Web reader failed",book,size,await page.locator("body").innerText().then(s=>s.slice(0,1600)).catch(()=>""));
        throw error;
      }finally{
        // A rendered PDF page can still have byte ranges in flight. Drain the
        // proxy before closing the tab so it can fulfill those requests.
        try { await page.unrouteAll({behavior:"wait"}); }
        finally { await page.close(); }
      }
    }
  }finally{await browser.close();}
}

async function main() {
  try {
    await waitForServer();
    for (const route of ROUTES) {
      const response = await probe(BASE + route);
      const html = await response.text();
      const hasShell = html.includes("<html") || html.includes("<!DOCTYPE");
      const failureText = html.slice(0, 2200);
      record(`\n[smoke] ${route}: HTTP ${response.status}, HTML shell=${hasShell}, bytes=${html.length}\n`);
      if (!response.ok || !hasShell || html.includes('{"unhandled":true,"message":"HTTPError"')) {
        throw new Error(`SSR preview failed ${route}: HTTP ${response.status}; body ${failureText}\nRecent logs:\n${output.join("").slice(-5500)}`);
      }
    }
    await verifyWebBooks();
    record("\n[smoke] PASS: all Lovable-style SSR routes returned HTML successfully.\n");
  } finally {
    // The dev server may be spawned via a shell; kill its full process group.
    if (!exited) {
      try {
        if (process.platform !== "win32") process.kill(-child.pid, "SIGTERM");
        else child.kill("SIGTERM");
      } catch { child.kill("SIGTERM"); }
    }
  }
}

main().catch((err) => {
  process.stderr.write(`\n[smoke] FAIL: ${err?.stack ?? err}\n`);
  process.exitCode = 1;
});
