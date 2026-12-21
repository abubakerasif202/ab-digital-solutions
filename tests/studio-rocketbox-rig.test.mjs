import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import * as THREE from "three";
import { createPose, poseSeatedTyping, poseWalk } from "../app/studio/world/sim/humanoid-pose.ts";
import { createRocketboxRig } from "../app/studio/world/characters/rocketbox-rig.ts";

/** Build a minimal synthetic Bip01 skeleton hierarchy matching our exported Rocketbox GLB nodes. */
async function loadSyntheticRocketboxScene() {
  const buf = await readFile(new URL("../public/studio/models/char-receptionist.glb", import.meta.url));
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  const jointSet = new Set(gltf.skins[0].joints);
  const nodes = gltf.nodes.map((def, idx) => {
    const obj = jointSet.has(idx) ? new THREE.Bone() : new THREE.Group();
    obj.name = def.name || `node_${idx}`;
    if (def.translation) obj.position.fromArray(def.translation);
    if (def.rotation) obj.quaternion.fromArray(def.rotation);
    if (def.scale) obj.scale.fromArray(def.scale);
    return obj;
  });
  gltf.nodes.forEach((def, idx) => {
    for (const child of def.children || []) nodes[idx].add(nodes[child]);
  });
  return nodes[0];
}

test("rocketbox rig retargets standing, seated typing, blinking, smiling and walking cleanly", async () => {
  const source = await loadSyntheticRocketboxScene();
  const rig = createRocketboxRig(source, { shadowRadius: 0.55 });
  try {
    const poses = [
      createPose(),
      poseSeatedTyping(createPose(), 1.5, 0.8, { y: 0.7, z: 0.4 }),
      poseWalk(createPose(), 0.9, 1),
    ];
    poses[0].blink = 1;
    poses[0].smile = 0.85;
    poses[0].gazeYaw = 0.4;

    for (const pose of poses) {
      pose.rootX = -6.1; pose.rootZ = 2.95; pose.rootYaw = 0.3;
      rig.apply(pose);
      rig.root.updateMatrixWorld(true);
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Bone) {
          assert.ok(Number.isFinite(obj.quaternion.x) && Number.isFinite(obj.quaternion.w), obj.name);
          assert.ok(Math.abs(obj.quaternion.length() - 1) < 1e-4, `normalized quat on ${obj.name}`);
        }
      });
    }

    // Verify A-pose compensation brings the standing left forearm down near the torso instead of sticking out at 48 deg.
    const standing = createPose();
    rig.apply(standing);
    rig.root.updateMatrixWorld(true);
    const upper = rig.root.getObjectByName("Bip01_L_UpperArm");
    const fore = rig.root.getObjectByName("Bip01_L_Forearm");
    assert.ok(upper && fore);
    const uPos = new THREE.Vector3(), fPos = new THREE.Vector3();
    upper.getWorldPosition(uPos);
    fore.getWorldPosition(fPos);
    const armVec = fPos.sub(uPos);
    assert.ok(armVec.y < -0.18, `Upper arm should point predominantly downward in rest pose, got y=${armVec.y.toFixed(3)}`);
    assert.ok(Math.abs(armVec.x) < 0.14, `Upper arm should stay close to torso, got x=${armVec.x.toFixed(3)}`);
  } finally {
    rig.dispose();
  }
});

test("exported pelvis and eyelids move in metres and return to their bind positions", async () => {
  const rig = createRocketboxRig(await loadSyntheticRocketboxScene());
  try {
    const height = name => rig.root.getObjectByName("Bip01_"+name).getWorldPosition(new THREE.Vector3()).y;
    const pose = createPose();
    rig.apply(pose);
    const pelvis = height("Pelvis");
    const gap = () => height("LEyeBlinkTop") - height("LEyeBlinkBottom");
    const resting = gap();
    pose.blink = 1;
    rig.apply(pose);
    assert.ok(resting - gap() > .009 && resting - gap() < .013);
    rig.apply(poseSeatedTyping(pose,1,1));
    assert.ok(Math.abs(height("Pelvis") - pelvis - pose.rootY) < .0001);
    rig.apply(createPose());
    assert.ok(Math.abs(gap()-resting) < .0001);
  } finally { rig.dispose(); }
});
