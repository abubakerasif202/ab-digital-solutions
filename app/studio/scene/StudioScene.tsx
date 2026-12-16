"use client";

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { createStudioEnvironment } from "./environment";
import { MaterialLibrary } from "./Materials";
import { cameraFov, cameraProgress, cameraFieldOfView, facadeWaypoint, panelFrameOffset } from "./camera-motion";
import { Architecture } from "./Architecture";
import { environmentUrl, monogramUrl, screenTextureUrl, studioModelUrls, studioTextureUrls } from "../studio-assets";
import { Consultation, Gallery, HotspotFloorContext, HotspotPortalContext, HotspotsHiddenContext, Reception, Services } from "./Spaces";
import { galleryDisplaySlots } from "./gallery-layout";
import { useStudioModel, useStudioTexture } from "./load-model";
import { acquireStudioRenderer } from "./renderer-release";
import { DeckLights, HeadquartersDecks } from "./HeadquartersDecks";
import { isDepartment, departments } from "../departments";
import { planWalkRoute, type WalkPoint } from "../world/sim/walk";
import { WalkCamera } from "./WalkCamera";
import { Facade, Ground } from "./Facade";
import { useSceneClock } from "../world/SceneClock";
import { layout } from "../world/world-layout";
import { SceneClock } from "../world/SceneClock";
import { isStudioRevealPhase, nextWarmupPhase, warmupPhases, prepareWarmupStage, yieldToBrowser, type StudioPhase } from "./warmup";
import { compileStageShaders } from "./shader-warmup";
import { primeStageDraws } from "./draw-warmup";
import { Landmarks, skyFog } from "../world/Landmarks";
import { mobileWildlifeShots, wildlifeShots } from "../world/sim/wildlife";
import { Receptionist } from "../world/characters/Receptionist";
import { StudioStaff } from "../world/characters/StudioStaff";
import { worldState } from "../world/worldState";
import { ARRIVAL_SECONDS, GREET_AT, SUMMON_KANGAROO_AT, arrivalEnd, arrivalPose, arrivalStage } from "../world/sim/arrival";
import { canvasPixelRatio, pickTier, readRuntimeCapabilities, stepDownTier, type Tier } from "../world/sim/quality";
import type { Area, StudioState } from "../studio-state";
import type { StudioProject } from "../studio-data";

const loadWildlife = () => import("../world/wildlife/Wildlife").then((module) => ({ default: module.Wildlife }));
const loadExterior = () => import("../world/Exterior").then((module) => ({ default: module.Exterior }));
const loadTraffic = () => import("../world/Traffic").then((module) => ({ default: module.Traffic }));
const loadPedestrians = () => import("../world/Pedestrians").then((module) => ({ default: module.Pedestrians }));
const Wildlife = lazy(loadWildlife);
const Exterior = lazy(loadExterior);
const Traffic = lazy(loadTraffic);
const Pedestrians = lazy(loadPedestrians);

// This module is imported only after Enter; preload the essential model & PBR textures in parallel.
useStudioModel.preload(monogramUrl);
for (const url of Object.values(studioTextureUrls)) useTexture.preload(url);
for (const url of Object.values(studioModelUrls)) useStudioModel.preload(url);

const shots: Record<Exclude<Area, keyof typeof departments>, { position: [number,number,number]; target: [number,number,number] }> = {
  reception: { position: arrivalEnd(false).p, target: arrivalEnd(false).l },
  gallery: { position: [-4.9,2.55,1.25], target: [-4.9,2.3,-4.8] },
  // Offset the eye to keep the brass partition mullions clear of the four exhibits.
  services: { position: [4.85,2.3,1.9], target: [5.5,1.35,-4.4] },
  // Pulled back and raised so the table, chairs and the harbour view read together.
  consultation: { position: [1.6,2.5,8.4], target: [5.6,1.1,4.3] },
};

const mobileShots: typeof shots = {
  reception: { position: arrivalEnd(true).p, target: arrivalEnd(true).l },
  gallery: { position: [-4.9,2.25,.6], target: [-4.9,2.3,-4.8] },
  services: { position: [5.5,2.6,2.35], target: [5.5,1.5,-4.25] },
  consultation: { position: [2.5,1.8,7.5], target: [5.6,1.5,4.3] },
};

const entranceShot = { position: [-.5, 3.95, 22.7] as [number,number,number], target: [-.5, 5.15, 9] as [number,number,number] };
const mobileEntranceShot = { position: [-.5, 2.6, 19.5] as [number,number,number], target: [-.5, 4.2, 9] as [number,number,number] };
const mapShot = { position: [8, 18, 23] as [number,number,number], target: [0, 1.1, 0] as [number,number,number] };
const portraitMapShot = { position: [3, 34, 18] as [number,number,number], target: [0, 1.1, 0] as [number,number,number] };

// Three's scene is an imperative GPU resource, not React state.
function attachEnvironment(scene: THREE.Scene, texture: THREE.Texture) {
  texture.needsUpdate = true;
  const previous = scene.environment;
  scene.environment = texture;
  scene.environmentIntensity = .74;
  return () => { scene.environment = previous; };
}

function BaseStudioLights() {
  return <>
    <ambientLight intensity={.32} color="#93a8bb" />
    <hemisphereLight args={["#ffefd9", "#294044", 0.45]} />
    <directionalLight position={[3,12,8]} intensity={1.5} color="#ffe4bf" />
    <directionalLight position={[-8,8,-12]} intensity={1.05} color="#81b1cb" />
    <pointLight position={[-5,4,3]} intensity={24} distance={10} color="#ffd08a" />
    <pointLight position={[-4.4,3.6,-2]} intensity={16} distance={6} color="#ffe2b1" />
    <pointLight position={[5,4,-4]} intensity={20} distance={10} color="#ffc67b" />
    <pointLight position={[5.4,3.4,-6.8]} intensity={12} distance={9.5} color="#c8173a" />
    <pointLight position={[5.6,3.5,4.3]} intensity={20} distance={9} color="#ffdca5" />
  </>;
}

function Lighting({ onReady }: { onReady: () => void }) {
  const { gl, scene, invalidate } = useThree();
  const buffer = useLoader(THREE.FileLoader, environmentUrl, (loader) => loader.setResponseType("arraybuffer"));
  const texture = useMemo(() => {
    if (!(buffer instanceof ArrayBuffer)) throw new Error("Invalid Studio environment response");
    return createStudioEnvironment(buffer);
  }, [buffer]);
  useEffect(() => {
    const detach = attachEnvironment(scene, texture);
    onReady();
    invalidate();
    return () => { detach(); texture.dispose(); };
  }, [gl, scene, texture, invalidate, onReady]);
  return null;
}

function setLens(camera: THREE.Camera, fov: number) {
  if (camera instanceof THREE.PerspectiveCamera) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

function applyCameraLens(camera: THREE.PerspectiveCamera, fov: number, width: number, height: number, x: number, y: number) {
  const lensChanged = camera.fov !== fov;
  camera.fov = fov;
  const view = camera.view;
  if ((x || y) && (!view?.enabled || view.offsetX !== x * width || view.offsetY !== y * height || view.fullWidth !== width || view.fullHeight !== height)) {
    camera.setViewOffset(width, height, x * width, y * height, width, height);
  } else if (!x && !y && view?.enabled) camera.clearViewOffset();
  else if (lensChanged) camera.updateProjectionMatrix();
}

function deckTrack(from: THREE.Vector3, to: THREE.Vector3, level: number) {
  if (level < 1) return null;
  const waypoints = planWalkRoute(from, to, level === 1 ? 6 : 11.5);
  if (!waypoints || waypoints.length < 2) return null;
  const track = new THREE.CurvePath<THREE.Vector3>();
  let previous = from.clone();
  for (const point of waypoints) {
    const next = new THREE.Vector3(point.x, from.y, point.z);
    track.add(new THREE.LineCurve3(previous, next));
    previous = next;
  }
  return track;
}

function moveCameraAlong(position: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3, progress: number, track: THREE.CurvePath<THREE.Vector3> | null) {
  const eased = cameraProgress(progress);
  const point = track?.getPoint(eased);
  if (!point) {
    position.lerpVectors(from, to, eased);
    return;
  }
  position.set(point.x, THREE.MathUtils.lerp(from.y, to.y, eased), point.z);
}

function CameraRig({ state, mapOpen, reduced, visible, onManual, onArrive, onGreet }: { state: StudioState; mapOpen: boolean; reduced: boolean; visible: boolean; onManual: () => void; onArrive: () => void; onGreet: () => void }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { invalidate, camera, size, gl } = useThree();
  const mobile = size.width < 700 || matchMedia("(max-width: 999px) and (max-height: 500px) and (orientation: landscape)").matches;
  const portrait = matchMedia("(orientation: portrait)").matches;
  const baseFov = cameraFieldOfView(mobile, portrait);
  const moving = useRef(true);
  const targetPosition = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const startPosition = useRef(new THREE.Vector3());
  const doorway = useRef<THREE.Vector3 | null>(null);
  const lifts = useRef<[THREE.Vector3, THREE.Vector3] | null>(null);
  const fromTrack = useRef<THREE.CurvePath<THREE.Vector3> | null>(null);
  const toTrack = useRef<THREE.CurvePath<THREE.Vector3> | null>(null);
  const startLook = useRef(new THREE.Vector3());
  const started = useRef(0);
  const arrivalClock = useRef({ seconds: 0, last: 0 });
  const arrivalFlags = useRef({ summoned: false, greeted: false, done: false });
  const startFov = useRef(baseFov);
  const targetFov = useRef(baseFov);
  const startLens = useRef(new THREE.Vector2());
  const targetLens = useRef(new THREE.Vector2());
  const arriving = state.mode === "arrival";
  // Orbit limits suit hands-on exploration only: cinematic moves must not be clamped toward their far targets.
  const limit = (free: boolean) => {
    const c = controls.current;
    if (!c) return;
    c.minDistance = free ? 0 : state.animal ? 1.2 : mobile ? 2.5 : 5;
    c.maxDistance = free ? 1e4 : 48;
    c.minPolarAngle = free ? 0 : .3;
    c.maxPolarAngle = free ? Math.PI : mobile ? 1.8 : Math.PI / 2.08;
  };
  useEffect(() => {
    if (state.mode !== "arrival") return;
    arrivalClock.current = { seconds: 0, last: 0 };
    arrivalFlags.current = { summoned: false, greeted: false, done: false };
    invalidate();
  }, [state.mode, state.shot, invalidate]);

  useEffect(() => {
    if (state.mode === "arrival") return;
    // The first inside view is Reception. Reserve the wide cutaway for the room map.
    const mapping = mapOpen && state.overview && !state.panel && !state.tour && !state.outside;
    const narrowMap = size.width < size.height;
    const area = state.area;
    let shot: (typeof shots)["reception"];
    if (isDepartment(area)) {
      const { x, z, floor } = departments[area];
      shot = area === "rooftop"
        // Stand near the terrace seating so the harbour, not bare deck, fills the frame.
        ? { position: [1.6, floor + 2.2, 2.2], target: [0, floor + 1, -10] }
        : { position: [x, floor + (mobile ? 2 : 2.32), z + 3.65], target: [x, floor + 1.6, z - 1.55] };
    } else shot = (mobile ? mobileShots : shots)[area];
    if (mapping) shot = narrowMap ? portraitMapShot : mapShot;
    if (state.mode === "loading" && !state.resume) { const first = arrivalPose(0, mobile && portrait, baseFov); shot = { position: first.position, target: first.target }; }
    else if (state.outside) shot = mobile ? mobileEntranceShot : entranceShot;
    if (state.animal && state.mode !== "loading" && state.mode !== "intro") shot = (mobile ? mobileWildlifeShots : wildlifeShots)[state.animal];
    if (camera instanceof THREE.PerspectiveCamera) {
      startFov.current = camera.fov;
      targetFov.current = mapping ? (narrowMap ? 82 : 48)
        : cameraFieldOfView(mobile, portrait, state.outside || (state.mode === "explore" && ((state.area === "services" && state.panel) || isDepartment(state.area)) && !state.animal));
      const view = camera.view;
      startLens.current.set(view?.enabled ? view.offsetX / view.fullWidth : 0, view?.enabled ? view.offsetY / view.fullHeight : 0);
      // Frame the room beside the desktop panel. On mobile the details sit below the scene, so no offset is needed.
      targetLens.current.set(panelFrameOffset(size.width, state.panel, matchMedia("(max-width: 899px), (max-height: 500px) and (orientation: landscape)").matches), 0);
    }
    targetPosition.current.set(...shot.position);
    targetLook.current.set(...shot.target);
    startPosition.current.copy(camera.position);
    const waypoint = facadeWaypoint(camera.position.toArray(), shot.position);
    const level = (y: number) => y < 5 ? 0 : y < 10 ? 1 : y < 17 ? 2 : -1;
    const fromLevel = level(camera.position.y), toLevel = level(shot.position[1]);
    lifts.current = fromLevel >= 0 && toLevel >= 0 && fromLevel !== toLevel
      ? [new THREE.Vector3(layout.lift.x, camera.position.y, layout.lift.z), new THREE.Vector3(layout.lift.x, shot.position[1], layout.lift.z)]
      : null;
    const lift = lifts.current;
    fromTrack.current = lift ? deckTrack(startPosition.current, lift[0], fromLevel) :
      fromLevel === toLevel ? deckTrack(startPosition.current, targetPosition.current, toLevel) : null;
    toTrack.current = lift ? deckTrack(lift[1], targetPosition.current, toLevel) : null;
    doorway.current = waypoint ? new THREE.Vector3(...waypoint) : null;
    startLook.current.copy(controls.current?.target ?? new THREE.Vector3());
    started.current = performance.now();
    moving.current = true;
    invalidate();
  }, [state.area, state.animal, state.shot, state.mode, state.panel, state.tour, state.outside, state.overview, state.resume, mapOpen, size.width, size.height, mobile, portrait, baseFov, camera, invalidate]);
  useEffect(() => {
    arrivalClock.current.last = 0;
    invalidate();
  }, [state.arrivalPaused, visible, invalidate]);
  useFrame(() => {
    const visitor = worldState.visitor;
    visitor.x = camera.position.x; visitor.y = camera.position.y; visitor.z = camera.position.z;
    visitor.inReception = camera.position.x > -8.5 && camera.position.x < -1.2 && camera.position.z > .9 && camera.position.z < 9;
    if (!visible || !controls.current) return;
    // Development-only hook so QA can frame any character or prop exactly; stripped from production builds.
    if (process.env.NODE_ENV !== "production") {
      const shot = (window as unknown as { __abStudioShot?: { position: [number, number, number]; target: [number, number, number]; fov?: number } }).__abStudioShot;
      if (shot) {
        limit(true);
        camera.position.set(...shot.position);
        controls.current.target.set(...shot.target);
        if (shot.fov) setLens(camera, shot.fov);
        controls.current.update();
        invalidate();
        return;
      }
    }
    if (arriving || state.mode === "loading") limit(true);
    if (!arriving && gl.domElement.hasAttribute("data-arrival-stage")) gl.domElement.removeAttribute("data-arrival-stage");
    if (arriving) {
      const clock = arrivalClock.current;
      const now = performance.now();
      if (!state.arrivalPaused && clock.last) clock.seconds += (now - clock.last) / 1000;
      clock.last = state.arrivalPaused ? 0 : now;
      let seconds = clock.seconds;
      // Development-only hook so QA can freeze the film at an exact second; stripped from production builds.
      if (process.env.NODE_ENV !== "production") {
        const frozen = (window as unknown as { __abArrivalSeconds?: number }).__abArrivalSeconds;
        if (typeof frozen === "number") seconds = frozen;
      }
      const stage = arrivalStage(seconds);
      if (gl.domElement.dataset.arrivalStage !== stage) gl.domElement.setAttribute("data-arrival-stage", stage);
      const flags = arrivalFlags.current;
      if (!flags.summoned && seconds >= SUMMON_KANGAROO_AT) { flags.summoned = true; worldState.kangaroo.summon = true; }
      if (!flags.greeted && seconds >= GREET_AT) { flags.greeted = true; onGreet(); }
      const pose = arrivalPose(seconds, mobile && portrait, baseFov);
      camera.position.set(...pose.position);
      controls.current.target.set(...pose.target);
      if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - pose.fov) > .01) setLens(camera, pose.fov);
      controls.current.update();
      if (seconds >= ARRIVAL_SECONDS && !flags.done) { flags.done = true; onArrive(); }
      if (!state.arrivalPaused) invalidate();
      return;
    }
    if (state.manual || !moving.current) return;
    limit(true);
    // Wall-clock progress keeps a cinematic move bounded on slower GPUs too.
    const progress = reduced ? 1 : Math.min(1, (performance.now() - started.current) / (lifts.current ? 2900 : doorway.current ? 2150 : 1700));
    const eased = cameraProgress(progress);
    const door = doorway.current;
    const lift = lifts.current;
    if (lift) {
      if (progress < .32) moveCameraAlong(camera.position, startPosition.current, lift[0], progress / .32, fromTrack.current);
      else if (progress < .68) camera.position.lerpVectors(lift[0], lift[1], cameraProgress((progress - .32) / .36));
      else moveCameraAlong(camera.position, lift[1], targetPosition.current, (progress - .68) / .32, toTrack.current);
    } else if (!door) moveCameraAlong(camera.position, startPosition.current, targetPosition.current, progress, fromTrack.current);
    else if (progress < .5) camera.position.lerpVectors(startPosition.current, door, cameraProgress(progress * 2));
    else camera.position.lerpVectors(door, targetPosition.current, cameraProgress(progress * 2 - 1));
    controls.current.target.lerpVectors(startLook.current, targetLook.current, eased);
    if (camera instanceof THREE.PerspectiveCamera) {
      const x = THREE.MathUtils.lerp(startLens.current.x, targetLens.current.x, eased);
      const y = THREE.MathUtils.lerp(startLens.current.y, targetLens.current.y, eased);
      const fov = cameraFov(startFov.current, targetFov.current, progress);
      applyCameraLens(camera, fov, size.width, size.height, x, y);
    }
    controls.current.update();
    moving.current = progress < 1;
    if (moving.current) invalidate(); else limit(false);
  });
  return <OrbitControls ref={controls} domElement={gl.domElement} makeDefault enableDamping={!arriving && state.manual} dampingFactor={0.085} enablePan={false} enableZoom rotateSpeed={.55} zoomSpeed={.7} enabled={visible && !arriving} onStart={onManual} />;
}

function GoldDust({ animate }: { animate: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const { scheduler } = useSceneClock();
  const positions = useMemo(() => Float32Array.from({ length: 192 }, (_, i) => Math.sin(i * 127.1 + 19) * (i % 3 === 1 ? 2 : 10) + (i % 3 === 1 ? 3 : 0)), []);
  useEffect(() => {
    if (!animate) return;
    return scheduler.add("gold-dust", (dt) => {
      if (ref.current) ref.current.rotation.y += Math.min(dt, 0.05) * 0.03;
    });
  }, [animate, scheduler]);
  return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]} /></bufferGeometry><pointsMaterial color="#e5c67e" size={.036} transparent opacity={.52} depthWrite={false} /></points>;
}

// Each committed stage renders before yielding construction of the next system.
// Arrival starts only after every system visible in the film is ready.
type WarmupCallbacks = { environmentReady: boolean; onFailure: () => void };
function StudioWarmup({ phase, onPhase, onReady, environmentReady, onFailure, group }: { phase: StudioPhase; onPhase: (phase: StudioPhase) => void; onReady: () => void; group: RefObject<THREE.Group | null> } & WarmupCallbacks) {
  const { gl, camera, scene, invalidate } = useThree();
  useEffect(() => {
    const root = group.current;
    if (phase === "done" || !environmentReady || !root) return;
    let cancelCompilation = () => {};
    return prepareWarmupStage({
      compile: () => {
        const compilation = compileStageShaders(gl, root, camera, scene);
        cancelCompilation = compilation.cancel;
        return compilation.ready;
      },
      cancelCompile: () => cancelCompilation(),
      reveal: () => { root.visible = true; primeStageDraws(gl, root, scene, camera); invalidate(); },
      onFailure: () => {
        // Once core architecture and interior spaces are already live, degrade ambient stages gracefully
        // rather than tearing down the working 3D studio.
        if (isStudioRevealPhase(phase)) {
          root.visible = true;
          onPhase(nextWarmupPhase(phase));
        } else {
          onFailure();
        }
      },
      advance: () => {
        invalidate();
        const next = nextWarmupPhase(phase);
        onPhase(next);
        if (isStudioRevealPhase(next)) onReady();
      },
      yieldTask: () => {
        const scheduler = (globalThis as typeof globalThis & { scheduler?: { yield: () => Promise<void> } }).scheduler;
        return yieldToBrowser(scheduler);
      },
    });
  }, [phase, environmentReady, group, gl, camera, scene, invalidate, onPhase, onReady, onFailure]);
  return null;
}
// The marker commits only when this stage's lazy modules and textures resolve.
// Earlier stages stay mounted while a later boundary is suspended.
function WarmupStage({ name, phase, onPhase, onReady, children, ...preparation }: { name: StudioPhase; phase: StudioPhase; onPhase: (phase: StudioPhase) => void; onReady: () => void; children: ReactNode } & WarmupCallbacks) {
  const group = useRef<THREE.Group>(null);
  if (warmupPhases.indexOf(phase) < warmupPhases.indexOf(name)) return null;
  return <Suspense fallback={null}>
    {/* Hidden before the first draw; shader compilation traverses hidden materials. */}
    <group ref={group} visible={false}>
      {children}
      {phase === name && <StudioWarmup group={group} phase={phase} onPhase={onPhase} onReady={onReady} {...preparation} />}
    </group>
  </Suspense>;
}

function GalleryTextureWarmup({ image }: { image: string }) {
  // Match DisplayImage's singleton loader key, including retry/cache clearing.
  useStudioTexture(image);
  return null;
}

function GalleryWarmup({ projects, selected }: { projects: StudioProject[]; selected: number }) {
  // ProjectDisplay keeps a local Suspense boundary for later image changes.
  // Gate the initial three cached textures here so that boundary cannot allow
  // the arrival film to begin with empty gallery screens.
  return galleryDisplaySlots(selected, projects.length).map((index) => index === null ? null : <GalleryTextureWarmup key={projects[index].slug} image={screenTextureUrl(projects[index].slug, false)} />);
}

function readCapabilities(): Tier { return pickTier(readRuntimeCapabilities()); }

export default function StudioScene({ state, reduced, walking, thirdPerson, walkTarget, quality, mapOpen, projects, selectedProject, visible, onReady, onFailure, onSelect, onProject, onService, onManual, onArrive, onWalkPosition }: {
  state: StudioState; reduced: boolean; walking: boolean; thirdPerson: boolean; walkTarget?: WalkPoint; quality: Tier | "auto"; mapOpen: boolean; projects: StudioProject[]; selectedProject: number; visible: boolean;
  onReady: () => void; onFailure: () => void; onSelect: (area: Area) => void; onProject: (index: number) => void; onService: (index: number) => void; onManual: () => void; onArrive: () => void; onWalkPosition: (x: number, z: number) => void;
}) {
  const mobile = window.innerWidth < 700 || matchMedia("(max-width: 999px) and (max-height: 500px) and (orientation: landscape)").matches;
  const animate = !reduced;
  const portal = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [autoTier, setAutoTier] = useState<Tier>(readCapabilities);
  const tier = quality === "auto" ? autoTier : quality;
  const [greetedShot, setGreetedShot] = useState(-1);
  const [phase, setPhase] = useState<StudioPhase>("core");
  const [environmentReady, setEnvironmentReady] = useState(false);
  const reportedReady = useRef(false);
  const handleStageReady = useCallback(() => {
    if (reportedReady.current) return;
    reportedReady.current = true;
    onReady();
  }, [onReady]);
  useEffect(() => {
    // The renderer mounts after entry. Fetch these independently while core shaders compile.
    // The staged Suspense boundaries still own when each system constructs and draws.
    void Promise.allSettled([loadExterior(), loadTraffic(), loadPedestrians(), loadWildlife()]);
  }, []);
  const onEnvironmentReady = useCallback(() => setEnvironmentReady(true), []);
  const preparation = { environmentReady, onFailure };
  const [software, setSoftware] = useState(false);
  const [pixelRatio, setPixelRatio] = useState(1);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => setPixelRatio(canvasPixelRatio({
      width: element.clientWidth, height: element.clientHeight, tier, software, deviceDpr: window.devicePixelRatio,
    }));
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tier, software]);
  const crispScreens = state.area === "gallery" && !state.overview && !state.outside && state.mode !== "loading" && state.mode !== "arrival";
  const portrait = matchMedia("(orientation: portrait)").matches;
  const initialPose = arrivalPose(0, mobile && portrait, cameraFieldOfView(mobile, portrait));
  const greeting = state.mode === "intro" || (state.mode === "explore" && state.area === "reception" && !state.outside) || (state.mode === "arrival" && greetedShot === state.shot);
  const downgrade = useCallback(() => { if (quality === "auto") setAutoTier(stepDownTier); }, [quality, setAutoTier]);
  return <div ref={viewport} className="ab-spatial-canvas" data-warmup={phase} data-walking={walking} data-quality={tier} style={{ position: "absolute", inset: 0, zIndex: 0 }}>
    <style>{`.ab-spatial-hotspot{display:flex;align-items:center;gap:8px;white-space:nowrap;min-height:44px;padding:6px 13px 6px 7px;border:1px solid #c4a56f88;background:#101619e8;color:#f1e2c2;font:11px var(--font-sans),sans-serif;cursor:pointer;box-shadow:0 4px 16px #0005}.ab-spatial-hotspot span{display:grid;place-items:center;width:25px;height:25px;border:1px solid #d4b67888;border-radius:50%;color:#e9cc96;font-size:17px}.ab-spatial-hotspot:hover{background:#3a3020;border-color:#efd49c}.ab-spatial-canvas canvas{touch-action:pan-y!important}.ab-spatial-canvas[data-walking=true] canvas{touch-action:none!important}`}</style>
    <div ref={portal} style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 1 }} />
    <Canvas frameloop={visible ? "demand" : "never"} dpr={pixelRatio} camera={{ position: initialPose.position, fov: initialPose.fov, near: .1, far: 560 }} gl={{ antialias: false, powerPreference: mobile ? "low-power" : "high-performance", alpha: false }} fallback={<p>3D unavailable. Explore the studio using the space buttons below.</p>} onCreated={({ gl, scene }) => {
      // Software rasterizers can expose many CPU cores and large texture limits. Start them at
      // the bounded tier immediately instead of waiting for a prolonged frame-time probe.
      const context = gl.getContext();
      const debug = context.getExtension("WEBGL_debug_renderer_info");
      const renderer = debug ? String(context.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : "";
      if (/swiftshader|llvmpipe|software|microsoft basic render/i.test(renderer)) { setSoftware(true); setAutoTier("low"); }
      // three reads every program's info log on first use; on ANGLE/D3D11 each read blocks until the driver
      // finishes that program (measured 273 ms on the first explore frames). Production keeps the existing
      // context-loss/compile failure path; development keeps the diagnostics.
      gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
      gl.domElement.setAttribute("aria-hidden", "true");
      gl.domElement.tabIndex = -1;
      gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
      scene.background = new THREE.Color(skyFog);
      scene.fog = new THREE.Fog(skyFog, 52, 175);
    }}>
      {/* First child: its layout cleanup runs before the rest of the scene is removed. It sits outside this
          boundary so that a child suspending later hides only the scene, never the lease (React runs layout
          cleanups of hidden content, which would release the cached assets of a renderer still in use). */}
      <RendererRelease />
      <Suspense fallback={null}>
      <ContextGuard onFailure={onFailure} />
      <BaseStudioLights />
      <Suspense fallback={null}><Lighting onReady={onEnvironmentReady} /></Suspense>
      <DeckLights area={state.area} />
      {walking ? <WalkCamera area={state.area} outside={state.outside} thirdPerson={thirdPerson} reduced={reduced} walkTarget={walkTarget} onPosition={onWalkPosition} /> : <CameraRig state={state} reduced={reduced} mapOpen={mapOpen} visible={visible} onManual={onManual} onArrive={onArrive} onGreet={() => setGreetedShot(state.shot)} />}
      <HotspotPortalContext.Provider value={portal}>
      <HotspotsHiddenContext.Provider value={!!state.animal || state.mode === "arrival" || state.mode === "loading"}>
      <HotspotFloorContext.Provider value={state.outside || state.overview ? null : isDepartment(state.area) ? departments[state.area].floor : 0}>
      {/* Render cadence is intentionally capped/idle; SceneClock samples display callbacks instead. */}
      <SceneClock tier={tier} active={visible && isStudioRevealPhase(phase) && !reduced} paused={state.mode === "arrival" && state.arrivalPaused} onDowngrade={downgrade}>
      <Suspense fallback={null}>
      <MaterialLibrary>
        <WarmupStage name="core" phase={phase} onPhase={setPhase} onReady={handleStageReady} {...preparation}>
          <Architecture />
          <Facade reduced={reduced} walking={walking} exterior={walking || state.mode === "arrival" || state.mode === "loading" || state.outside} />
          <Ground />
          <GoldDust animate={animate} />
          <Landmarks />
        </WarmupStage>
        <WarmupStage name="interior" phase={phase} onPhase={setPhase} onReady={handleStageReady} {...preparation}>
          {phase === "interior" && <GalleryWarmup projects={projects} selected={selectedProject} />}
          <Reception animate={animate} onSelect={onSelect} />
          <Gallery projects={projects} selected={selectedProject} crisp={crispScreens} onSelect={onSelect} onProject={onProject} />
          <Services onSelect={onSelect} onService={onService} />
          <Consultation onSelect={onSelect} />
          <Receptionist greeting={greeting} />
          <HeadquartersDecks area={state.area} onSelect={onSelect} />
        </WarmupStage>
        <WarmupStage name="exterior" phase={phase} onPhase={setPhase} onReady={handleStageReady} {...preparation}><Exterior /></WarmupStage>
        <WarmupStage name="traffic" phase={phase} onPhase={setPhase} onReady={handleStageReady} {...preparation}><Traffic /></WarmupStage>
        <WarmupStage name="pedestrians" phase={phase} onPhase={setPhase} onReady={handleStageReady} {...preparation}><Pedestrians /></WarmupStage>
        <WarmupStage name="wildlife" phase={phase} onPhase={setPhase} onReady={handleStageReady} {...preparation}><Wildlife /></WarmupStage>
        <WarmupStage name="staff" phase={phase} onPhase={setPhase} onReady={handleStageReady} {...preparation}><StudioStaff /></WarmupStage>
      </MaterialLibrary>
      </Suspense>
      </SceneClock>
      </HotspotFloorContext.Provider>
      </HotspotsHiddenContext.Provider>
      </HotspotPortalContext.Provider>
      </Suspense>
    </Canvas>
  </div>;
}

/** Releases what this renderer left on resources that outlive the visit (see renderer-release.ts). */
function RendererRelease() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => {
    const lease = acquireStudioRenderer(gl);
    return () => lease.release(scene);
  }, [gl, scene]);
  return null;
}

function ContextGuard({ onFailure }: { onFailure: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    const scroll = (event: WheelEvent) => event.stopImmediatePropagation();
    canvas.addEventListener("wheel", scroll, { capture: true, passive: true });
    canvas.addEventListener("webglcontextlost", lost);
    return () => { canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("wheel", scroll, true); };
  }, [gl, onFailure]);
  return null;
}

export function resetStudioResources(projects: StudioProject[]) {
  useLoader.clear(THREE.FileLoader, environmentUrl);
  useStudioModel.clear(monogramUrl);
  for (const url of Object.values(studioTextureUrls)) useTexture.clear(url);
  for (const url of Object.values(studioModelUrls)) useStudioModel.clear(url);
  for (const project of projects) {
    useTexture.clear(screenTextureUrl(project.slug, false));
    useTexture.clear(screenTextureUrl(project.slug, true));
  }
}
