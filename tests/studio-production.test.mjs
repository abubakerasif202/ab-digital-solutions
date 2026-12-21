import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

async function model(file) {
  const data=await readFile(new URL("../public/studio/models/"+file+".glb",import.meta.url));
  assert.equal(data.readUInt32LE(8),data.length);
  const end=20+data.readUInt32LE(12);
  const doc=JSON.parse(data.subarray(20,end).toString());
  return {doc, read(index) {
    const a=doc.accessors[index], v=doc.bufferViews[a.bufferView];
    const start=end+8+v.byteOffset;
    assert.ok(start+v.byteLength<=data.length);
    const bytes=data.buffer.slice(data.byteOffset+start,data.byteOffset+start+v.byteLength);
    return a.componentType===5123?new Uint16Array(bytes):new Float32Array(bytes);
  }};
}

for(const role of ["developer","designer","receptionist","walker"]) {
  test(role+" portrait preserves bind transforms, material associations and normalised joint weights", async()=>{
    const base=await model("char-"+role), close=await model("portrait-"+role);
    assert.deepEqual(close.doc.nodes,base.doc.nodes);
    assert.deepEqual(close.doc.skins[0].joints,base.doc.skins[0].joints);
    assert.deepEqual(close.read(close.doc.skins[0].inverseBindMatrices),base.read(base.doc.skins[0].inverseBindMatrices));
    assert.deepEqual(close.doc.materials.map(m=>m.name),[...base.doc.materials.map(m=>m.name),"Tailoring"]);
    assert.equal(close.doc.images.length,0);
    assert.ok(base.doc.meshes[0].primitives.length<=4);
    for(const {doc,read} of [base,close]){
      for(const {attributes,indices} of doc.meshes[0].primitives){
        const weights=read(attributes.WEIGHTS_0);
        assert.ok(read(attributes.JOINTS_0).every(j=>j<doc.skins[0].joints.length));
        assert.ok(read(indices).every(i=>i<doc.accessors[attributes.POSITION].count));
        for(let i=0;i<weights.length;i+=4){
          assert.ok(Math.abs(weights[i]+weights[i+1]+weights[i+2]+weights[i+3]-1)<.001);
        }
      }
    }
  });
}

test("Cycles floor receivers contain contact variation and neutral perimeter pixels",async()=>{
  for(const room of ["meeting","study","gallery","work","reception"]){
    const image=sharp("public/studio/textures/bounce-"+room+".webp");
    const {data,info}=await image.raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,256);
    assert.equal(info.height,256);
    assert.ok(data.some(value=>value<170),room);
    assert.ok(data[0]>235 && data.at(-1)>235,room);
  }
});
