// Render the actual animated runtime skeleton in a local, isolated inspection scene.
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import ts from "typescript";

const out = process.env.QA_OUTPUT_DIR || ".asset-cache/p3/rig";
await mkdir(out, {recursive:true});
const browser = await chromium.launch({chromiumSandbox:true, executablePath:process.env.CHROMIUM_PATH, args:["--use-angle=swiftshader"]});
try {
  const page = await browser.newPage();
  const modules = ["characters/rocketbox-rig","characters/portrait","sim/humanoid-pose","contact-shadow"];
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    const path = url.pathname.slice(1);
    if (url.origin !== "http://127.0.0.1") return route.abort();
    if (!path) return route.fulfill({contentType:"text/html",body:'<script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script>'});
    if (modules.includes(path)) {
      const source = await readFile("app/studio/world/"+path+".ts","utf8");
      return route.fulfill({contentType:"text/javascript",body:ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText});
    }
    if (/^(build|examples\/jsm)\/[\w./-]+\.js$/.test(path)) return route.fulfill({path:"node_modules/three/"+path});
    if (process.argv.includes("--master") && /^char-[a-z]+\.glb$/.test(path)) {
      return route.fulfill({path:".asset-cache/p3/worker/models/"+path});
    }
    if (/^(char|portrait)-[a-z]+\.glb$/.test(path)) return route.fulfill({path:"public/studio/models/"+path});
    return route.abort();
  });
  await page.goto("http://127.0.0.1/");
  for (const role of ["receptionist","developer","designer","walker"]) {
    const png = await page.evaluate(async ({role, near, scale}) => {
      const T = await import("three");
      const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
      const { createRocketboxRig } = await import("/characters/rocketbox-rig");
      const { createPose,poseSeatedTyping } = await import("/sim/humanoid-pose");
      const rig = createRocketboxRig((await new GLTFLoader().loadAsync("/char-"+role+".glb")).scene);
      const { attachPortrait } = await import("/characters/portrait");
      const portrait = near ? await attachPortrait(rig.root, "/portrait-"+role+".glb") : undefined;
      portrait?.show(true);
      const renderer = new T.WebGLRenderer({antialias:true});
      renderer.setSize(440 * scale, 360 * scale);
      const camera = new T.PerspectiveCamera(32,440/360,.01,10);
      const scene = new T.Scene();
      scene.background = new T.Color("#334050");
      const key = new T.DirectionalLight(0xffecd8,2.1);
      key.position.set(-2,3,3);
      scene.add(rig.root,key,new T.HemisphereLight(0xedf6ff,0xb6a08c,1.6));
      const pose = poseSeatedTyping(createPose(),1.4,1);
      const frames = {};
      for (const [view,bone,x,y,z] of [
        ["face","LEye",.10,.03,.51],["blink","LEye",.10,.03,.51],
        ["hand","L_Finger2",.23,.26,.27],["right","R_Finger2",-.23,.26,.27],["fit","Spine2",.65,.26,1.46],
      ]) {
        pose.blink = Number(view==="blink");
        rig.apply(pose);
        rig.root.updateMatrixWorld(true);
        const target = rig.root.getObjectByName("Bip01_"+bone).getWorldPosition(new T.Vector3());
        if (view==="face" || view==="blink") target.x-=.032;
        camera.position.copy(target).add(new T.Vector3(x,y,z));
        camera.lookAt(target);
        renderer.render(scene,camera);
        frames[view] = renderer.domElement.toDataURL().split(",")[1];
      }
      portrait?.dispose();
      rig.dispose();
      renderer.dispose();
      return frames;
    }, {role, near: !process.argv.includes("--master"), scale: process.argv.includes("--hires") ? 3 : 1});
    for (const [view,data] of Object.entries(png)) await writeFile(out+"/"+role+"-"+view+".png",Buffer.from(data,"base64"));
  }
} finally { await browser.close(); }
