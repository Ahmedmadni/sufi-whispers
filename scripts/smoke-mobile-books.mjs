/**
 * Browser-level regression for the ACTUAL Vite mobile bundle (not SSR).
 * Exercises lazy book imports, Android-style hash routes, local image/PDF
 * transport and tablets. Fails on TanStack route error boundaries.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
const require = createRequire(join(process.env.RIHAB_BROWSER_TOOLS || process.cwd(), "package.json"));
const { chromium } = require("playwright-core");
const HOST = "127.0.0.1", PORT = 4181, BASE = `http://${HOST}:${PORT}`;
const out = "mobile-book-smoke-results";
mkdirSync(out, { recursive: true });
const server = spawn("bun", ["run", "mobile:preview", "--host", HOST, "--port", String(PORT), "--strictPort"], {
  env: { ...process.env, CI: "1" }, stdio: ["ignore", "pipe", "pipe"],
  detached: process.platform !== "win32",
});
server.stdout.on("data", chunk => process.stdout.write(chunk));
server.stderr.on("data", chunk => process.stderr.write(chunk));
async function waitReady() {
  for (let i = 0; i < 90; i++) {
    try { if ((await fetch(BASE + "/")).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error("Mobile preview did not start");
}
const BOOKS = ["ward","sirah","kashf","nafahat-khaliliyya","murabbi","manaqib","manahil","nafahat"];
async function verifyLuxuryScreens(browser) {
  for (const size of [{width:320,height:720},{width:390,height:844},{width:1280,height:800}]) {
    const page=await browser.newPage({viewport:size,deviceScaleFactor:1,reducedMotion:"reduce"});
    // Track actual dynamically created radio elements, including detached ones.
    // Do not rely on an idle DOM audio tag or contact external stations.
    await page.addInitScript(()=>{
      const OriginalAudio=window.Audio;
      window.__rihabSmokeAudio=[];
      window.Audio=new Proxy(OriginalAudio,{construct(target,args){
        const el=Reflect.construct(target,args);
        window.__rihabSmokeAudio.push(el);
        return el;
      }});
    });
    const errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    let screen="home";
    async function capture(name, selector) {
      screen=name;
      const target=page.locator(selector).first();
      await target.waitFor({state:"visible",timeout:30000});
      await page.evaluate(()=>document.fonts.ready);
      await page.evaluate(()=>window.scrollTo(0,0));
      if(name==="library"){
        // All covers are local: force lazy images into the decode queue for
        // evidence only, then wait for React's real loaded/opacity state.
        const covers=page.locator(".library-featured-book__cover img,.library-book-card__cover img");
        await covers.evaluateAll(imgs=>imgs.forEach(img=>{img.loading="eager";}));
        await page.waitForFunction(()=>[...document.querySelectorAll(".library-featured-book__cover img,.library-book-card__cover img")].every(img=>img.complete&&img.naturalWidth>0&&img.classList.contains("opacity-100")));
        await covers.evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      }
      if(name==="mushaf"||name==="mushaf-index"){
        const original=page.locator(".printed-immersive__original:not(.is-loading)");
        await original.evaluate(async img=>{await img.decode();if(!img.complete||img.naturalWidth<=0)throw new Error("Original page not decoded");});
      }
      // Ensure decoded pixels are painted before capturing the viewport.
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      if(name==="home"){
        const cards=page.locator(".rihab-home-wird-card");
        const colors=await cards.evaluateAll(nodes=>nodes.map(el=>{const css=getComputedStyle(el);return {background:css.backgroundColor,foreground:css.color,muted:css.getPropertyValue("--muted-foreground").trim()};}));
        if(colors.length!==2||colors.some(color=>color.background!=="rgb(23, 43, 36)"||color.foreground!=="rgb(244, 239, 228)"||color.muted.toUpperCase()!=="#C1CCC2"))throw new Error("Home Wird contrast regressed: "+JSON.stringify(colors));
      }
      // Check rendered surface tokens across the actual main screens, not reader pages.
      const surfaceSelectors={home:".luxury-shortcut",radio:".radio-console",prayer:".rihab-prayer-tools > div",qibla:".rihab-qibla-compass",visit:".rihab-visit-card",library:".library-book-card"};
      if(surfaceSelectors[name]){
        const surface=await page.locator(surfaceSelectors[name]).first().evaluate(el=>{
          const s=getComputedStyle(el);
          return {radius:parseFloat(s.borderTopLeftRadius),shadow:s.boxShadow,background:s.backgroundColor,backgroundImage:s.backgroundImage};
        });
        if(Math.abs(surface.radius-(name==="home"?12:16))>0.5)throw Error("Editorial card radius regressed "+name+" "+JSON.stringify(surface));
        if(["home","visit","library"].includes(name)&&surface.backgroundImage!=="none")throw Error("Unexpected card gradient "+name);
        console.log(JSON.stringify({check:"editorial-surface",size,screen:name,surface}));
      }
      // Inspect actual control geometry and keyboard focus on interactive screens.
      const controlSelectors={radio:".radio-live-stations button",prayer:".rihab-prayer-tools select",qibla:'select[aria-label="اختيار مدينة تقريبية"]',visit:'input[aria-label="البحث عن مقام"]',library:".library-category-chip"};
      if(controlSelectors[name]){
        const control=page.locator(controlSelectors[name]).first();
        await control.waitFor({state:"visible"});
        const geometry=await control.evaluate(el=>{
          const s=getComputedStyle(el),r=el.getBoundingClientRect();
          return {height:r.height,radius:parseFloat(s.borderTopLeftRadius),font:s.fontFamily};
        });
        if(geometry.height<44||Math.abs(geometry.radius-12)>.5||!geometry.font.includes("IBM Plex Sans Arabic"))throw Error("Editorial control geometry regressed "+name+" "+JSON.stringify(geometry));
        // Keyboard input makes :focus-visible apply even to buttons.
        await page.keyboard.press("Tab");
        await control.focus();
        const focus=await control.evaluate(el=>{const s=getComputedStyle(el);return {visible:el.matches(":focus-visible"),width:parseFloat(s.outlineWidth),style:s.outlineStyle};});
        if(!focus.visible||focus.width<2||focus.style==="none")throw Error("Editorial focus regressed "+name+" "+JSON.stringify(focus));
        await control.blur();
        await page.evaluate(()=>window.scrollTo(0,0));
        console.log(JSON.stringify({check:"editorial-control",size,screen:name,geometry,focus}));
      }
      await page.screenshot({path:join(out,"luxury-"+size.width+"-"+name+".png"),fullPage:false,animations:"disabled"});
      const state=await target.evaluate(el=>{
        const rect=el.getBoundingClientRect(),width=document.documentElement.clientWidth;
        const overflow=document.documentElement.scrollWidth>width+2;
        const offenders=overflow?[...document.querySelectorAll("body *")].map(node=>{
          const r=node.getBoundingClientRect();
          return {tag:node.tagName,cls:typeof node.className==="string"?node.className.slice(0,160):"",left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),text:node.textContent?.trim().slice(0,80)};
        }).filter(r=>r.width>0&&(r.left<-2||r.right>width+2)).slice(0,20):[];
        return {rtl:getComputedStyle(el).direction==="rtl",left:rect.left,right:rect.right,width,overflow,offenders};
      });
      if(!state.rtl||state.left<-2||state.right>state.width+2||state.overflow||errors.length)throw new Error("Luxury layout failure "+name+": "+JSON.stringify({state,errors}));
      console.log(JSON.stringify({check:"luxury-layout",size,screen:name,...state}));
    }
    try {
      await page.goto(BASE+"/#/",{waitUntil:"domcontentloaded"});
      await capture("home",".rihab-luxury-home");
      // Verify actual loaded local Arabic font and hierarchy, not only CSS source.
      const typography=await page.evaluate(async()=>{
        const faces=await document.fonts.load('600 16px "IBM Plex Sans Arabic"',"رحاب الخليلية");
        const read=selector=>{const s=getComputedStyle(document.querySelector(selector));return {family:s.fontFamily,size:parseFloat(s.fontSize),weight:Number(s.fontWeight),line:parseFloat(s.lineHeight)};};
        const titleNode=document.querySelector(".luxury-masthead-copy h1");
        const subNode=document.querySelector(".luxury-welcome");
        return {loaded:faces.some(face=>face.status==="loaded"),title:read(".luxury-masthead-copy h1"),label:read(".luxury-shortcut span"),body:read(".luxury-welcome"),nav:read(".rihab-nav-item__label"),titleGap:subNode.getBoundingClientRect().top-titleNode.getBoundingClientRect().bottom};
      });
      if(!typography.loaded||[typography.title,typography.label,typography.body,typography.nav].some(t=>!t.family.split(",")[0].includes("IBM Plex Sans Arabic"))||typography.title.line<typography.title.size*1.1||[typography.label,typography.body,typography.nav].some(t=>t.line<t.size*1.25)||typography.titleGap<0||typography.titleGap>3||typography.title.size<=typography.body.size||typography.label.size<12||typography.title.weight!==700)throw Error("Arabic interface typography regressed "+JSON.stringify(typography));
      console.log(JSON.stringify({check:"editorial-arabic-typography",size,typography}));
      // Verify the equal header touch targets and glyphs at every viewport.
      const headerActions=await page.locator(".site-header .rihab-header-action").evaluateAll(nodes=>nodes.map(el=>{
        const r=el.getBoundingClientRect(), icon=el.querySelector("svg")?.getBoundingClientRect();
        return {width:r.width,height:r.height,left:r.left,right:r.right,iconWidth:icon?.width,iconHeight:icon?.height};
      }));
      if(headerActions.length!==2||headerActions.some(r=>Math.abs(r.width-44)>1||Math.abs(r.height-44)>1||!Number.isFinite(r.iconWidth)||!Number.isFinite(r.iconHeight)||Math.abs(r.iconWidth-22)>1||Math.abs(r.iconHeight-22)>1||r.left<0||r.right>size.width))throw Error("Header action geometry regressed "+JSON.stringify(headerActions));
      const gap=Math.max(headerActions[0].left,headerActions[1].left)-Math.min(headerActions[0].right,headerActions[1].right);
      if(Math.abs(gap-8)>1)throw Error("Header action spacing regressed "+gap);
      console.log(JSON.stringify({check:"equal-header-actions",size,headerActions,gap}));
      const tiles=page.locator(".luxury-bento .luxury-shortcut");
      if(await tiles.count()!==6)throw new Error("Expected six home shortcuts");
      await tiles.filter({hasText:"الإذاعة والأذان"}).click();
      await capture("radio",".rihab-classic-radio");
      const stations=page.getByRole("group",{name:"المحطات",exact:true}).getByRole("button");
      if(await stations.count()!==2)throw new Error("Expected two live stations");
      await page.getByRole("button",{name:"المحطة التالية",exact:true}).click();
      if(await stations.nth(1).getAttribute("aria-pressed")!=="true")throw new Error("Station switch failed");
      await page.getByRole("button",{name:"المحطة السابقة",exact:true}).click();
      if(await stations.nth(0).getAttribute("aria-pressed")!=="true")throw new Error("Previous station failed");
      if(await page.evaluate(()=>window.__rihabSmokeAudio.some(el=>el.getAttribute("src"))))throw new Error("Radio must not connect without play");
      await page.getByRole("button",{name:"راديو FM بدون إنترنت",exact:true}).click();
      await page.getByRole("heading",{name:"استقبال المحطات المحلية",exact:true}).waitFor();
      if(await page.evaluate(()=>window.__rihabSmokeAudio.some(el=>el.getAttribute("src"))))throw new Error("FM mode must not connect to a stream");
      await page.getByRole("button",{name:"العودة إلى راديو الإنترنت",exact:true}).click();
      await page.getByRole("button",{name:"كتم الصوت",exact:true}).click();
      if(await page.getByRole("button",{name:"إلغاء كتم الصوت",exact:true}).getAttribute("aria-pressed")!=="true")throw new Error("Mute control failed");
      // Hold external stream requests locally while exercising real session controls.
      // No dependency on a station's availability or on a real audio decoder.
      await page.route(/^https?:\/\//,route=>route.request().url().startsWith(BASE+"/")?route.continue():route.fulfill({status:503,body:"smoke test: station intentionally unavailable"}));
      await page.evaluate(()=>{
        // Keep the connection pending until the explicit station/stop actions.
        // The element and event dispatch remain native browser objects.
        window.__rihabSmokeOriginalPlay=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){return new Promise(()=>{});};
      });
      await page.getByRole("button",{name:"تشغيل البث",exact:true}).click();
      const firstSource=await page.evaluate(()=>window.__rihabSmokeAudio.at(-1)?.getAttribute("src"));
      if(!firstSource)throw new Error("Explicit play did not create a stream session");
      await page.getByRole("button",{name:"المحطة التالية",exact:true}).click();
      // The second station may not support HLS in Chromium, so switch back and
      // explicitly start again if necessary. The old element must be released.
      if(await page.evaluate(()=>window.__rihabSmokeAudio[0]?.getAttribute("src")))throw new Error("Previous stream was not released");
      await page.getByRole("button",{name:"المحطة السابقة",exact:true}).click();
      const play=page.getByRole("button",{name:"تشغيل البث",exact:true});
      if(await play.isVisible())await play.click();
      const current=await page.evaluate(()=>{
        const list=window.__rihabSmokeAudio;
        const active=list.at(-1);
        const stale=list[0];
        if(!active||active===stale||!active.getAttribute("src"))return false;
        stale.dispatchEvent(new Event("error"));
        stale.dispatchEvent(new Event("ended"));
        stale.dispatchEvent(new Event("waiting"));
        return !!active.getAttribute("src");
      });
      if(!current)throw new Error("Stale radio events interrupted the current stream");
      await page.getByRole("button",{name:"إيقاف البث",exact:true}).click();
      if(await page.evaluate(()=>window.__rihabSmokeAudio.some(el=>el.getAttribute("src"))))throw new Error("Stop did not release all streams");
      await page.evaluate(()=>{HTMLMediaElement.prototype.play=window.__rihabSmokeOriginalPlay;});
      await page.unroute(/^https?:\/\//);
      console.log(JSON.stringify({check:"radio-session-isolation",size}));
      await page.locator(".radio-prayer-link").click();
      await capture("prayer",".rihab-prayer-tools");
      await page.getByRole("button",{name:"القبلة",exact:true}).click();
      await page.getByLabel("اختيار مدينة تقريبية").selectOption({label:"الرياض"});
      await page.locator(".rihab-qibla-dial svg").waitFor({state:"visible"});
      await capture("qibla",".rihab-qibla-compass");
      // Mock only the bridge and page visibility; verify actual UI lifecycle and stop calls.
      await page.evaluate(()=>{
        window.__compassOriginal=window.Capacitor;
        window.__compassCounts={start:0,read:0,stop:0};
        window.Capacitor={...(window.Capacitor||{}),getPlatform:()=>"android",Plugins:{...(window.Capacitor?.Plugins||{}),RihabCompass:{
          start:async()=>{window.__compassCounts.start++;},
          read:async()=>{window.__compassCounts.read++;return {fresh:true,level:true,accuracy:3,heading:180};},
          stop:async()=>{window.__compassCounts.stop++;}
        }}};
      });
      await page.getByRole("button",{name:"تشغيل المستشعر",exact:true}).click();
      await page.getByText("اتجاه القبلة بالنسبة للجهاز",{exact:true}).waitFor();
      await page.evaluate(()=>{
        Object.defineProperty(document,"hidden",{configurable:true,get:()=>true});
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await page.getByRole("button",{name:"تشغيل المستشعر",exact:true}).waitFor();
      await page.getByText("زاوية من الشمال الحقيقي (عرض ثابت)",{exact:true}).waitFor();
      await page.waitForFunction(()=>window.__compassCounts.stop>0);
      const stoppedReads=await page.evaluate(()=>window.__compassCounts.read);
      await page.evaluate(()=>{
        delete document.hidden;
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await page.waitForTimeout(450);
      const counts=await page.evaluate(()=>window.__compassCounts);
      if(counts.start!==1||counts.read!==stoppedReads)throw Error("Compass restarted or polled after hiding");
      await page.evaluate(()=>{window.Capacitor=window.__compassOriginal;});
      console.log(JSON.stringify({check:"compass-foreground-only",size,counts}));
      await page.getByRole("button",{name:"زيارة آل البيت",exact:true}).click();
      await page.locator(".rihab-visit-card").first().waitFor();
      await capture("visit",".rihab-visit-tools main");
      // Regression: remove the conditional frame, resize while absent, restore it,
      // then interact with real markers and pointer capture without network tiles.
      const visitSearch=page.getByRole("textbox",{name:"البحث عن مقام",exact:true});
      const mapFrame=page.locator('[aria-label="مواقع المقامات الجغرافية"]');
      const mapSelect=page.getByLabel("اختيار مقام على الخريطة",{exact:true});
      const initialSize=page.viewportSize();
      await visitSearch.fill("zzzz-no-such-shrine");
      await mapFrame.waitFor({state:"detached"});
      await page.setViewportSize({width:initialSize.width+48,height:initialSize.height});
      await visitSearch.fill("");
      await mapFrame.waitFor({state:"visible"});
      await mapSelect.selectOption({index:1});
      const centerMarker=mapFrame.locator('button[aria-pressed="true"]');
      await page.waitForFunction(()=>{
        const frame=document.querySelector('[aria-label="مواقع المقامات الجغرافية"]');
        const marker=frame?.querySelector('button[aria-pressed="true"]');
        return !!marker&&Math.abs(parseFloat(marker.style.left)-frame.clientWidth/2)<2&&Math.abs(parseFloat(marker.style.top)-frame.clientHeight/2)<2;
      });
      // A later ResizeObserver delivery must not clear the already selected place.
      await page.setViewportSize({width:initialSize.width+64,height:initialSize.height});
      await page.waitForFunction(()=>{
        const frame=document.querySelector('[aria-label="مواقع المقامات الجغرافية"]');
        const marker=frame?.querySelector('button[aria-pressed="true"]');
        return !!marker&&Math.abs(parseFloat(marker.style.left)-frame.clientWidth/2)<2&&Math.abs(parseFloat(marker.style.top)-frame.clientHeight/2)<2;
      });
      await mapFrame.scrollIntoViewIfNeeded();
      const bounds=await mapFrame.boundingBox();
      const before=await centerMarker.evaluate(el=>parseFloat(el.style.left));
      await page.mouse.move(bounds.x+20,bounds.y+20);
      await page.mouse.down();
      await page.mouse.move(bounds.x+60,bounds.y+20);
      await page.mouse.up();
      await page.waitForFunction(previous=>{
        const marker=document.querySelector('[aria-label="مواقع المقامات الجغرافية"] button[aria-pressed="true"]');
        return !!marker&&Math.abs(parseFloat(marker.style.left)-previous-40)<2;
      },before);
      const markerName=await centerMarker.getAttribute("aria-label");
      await mapSelect.selectOption("");
      if(await centerMarker.count())throw Error("Clearing map selection failed");
      // The map has been manually panned. Clearing selection and another
      // viewport resize must not silently reset center or zoom.
      await page.setViewportSize({width:initialSize.width+96,height:initialSize.height});
      await page.waitForFunction(name=>{
        const frame=document.querySelector('[aria-label="مواقع المقامات الجغرافية"]');
        const marker=[...(frame?.querySelectorAll('button')??[])].find(el=>el.getAttribute("aria-label")===name);
        return !!marker&&Math.abs(parseFloat(marker.style.left)-frame.clientWidth/2-40)<2;
      },markerName);
      // Explicit fit returns to auto-fit and restores all filtered markers.
      await page.getByRole("button",{name:"إظهار كل المقامات",exact:true}).click();
      await page.waitForFunction(()=>{
        const frame=document.querySelector('[aria-label="مواقع المقامات الجغرافية"]');
        const select=document.querySelector('select[aria-label="اختيار مقام على الخريطة"]');
        return !!frame&&!!select&&frame.querySelectorAll('button').length===select.options.length-1;
      });
      if(await mapFrame.locator("img").count())throw Error("Offline map interactions requested tile images");
      await page.setViewportSize(initialSize);
      console.log(JSON.stringify({check:"visit-map-filter-resize-and-pointer",size}));
      await page.locator('a[href$="/library"]:visible').first().click();
      await capture("library",".rihab-luxury-library main");
      const cards=page.locator(".library-book-card");
      if(await cards.count()!==8)throw new Error("Expected eight books");
      const filter=page.locator(".library-category-chip").nth(1);
      await filter.click();
      if(await filter.getAttribute("aria-pressed")!=="true"||await cards.count()>=8||await cards.count()===0)throw new Error("Category filter failed");
      await page.getByRole("button",{name:"الكل",exact:true}).click();
      if(await cards.count()!==8)throw new Error("Category reset failed");
      await page.getByRole("button",{name:"البحث في الكتب"}).click();
      const search=page.getByRole("searchbox",{name:"اسم الكتاب"});
      await search.fill("zzzz-no-such-book");
      await page.getByText("لا توجد كتب مطابقة للبحث.",{exact:true}).waitFor();
      await page.getByRole("button",{name:"إغلاق البحث"}).click();
      // Final editorial acceptance: include the three previously untested screens.
      for(const [route,selector] of [
        ["settings",".rihab-settings-page main"],
        ["dhikr",".rihab-dhikr-page main"],
        ["shaykh",".rihab-shaykh-page main"],
      ]){
        await page.goto(BASE+"/#/"+route,{waitUntil:"domcontentloaded"});
        await capture(route,selector);
        const heading=await page.locator(selector+" h1").first().evaluate(el=>{
          const s=getComputedStyle(el);
          return {family:s.fontFamily,size:parseFloat(s.fontSize),line:parseFloat(s.lineHeight)};
        });
        if(!heading.family.split(",")[0].includes("IBM Plex Sans Arabic")||heading.size<22||heading.line<heading.size*1.25)throw Error("Final editorial heading regressed "+route+" "+JSON.stringify(heading));
        console.log(JSON.stringify({check:"editorial-final-heading",size,route,heading}));
        if(route==="settings"){
          const field=page.locator("#backup-paste");
          const style=await field.evaluate(el=>{
            const s=getComputedStyle(el),r=el.getBoundingClientRect();
            function luminance(rgb){
              const channels=rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{
                v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
              });
              return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
            }
            const a=luminance(s.color),b=luminance(s.backgroundColor);
            return {contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),radius:parseFloat(s.borderTopLeftRadius),height:r.height,background:s.backgroundColor};
          });
          if(style.contrast<4.5||style.radius!==12||style.height<48)throw Error("Settings input contrast/geometry regressed "+JSON.stringify(style));
          await page.keyboard.press("Tab");await field.focus();
          const focus=await field.evaluate(el=>({visible:el.matches(":focus-visible"),width:parseFloat(getComputedStyle(el).outlineWidth)}));
          if(!focus.visible||focus.width<2)throw Error("Settings input keyboard focus regressed "+JSON.stringify(focus));
          await field.blur();
          console.log(JSON.stringify({check:"editorial-final-settings",size,style,focus}));
        }
      }
      await page.goto(BASE+"/#/quran/printed?page=1",{waitUntil:"domcontentloaded"});
      await page.locator(".printed-immersive__original:not(.is-loading)").waitFor({state:"visible",timeout:30000});
      await capture("mushaf",".printed-immersive");
      await page.getByRole("button",{name:"فهرس السور"}).click();
      await capture("mushaf-index",".printed-immersive__drawer.is-open");
      await page.getByRole("button",{name:"إغلاق اللوحة"}).click();
      await page.getByRole("button",{name:"الصفحة التالية، باتجاه اليمين"}).click();
      await page.waitForURL(/page=2(?:$|&)/);
      await page.locator(".printed-immersive__original:not(.is-loading)").waitFor({state:"visible",timeout:30000});
    } catch(error) {
      await page.screenshot({path:join(out,"failed-luxury-"+size.width+"-"+screen+".png"),fullPage:false}).catch(()=>{});
      throw error;
    } finally {await page.close();}
  }
}
// Mock only the native bridge boundary. This tests real rendered controls,
// not actual FM hardware or reception. Never contact an external stream.
async function verifyFmHandoff(browser){
 for(const mode of ["available","unavailable","error","launch-error"]){
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
  await page.addInitScript(()=>{
   const OriginalAudio=window.Audio;
   window.__rihabFmAudio=[];
   window.Audio=new Proxy(OriginalAudio,{construct(target,args){
    const el=Reflect.construct(target,args);
    window.__rihabFmAudio.push(el);
    return el;
   }});
  });
  const requests=[];
  page.on("request",request=>{if(request.url().startsWith("https://")&&!request.url().startsWith(BASE))requests.push(request.url());});
  try{
   await page.goto(BASE+"/#/",{waitUntil:"domcontentloaded"});
   const radio=page.locator('.luxury-shortcut').filter({hasText:"الإذاعة والأذان"});
   await radio.waitFor({state:"visible"});
   await page.evaluate(mode=>{
    window.__fmCalls=0;
    window.Capacitor={...(window.Capacitor||{}),getPlatform:()=>"android",Plugins:{...(window.Capacitor?.Plugins||{}),
      RihabFmRadio:{status:async()=>{if(mode==="error")throw Error("mock unavailable bridge");return {available:mode!=="unavailable"};},
      open:async()=>{window.__fmCalls++;if(mode==="launch-error")throw Error("mock launch failure");}},
      RihabAdhan:{status:async()=>({state:"idle"})}}};
   },mode);
   await radio.click();
   await page.getByRole("button",{name:"راديو FM بدون إنترنت",exact:true}).click();
   const panel=page.locator('[aria-label="راديو FM المحلي"]');
   const open=panel.getByRole("button",{name:"فتح راديو FM المدمج",exact:true});
   const available=mode==="available"||mode==="launch-error";
   await panel.getByText(available?"يوجد تطبيق FM مدمج يمكن فتحه":mode==="unavailable"?"لم يُعثر على تطبيق FM مدمج مدعوم":"تعذر التحقق من دعم FM في هذه النسخة",{exact:true}).waitFor();
   if(available){
    await open.click();
    await panel.getByText(mode==="launch-error"?"تعذر فتح راديو الجهاز. تحقق من تطبيق FM المثبت أو استخدم راديو الإنترنت.":"تم طلب فتح راديو الجهاز. اختر التردد من تطبيق الراديو، وقد تحتاج إلى سماعة سلكية.",{exact:true}).waitFor();
   }else if(await open.count())throw Error("Unavailable FM must not expose launch button");
   const calls=await page.evaluate(()=>window.__fmCalls);
   if(calls!==(available?1:0))throw Error("Unexpected FM native handoff count "+calls);
   if(await page.evaluate(()=>window.__rihabFmAudio.some(el=>el.getAttribute("src"))))throw Error("FM must not start online audio");
   if(requests.some(url=>/\.m3u8(?:[?#]|$)|stream\.zeno\.fm/.test(url)))throw Error("Unexpected stream network request");
   await page.screenshot({path:join(out,"hybrid-fm-"+mode+".png"),animations:"disabled"});
   await panel.getByRole("button",{name:"العودة إلى راديو الإنترنت",exact:true}).click();
   await page.getByRole("button",{name:"تشغيل البث",exact:true}).waitFor();
   if(await page.evaluate(()=>window.__rihabFmAudio.some(el=>el.getAttribute("src"))))throw Error("Returning to online must not autoplay");
   console.log(JSON.stringify({check:"fm-handoff-mocked",mode,calls}));
  }finally{await page.close();}
 }
}
let browser;
let errorsFound = 0;
try {
  await waitReady();
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_BIN,
    args: ["--no-sandbox", "--disable-dev-shm-usage"]
  });
  // Capture actual rendered app screens before the existing reader acceptance checks.
  await verifyLuxuryScreens(browser);
  await verifyFmHandoff(browser);
  for (const size of [{ width: 360, height: 800 }, { width: 1280, height: 800 }]) {
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 });
    const consoleErrors = [];
    page.on("pageerror", e => consoleErrors.push("pageerror: " + (e.stack || e.message)));
    page.on("console", m => { if(m.type() === "error") consoleErrors.push("console: " + m.text()); });
    // IMPORTANT: use real TanStack Link clicks. A direct page.goto reloads
    // the entire SPA and can hide reader chunk failures during in-app navigation.
    await page.goto(BASE + "/#/library", { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.locator('a[href*="books/"]').first().waitFor({ timeout: 30000 });
    for (const book of BOOKS) {
      consoleErrors.length = 0;
      // Each original cover has its own containing block and must be clickable.
      const cover = page.locator('.library-book-card__cover[href$="/books/' + book + '"]');
      const cta = page.locator('.library-book-card__cta[href$="/books/' + book + '"]');
      // Wait for real browser actionability (including route animations and lazy cover layout).
      // A trial click checks hit testing without dispatching navigation.
      try {
        await cover.click({trial:true,timeout:30000});
        await cta.click({trial:true,timeout:30000});
        const link = size.width === 360 ? cover : cta;
        await link.click({ timeout: 30000 });
      } catch (error) {
        await page.screenshot({path:join(out,"failed-library-entry-"+size.width+"-"+book+".png"),fullPage:false}).catch(()=>{});
        console.error("Library cover and CTA actionability failure",book,size, String(error));
        throw error;
      }
      // A mounted reader shell is not proof that a book actually opened.
      try {
        await page.waitForFunction(id => {
          if(id==="nafahat")return [...document.querySelectorAll(".react-pdf__Page canvas")].some(c=>c.width>0&&c.height>0&&c.getBoundingClientRect().height>0&&getComputedStyle(c).visibility!=="hidden");
          return [...document.querySelectorAll(".offline-book-stage img")].some(img=>img.complete&&img.naturalWidth>0&&img.getBoundingClientRect().height>0);
        },book,{timeout:60000});
      } catch(error) {
        await page.screenshot({path:join(out,"failed-book-content-"+size.width+"-"+book+".png"),fullPage:false}).catch(()=>{});
        throw new Error("Book content did not render: "+book+" "+size.width+"px: "+String(error));
      }
      const state = await page.evaluate(() => ({
        title: document.title,
        body: document.body.innerText.slice(0, 1300),
        imgs: document.querySelectorAll(".offline-book-stage img").length,
        canvas: document.querySelectorAll(".react-pdf__Page canvas").length,
        errorPage: document.body.innerText.includes("لم نتمكن من تحميل هذه الصفحة"),
        reader: !!document.querySelector(".book-reader-layout"),
        imageLoaded: [...document.querySelectorAll(".offline-book-stage img")].some(x => x.complete && x.naturalWidth > 0),
      }));
      console.log(JSON.stringify({ size, book, ...state, errors: consoleErrors.slice(0, 8) }));
      if (state.errorPage || !state.reader || consoleErrors.some(s => s.startsWith("pageerror:"))) {
        errorsFound++;
        const path = join(out, `failed-${size.width}-${book}.png`);
        await page.screenshot({ path, fullPage: false }).catch(()=>{});
        console.error(`FAIL ${book} at ${size.width}x${size.height}: route error or no reader`);
      }
      if (book === "nafahat") {
        // Check original first, middle and LAST printed TOC sheets, with
        // distinct source pages. Reopening the TOC must preserve the sheet.
        for (const { sheet, target } of [
          { sheet: 425, target: 42 },
          { sheet: 427, target: 181 },
          { sheet: 431, target: 420 },
        ]) {
          await page.getByRole("button", { name: "فهرس جامع النفحات" }).click();
          const chooser = page.getByRole("combobox", { name: "صفحة فهرس جامع النفحات" });
          await chooser.selectOption(String(sheet));
          await page.getByRole("button", { name: "فتح العنوان المطبوع في صفحة " + target }).first().click({ timeout: 30000 });
          await page.waitForTimeout(1200);
          const position = await page.evaluate((expected) => ({
            saved: localStorage.getItem("reader.page.nafahat"),
            selected: !!document.querySelector('.continuous-book-stack [role="listitem"][aria-label="صفحة ' + expected + ' من 432"]'),
            openIndex: !!document.querySelector('[aria-label^="الفهرس المطبوع الأصلي"]'),
            scrollTop: document.querySelector(".book-pdf-stage")?.scrollTop || 0,
            readerError: document.body.innerText.includes("لم نتمكن من تحميل هذه الصفحة"),
          }), target);
          console.log(JSON.stringify({ size, check: "nafahat-printed-index-jump", sheet, expected: target, ...position }));
          if (position.saved !== String(target) || !position.selected || position.openIndex || position.readerError || position.scrollTop < 1000) {
            errorsFound++;
            await page.screenshot({ path: join(out, `failed-nafahat-index-${size.width}-${sheet}.png`), fullPage: false });
            console.error(`FAIL Jami al-Nafahat sheet ${sheet} page ${target} at ${size.width}x${size.height}`);
          }
        }
        // Page 431 (the last sheet) should still be selected on reopening,
        // rather than silently returning to index page 425.
        await page.getByRole("button", { name: "فهرس جامع النفحات" }).click();
        const remembered = await page.getByRole("combobox", { name: "صفحة فهرس جامع النفحات" }).inputValue();
        if (remembered !== "431") {
          errorsFound++;
          console.error("FAIL: printed index did not remember its last sheet", remembered);
        }
        await page.getByRole("button", { name: "إغلاق الفهرس" }).click();
      }
      // Return through the actual navigation bar; never a hard browser reload.
      // The desktop header link exists in the DOM on phones but is hidden.
      // Choose the *visible* link for the current viewport, just as a user would.
      const libraryLink = page.locator('a[href$="/library"]:visible').first();
      await libraryLink.click({ timeout: 30000 });
      await page.locator('a[href$="/books/' + book + '"]').first().waitFor({ timeout: 30000 });
    }
    await page.close();
  }
} finally {
  await browser?.close();
  if(process.platform !== "win32") { try { process.kill(-server.pid, "SIGTERM"); } catch { server.kill(); } }
  else server.kill();
}
if(errorsFound) {
  console.error(`FAIL: ${errorsFound} book reader views failed in real Chromium.`);
  process.exit(1);
}
console.log("PASS: All eight Android-mobile book routes rendered in portrait and tablet landscape.");
