"use client";

import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { clamp, jointEuler, type Pose, type Side } from "../sim/humanoid-pose";
import { createShadowGeometry, createShadowMaterial } from "../contact-shadow";

type BoneBinding = {
  bone: THREE.Bone;
  bindLocalPos: THREE.Vector3;
  bindLocalQuat: THREE.Quaternion;
  bindWorldQuat: THREE.Quaternion;
  bindWorldQuatInv: THREE.Quaternion;
  parentInverse: THREE.Matrix3;
};

const _euler = new THREE.Euler();
const _deltaWorld = new THREE.Quaternion();
const _tmpQuat = new THREE.Quaternion();
const _deltaVec = new THREE.Vector3();

/**
 * Apply a character-space delta rotation (front=+Z, up=+Y, left=+X) onto any bone regardless
 * of its authoring DCC's local joint axis orientation (e.g. 3ds Max Bip01).
 */
function applyCharSpaceRotation(binding: BoneBinding | undefined, x: number, y: number, z: number, order: THREE.EulerOrder = "XYZ") {
  if (!binding) return;
  _euler.set(x, y, z, order);
  _deltaWorld.setFromEuler(_euler);
  // Q_local = Q_bindLocal * (Q_bindWorld^-1 * R_deltaWorld * Q_bindWorld)
  _tmpQuat.copy(binding.bindWorldQuatInv).multiply(_deltaWorld).multiply(binding.bindWorldQuat);
  binding.bone.quaternion.copy(binding.bindLocalQuat).multiply(_tmpQuat);
}

/** Apply a character-space position offset (metres) onto a bone relative to its bind position. */
function applyCharSpaceOffset(binding: BoneBinding | undefined, dx: number, dy: number, dz: number) {
  if (!binding) return;
  _deltaVec.set(dx, dy, dz).applyMatrix3(binding.parentInverse);
  binding.bone.position.copy(binding.bindLocalPos).add(_deltaVec);
}

export type RocketboxRig = {
  root: THREE.Group;
  shadow: THREE.Mesh;
  apply: (pose: Pose) => void;
  dispose: () => void;
};

const A_POSE_ARM_OFFSET = 0.78; // ~45 deg rest correction from Rocketbox A-pose to vertical

/**
 * Wraps a converted Microsoft Rocketbox GLB scene (80-bone Bip01 + facial rig) so the studio's
 * existing pure-TS humanoid pose & behaviour state machines drive photorealistic rigged characters
 * with zero per-frame allocations.
 */
export function createRocketboxRig(
  sourceScene: THREE.Object3D,
  { shadowRadius = 0.42, heightScale = 1 }: { shadowRadius?: number; heightScale?: number } = {},
): RocketboxRig {
  const start = performance.now();
  const root = new THREE.Group();
  root.scale.setScalar(heightScale);
  const avatar = cloneSkinned(sourceScene);
  root.add(avatar);

  // Configure skinned meshes: smooth frustum culling envelope and opt-out of hotspot occlusion.
  avatar.traverse((obj) => {
    if (obj instanceof THREE.SkinnedMesh) {
      obj.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.5);
      obj.frustumCulled = true;
      obj.userData.studioOcclusion = false;
    } else if (obj instanceof THREE.Mesh) {
      obj.userData.studioOcclusion = false;
    }
  });

  // Snapshot exact bind transforms in character root space (root at identity before posing).
  root.updateMatrixWorld(true);
  const bindings = new Map<string, BoneBinding>();
  const worldQuat = new THREE.Quaternion();


  avatar.traverse((obj) => {
    if (obj instanceof THREE.Bone) {
      obj.getWorldQuaternion(worldQuat);

      bindings.set(obj.name, {
        bone: obj,
        bindLocalPos: obj.position.clone(),
        bindLocalQuat: obj.quaternion.clone(),
        bindWorldQuat: worldQuat.clone(),
        bindWorldQuatInv: worldQuat.clone().invert(),
        // The exported pelvis carries the centimetre-to-metre scale for its children.
        parentInverse: new THREE.Matrix3().setFromMatrix4(obj.parent?.matrixWorld ?? new THREE.Matrix4()).invert().multiplyScalar(heightScale),
      });
    }
  });

  const get = (name: string) => bindings.get(name);
  const bRoot = get("Bip01") ?? get("Bip01_Pelvis");
  const bPelvis = get("Bip01_Pelvis");
  const bSpine = get("Bip01_Spine");
  const bSpine1 = get("Bip01_Spine1");
  const bSpine2 = get("Bip01_Spine2");
  const bNeck = get("Bip01_Neck");
  const bHead = get("Bip01_Head");

  const limbs: Record<Side, {
    upperArm?: BoneBinding; forearm?: BoneBinding; hand?: BoneBinding;
    thigh?: BoneBinding; calf?: BoneBinding; foot?: BoneBinding;
  }> = {
    l: {
      upperArm: get("Bip01_L_UpperArm"),
      forearm: get("Bip01_L_Forearm"),
      hand: get("Bip01_L_Hand"),
      thigh: get("Bip01_L_Thigh"),
      calf: get("Bip01_L_Calf"),
      foot: get("Bip01_L_Foot"),
    },
    r: {
      upperArm: get("Bip01_R_UpperArm"),
      forearm: get("Bip01_R_Forearm"),
      hand: get("Bip01_R_Hand"),
      thigh: get("Bip01_R_Thigh"),
      calf: get("Bip01_R_Calf"),
      foot: get("Bip01_R_Foot"),
    },
  };

  // Bind once. Flex the proximal joints independently from the existing wrist beat.
  const fingers = (side: string) => [1, 2, 3, 4].map((digit) => [0,1,2].map(joint => get(`Bip01_${side}_Finger${digit}${joint || ""}`)));
  const digits = { l: fingers("L"), r: fingers("R") };

  // Facial rig bindings (eyelids, gaze eyes, eyebrows, smile corners)
  const face = {
    lEye: get("Bip01_LEye"),
    rEye: get("Bip01_REye"),
    lLidBottom: get("Bip01_LEyeBlinkBottom"),
    rLidBottom: get("Bip01_REyeBlinkBottom"),
    lLidTop: get("Bip01_LEyeBlinkTop"),
    rLidTop: get("Bip01_REyeBlinkTop"),
    lMouth: get("Bip01_LMouthCorner"),
    rMouth: get("Bip01_RMouthCorner"),
    lBrowIn: get("Bip01_LInnerEyebrow"),
    rBrowIn: get("Bip01_RInnerEyebrow"),
    lBrowOut: get("Bip01_LOuterEyebrow"),
    rBrowOut: get("Bip01_ROuterEyebrow"),
  };

  const shadowGeo = createShadowGeometry();
  const shadowMat = createShadowMaterial();
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.scale.setScalar(shadowRadius * heightScale);
  shadow.renderOrder = 1;
  shadow.userData.studioOcclusion = false;

  const apply = (p: Pose) => {
    root.position.set(p.rootX, p.rootLift, p.rootZ);
    root.rotation.y = p.rootYaw;
    shadow.position.set(p.rootX, p.rootLift + 0.006, p.rootZ);

    // Root vertical translation (seated crouch, walking bob, breathing bounce)
    applyCharSpaceOffset(bRoot, 0, p.rootY, 0);

    const [hx, hy, hz] = jointEuler.hips(p);
    applyCharSpaceRotation(bPelvis, hx, hy, hz, "YXZ");

    // Distribute spine bend organically across the 3 thoracic/lumbar spine segments
    const [sx, sy, sz] = jointEuler.spine(p);
    applyCharSpaceRotation(bSpine, sx * 0.38, sy * 0.35, sz * 0.38, "YXZ");
    applyCharSpaceRotation(bSpine1, sx * 0.34, sy * 0.35, sz * 0.34, "YXZ");
    applyCharSpaceRotation(bSpine2, sx * 0.28, sy * 0.30, sz * 0.28, "YXZ");

    const [nx, ny, nz] = jointEuler.neck(p);
    applyCharSpaceRotation(bNeck, nx, ny, nz, "YXZ");

    const [hdx, hdy, hdz] = jointEuler.head(p);
    applyCharSpaceRotation(bHead, hdx, hdy, hdz, "YXZ");

    for (const side of ["l", "r"] as const) {
      const m = side === "l" ? 1 : -1;
      const limb = limbs[side];
      const [shX, shY, shZ] = jointEuler.shoulder(p, side);
      // Subtract A-pose abduction so rest pose brings arms cleanly down by the sides
      applyCharSpaceRotation(limb.upperArm, shX, shY, shZ - m * A_POSE_ARM_OFFSET, "XYZ");
      applyCharSpaceRotation(limb.forearm, -p[`${side}Elbow`], 0, 0, "XYZ");
      applyCharSpaceRotation(limb.hand, -p[`${side}WristPitch`], 0, m * p[`${side}WristYaw`], "XYZ");

      // Roll the palm over the keys around the hand’s longitudinal axis.
      const typing = clamp((-p[`${side}WristPitch`] - .08) / .13, 0, 1);
      limb.hand?.bone.rotateX(m * 1.68 * typing);

      const stroke = clamp((-p[`${side}WristPitch`] - .21) / .14, 0, 1);
      for (let i = 0; i < 4; i++) {
        const reach = clamp(.5 + m * p[`${side}WristYaw`] * 9, 0, 1);
        const strike = Math.max(0, 1 - Math.abs(i - 3 * reach));
        const bend = .045 + .015 * i + stroke * (.04 + strike * .21);
        const [base, middle, tip] = digits[side][i];
        applyCharSpaceRotation(base, 0, 0, -m * bend);
        applyCharSpaceRotation(middle, 0, 0, -m * bend * .76);
        applyCharSpaceRotation(tip, 0, 0, -m * bend * .36);
      }

      const [hipX, hipY, hipZ] = jointEuler.hip(p, side);
      applyCharSpaceRotation(limb.thigh, hipX, hipY, hipZ, "XYZ");
      applyCharSpaceRotation(limb.calf, p[`${side}Knee`], 0, 0, "XYZ");
      applyCharSpaceRotation(limb.foot, p[`${side}Ankle`], 0, 0, "XYZ");
    }

    // Natural facial animation: eyelid blink, eye gaze tracking, subtle greeting smile & brows
    const blink = clamp(p.blink, 0, 1);
    applyCharSpaceOffset(face.lLidTop, 0, -0.009 * blink, 0);
    applyCharSpaceOffset(face.rLidTop, 0, -0.009 * blink, 0);

    applyCharSpaceOffset(face.lLidBottom, 0, .002 * blink, 0);
    applyCharSpaceOffset(face.rLidBottom, 0, .002 * blink, 0);

    const gazeY = clamp(p.gazeYaw, -1, 1) * 0.22;
    const gazeP = clamp(p.gazePitch, -1, 1) * 0.16;
    applyCharSpaceRotation(face.lEye, gazeP, gazeY, 0, "YXZ");
    applyCharSpaceRotation(face.rEye, gazeP, gazeY, 0, "YXZ");

    const smile = clamp(p.smile, 0, 1);
    applyCharSpaceOffset(face.lMouth, 0.003 * smile, 0.0045 * smile, -0.002 * smile);
    applyCharSpaceOffset(face.rMouth, -0.003 * smile, 0.0045 * smile, -0.002 * smile);

    const brow = clamp(p.brow, -1, 1) * 0.004;
    applyCharSpaceOffset(face.lBrowIn, 0, brow, 0);
    applyCharSpaceOffset(face.rBrowIn, 0, brow, 0);
    applyCharSpaceOffset(face.lBrowOut, 0, brow * 0.7, 0);
    applyCharSpaceOffset(face.rBrowOut, 0, brow * 0.7, 0);
  };

  const dispose = () => {
    avatar.traverse((obj) => {
      if (obj instanceof THREE.SkinnedMesh && obj.skeleton) {
        obj.skeleton.dispose();
      }
    });
    shadowGeo.dispose();
    shadowMat.dispose();
  };

  performance.measure("studio:rig",{start});
  return { root, shadow, apply, dispose };
}
