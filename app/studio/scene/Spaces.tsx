import { ConferenceTable, FloorBounce, Pendants } from "./Interiors";
import { createContext, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Html, RoundedBox } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { monogramUrl, screenTextureUrl } from "../studio-assets";
import { Block, MarbleBlock } from "./Architecture";
import { AuthoredProp } from "./AuthoredProps";
import { useStudioModel, useStudioTexture } from "./load-model";
import { BrassMaterial, VelvetMaterial, WalnutMaterial } from "./Materials";
import { DetailBoxes, type BoxDetail, AtelierBackdrop, ConsultationDetail, FixtureShadows, GalleryBackdrop, GalleryStatusLight, ReceptionDetail, ServiceExhibit } from "./RoomDetails";
import { useSceneClock } from "../world/SceneClock";
import type { Area } from "../studio-state";
import type { StudioProject } from "../studio-data";
import { galleryDisplaySlots } from "./gallery-layout";
import { departments, isDepartment } from "../departments";
import { hotspotOcclusionFor } from "./hotspot-occlusion";

/** Room labels step aside while an animal is framed, so they never cover it or swallow taps meant for it. */
export const HotspotsHiddenContext = createContext(false);
export const HotspotFloorContext = createContext<number | null>(null);
export const HotspotPortalContext = createContext<RefObject<HTMLDivElement | null> | undefined>(undefined);

type HotspotSlot = { distance: number; x: number; y: number; occluded: boolean; testedAt?: number };
const hotspotSlots = new Map<string, HotspotSlot>();
const hotspotHits: THREE.Intersection[] = [];
const hotspotNdc = new THREE.Vector2();
const hotspotA = new THREE.Vector3();
const hotspotB = new THREE.Vector3();
const hotspotC = new THREE.Vector3();
const hotspotD = new THREE.Vector3();

export function Hotspot({ area, label, position, onSelect }: { area: Area; label: string; position: [number,number,number]; onSelect: (area: Area) => void }) {
  const portal = useContext(HotspotPortalContext);
  const hiddenByAnimal = useContext(HotspotsHiddenContext);
  const activeFloor = useContext(HotspotFloorContext);
  const hidden = hiddenByAnimal || (activeFloor !== null && (isDepartment(area) ? departments[area].floor : 0) !== activeFloor);
  const scene = useThree((state) => state.scene);
  const gl = useThree((state) => state.gl);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (hidden) hotspotSlots.delete(label);
    return () => { hotspotSlots.delete(label); };
  }, [hidden, label]);
  const calculatePosition = useCallback((el: THREE.Object3D, camera: THREE.Camera, size: { width: number; height: number }) => {
    // Html portals are not hidden automatically with an invisible 3D floor.
    for (let ancestor: THREE.Object3D | null = el; ancestor; ancestor = ancestor.parent) {
      if (!ancestor.visible) {
        hotspotSlots.delete(label);
        if (button.current) {
          button.current.style.visibility = "hidden";
          button.current.style.pointerEvents = "none";
        }
        return [0, 0] as [number, number];
      }
    }
    const anchor = hotspotA.setFromMatrixPosition(el.matrixWorld);
    const camPos = hotspotB.setFromMatrixPosition(camera.matrixWorld);
    const behind = hotspotC.copy(anchor).sub(camPos).angleTo(camera.getWorldDirection(hotspotD)) > Math.PI / 2;
    const distance = anchor.distanceTo(camPos);
    const projected = hotspotC.copy(anchor).project(camera);
    const rawX = projected.x * size.width / 2 + size.width / 2;
    const rawY = -(projected.y * size.height / 2) + size.height / 2;
    const wayOff = rawX < -size.width || rawX > size.width * 2 || rawY < -size.height || rawY > size.height * 2;
    const marginX = Math.min(78, Math.max(36, size.width * 0.14), Math.max(8, size.width / 2 - 8));
    const marginY = Math.min(28, Math.max(16, size.height * 0.06), Math.max(8, size.height / 2 - 8));
    const x = Math.min(Math.max(rawX, marginX), size.width - marginX);
    // Reserve the stage footer for the room caption and orbit hint, including the button half-height.
    const y = Math.max(marginY, Math.min(rawY, size.height - 84));
    const previous = hotspotSlots.get(label);
    let occluded = previous?.occluded ?? false;
    let testedAt = previous?.testedAt;
    const frame = gl.info.render.frame;
    const { scheduler, ray } = hotspotOcclusionFor(scene);
    if (!behind && !wayOff && scheduler.take(frame, testedAt)) {
      hotspotNdc.set(projected.x, projected.y);
      ray.setFromCamera(hotspotNdc, camera);
      ray.far = distance;
      ray.intersectObjects(scheduler.occluders(frame, scene), false, hotspotHits);
      occluded = hotspotHits.length > 0 && hotspotHits[0].distance + 0.2 < distance;
      hotspotHits.length = 0;
      ray.far = Infinity;
      testedAt = frame;
    }
    hotspotSlots.set(label, { distance, x, y, occluded, testedAt });
    let crowded = false;
    if (!behind && !wayOff && !occluded) {
      for (const [other, slot] of hotspotSlots) {
        if (other !== label && slot.distance < distance && Math.hypot(slot.x - x, slot.y - y) < 92) crowded = true;
      }
    }
    const hide = behind || wayOff || occluded || crowded;
    const node = button.current;
    if (node) {
      node.style.visibility = hide ? "hidden" : "visible";
      node.style.pointerEvents = hide ? "none" : "auto";
    }
    return [x, y] as [number, number];
  }, [label, scene, gl]);
  if (hidden) return null;
  // Drei retains the pre-React-19 non-null RefObject signature; Html guards current.
  return <Html portal={portal as RefObject<HTMLElement> | undefined} position={position} center zIndexRange={[10, 0]} calculatePosition={calculatePosition} style={{ pointerEvents: "auto" }}>
    <button ref={button} className="ab-spatial-hotspot" type="button" onClick={() => onSelect(area)} aria-label={`Explore ${label}`}><span aria-hidden="true">+</span>{label}</button>
  </Html>;
}


/** Reuse the geometry, not the cached gold material. The travelling highlight is
 * additive and depth-tested, and retires after a single scheduler pass. */
function MonogramGlint({ enabled }: { enabled: boolean }) {
  const { scene } = useStudioModel(monogramUrl);
  const { scheduler, quality } = useSceneClock();
  const overlay = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  const uniforms = useMemo(() => ({ sweep: { value: -2.4 } }), []);
  const mesh = scene.getObjectByProperty("isMesh", true);
  const active = enabled && quality.tier !== "low";
  useEffect(() => {
    const node = overlay.current;
    if (!active || !node) return;
    const start = scheduler.time;
    const stop = scheduler.add("ab-rim", (_, time) => {
      const t = (time - start) / .9;
      node.material.uniforms.sweep.value = t * 4.8 - 2.4;
      if (t >= 1) { node.visible = false; stop(); }
    });
    return stop;
  }, [active, scheduler]);
  if (!active || !(mesh instanceof THREE.Mesh)) return null;
  return <mesh ref={overlay} geometry={mesh.geometry} raycast={() => {}}>
    <shaderMaterial uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
      polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}
      vertexShader={`
        varying float x;
        varying float rim;
        void main(){
          vec4 view = modelViewMatrix * vec4(position, 1.);
          rim = 1. - abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
          x = position.x + position.y * .18;
          gl_Position = projectionMatrix * view;
        }`}
      fragmentShader={`
        uniform float sweep;
        varying float x;
        varying float rim;
        void main(){
          vec3 violet = vec3(.48,.13,1.);
          vec3 tint = mix(vec3(.04,.86,1.), violet, smoothstep(-1.5,0.,x));
          tint = mix(tint, vec3(1.,.025,.18), smoothstep(0.,1.5,x));
          float band = 1. - smoothstep(.05,.64,abs(x-sweep));
          gl_FragColor = vec4(tint, (.28 + .7*rim*rim) * band);
          #include <colorspace_fragment>
        }`} />
  </mesh>;
}

function Sculpture({ animate, reveal }: { animate: boolean; reveal: boolean }) {
  const { scene } = useStudioModel(monogramUrl);
  const model = useMemo(() => scene.clone(true), [scene]);
  const { scheduler } = useSceneClock();
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  useEffect(() => {
    if (!animate) return;
    return scheduler.add("reception-monogram", (_dt, time) => {
      if (group.current) {
        group.current.rotation.y = Math.sin(time * 0.72) * 0.14;
        group.current.position.y = 3.15 + Math.sin(time * 1.15) * 0.04;
      }
      if (halo.current) {
        const s = 1 + Math.sin(time * 1.4) * 0.03;
        halo.current.scale.set(s, s, 1);
      }
    });
  }, [animate, scheduler]);
  // The monogram is roughly 3.2 x 1.8 m at source scale. Raised and pulled forward so the brass arch frames the letters.
  return <>
    <mesh ref={halo} position={[-5, 3.15, 1.56]} userData={{ studioOcclusion: false }}>
      <ringGeometry args={[.86, .89, 64, 1, -.48, Math.PI + .96]} />
      <meshBasicMaterial color="#c8173a" transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    <group ref={group} position={[-5, 3.15, 1.7]} scale={.4}><primitive object={model} /><MonogramGlint enabled={reveal} /></group>
  </>;
}

export function Reception({ animate, reveal, onSelect }: { animate: boolean; reveal: boolean; onSelect: (area: Area) => void }) {
  const { quality } = useSceneClock();
  const rich = quality.tier !== "low";
  return <group>
    {/* Reception dais with smoked-walnut inlay trim */}
    <Block position={[-5,.08,3.4]} size={[7,.08,5]} color="#161a1e" roughness={.72} />
    <Block position={[-5,.085,5.92]} size={[7.08,.09,.04]} color="#c9a45c" metalness={.86} />
    <AuthoredProp model="concierge" position={[-5,0,4.16]} occludes />
    <AuthoredProp model="coffeeTable" position={[-8.74,.04,4.48]} scale={.55} visible={rich} />
    <AuthoredProp model="indoorPlant" position={[-1.38,.04,2.18]} scale={1.06} visible={rich} />
    <ReceptionDetail />
    <FloorBounce room="reception"/>
    <Pendants/>
    <AuthoredProp model="reception" position={[-5,0,1.33]} occludes />
    {/* Authored Poly Haven CC0 botanical & brass counter accents */}
    <AuthoredProp model="botanicalFeature" position={[-7.36, 1.0, 4.24]} scale={0.34} visible={rich} />
    <AuthoredProp model="brassVase" position={[-2.72, 1.0, 4.26]} scale={0.82} visible={rich} />
    {/* Luxury client waiting lounge: two ruby velvet modern armchairs (Poly Haven CC0) + architectural botanical */}
    <AuthoredProp model="accentChair" position={[-9.25, 0.04, 5.55]} rotation={[0, 0.72, 0]} scale={0.96} />
    <AuthoredProp model="accentChair" position={[-8.05, 0.04, 6.45]} rotation={[0, 0.35, 0]} scale={0.96} />
    <AuthoredProp model="indoorPlant" position={[-10.05, 0.04, 2.3]} scale={1.1} visible={rich} />

    {/* Staff-side smoked-walnut work shelf: keyboard & monitor sit here behind the counter. */}
    <mesh position={[-5.6,.755,3.52]}><boxGeometry args={[4.4,.05,.85]} /><WalnutMaterial /></mesh>
    {[-7.6,-3.6].map((x) => <Block key={x} position={[x,.38,3.52]} size={[.05,.76,.8]} color="#bca06b" metalness={.84} />)}
    {/* Brushed-brass reception portal arch */}
    <mesh position={[-5,2.45,2.6]}><torusGeometry args={[2,.058,12,56,Math.PI]} /><BrassMaterial /></mesh>
    {[-7,-3].map((x) => <Block key={x} position={[x,1.3,2.6]} size={[.11,2.6,.11]} color="#bca06b" metalness={.84} />)}
    <Sculpture animate={animate} reveal={reveal} />
    <Hotspot area="reception" label="Reception" position={[-5,.4,6]} onSelect={onSelect} />
  </group>;
}

/** Three.js textures are mutable GPU resources. Drei caches one instance per URL, so configure it and never dispose it. */
function applyScreenSampling(map: THREE.Texture, anisotropy: number) {
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
}

export function DisplayImage({ image, dimmed }: { image: string; dimmed: boolean }) {
  const texture = useStudioTexture(image);
  const gl = useThree((state) => state.gl);
  useLayoutEffect(() => {
    applyScreenSampling(texture, Math.min(4, gl.capabilities.getMaxAnisotropy()));
  }, [texture, gl]);
  return <mesh position={[0,0,.13]}><planeGeometry args={[3.4,2.33]} /><meshBasicMaterial map={texture} color={dimmed ? "#888888" : "#ffffff"} toneMapped={false} /></mesh>;
}
const archDepths = [-.24, -1.87, -3.9];
const brassPosts = archDepths.flatMap(z => [-7.05, -2.75].map((x): BoxDetail =>
  ["#e0b16b", [x,1.35,z], [.065,2.58,.065]]));
const floorLights = [-6.77, -3.03].flatMap((x): BoxDetail[] => [
  ["#fbcb83", [x,.259,-3.25], [.045,.014,2.72]],
  ["#eeb676", [x,.055,-.87], [.045,.014,1.92]],
]);

function GalleryCorridor({ reveal }: { reveal: boolean }) {
  const { scene } = useStudioModel(monogramUrl);
  const badge = useMemo(() => scene.clone(true), [scene]);
  return <>
    <DetailBoxes pieces={brassPosts} metalness={.78} roughness={.24} />
    <DetailBoxes pieces={floorLights} luminous />
    {archDepths.map(z => <mesh key={z} position={[-4.9,2.64,z]} scale={[1,.76,1]} raycast={() => {}}>
      <torusGeometry args={[2.15,.036,8,40,Math.PI]} />
      <BrassMaterial />
    </mesh>)}
    <group position={[-4.9,3.94,-4.5]}>
      <mesh><circleGeometry args={[.21,32]} /><meshStandardMaterial color="#161420" /></mesh>
      <mesh><ringGeometry args={[.2,.214,32]} /><meshBasicMaterial color="#edbd79" /></mesh>
      <group scale={.092} position={[0,0,.02]}>
        <primitive object={badge} />
        <MonogramGlint enabled={reveal} />
      </group>
    </group>
  </>;
}

/** A supplementary capture must never take the main display down with it. */
function MobileExhibit({ src }: { src: string }) {
  const [map, setMap] = useState<THREE.Texture | null>(null);
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    let alive = true;
    const texture = new THREE.TextureLoader().load(src, (image) => {
      if (!alive) return;
      applyScreenSampling(image, Math.min(4, gl.capabilities.getMaxAnisotropy()));
      setMap(image);
    }, undefined, () => console.warn("Studio mobile preview unavailable", src));
    return () => { alive = false; texture.dispose(); };
  }, [gl, src]);
  if (!map) return null;
  return <group position={[1.47,-.82,.36]}>
    <Block position={[0,-1.015,0]} size={[.055,.82,.06]} color="#d8b77d" metalness={.8} />
    <Block position={[0,-1.4,0]} size={[.45,.05,.28]} />
    <RoundedBox args={[.62,1.27,.085]} radius={.055} smoothness={2}>
      <meshStandardMaterial color="#101b1c" roughness={.32} metalness={.62} />
    </RoundedBox>
    <mesh position={[0,0,.044]}>
      <planeGeometry args={[.54,.54 * 844 / 390]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  </group>;
}

function ProjectDisplay({ project, position, selected, crisp, onOpen }: { project: StudioProject; position: [number,number,number]; selected: boolean; crisp: boolean; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  const mobile = project.mobile;
  const preview = <DisplayImage image={screenTextureUrl(project.slug, false)} dimmed={crisp && !selected && !hover} />;
  return <group position={position}>
    <Block position={[0,-1.55,0]} size={[.19,.95,.15]} color="#c9a45c" metalness={.88} />
    <Block position={[0,-2.01,.1]} size={[1.2,.07,.69]} color="#16181c" metalness={.55} />
    <mesh onClick={(event) => { event.stopPropagation(); onOpen(); }} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}>
      <boxGeometry args={[3.65,2.58,.22]} />
      <meshStandardMaterial color={selected ? "#d2af66" : hover ? "#9b7e47" : "#2b2520"} emissive={selected ? "#523811" : hover ? "#2d1a0b" : "#000000"} emissiveIntensity={selected ? .35 : hover ? .18 : 0} metalness={.82} roughness={.28} />
    </mesh>
    <RoundedBox args={[3.54,2.47,.024]} position={[0,0,.11]} radius={.011} smoothness={1}>
      <meshStandardMaterial color="#080f11" roughness={.28} metalness={.35}/>
    </RoundedBox>
    <Suspense fallback={null}>
      {crisp && selected
        ? <Suspense fallback={preview}><DisplayImage image={screenTextureUrl(project.slug, true)} dimmed={false} /></Suspense>
        : preview}
    </Suspense>
    {crisp && selected && mobile && <MobileExhibit key={mobile} src={mobile} />}
    <GalleryStatusLight active={selected} animate={crisp} />
  </group>;
}
/** Three physical frames slide over the whole portfolio, so at most three textures are live at once. */
export function Gallery({ projects, selected, crisp, reveal, onSelect, onProject }: { reveal: boolean; projects: StudioProject[]; selected: number; crisp: boolean; onSelect: (area: Area) => void; onProject: (index: number) => void }) {
  const { quality } = useSceneClock();
  const rich = quality.tier !== "low";
  const slots = galleryDisplaySlots(selected, projects.length);
  return <group>
    <GalleryBackdrop />
    <FloorBounce room="gallery"/>
    {crisp && <GalleryCorridor reveal={reveal} />}
    <mesh position={[-5,.13,-4.5]}><boxGeometry args={[10,.22,5.3]} /><WalnutMaterial color="#634335" /></mesh>
    <Block position={[-5,.245,-1.86]} size={[10.04,.025,.04]} color="#c9a45c" metalness={.88} />
    <AuthoredProp model="indoorPlant" position={[-9.65, 0.24, -2.5]} scale={0.92} visible={rich} />
    <AuthoredProp model="pendantLamp" position={[-5, 3.98, -3.9]} scale={0.78} visible={rich} />
    {slots.map((index, slot) => index === null ? null : <ProjectDisplay key={projects[index].slug} project={projects[index]} position={[-8.7 + slot * 3.8, 2.45, index === selected ? -4.8 : -5]} selected={index === selected} crisp={crisp} onOpen={() => onProject(index)} />)}
    <Hotspot area="gallery" label="Portfolio" position={crisp ? [-2.96,1.24,-4.35] : [-3.7,1.2,-1.6]} onSelect={onSelect} />
  </group>;
}

export function Services({ onSelect, onService }: { onSelect: (area: Area) => void; onService: (index: number) => void }) {
  const { quality } = useSceneClock();
  const rich = quality.tier !== "low";
  return <group>
    <AtelierBackdrop />
    <FixtureShadows fixtures={serviceShadows} height={.061} />
    {[0,1,2,3].map((index) => <group key={index} position={[2.2 + index*2.2,0,-4.4]}>
      <MarbleBlock position={[0,.5,0]} size={[1.35,1,1.35]} />
      <Block position={[0,1.03,0]} size={[1.42,.055,1.42]} color="#c9a45c" metalness={.86} roughness={.24} />
      <Block position={[0,.04,0]} size={[1.42,.05,1.42]} color="#201b1e" metalness={.4} />
      <ServiceExhibit index={index} onOpen={() => onService(index)} />
      <mesh position={[0,.08,0]} rotation={[-Math.PI/2,0,0]} userData={{ studioOcclusion: false }}><ringGeometry args={[.95,.98,32]} /><meshBasicMaterial color="#d2af66" /></mesh>
    </group>)}
    <AuthoredProp model="indoorPlant" position={[10.1, 0.04, -6.9]} scale={0.95} visible={rich} />
    <Hotspot area="services" label="Services" position={[5.5,.5,-1.6]} onSelect={onSelect} />
  </group>;
}

const serviceShadows = [
  [2.2, -4.4, 1.03, .91], [4.4, -4.4, 1.03, .91],
  [6.6, -4.4, 1.03, .91], [8.8, -4.4, 1.03, .91],
] as const;

const consultationShadows = [
  [5.6, 4.3, 1.71, 1.63], [5.6, 1.85, .79, .72], [5.6, 6.75, .79, .72],
  [3.15, 4.3, .72, .79], [8.05, 4.3, .72, .79],
] as const;

const presentationWall: BoxDetail[] = [
  ["#c3a36d",[0,1.91,.059],[3.16,2.22,.036]],
  ["#0a1011",[0,1.91,.096],[3.12,2.18,.049]],
  ["#151e1d",[0,.38,.112],[3.44,.52,.23]],
  ["#c39e5b",[0,.654,.11],[3.49,.028,.24]],
  ...[-1,1].flatMap(side=>Array.from({length:15},(_,i):BoxDetail=>[
    i%4===0?"#a78955":"#41271d",[side*(1.97+.072*i),2.22,.09],[.043,4.28,.087]
  ])),
];

export function Consultation({ onSelect, project, onPresent }: { onSelect: (area: Area) => void; project: StudioProject; onPresent: () => void }) {
  const { quality } = useSceneClock();
  const rich = quality.tier !== "low";
  return <group>
    {/* Deep charcoal-velvet circular rug ringed with brushed champagne brass */}
    <mesh position={[5.6,.08,4.3]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[3.4,48]} /><VelvetMaterial color="#1b151a" /></mesh>
    <mesh position={[5.6,.085,4.3]} rotation={[-Math.PI/2,0,0]} userData={{ studioOcclusion: false }}><ringGeometry args={[3.35,3.41,48]} /><meshBasicMaterial color="#d2af66" /></mesh>
    <FixtureShadows fixtures={consultationShadows} height={.086} />
    <group position={[10.99,0,3.58]} rotation={[0,-Math.PI/2,0]}>
      <mesh position={[0,2.21,0]}><boxGeometry args={[6.14,4.33,.09]}/><WalnutMaterial/></mesh>
      <DetailBoxes pieces={presentationWall}/>
      <DetailBoxes luminous pieces={[-1,1].map((side):BoxDetail=>["#ffe1af",[side*1.89,2.18,.101],[.026,3.9,.01]])}/>
      <group position={[0,1.91,.026]} scale={.87} onClick={event=>{event.stopPropagation();onPresent();}}>
        <Suspense fallback={null}><DisplayImage image={screenTextureUrl(project.slug,false)} dimmed={false}/></Suspense>
      </group>
    </group>
    <ConferenceTable />
    <FloorBounce room="meeting" />
    {/* Four authentic Poly Haven CC0 mid-century luxury armchairs preserving the exact r=2.45m ring */}
    {[0,1,2,3].map((i) => {
      const angle = i * Math.PI / 2;
      return (
        <AuthoredProp
          key={i}
          model="loungeChair"
          position={[5.6 + Math.sin(angle) * 2.45, 0.08, 4.3 + Math.cos(angle) * 2.45]}
          rotation={[0, angle + Math.PI, 0]}
          scale={1.08}
        />
      );
    })}
    <ConsultationDetail />
    <AuthoredProp model="brassVase" position={[5.6, .783, 4.3]} scale={0.78} visible={rich} />
    <AuthoredProp model="indoorPlant" position={[9.45, 0.04, 6.8]} scale={1.08} visible={rich} />
    {/* Sculptural suspended champagne-brass architectural halo chandelier */}
    <mesh position={[5.6,3.82,4.3]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[1.5,.068,12,56]} /><BrassMaterial /></mesh>
    <mesh position={[5.6,3.75,4.3]} rotation={[Math.PI/2,0,0]} userData={{ studioOcclusion: false }}><torusGeometry args={[1.5,.029,8,56]} /><meshBasicMaterial color="#ffe1a6" /></mesh>
    {[4.6,6.6].map((x) => <Block key={x} position={[x,4.2,4.3]} size={[.015,.8,.015]} color="#bca06b" metalness={.84} />)}
    <Hotspot area="consultation" label="Let’s talk" position={[5.6,.4,7.3]} onSelect={onSelect} />
  </group>;
}
