import { readFile } from "node:fs/promises";
import sharp from "sharp";
const root = process.argv[2] || ".asset-cache/phase3/bakes";
for (const room of ["meeting","reception","gallery","work","study"]) {
  const raw = await readFile(root+"/"+room+".rgb");
  if (raw.length !== 256*256*3) throw Error("Unexpected floor receiver size");
  await sharp(raw,{raw:{width:256,height:256,channels:3}}).blur(1.8)
    .webp({quality:94}).toFile("public/studio/textures/bounce-"+room+".webp");
}
