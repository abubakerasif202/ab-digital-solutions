// Run from repository root: node --experimental-strip-types --import ./tests/register-ts-hooks.mjs scripts/import-demo-images.mjs [folder]
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { LISTING_DEFS, shotsFor } from "../app/demo/apps/aurel/data.ts";
import { DISHES } from "../app/demo/apps/ember-olive/data.ts";
import { seedProducts } from "../app/demo/apps/vanta/catalogue.ts";

const root = process.argv[2] ?? path.join(os.homedir(), "Downloads", "AB-Visuals");
const manifest = "app/demo/photos.json";
const photos = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")) : {};
const slots = new Map();
function add(stem, alt, style) {
  if (slots.has(stem)) throw Error("Catalogue collision: " + stem);
  slots.set(stem, { alt, style });
}
const dining = "Warm wood-fired restaurant editorial, natural light, dark timber and stoneware, landscape 16:10";
const architecture = "Sydney architectural editorial, natural light, landscape 16:10, preserve the exterior reference and finishes across rooms";
const studio = "Dark charcoal seamless studio, soft rim lighting, square, match primary front reference geometry exactly";
add("aurel-hero", "Contemporary house and pool at dusk", architecture);
add("ember-olive-hero", "Rib-eye with melting butter beside the open fire", dining);
add("vanta-hero", "Dark over-ear headphones on a stone plinth", studio);
for (const dish of DISHES) add("ember-olive-" + dish.id, dish.name, dining + ". " + dish.desc);
for (const l of LISTING_DEFS) {
  for (const shot of [...shotsFor(l.type), "bathroom", "aerial"]) add("aurel-" + l.id + "-" + shot, l.address + ", " + l.suburb + " — " + shot, architecture + ". " + l.type);
}
for (const p of seedProducts(0)) {
  for (const c of p.colourways) {
    // A studio composition can fill the primary slot without claiming a front angle.
    const studioKey = ["vanta", p.id, c.id, "studio"].join("-");
    slots.set(studioKey, { alt: p.name + ", " + c.name + " — studio photograph", alternative: true });
    for (const view of ["front","angle","profile","detail"]) {
      const angle = view === "angle" ? "three-quarter" : view;
      add(["vanta",p.id,c.id,view].join("-"), p.name + ", " + c.name + " — " + angle, studio + ". " + p.tagline);
    }
  }
}
for (const [category,subject] of Object.entries({audio:"Headphones and speaker on concrete",lighting:"Minimal lounge with table lamp at dusk",travel:"Weekender bag and leather travel accessories"}))
  add("vanta-collection-" + category,subject,"Moody Sydney lifestyle editorial, 3:2");
add("ember-olive-chef-prep","Chef plating a wood-fired dish",dining);
add("ember-olive-reservation-table","Candlelit table set for four",dining);

function write(file, data) {
  if (fs.existsSync(file) && fs.readFileSync(file).equals(Buffer.from(data))) return;
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file + ".tmp", data);
  fs.renameSync(file + ".tmp",file);
}
const groups = new Map(), issues = [];
for (const file of fs.readdirSync(root,{recursive:true,withFileTypes:true})) {
  if (!file.isFile() || !/\.(png|jpe?g|avif|webp)$/i.test(file.name)) continue;
  const stem = path.parse(file.name).name;
  const source = path.join(file.parentPath,file.name);
  if (!slots.has(stem)) { issues.push("Unmatched: " + source); continue; }
  try {
    const bytes = fs.readFileSync(source);
    const image = sharp(bytes,{limitInputPixels:50000000,failOn:"warning"});
    const m = await image.metadata();
    if (!["png","jpeg","webp","heif"].includes(m.format) || (m.format==="heif" && m.compression!=="av1") || m.pages>1) throw Error("Unsupported image");
    const hash = createHash("sha256").update(bytes).digest("hex");
    const group = groups.get(stem) ?? new Map();
    group.set(hash,source);
    groups.set(stem,group);
  } catch(e) { issues.push(source+": "+e.message); }
}
for (const [stem,group] of groups) {
  if (group.size!==1) { issues.push("Ambiguous: "+[...group.values()].join(", ")); continue; }
  const [[hash,file]] = group;
  const src = "/demo/imported/"+hash;
  const existing = photos[stem];
  if (existing?.src.startsWith(src+"-") && existing.srcSet.split(", ").every(part => fs.existsSync("public"+part.split(" ")[0]))) continue;
  try {
    const variants = [];
    let result;
    for (const width of [320,768,stem.startsWith("ember-olive-d-") ? 1200 : 1920]) {
      const {data,info} = await sharp(file,{limitInputPixels:50000000,failOn:"warning"}).rotate().resize({width,withoutEnlargement:true}).webp({quality:84}).toBuffer({resolveWithObject:true});
      const url = src+"-"+info.width+".webp";
      write("public"+url,data);
      variants.push(url+" "+info.width+"w");
      result = {src:url,width:info.width,height:info.height,alt:slots.get(stem).alt,srcSet:variants.join(", ")};
      if (info.width<width) break;
    }
    photos[stem] = result;
  } catch(e) { issues.push(file+": "+e.message); }
}
const missing = [...slots].filter(([key, slot]) => {
  if (slot.alternative || photos[key]) return false;
  return !key.endsWith("-front") || !photos[key.slice(0, -6) + "-studio"];
});
write(manifest,JSON.stringify(Object.fromEntries(Object.entries(photos).sort(([a],[b])=>a.localeCompare(b,"en"))),null,2)+"\n");
// Classify against the same catalogue used to render the demos, including partial batches.
function need(key) {
  if (key.endsWith("-angle") && (photos[key.replace(/-angle$/, "-studio")] || photos[key.replace(/-angle$/, "-front")])) {
    return "Optional angle — primary photo zoom in use";
  }
  if (key.endsWith("-detail") && photos[key.replace(/-detail$/, "-profile")]) {
    return "Optional macro — profile close-up in use";
  }
  if (key.startsWith("aurel-") && /-(bathroom|aerial)$/.test(key)) {
    return "Optional gallery extension — hidden until photographed";
  }
  if (key.startsWith("vanta-collection-")) return "Optional lifestyle scene — featured product shown";
  if (key === "ember-olive-chef-prep") return "Optional scene — existing hearth photo";
  if (key === "ember-olive-reservation-table") return "Optional scene — existing dining room";
  return "Review coverage — no matching supplied image";
}

const sections = Map.groupBy(missing, ([key]) => need(key));
write("docs/demo-outstanding.md", [
  "# Demo photography review", "",
  "Exact stems and optional briefs only. A close-up is a crop, not a different camera angle.",
  ...Array.from(sections, ([title, entries]) => [
    "", "## " + title + " (" + entries.length + ")", "",
    ...entries.map(([key, slot]) => "- **" + key + "** — Photograph " + slot.alt + ". " + slot.style + ". No text or watermark."),
  ]).flat(), "",
].join("\n"));
console.log({matched:groups.size,total:Object.keys(photos).length,missing:missing.length,issues});
if(issues.length) process.exitCode=1;
