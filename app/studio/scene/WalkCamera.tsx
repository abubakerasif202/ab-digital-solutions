import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Euler, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from "three";
import { moveVisitor, planWalkRoute, walkAnchor, walkCameraClearance, walkStride, type WalkPoint } from "../world/sim/walk";
import { CAST, approach, blendPose, createHumanoid, createHumanoidKit, createPose, poseStanding, poseWalk, wrapAngle, type HumanoidRig } from "../world/characters/humanoid";
import { floorHeight } from "../world/sim/staff-behavior";
import { worldState } from "../world/worldState";
import { departments, isDepartment } from "../departments";
import type { Area } from "../studio-state";
import { layout } from "../world/world-layout";

const movementKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
const eyeHeight = 1.68;
const followDistance = 3.55;
const visitorAppearance = { ...CAST.developer, top: "#6d263e", sleeve: "#6d263e", forearm: "#532439" };
type ActiveRoute = { points: WalkPoint[]; index: number; speed: number };

function surfaceHeight({ x, z }: WalkPoint, floor: number) {
  if (floor > 0) return floor;
  return z >= layout.footpath.z0 ? layout.footpath.y : floorHeight(x, z);
}

function setWalkLens(camera: PerspectiveCamera, fov: number) {
  if (Math.abs(fov - camera.fov) < .005) return;
  camera.fov = fov;
  camera.updateProjectionMatrix();
}

function setAvatarVisible(rig: HumanoidRig, visible: boolean) {
  rig.root.visible = visible;
  rig.shadow.visible = visible;
}

export function WalkCamera({ area, outside, onPosition, walkTarget, thirdPerson = false, reduced = false }: {
  area: Area;
  outside: boolean;
  onPosition: (x: number, z: number) => void;
  walkTarget?: WalkPoint;
  thirdPerson?: boolean;
  reduced?: boolean;
}) {
  const published = useRef(0);
  const floor = !outside && isDepartment(area) ? departments[area].floor : 0;
  const { camera, gl, invalidate } = useThree();
  const controller = useRef({
    keys: new Set<string>(), velocity: new Vector2(), route: null as ActiveRoute | null,
    angles: new Euler(0, 0, 0, "YXZ"), ray: new Raycaster(), cursor: new Vector2(),
    plane: new Plane(new Vector3(0, 1, 0), 0), hit: new Vector3(),
    position: { x: 0, z: 0 }, surface: 0, firstPersonFov: 50, boom: 0, offset: new Vector3(),
    avatarYaw: Math.PI, phase: 0, gait: 0,
  });
  const avatar = useMemo(() => {
    if (!thirdPerson) return null;
    const kit = createHumanoidKit();
    const rig = createHumanoid(kit, visitorAppearance);
    setAvatarVisible(rig, false);
    return { kit, rig, stand: createPose(), walk: createPose(), pose: createPose() };
  }, [thirdPerson]);
  useEffect(() => () => avatar?.kit.dispose(), [avatar]);

  const walkTo = useCallback((point: WalkPoint) => {
    const motion = controller.current;
    const points = planWalkRoute(motion.position, point, floor);
    if (!points) return;
    motion.route = { points, index: 0, speed: motion.route?.speed ?? motion.velocity.length() };
    motion.keys.clear();
    motion.velocity.set(0, 0);
    invalidate();
  }, [floor, invalidate]);

  useEffect(() => {
    const motion = controller.current;
    const canvas = gl.domElement;
    const hidden = canvas.getAttribute("aria-hidden");
    const anchor = walkAnchor(area, outside);
    motion.position = anchor;
    motion.surface = surfaceHeight(anchor, floor);
    motion.boom = 0;
    motion.avatarYaw = Math.PI;
    motion.phase = 0;
    motion.gait = 0;
    camera.position.set(anchor.x, motion.surface + eyeHeight, anchor.z);
    if (camera instanceof PerspectiveCamera) {
      motion.firstPersonFov = camera.fov;
      camera.clearViewOffset();
    }
    motion.plane.constant = -floor;
    motion.angles.set(-.15, 0, 0, "YXZ");
    camera.quaternion.setFromEuler(motion.angles);
    motion.velocity.set(0, 0);
    motion.route = null;
    canvas.removeAttribute("aria-hidden");
    canvas.setAttribute("tabindex", "0");
    canvas.setAttribute("aria-label", "Free exploration. Move with WASD or arrow keys. Drag to look, tap the floor to walk, or press Escape to exit.");
    canvas.focus({ preventScroll: true });
    onPosition(anchor.x, anchor.z);
    let drag: { id: number; x: number; y: number; distance: number } | null = null;
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || drag) return;
      canvas.focus({ preventScroll: true });
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      drag.x = event.clientX; drag.y = event.clientY;
      drag.distance += Math.abs(dx) + Math.abs(dy);
      if (drag.distance < 5) return;
      motion.angles.y -= dx * .004;
      motion.angles.x = Math.max(-1.25, Math.min(1.25, motion.angles.x - dy * .004));
      camera.quaternion.setFromEuler(motion.angles);
      invalidate();
    };
    const up = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const tap = drag.distance < 5 && event.type === "pointerup";
      drag = null;
      if (!tap) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      motion.cursor.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
      camera.updateMatrixWorld();
      motion.ray.setFromCamera(motion.cursor, camera);
      const hit = motion.ray.ray.intersectPlane(motion.plane, motion.hit);
      if (hit) walkTo({ x: hit.x, z: hit.z });
    };
    const keydown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (event.ctrlKey || event.altKey || event.metaKey || !movementKeys.has(key)) return;
      event.preventDefault();
      motion.route = null;
      motion.keys.add(key);
      invalidate();
    };
    const keyup = (event: KeyboardEvent) => { motion.keys.delete(event.key.toLowerCase()); };
    const reset = () => { motion.keys.clear(); motion.route = null; motion.velocity.set(0, 0); drag = null; };
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, lostpointercapture: up, keydown, keyup, blur: reset } as const;
    for (const [name, handler] of Object.entries(events)) canvas.addEventListener(name, handler as EventListener);
    document.addEventListener("visibilitychange", reset);
    invalidate();
    return () => {
      reset();
      for (const [name, handler] of Object.entries(events)) canvas.removeEventListener(name, handler as EventListener);
      document.removeEventListener("visibilitychange", reset);
      canvas.setAttribute("tabindex", "-1");
      canvas.removeAttribute("aria-label");
      if (hidden !== null) canvas.setAttribute("aria-hidden", hidden);
      if (camera instanceof PerspectiveCamera) setWalkLens(camera, motion.firstPersonFov);
    };
  }, [area, outside, floor, camera, gl, invalidate, onPosition, walkTo]);

  useEffect(() => {
    if (walkTarget) walkTo(walkTarget);
  }, [walkTarget, walkTo]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.setAttribute("data-walk-camera", thirdPerson ? "third-person" : "first-person");
    invalidate();
    return () => canvas.removeAttribute("data-walk-camera");
  }, [gl, invalidate, thirdPerson]);

  useFrame(({ clock }, delta) => {
    const motion = controller.current;
    const dt = Math.min(.045, delta);
    const { x, z } = motion.position;
    const walkSpeed = thirdPerson ? 1.8 : 3.1;
    const mix = 1 - Math.exp(-12 * dt);
    let next = { x, z };
    const route = motion.route;
    if (route) {
      const waypoint = route.points[route.index];
      const dx = waypoint.x - x;
      const dz = waypoint.z - z;
      const distance = Math.hypot(dx, dz);
      const final = route.index === route.points.length - 1;
      // Ease into turns without rounding the validated path through furniture.
      const cornerSpeed = final ? .12 : walkSpeed * .48;
      const targetSpeed = Math.min(walkSpeed, cornerSpeed + distance * 4);
      route.speed += (targetSpeed - route.speed) * mix;
      const step = route.speed * dt;
      // Follow the validated segment exactly to avoid cutting fixture corners while turning.
      if (step >= distance) {
        next = waypoint;
        route.index++;
        if (final) motion.route = null;
      } else {
        const fraction = step / distance;
        next = { x: x + fraction * dx, z: z + fraction * dz };
      }
    } else {
      const pressed = (a: string, b: string) => Number(motion.keys.has(a) || motion.keys.has(b));
      const forward = pressed("w", "arrowup") - pressed("s", "arrowdown");
      const strafe = pressed("d", "arrowright") - pressed("a", "arrowleft");
      const yaw = motion.angles.y;
      const dx = strafe * Math.cos(yaw) - forward * Math.sin(yaw);
      const dz = -strafe * Math.sin(yaw) - forward * Math.cos(yaw);
      const scale = walkSpeed / Math.max(1, Math.hypot(dx, dz));
      const stride = walkStride(motion.velocity.x, motion.velocity.y, dx * scale, dz * scale, dt);
      motion.velocity.set(stride.vx, stride.vz);
      if (motion.velocity.lengthSq() <= .0004 && !forward && !strafe) motion.velocity.set(0, 0);
      if (stride.x || stride.z) next = moveVisitor(motion.position, stride, floor);
    }
    const traveled = Math.hypot(next.x - x, next.z - z);
    if (traveled > 0) {
      motion.position = next;
      const now = performance.now();
      if (now - published.current > 80 || (!motion.route && motion.velocity.lengthSq() < .001)) {
        published.current = now;
        onPosition(next.x, next.z);
      }
    }
    const height = surfaceHeight(next, floor);
    motion.surface = reduced ? height : approach(motion.surface, height, 12, dt);
    motion.offset.set(0, 0, 1).applyEuler(motion.angles);
    // Keep the entire follow segment on the current floor and outside fixtures.
    const verticalLimit = motion.offset.y < 0 ? (eyeHeight - .55) / -motion.offset.y : followDistance;
    const arm = Math.min(followDistance, verticalLimit);
    const reach = motion.boom > .001 || thirdPerson
      ? arm * walkCameraClearance(next, { x: next.x + motion.offset.x * arm, z: next.z + motion.offset.z * arm }, floor)
      : 0;
    const target = thirdPerson ? reach : 0;
    motion.boom = reduced ? target : Math.min(reach, approach(motion.boom, target, 7, dt));
    const settling = Math.abs(target - motion.boom) > .006;
    if (!settling) motion.boom = target;
    const cameraLift = eyeHeight - .33 * (motion.boom / followDistance);
    camera.position.set(
      next.x + motion.offset.x * motion.boom,
      motion.surface + cameraLift + motion.offset.y * motion.boom,
      next.z + motion.offset.z * motion.boom,
    );
    if (camera instanceof PerspectiveCamera) {
      const fov = motion.firstPersonFov + (60 - motion.firstPersonFov) * (motion.boom / followDistance);
      setWalkLens(camera, fov);
    }
    if (avatar) {
      if (traveled > .0001) {
        const heading = Math.atan2(next.x - x, next.z - z);
        motion.avatarYaw += wrapAngle(heading - motion.avatarYaw) * (reduced ? 1 : mix);
        motion.phase += (traveled / 1.5) * Math.PI * 2;
      }
      const gait = dt > 0 ? Math.min(1, traveled / (1.6 * dt)) : 0;
      motion.gait = approach(motion.gait, gait, 9, dt);
      poseStanding(avatar.stand, reduced ? 0 : clock.elapsedTime);
      poseWalk(avatar.walk, motion.phase, motion.gait, visitorAppearance.height);
      const pose = blendPose(avatar.pose, avatar.stand, avatar.walk, motion.gait);
      pose.rootX = next.x;
      pose.rootZ = next.z;
      pose.rootLift = height;
      pose.rootYaw = motion.avatarYaw;
      setAvatarVisible(avatar.rig, motion.boom > .72);
      avatar.rig.apply(pose);
    }
    if (motion.keys.size || motion.route || motion.velocity.lengthSq() > .0004 || settling ||
      Math.abs(height - motion.surface) > .006 || (avatar && motion.gait > .01)) invalidate();
    worldState.visitor.x = next.x;
    worldState.visitor.y = height + eyeHeight;
    worldState.visitor.z = next.z;
    worldState.visitor.inReception = floor === 0 && next.x > -8.5 && next.x < -1.2 && next.z > .9 && next.z < 9;
  });
  return avatar ? <group>
    <primitive object={avatar.rig.root} />
    <primitive object={avatar.rig.shadow} />
  </group> : null;
}
