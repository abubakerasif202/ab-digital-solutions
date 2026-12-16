import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import * as THREE from "three";

// The rig is imperative Three code with no JSX, although its public module uses .tsx.
// Resolve its imports before loading the stripped module so Node can exercise the actual rig.
const sourceUrl = new URL("../app/studio/world/characters/humanoid.tsx", import.meta.url);
const source = (await readFile(sourceUrl, "utf8")).replace(/from "([^"]+)"/g, (_, specifier) => {
  const resolved = specifier.startsWith(".") ? new URL(`${specifier}.ts`, sourceUrl).href : import.meta.resolve(specifier);
  return `from "${resolved}"`;
});
const { CAST, createHumanoidKit, createHumanoid, createPose, poseSeatedTyping, poseWalk } = await import(`data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(source)).toString("base64")}`);

test("each character renders one skinned mesh with rigid normalized weights", () => {
  const kit = createHumanoidKit();
  for (const appearance of Object.values(CAST)) {
    const rig = createHumanoid(kit, appearance);
    const meshes = [];
    rig.root.traverse(object => { if (object.isMesh) meshes.push(object); });
    assert.equal(meshes.length, 1);
    const figure = meshes[0];
    assert.ok(figure.isSkinnedMesh);
    assert.ok(figure.material.vertexColors);
    assert.equal(figure.geometry.groups.length, 0, "one material draw, not one group per part");
    const weights = figure.geometry.getAttribute("skinWeight");
    const indices = figure.geometry.getAttribute("skinIndex");
    for (let vertex = 0; vertex < weights.count; vertex++) {
      assert.deepEqual([weights.getX(vertex), weights.getY(vertex), weights.getZ(vertex), weights.getW(vertex)], [1, 0, 0, 0]);
      assert.ok(indices.getX(vertex) < figure.skeleton.bones.length);
    }

    // Compare the batched hip surface against the original rigid part's transform, including
    // non-unit character height, root movement, seated posture and walking joint rotations.
    const hipPart = figure.skeleton.bones[indices.getX(0)];
    const original = kit.geo.sphere.toNonIndexed();
    for (const pose of [createPose(), poseSeatedTyping(createPose(), 2, 1, { y: .7, z: .4 }), poseWalk(createPose(), 1.2, 1)]) {
      pose.rootX = 3; pose.rootZ = -2; pose.rootYaw = .7;
      rig.apply(pose);
      rig.root.updateMatrixWorld(true);
      figure.skeleton.update();
      for (const vertex of [0, 18, 120]) {
        const expected = new THREE.Vector3().fromBufferAttribute(original.getAttribute("position"), vertex).applyMatrix4(hipPart.matrixWorld);
        const actual = new THREE.Vector3().fromBufferAttribute(figure.geometry.getAttribute("position"), vertex);
        figure.applyBoneTransform(vertex, actual);
        figure.localToWorld(actual);
        assert.ok(actual.distanceTo(expected) < 1e-5, "rigid skinning preserves the original part's position");
      }
    }
    original.dispose();
  }
  kit.dispose();
});

test("the shared kit disposes batched geometry and skeleton textures", () => {
  const kit = createHumanoidKit();
  const rig = createHumanoid(kit, CAST.receptionist);
  const figure = rig.root.children.find(object => object.isSkinnedMesh);
  let geometryDisposed = false, textureDisposed = false;
  figure.geometry.addEventListener("dispose", () => { geometryDisposed = true; });
  figure.skeleton.computeBoneTexture();
  figure.skeleton.boneTexture.addEventListener("dispose", () => { textureDisposed = true; });
  kit.dispose();
  assert.ok(geometryDisposed);
  assert.ok(textureDisposed);
});

test("batched eyes still close when the facial rig blinks", () => {
  const kit = createHumanoidKit();
  const rig = createHumanoid(kit, CAST.receptionist);
  const figure = rig.root.children.find(object => object.isSkinnedMesh);
  const eyesIndex = figure.skeleton.bones.findIndex(bone => Math.abs(bone.position.z - .086) < 1e-8);
  assert.ok(eyesIndex >= 0);
  const height = blink => {
    const pose = createPose(); pose.blink = blink;
    rig.apply(pose); rig.root.updateMatrixWorld(true); figure.skeleton.update();
    let min = Infinity, max = -Infinity;
    const positions = figure.geometry.getAttribute("position"), indices = figure.geometry.getAttribute("skinIndex");
    for (let vertex = 0; vertex < positions.count; vertex++) {
      if (indices.getX(vertex) !== eyesIndex) continue;
      const point = new THREE.Vector3().fromBufferAttribute(positions, vertex);
      figure.applyBoneTransform(vertex, point); figure.localToWorld(point);
      min = Math.min(min, point.y); max = Math.max(max, point.y);
    }
    return max - min;
  };
  const open = height(0), closed = height(1);
  assert.ok(open > .01);
  assert.ok(Math.abs(closed / open - .08) < 1e-5);
  kit.dispose();
});

test("iris tracking moves inside the eye rig while preserving the eyelid position", () => {
  const kit = createHumanoidKit();
  try {
    const rig = createHumanoid(kit, CAST.receptionist);
    const figure = rig.root.children.find(object => object.isSkinnedMesh);
    const eyes = figure.skeleton.bones.find(bone => Math.abs(bone.position.z - .086) < 1e-8);
    const iris = eyes.children.find(bone => Math.abs(bone.position.z - .0082) < 1e-8);
    const eyePosition = eyes.position.clone();
    const pose = createPose();
    pose.gazeYaw = .65;
    pose.gazePitch = -.45;
    rig.apply(pose);
    assert.ok(iris.position.x > 0 && iris.position.y > 0);
    assert.ok(eyes.position.equals(eyePosition));
    rig.apply(createPose());
    assert.equal(iris.position.x, 0);
    assert.ok(Math.abs(iris.position.y) < 1e-9);
  } finally {
    kit.dispose();
  }
});

test("contact shadows stay on the floor under the figure and outside the skinned mesh", () => {
  const kit = createHumanoidKit();
  const rig = createHumanoid(kit, CAST.walker, { shadowRadius: .4 });
  assert.ok(rig.shadow.isMesh && !rig.shadow.isSkinnedMesh);
  assert.equal(rig.shadow.parent, null, "a sibling of the figure, so the character stays one skinned draw");
  const pose = poseWalk(createPose(), .8, 1);
  pose.rootX = 2; pose.rootZ = -3; pose.rootLift = .24;
  rig.apply(pose);
  assert.equal(rig.shadow.position.x, 2);
  assert.equal(rig.shadow.position.z, -3);
  assert.ok(rig.shadow.position.y > .24 && rig.shadow.position.y < .26, "just above the floor the figure stands on");
  assert.ok(Math.abs(rig.shadow.scale.x - .4 * CAST.walker.height) < 1e-9);
  const colour = rig.shadow.geometry.getAttribute("color");
  assert.equal(colour.itemSize, 4, "vertex alpha carries the falloff");
  assert.ok(colour.getW(0) > .3);
  assert.equal(colour.getW(colour.count - 1), 0, "the rim is fully clear");
  assert.ok(rig.shadow.material.transparent && !rig.shadow.material.depthWrite, "never hides feet or furniture");
  let disposed = false;
  rig.shadow.material.addEventListener("dispose", () => { disposed = true; });
  kit.dispose();
  assert.ok(disposed);
});

test("staff clothing is distinguishable from skin so no figure reads as a bare mannequin", () => {
  const luminance = hex => {
    const c = new THREE.Color(hex);
    return .2126 * c.r + .7152 * c.g + .0722 * c.b;
  };
  for (const [name, a] of Object.entries(CAST)) {
    const ratio = (Math.max(luminance(a.top), luminance(a.skin)) + .05) / (Math.min(luminance(a.top), luminance(a.skin)) + .05);
    assert.ok(ratio >= 1.5, `${name}: top ${a.top} against skin ${a.skin} is ${ratio.toFixed(2)}:1`);
  }
});

test("the batched head has carved eye sockets and a continuous projected nose bridge", () => {
  const kit = createHumanoidKit();
  try {
    const rig = createHumanoid(kit, CAST.receptionist);
    const figure = rig.root.children.find(object => object.isSkinnedMesh);
    const geometry = figure.geometry;
    const positions = geometry.getAttribute("position");
    const colours = geometry.getAttribute("color");
    const boneIndices = geometry.getAttribute("skinIndex");
    const face = figure.skeleton.bones.findIndex(bone => bone.name === "facial-surface");
    assert.ok(face >= 0);
    const tones = new Set();
    for (let i = 0; i < positions.count; i++) {
      if (boneIndices.getX(i) === face) tones.add(colours.getY(i));
    }
    assert.ok(tones.size > 1, "facial shading varies across the continuous skin");
    const triangle = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const hit = new THREE.Vector3();
    const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, 0, -1));
    const skinDepth = (x, y) => {
      ray.origin.set(x, y, 1);
      let nearest = -Infinity;
      for (let i = 0; i < positions.count; i += 3) {
        if (boneIndices.getX(i) !== face) continue;
        triangle.forEach((point, offset) => point.fromBufferAttribute(positions, i + offset));
        const result = ray.intersectTriangle(...triangle, true, hit);
        if (result) nearest = Math.max(nearest, result.z);
      }
      assert.ok(Number.isFinite(nearest), "sample intersects continuous skin");
      return nearest;
    };
    // Neutral receptionist in root-local metres; positive z faces the visitor.
    const eye = skinDepth(.034, 1.592);
    assert.ok(eye < .09, `skin should sit behind the .095 m eyelid front, got ${eye}`);
    const glabella = skinDepth(0, 1.605);
    const bridge = skinDepth(0, 1.583);
    const tip = skinDepth(0, 1.565);
    assert.ok(bridge > glabella + .005 && tip > bridge + .004, "forehead, bridge and tip project progressively");
    assert.ok(tip > .117 && tip < .13, `expected nose projection in .117-.13 m, got ${tip}`);
  } finally {
    kit.dispose();
  }
});
