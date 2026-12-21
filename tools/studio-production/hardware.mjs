import { installProbe } from "./probe.mjs";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = createRequire(process.env.PLAYWRIGHT_ROOT || import.meta.url)("playwright");
const out=process.env.QA_OUTPUT_DIR || ".asset-cache/p2/hardware";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:false,chromiumSandbox:true});
const report={browser:browser.version(),errors:[]};
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.addInitScript(installProbe);
 page.on("console",msg=>{if(msg.type()==="error")report.errors.push(msg.text().slice(0,250));});
 page.on("pageerror",e=>report.errors.push(e.message));
 await page.route("**/*",r=>/^http:\/\/localhost:3100\/(?!api\/)/.test(r.request().url())?r.continue():r.fulfill({status:204}));
 await page.goto("http://localhost:3100/studio");
 const start=Date.now();
 await page.getByRole("button",{name:"Enter the Studio",exact:true}).click();
 await page.locator('[data-mode="arrival"],[data-mode="explore"]').waitFor({timeout:90000});
 report.controlsMs=Date.now()-start;
 await page.keyboard.press("Escape");
 await page.locator('[data-mode="explore"]').waitFor();
 report.usableMs=Date.now()-start;
 await page.locator('[data-warmup="done"]').waitFor({timeout:90000});
 report.warmupMs=Date.now()-start;
 Object.assign(report,await page.evaluate(()=>({
   metrics:performance.getEntriesByType("measure").filter(e=>e.name.startsWith("studio:")).map(e=>e.toJSON()),
   requests:performance.getEntriesByType("resource").filter(e=>e.startTime>=window.studioProbe.timeline.enter)
     .map(e=>({file:new URL(e.name).pathname,start:e.startTime,end:e.responseEnd,bytes:e.transferSize})),
 })));
 await page.waitForTimeout(2800);
 const shot=async name=>page.screenshot({path:out+"/"+name+".jpg",quality:96});
 await shot("reception");
 Object.assign(report,await page.evaluate(async()=>{
   const canvas=document.querySelector("canvas"),gl=canvas.getContext("webgl2"),ext=gl.getExtension("WEBGL_debug_renderer_info");
   const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):"unknown";
   const times=[];
   const index=window.studioProbe.frames.length;
   for(let i=0;i<601;i++)times.push(await new Promise(r=>requestAnimationFrame(r)));
   const ms=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
   const frames=window.studioProbe.frames.slice(index);
   const intervals=frames.slice(1).map((f,i)=>f.t-frames[i].t).sort((a,b)=>a-b);
   if (intervals.length < 2) throw new Error("Insufficient rendered frames");
   const low=intervals.slice(-Math.ceil(intervals.length*.01));
   const draws={...window.studioProbe,frames,intervals,median:1000/intervals[Math.floor(intervals.length/2)],low:1000*low.length/low.reduce((a,b)=>a+b,0)};
   return {draws,renderer,backend:/swiftshader|software|llvmpipe|basic render/i.test(renderer)?"software":/intel|nvidia|radeon|apple gpu/i.test(renderer)?"hardware":"unknown",
     dpr:devicePixelRatio,buffer:[canvas.width,canvas.height],ms,medianFps:1000/ms[300],onePercentLow:6000/ms.slice(-6).reduce((a,b)=>a+b,0),
     tier:document.querySelector("[data-quality]").dataset.quality,resources:performance.getEntriesByType("resource").filter(e=>e.name.includes("/studio/")).reduce((n,e)=>n+e.transferSize,0)};
 }));
 console.log(report.renderer,report.draws.median,report.draws.low,report.warmupMs);
 if(!out.endsWith("-cold")){
 const nav=page.getByRole("navigation",{name:"Studio rooms"});
 for(const name of ["Development","Creative design","Consultation lounge","Portfolio gallery","Rooftop terrace","Reception"]){
  await nav.getByRole("button",{name}).click();
  await page.waitForTimeout(3400);
  await shot(name.replaceAll(" ","-"));
  if(name==="Rooftop terrace"){
    const options=page.getByRole("button",{name:"View options"});
    await options.click();
    for(const mode of ["day","golden","night","dusk"]){
      await page.getByLabel("Harbour light").selectOption(mode);
      await page.locator("canvas").first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(850);
      await shot("harbour-"+mode);
    }
    await options.click();
  }
  if(name==="Reception"){
    await page.getByRole("button",{name:"Visit founder’s office"}).click();
    await page.waitForTimeout(4500);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1700);
    await shot("office");
    await page.setViewportSize({width:390,height:844});
    await nav.getByRole("button",{name:"Reception"}).click();
    await page.waitForTimeout(3200);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1400);
    await page.locator(".ab-spatial-canvas canvas").evaluate(canvas => canvas.scrollIntoView({block:"center",behavior:"instant"}));
    await page.waitForTimeout(800);
    await shot("mobile");
  }
 }
 }
}finally{await writeFile(out+"/report.json",JSON.stringify(report,null,2));await browser.close()}
