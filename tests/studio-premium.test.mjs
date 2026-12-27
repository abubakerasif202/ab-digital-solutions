import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { projects } from "../app/project-data.ts";
import { studioProjects } from "../app/studio/studio-data.ts";
import { galleryDisplaySlots } from "../app/studio/scene/gallery-layout.ts";

test("every canonical project can occupy the centre screen with the approved destinations and supplementary captures", async () => {
  assert.equal(studioProjects.length, projects.length);
  for (const [index, project] of projects.entries()) {
    const centre = studioProjects[galleryDisplaySlots(index, projects.length)[1]];
    assert.equal(centre.slug, project.slug);
    assert.equal(centre.visit?.href, project.kind === "software" || project.destination === "unavailable" ? undefined : project.url);
    assert.deepEqual(centre.tags, project.tags);
    assert.deepEqual(centre.gallery, project.gallery ?? []);
    for (const shot of centre.gallery) await access("public" + shot.src);
  }
});

test("the gallery path detours around the counter and curved screen", async () => {
  const { isWalkable, planWalkRoute } = await import("../app/studio/world/sim/walk.ts");
  const { arrivalEnd } = await import("../app/studio/world/sim/arrival.ts");
  assert.equal(isWalkable({ x: -5, z: 1.33 }), false);
  for (const portrait of [false, true]) {
    const [x, , z] = arrivalEnd(portrait).p;
    const path = planWalkRoute({ x, z }, { x: -4.9, z: portrait ? .6 : .9 });
    assert.ok(path && path.length > 1);
    let previous = { x, z };
    for (const point of path) {
      for (let i = 0; i <= 100; i++) {
        assert.ok(isWalkable({ x: previous.x + (point.x - previous.x) * i / 100,
          z: previous.z + (point.z - previous.z) * i / 100 }));
      }
      previous = point;
    }
  }
});

test("both screen resolutions depict the current project capture", async () => {
  const { default: sharp } = await import("sharp");
  const sample = (image) => sharp(image).resize(64, 44, { fit: "fill" }).removeAlpha().raw().toBuffer();
  for (const project of projects) {
    for (const suffix of ["", "@2x"]) {
      const file = "public/studio/screens/" + project.slug + suffix + ".webp";
      const { width, height } = await sharp(file).metadata();
      const reference = await sharp("public" + project.image)
        .resize(width, height, { fit: "cover", position: "top" }).png().toBuffer();
      const [actual, expected] = await Promise.all([sample(file), sample(reference)]);
      assert.equal(actual.length, expected.length);
      const difference = actual.reduce((sum, value, i) => sum + Math.abs(value - expected[i]), 0) / actual.length;
      assert.ok(difference < 5, file + " differs from the canonical capture by " + difference);
    }
  }
});

test("studio mobile exhibits have distinct portrait captures and exclude staff systems", async () => {
  const {default: sharp} = await import("sharp");
  const captures = new Set();
  for (const project of studioProjects) {
    if (!project.mobile) continue;
    assert.ok(project.visit);
    const {width,height} = await sharp("public"+project.mobile).metadata();
    assert.ok(height > width && width >= 320, project.slug);
    assert.ok(!captures.has(project.mobile));
    captures.add(project.mobile);
  }
  assert.deepEqual(studioProjects.filter(project => !project.mobile).map(project => project.slug),
    ["jufaja-homes", "247-inventory-system"]);
  assert.equal(captures.size, studioProjects.length - 2);
});

test("the founder visit stays on the terrace and clears on normal navigation", async () => {
  const {studioReducer,initialStudioState} = await import("../app/studio/studio-state.ts");
  const visit = studioReducer({...initialStudioState,mode:"explore"}, {type:"founder"});
  assert.equal(visit.area,"rooftop");
  assert.ok(visit.founder && visit.panel);
  assert.ok(!studioReducer(visit,{type:"select",area:"rooftop"}).founder);
});

test("terrace glazing blocks walking while the founder's office remains accessible", async () => {
  const { isWalkable, planWalkRoute } = await import("../app/studio/world/sim/walk.ts");
  for (const [x,z] of [[-9.6,4],[-3.4,4],[-6.5,1.1],[-6.5,2.7]]) {
    assert.equal(isWalkable({x,z},11.5),false);
  }
  const route = planWalkRoute({x:0,z:4},{x:-6.5,z:4},11.5);
  assert.ok(route && route.some(point => point.z > 6.6));
});
