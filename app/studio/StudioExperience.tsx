"use client";

import { StudioArrow } from "./StudioArrow";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Component, useCallback, useEffect, useEffectEvent, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { departments, isDepartment } from "./departments";
import { walkBounds, type WalkPoint } from "./world/sim/walk";
import type { Tier } from "./world/sim/quality";
import type { InteriorLight } from "./scene/StudioScene";
import type { HarbourLight } from "./world/Landmarks";
import { areaLabels, areaOrder, initialStudioState, studioReducer, type Area } from "./studio-state";
import { featuredServiceIndexes, type StudioProject, type StudioService } from "./studio-data";
import { ConsultationPanel, GalleryPanel, ReceptionPanel, ServicesPanel } from "./StudioPanels";
import { StudioAudio, type Cue } from "./audio/studio-audio";
import { LocalBubble, LocalsPanel, SoundControls, type Caption } from "./StudioWildlife";
import { animals, cooldownReady, createLinePicker, REACTION_COOLDOWN_MS, type AnimalId } from "./world/sim/wildlife";
import { onAnimalPicked, requestReaction } from "./world/wildlife-bus";
import { whenIdle } from "../lib/when-idle";
import styles from "./studio.module.css";

const motionPaused = () => document.documentElement.dataset.motionPaused === "true";

const KANGAROO_BEATS = ["wave", "tilt", "hop"] as const;
/** The 3D view counts as on screen while at least this many pixels of it are visible. */
const MIN_STAGE_VISIBLE = 120;
// North is the back wall of the cutaway. The entry faces the reception side.
const mapRooms = ["gallery", "services", "reception", "consultation", "development", "automation", "marketing", "creative", "rooftop"] satisfies Area[];

const StudioScene = dynamic(() => import("./scene/StudioScene"), { ssr: false });

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const panelHeadings: Record<Area, string> = {
  development: departments.development.heading, automation: departments.automation.heading,
  marketing: departments.marketing.heading, creative: departments.creative.heading, rooftop: departments.rooftop.heading,
  reception: "Welcome to AB Web Studio",
  gallery: "Inside our client projects",
  services: "Choose a service",
  consultation: "What should your website do?",
};

export function StudioExperience({ projects, services }: { projects: StudioProject[]; services: StudioService[] }) {
  const [state, dispatch] = useReducer(studioReducer, initialStudioState);
  const [collapsed, setCollapsed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [walking, setWalking] = useState(false);
  const [thirdPerson, setThirdPerson] = useState(false);
  const [walkRequest, setWalkRequest] = useState<{ shot: number; target: WalkPoint }>();
  const [lighting, setLighting] = useState<HarbourLight>("dusk");
  const [interior, setInterior] = useState<InteriorLight>("harbour");
  const [brightness, setBrightness] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);
  const [screenError, setScreenError] = useState(false);
  const experience = useRef<HTMLElement>(null);
  useEffect(() => {
    const changed = () => setFullscreen(document.fullscreenElement === experience.current);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  const [quality, setQuality] = useState<Tier | "auto">("auto");
  const floor = !state.outside && isDepartment(state.area) ? departments[state.area].floor : 0;
  const marker = useRef<HTMLSpanElement>(null);
  const onWalkPosition = useCallback((x: number, z: number) => {
    if (marker.current) {
      const [west, east, north, south] = walkBounds(floor);
      marker.current.style.left = `${(x - west) / (east - west) * 100}%`;
      marker.current.style.top = `${(z - north) / (south - north) * 100}%`;
    }
  }, [floor]);
  const moveFromMap = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const [west, east, north, south] = walkBounds(floor);
    const target = event.detail === 0
      ? { x: 0, z: 1.5 }
      : {
        x: west + (event.clientX - bounds.left) / bounds.width * (east - west),
        z: north + (event.clientY - bounds.top) / bounds.height * (south - north),
      };
    // Return movement keys to the scene before the new path starts.
    stage.current?.querySelector<HTMLCanvasElement>("canvas[data-walk-camera]")?.focus({ preventScroll: true });
    setWalkRequest({ shot: state.shot, target });
  };
  const [projectIndex, setProjectIndex] = useState(0);
  const [serviceIndex, setServiceIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const mapButton = useRef<HTMLButtonElement>(null);
  const firstMapRoom = useRef<HTMLButtonElement>(null);
  const [touch, setTouch] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const roomNav = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const areaButtons = useRef<Partial<Record<Area, HTMLButtonElement | null>>>({});
  const enterButton = useRef<HTMLButtonElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const optionsButton = useRef<HTMLButtonElement>(null);
  const panelWasOpen = useRef(false);
  const localsButton = useRef<HTMLButtonElement>(null);
  const [audio] = useState(() => new StudioAudio());
  const sound = useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot);
  const [hintOn, setHintOn] = useState(true);
  const tabbing = useRef(false);
  const [localsOpen, setLocalsOpen] = useState(false);
  const [selectedAnimal, setSelectedAnimal] = useState<AnimalId>("kangaroo");
  const [bubblesOn, setBubblesOn] = useState(true);
  const [caption, setCaption] = useState<Caption | null>(null);
  const [pickers] = useState(() => ({ kangaroo: createLinePicker(animals.kangaroo.lines, 11), koala: createLinePicker(animals.koala.lines, 23), cockatoo: createLinePicker(animals.cockatoo.lines, 37) }));
  const lastReaction = useRef<Record<AnimalId, number>>({ kangaroo: 0, koala: 0, cockatoo: 0 });
  const kangarooBeat = useRef(0);
  const welcomed = useRef(false);
  const active = state.mode === "loading" || state.mode === "arrival" || state.mode === "intro" || state.mode === "explore";
  const showEntrance = !active && (!state.panel || state.mode === "failed");
  const showBubble = active && sceneReady && bubblesOn && caption !== null;
  const pendingIntro = state.mode === "loading" || state.mode === "arrival" || state.mode === "intro";
  const onFailure = useCallback(() => dispatch({ type: "fail" }), []);
  const onReady = useCallback(() => {
    setSceneReady(true);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || motionPaused()) dispatch({ type: "skipMotion" });
    dispatch({ type: "ready" });
  }, []);
  const onSelect = useCallback((area: Area) => { setCollapsed(false); setHintOn(false); setMapOpen(false); dispatch({ type: "select", area }); }, []);
  const onRoomKey = (event: ReactKeyboardEvent<HTMLElement>) => {
    const key = event.key;
    const horizontal = key === "ArrowLeft" || key === "ArrowRight";
    const vertical = key === "ArrowUp" || key === "ArrowDown";
    if (!horizontal && !vertical) return;
    if (vertical && window.innerWidth > 900) return;
    event.preventDefault();
    const index = areaOrder.indexOf(state.area);
    const next = horizontal
      ? (index + (key === "ArrowRight" ? 1 : areaOrder.length - 1)) % areaOrder.length
      : Math.min(areaOrder.length - 1, Math.max(0, index + (key === "ArrowDown" ? 2 : -2)));
    if (next === index) return;
    tabbing.current = true;
    onSelect(areaOrder[next]);
  };
  const onManual = useCallback(() => { setHintOn(false); dispatch({ type: "manual" }); }, []);
  const onArrive = useCallback(() => dispatch({ type: "arrive" }), []);
  // Room changes bring the 3D view back only when it has actually left the screen, and never so far that the room tabs leave.
  // Camera controls (entrance, reset, tour) also lift the view up under the fixed header when the page title is still above it.
  const showStage = useCallback((align = false) => {
    const node = stage.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const margin = parseFloat(getComputedStyle(node).scrollMarginTop) || 0;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;
    const target = Math.max(margin, header);
    if (!align) {
      // The stage can extend behind the header while its inset room heading remains visible.
      const clippedTop = (heading.current?.getBoundingClientRect().top ?? rect.top) < header;
      const mostlyHidden = rect.bottom <= target + MIN_STAGE_VISIBLE || rect.top >= innerHeight - MIN_STAGE_VISIBLE;
      if (!clippedTop && !mostlyHidden) return;
      let top = scrollY + rect.top - target;
      const bar = roomNav.current?.getBoundingClientRect();
      if (bar) top = Math.max(top, scrollY + bar.bottom - innerHeight);
      scrollTo({ top: Math.max(0, top), behavior: "instant" });
      return;
    }
    if (Math.abs(rect.top - target) <= 8) return;
    let top = scrollY + rect.top - target;
    const bar = roomNav.current?.getBoundingClientRect();
    if (bar) {
      const minScroll = scrollY + bar.bottom - innerHeight;
      const maxScroll = scrollY + Math.max(0, bar.top);
      top = Math.min(Math.max(top, minScroll), maxScroll);
    }
    scrollTo({ top: Math.max(0, top), behavior: "instant" });
  }, []);
  const onView = (type: "tour" | "tourStop" | "entrance" | "reset") => { setMapOpen(false); showStage(true); if (type === "tour") audio.play("select"); dispatch({ type }); };
  const closeMap = useCallback(() => {
    setMapOpen(false);
    if (state.mode === "explore" && state.overview) dispatch({ type: "reset" });
    mapButton.current?.focus();
  }, [state.mode, state.overview]);

  const toggleMap = () => {
    if (mapOpen) return closeMap();
    setMapOpen(true);
    setOptionsOpen(false);
    setLocalsOpen(false);
    if (state.mode === "explore") {
      setHintOn(false);
      showStage(true);
      dispatch({ type: "overview" });
    }
  };
  const dismissCaption = useCallback(() => setCaption(null), []);

  // One path for every way of greeting an animal: its button, the 3D model, and the room it lives in.
  const interact = useCallback((id: AnimalId) => {
    const now = performance.now();
    if (!cooldownReady(lastReaction.current[id], now, REACTION_COOLDOWN_MS)) return;
    lastReaction.current[id] = now;
    let kind: string | undefined;
    let cue: Cue = id === "kangaroo" ? "hop" : id;
    if (id === "kangaroo") { kind = KANGAROO_BEATS[kangarooBeat.current++ % KANGAROO_BEATS.length]; cue = kind === "hop" ? "hop" : "select"; }
    requestReaction(id, kind);
    audio.play(cue);
    setSelectedAnimal(id);
    setCaption({ id, text: pickers[id](), key: now });
  }, [audio, pickers]);
  const pickAnimal = (id: AnimalId) => {
    setSelectedAnimal(id);
    setMapOpen(false);
    audio.play("select");
    if (active) { showStage(); dispatch({ type: "animal", id }); }
  };
  const toggleSound = async () => {
    if (sound.enabled) { audio.setEnabled(false); return; }
    audio.setEnabled(true);
    await audio.resume();
    audio.play("select");
  };

  // Opening or closing room details resizes the 3D view on small screens. Keep the room tabs where the visitor's eyes are.
  // Keep keyboard and tour selections visible without moving the camera vertically.
  useLayoutEffect(() => {
    const rail = roomNav.current;
    const item = areaButtons.current[state.area];
    if (!active || !rail || !item) return;
    const reveal = () => {
      if (rail.scrollWidth <= rail.clientWidth) return;
      const bounds = rail.getBoundingClientRect();
      const button = item.getBoundingClientRect();
      if (button.left < bounds.left) rail.scrollLeft += button.left - bounds.left;
      else if (button.right > bounds.right) rail.scrollLeft += button.right - bounds.right;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [active, state.area]);

  const navDocumentTop = useRef<number | null>(null);
  useEffect(() => {
    const nav = roomNav.current;
    const scene = stage.current;
    if (!nav || !scene) return;
    const measure = () => { navDocumentTop.current = nav.getBoundingClientRect().top + scrollY; };
    const resize = new ResizeObserver(measure);
    resize.observe(scene);
    resize.observe(nav);
    measure();
    addEventListener("resize", measure);
    return () => { resize.disconnect(); removeEventListener("resize", measure); };
  }, []);
  useLayoutEffect(() => {
    const nav = roomNav.current;
    const prior = navDocumentTop.current;
    if (!nav || prior === null) return;
    const next = nav.getBoundingClientRect().top + scrollY;
    navDocumentTop.current = next;
    if (Math.abs(next - prior) > 1) {
      scrollBy({ top: next - prior, behavior: "instant" });
    }
  }, [state.panel]);

  // Creating the AudioContext is synchronous main-thread work (about 80 ms on a mid-range phone), and browsers keep
  // audio locked until a gesture anyway. The saved sound choice loads when idle; the engine starts on the first
  // gesture, which in capture phase runs before the click that enters the studio.
  useEffect(() => {
    const gestures = ["pointerdown", "keydown", "touchend"] as const;
    const stopListening = () => gestures.forEach((name) => removeEventListener(name, start, true));
    const start = () => { stopListening(); audio.attach(); };
    const cancelIdle = whenIdle(() => audio.loadPrefs());
    gestures.forEach((name) => addEventListener(name, start, { capture: true, passive: true }));
    return () => { cancelIdle(); stopListening(); audio.dispose(); };
  }, [audio]);
  useEffect(() => onAnimalPicked(interact), [interact]);
  // Soft welcome chime once the studio opens; a returning 3D view does not repeat it.
  useEffect(() => {
    if (state.mode === "loading") { welcomed.current = state.resume; return; }
    if ((state.mode === "intro" || state.mode === "explore") && !welcomed.current) { welcomed.current = true; audio.play("welcome"); }
  }, [state.mode, state.resume, audio]);
  const frameKey = `${state.area}|${state.outside}|${state.animal}`;
  const lastFrame = useRef(frameKey);
  useEffect(() => {
    if (lastFrame.current === frameKey) return;
    lastFrame.current = frameKey;
    if (state.mode === "explore") audio.play("transition", state.area === "gallery" || state.area === "development" ? -.28 : state.area === "services" || state.area === "consultation" ? .28 : 0);
  }, [frameKey, state.mode, state.area, audio]);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = matchMedia("(pointer: coarse)");
    const update = () => {
      setReduced(motion.matches || motionPaused());
      setTouch(coarse.matches);
      if (motion.matches || motionPaused()) dispatch({ type: "skipMotion" });
    };
    update();
    motion.addEventListener("change", update);
    coarse.addEventListener("change", update);
    window.addEventListener("ab-motion-pause", update);

    return () => { window.removeEventListener("ab-motion-pause", update); motion.removeEventListener("change", update); coarse.removeEventListener("change", update); };
  }, []);

  useEffect(() => {
    let intersects = true;
    const visibility = () => setVisible(intersects && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting;
      visibility();
    }, { threshold: 0 });
    if (stage.current) observer.observe(stage.current);
    document.addEventListener("visibilitychange", visibility);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", visibility); };
  }, []);

  useEffect(() => {
    if (!active || sceneReady) return;
    // Allow a slow renderer to advance through the finite warmup stages.
    // Unrelated DOM updates must never extend the stall deadline.
    let timeout = setTimeout(onFailure, 20000);
    const progress = new MutationObserver(() => {
      clearTimeout(timeout);
      timeout = setTimeout(onFailure, 20000);
    });
    if (stage.current) progress.observe(stage.current, {
      subtree: true, attributes: true, attributeFilter: ["data-warmup"],
    });
    return () => {
      progress.disconnect();
      clearTimeout(timeout);
    };
  }, [active, sceneReady, onFailure]);

  useEffect(() => {
    if (!state.tour || !visible || reduced) return;
    const timer = setTimeout(() => dispatch({ type: "advance" }), 6500);
    return () => clearTimeout(timer);
  }, [state.tour, state.area, state.shot, visible, reduced]);

  useEffect(() => {
    if (mapOpen) firstMapRoom.current?.focus();
  }, [mapOpen]);

  // Escape closes the active controls before dismissing a room, intro or tour.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || document.body.classList.contains("nav-open")) return;
      if (optionsOpen) { setOptionsOpen(false); optionsButton.current?.focus({ preventScroll: true }); }
      else if (mapOpen) closeMap();
      else if (localsOpen) { setLocalsOpen(false); localsButton.current?.focus({ preventScroll: true }); }
      else if (state.panel) dispatch({ type: "close" });
      else if (pendingIntro) dispatch({ type: "skip" });
      else if (state.tour) dispatch({ type: "tour" });
      else if (walking) {
        setWalking(false);
        dispatch({ type: "walk" });
        optionsButton.current?.focus({ preventScroll: true });
      } else return;
      event.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [optionsOpen, mapOpen, closeMap, localsOpen, state.panel, state.tour, pendingIntro, walking]);

  const isMapOpen = useEffectEvent(() => mapOpen);
  useEffect(() => {
    if (state.panel) {
      // Keep the page still while the stage stays visible; only scroll when it is mostly off-screen.
      showStage(state.area === "gallery" && matchMedia("(max-width: 899px)").matches);
      if (tabbing.current) {
        tabbing.current = false;
        areaButtons.current[state.area]?.focus({ preventScroll: true });
      } else heading.current?.focus({ preventScroll: true });
    }
    else if (panelWasOpen.current && !isMapOpen()) areaButtons.current[state.area]?.focus({ preventScroll: true });
    panelWasOpen.current = state.panel;
  }, [state.panel, state.area, showStage]);


  useEffect(() => {
    if (state.mode === "loading" && !state.resume) {
      showStage(true);
      skipButton.current?.focus({ preventScroll: true });
    }
    else if (state.mode === "explore" && document.activeElement === document.body) (state.panel ? heading.current : areaButtons.current[state.area])?.focus({ preventScroll: true });
  // Only a change of mode should move focus here; room changes are handled above.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.mode]);

  useEffect(() => {
    if (!sceneReady || (state.mode !== "intro" && state.mode !== "explore")) return;
    try { localStorage.setItem("ab-studio-arrival-v1", "seen"); }
    catch { /* Replay remains available without storage. */ }
  }, [sceneReady, state.mode]);

  const toggleFullscreen = async () => {
    setScreenError(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await experience.current?.requestFullscreen();
      setOptionsOpen(false);
      optionsButton.current?.focus({ preventScroll: true });
    } catch { setScreenError(true); }
  };
  const enter = async (keep = false) => {
    if (state.mode === "failed") {
      try {
        const { resetStudioResources } = await import("./scene/StudioScene");
        resetStudioResources(projects);
      } catch { onFailure(); return; }
    }
    setMapOpen(false);
    setSceneReady(false);
    setOptionsOpen(false);
    setWalking(false);
    setThirdPerson(false);
    const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches || motionPaused();
    setReduced(prefersReduced);
    let returning = false;
    try { returning = localStorage.getItem("ab-studio-arrival-v1") === "seen"; }
    catch { /* Private storage can be blocked. */ }
    dispatch({ type: "enter", keep, reduced: prefersReduced || returning });
  };
  const showStill = () => { setMapOpen(false); setOptionsOpen(false); dispatch({ type: "static" }); };
  const showThreeD = () => enter(state.still);

  // Entering replaces the tall poster and grid. Re-align after the browser
  // applies scroll anchoring, but never pull a visitor back from the directory.
  useEffect(() => {
    if (!active || !sceneReady) return;
    const frame = requestAnimationFrame(() => {
      const node = stage.current;
      if (!node || document.fullscreenElement) return;
      const rect = node.getBoundingClientRect();
      const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      if (rect.bottom > innerHeight * .45 && rect.top < innerHeight * .4) {
        const offset = rect.top - Math.max(0, header);
        if (Math.abs(offset) > 1) scrollBy({ top: offset, behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [active, sceneReady]);
  const selectProject = (index: number) => setProjectIndex(index);

  const department = isDepartment(state.area) ? departments[state.area] : null;
  const walkActive = walking && state.mode === "explore" && !state.tourActive && !mapOpen && !state.panel && !state.animal;
  // Walking closes any open room, so the phone stage grows after the click and scroll anchoring can push
  // the walk controls under the fixed header. Re-align once that layout has painted, without the room-bar clamp.
  useEffect(() => {
    if (!walkActive) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const node = stage.current;
        if (!node) return;
        const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;
        const target = Math.max(parseFloat(getComputedStyle(node).scrollMarginTop) || 0, header);
        const offset = node.getBoundingClientRect().top - target;
        if (Math.abs(offset) > 8) scrollTo({ top: Math.max(0, scrollY + offset), behavior: "instant" });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [walkActive]);
  const roomNumber = areaOrder.indexOf(state.area) + 1;
  const hint = state.tour
    ? `Guided tour · room ${roomNumber} of ${areaOrder.length} · about 6.5 seconds each`
    : walking ? "WASD or arrows to move · Drag to look · Tap the floor to walk" : touch ? "Drag sideways to look around · Pinch to zoom · Swipe up or down to scroll the page" : "Drag to look around · Choose a room below · Select + for details";
  const modeNote = state.mode === "failed" ? "3D is unavailable on this device. Every room, project and service is still available with the room buttons."

    : active ? "Press Escape to close room details or pause the tour. You can scroll down to browse all nine rooms."
    : state.still ? "Still view: choose a room to see its details. Switch to 3D view whenever you like."
    : "Enter the Studio for the 3D tour, or choose a room below to read about it.";

  return <section ref={experience} className={styles.experience} aria-label="Interactive virtual studio" data-conversion-area data-panel={state.panel} data-view={active ? "3d" : "still"} data-map={mapOpen}>
    <noscript><p className={styles.accessNote}>JavaScript is off. <a href="#studio-content">Explore the projects, services and contact links below.</a></p></noscript>
    <div className={styles.stage} ref={stage} data-mode={state.mode} data-gallery={state.area === "gallery" && state.panel} data-entrance={showEntrance}>
      <Image src="/studio/studio-poster.png" alt="An original cutaway studio with brass architecture, a reception monogram, project gallery and ruby meeting lounge" width={1440} height={900} sizes="(max-width: 768px) 100vw, 1440px" className={styles.poster} preload />
      {active && <div className={styles.sceneLayer} data-ready={sceneReady} inert={!sceneReady}><SceneBoundary onFailure={onFailure}><StudioScene audio={audio} lighting={lighting} interior={interior} brightness={brightness} state={state} reduced={reduced} walking={walkActive} thirdPerson={thirdPerson} walkTarget={walkRequest?.shot === state.shot ? walkRequest.target : undefined} quality={quality} onWalkPosition={onWalkPosition} mapOpen={mapOpen} projects={projects} selectedProject={projectIndex} visible={visible} onReady={onReady} onFailure={onFailure} onSelect={onSelect} onProject={(index) => { selectProject(index); if (state.area !== "gallery" || !state.panel) onSelect("gallery"); else setCollapsed(false); }} onService={(index) => { setServiceIndex(featuredServiceIndexes[index] ?? 0); onSelect("services"); }} onManual={onManual} onArrive={onArrive} /></SceneBoundary></div>}
      {state.mode === "explore" && !state.panel && !state.animal && !state.tourActive && !state.outside &&
        !walking && !mapOpen && !optionsOpen && !localsOpen && (
          <button type="button" className={`${styles.smallButton} ${styles.walkStart}`}
            onClick={() => {
              setWalking(true);
              dispatch({ type: "walk" });
            }}>Walk inside <StudioArrow /></button>
        )}
      {walkActive && <button className={`${styles.smallButton} ${styles.walkExit}`} type="button" onClick={() => { setWalking(false); dispatch({ type: "walk" }); optionsButton.current?.focus({ preventScroll: true }); }}>Exit walk mode</button>}
      {walkActive && <div className={styles.walkMap}>
        <div className={styles.walkMapImage} aria-label={floor > 10 ? "Rooftop position map" : floor > 0 ? "Level 1 position map" : "Ground floor position map"} role="img"><span className={styles.walkMarker} ref={marker} /></div>
        <button type="button" className={styles.walkMapControl} aria-label="Walk to a point on the map. Press Enter to walk to the centre aisle." onClick={moveFromMap} />
      </div>}
      {!showEntrance && <div className={styles.stageTop}><span className={styles.edition}>AB / THE VIRTUAL STUDIO</span><Link prefetch={false} href="/" className={styles.smallButton}>Back to website <StudioArrow /></Link></div>}
      {showEntrance ? <div className={styles.entry}>
        <p className={`${styles.kicker} folio-chapter`}>AB Web Studio / Sydney</p>
        <h1>The Virtual <em>Studio</em></h1>
        <p>{state.mode === "failed" ? "3D could not load on this device. The studio’s projects, services and enquiry links are still available." : (state.still ? "Pick a room below to see its details, or switch to the 3D view." : "Explore nine rooms in 3D. Open a client project in the gallery or visit the lounge to talk through your own website.")}</p>
        {<button ref={enterButton} type="button" className={styles.primary} onClick={() => enter(state.still)}>{state.mode === "failed" ? "Try 3D again" : state.still ? "Switch to 3D view" : "Enter the Studio"} <StudioArrow /></button>}
        <a href="#studio-content" className={styles.textLink}>Explore without 3D <span aria-hidden="true">↓</span></a>
        {/* First-visit sound choice: sound starts off unless the visitor saved "on" earlier; the toggle below the stage stays in sync.
            It follows both entry paths so Enter and "Explore without 3D" stay adjacent in the tab order. */}
        {state.mode !== "failed" && sound.status !== "unsupported" && <div className={styles.entrySound} data-entry-sound>
          <span>{sound.enabled ? "Sound is on." : "Sound is off."}</span>
          <button type="button" onClick={toggleSound}>{sound.enabled ? "Turn sound off" : "Turn sound on"}</button>
        </div>}
      </div> : <h1 className="sr-only">The Virtual Studio</h1>}
      {(pendingIntro || (active && !sceneReady)) && <div className={styles.loading} data-stage={active && !sceneReady ? "loading" : state.mode}>
        <p role="status">{!sceneReady ? (state.mode === "explore" ? `Opening ${areaLabels[state.area]}…` : state.resume ? "Returning to the 3D view…" : "Preparing your studio…") : state.mode === "arrival" ? "Arriving in Sydney…" : "Welcome inside AB Web Studio"}</p>
        {sceneReady && state.mode === "intro" && <p className={styles.welcome}>“Welcome to AB Web Studio. Feel free to explore.”</p>}
        {!(state.mode === "loading" && state.resume) && (sceneReady || state.mode === "loading") && <div className={styles.loadingActions}>
          {sceneReady && state.mode === "intro" && <><button type="button" className={styles.primary} onClick={() => dispatch({ type: "skip" })}>Start exploring</button>{!reduced && <button type="button" className={`${styles.smallButton} ${styles.tourCue}`} onClick={() => dispatch({ type: "tour" })}>Take guided tour</button>}</>}
          {sceneReady && <button type="button" className={styles.smallButton} onClick={() => onSelect("gallery")}>Open gallery</button>}
          {sceneReady && state.mode === "arrival" && <button type="button" className={styles.smallButton} onClick={() => dispatch({ type: "arrivalPause" })}>{state.arrivalPaused ? "Resume arrival" : "Pause arrival"}</button>}
          {(state.mode === "loading" || state.mode === "arrival" || state.mode === "intro") && <button ref={skipButton} type="button" className={styles.smallButton} onClick={() => dispatch({ type: "skip" })}>Skip intro</button>}
        </div>}
      </div>}
      {active && sceneReady && !showBubble && <div className={styles.sceneCaption}><span>{state.outside ? "Sydney / Studio entrance" : state.mode === "arrival" ? "Sydney / Arrival" : mapOpen && state.overview ? "Studio overview" : `${String(roomNumber).padStart(2, "0")} / ${areaLabels[state.area]}`}</span>{hintOn && state.mode === "explore" && <span className={styles.hint}>{hint}</span>}</div>}
      {showBubble && <LocalBubble caption={caption} onDismiss={dismissCaption} />}
      {!active && !showEntrance && (state.panel || state.still) && <div className={styles.sceneCaption}><span>{String(roomNumber).padStart(2, "0")} / {areaLabels[state.area]}</span><button type="button" className={styles.stillSwitch} onClick={showThreeD}>Enter 3D Studio <StudioArrow /></button></div>}
    </div>
    <div className={styles.controls}>
      <nav ref={roomNav} className={styles.areaNav} aria-label="Studio rooms" onKeyDown={onRoomKey}>{areaOrder.map((area, index) => {
        const pressed = !mapOpen && !state.outside && state.area === area && (active || state.panel);
        return <button ref={(node) => { areaButtons.current[area] = node; }} key={area} type="button" aria-pressed={pressed} aria-current={pressed ? "true" : undefined} onClick={() => onSelect(area)}><span>{String(index + 1).padStart(2, "0")}</span>{areaLabels[area]}</button>;
      })}</nav>
      <p className={styles.live} aria-live="polite">{state.mode === "explore" && !state.outside ? `Now in ${areaLabels[state.area]}.` : ""}</p>
      <div className={styles.roomPicker}>
        <button type="button" onClick={() => onSelect(areaOrder[(areaOrder.indexOf(state.area) + areaOrder.length - 1) % areaOrder.length])} aria-label="Previous room">←</button>
        <select aria-label="Choose a studio room" value={state.area} onChange={event => onSelect(event.target.value as Area)}>
          {areaOrder.map((area, index) => <option key={area} value={area}>{index + 1} / {areaOrder.length} · {areaLabels[area]}</option>)}
        </select>
        <button type="button" onClick={() => onSelect(areaOrder[(areaOrder.indexOf(state.area) + 1) % areaOrder.length])} aria-label="Next room">→</button>
      </div>
    </div>
    {state.panel && <aside className={styles.panel} data-gallery={state.area === "gallery"} aria-labelledby="studio-panel-heading">
      <div className={styles.panelTop}><p className={styles.kicker}>Inside / {areaLabels[state.area]}</p>{state.area === "gallery" && <button type="button" className={styles.collapse} aria-controls="gallery-selection" aria-expanded={!collapsed} onClick={() => setCollapsed(value => !value)}>{collapsed ? "Expand" : "Fold"}</button>}<button type="button" onClick={() => dispatch({ type: "close" })} aria-label="Close room details">Close <span aria-hidden="true">×</span></button></div>
      <h2 ref={heading} tabIndex={-1} id="studio-panel-heading">{state.area === "rooftop" && state.founder ? "Founder’s office" : panelHeadings[state.area]}</h2>
      {state.area === "reception" && <ReceptionPanel />}
      {(state.area === "reception" || (state.area === "rooftop" && !state.founder)) && <button type="button" className={styles.smallButton} onClick={() => dispatch({ type: "founder" })}>Visit founder’s office</button>}
      {state.area === "gallery" && <div id="gallery-selection" data-folded={collapsed}><GalleryPanel projects={projects} index={projectIndex} onIndex={selectProject} /></div>}
      {state.area === "services" && <ServicesPanel services={services} index={serviceIndex} onIndex={setServiceIndex} />}
      {state.area === "consultation" && <ConsultationPanel />}
      {department && <>
        {state.area === "rooftop" && state.founder ? <><p>Abubakar Asif founded AB Web Studio and is its lead developer.</p><Link prefetch={false} href="/about" className={styles.textLink}>Meet the studio</Link></> : <p>{department.copy}</p>}
        <div className={styles.actions}>
          {department.service && <Link prefetch={false} href={department.service} className={styles.textLink}>View service details</Link>}
          {state.area === "development" && <button type="button" className={styles.smallButton} onClick={() => onSelect("gallery")}>Explore real projects</button>}
          <Link prefetch={false} href="/contact#project-enquiry" className={styles.primary}>Start a project <StudioArrow /></Link>
        </div>
      </>}
    </aside>}
    <div className={styles.controls}>
      <div className={styles.extras}>
        <button ref={localsButton} type="button" className={styles.localsToggle} aria-expanded={localsOpen} aria-controls="studio-locals" onClick={() => setLocalsOpen((open) => !open)}>Meet the locals <span aria-hidden="true">{localsOpen ? "−" : "+"}</span></button>
        <SoundControls sound={sound} onToggle={toggleSound} onVolume={(volume) => { audio.setVolume(volume); audio.play("select"); }} />
      </div>
      <LocalsPanel open={localsOpen} selected={selectedAnimal} caption={caption} bubbles={bubblesOn} active={active} onPick={pickAnimal} onInteract={interact} onBubbles={setBubblesOn} />
      <div className={styles.secondaryControls}>
        {active && !reduced && (state.tourActive
          ? <div className={styles.tour} role="group" aria-label="Guided tour">
            <span className={styles.tourStatus} role="status">Tour · {areaLabels[state.area]} · {roomNumber} of {areaOrder.length}{state.tour ? "" : " · paused"}</span>
            <button type="button" onClick={() => onView("tour")}>{state.tour ? "Pause tour" : "Resume tour"}</button>
            <button type="button" onClick={() => onView("tourStop")}>Stop tour</button>
          </div>
          : <button type="button" onClick={() => onView("tour")}>Guided tour <span aria-hidden="true">▷</span></button>)}
        <button ref={mapButton} type="button" className={styles.optionsToggle} disabled={pendingIntro} aria-expanded={mapOpen} aria-controls="studio-floor-plan" onClick={toggleMap}>Studio map <span aria-hidden="true">{mapOpen ? "−" : "+"}</span></button>
        <button ref={optionsButton} type="button" className={styles.optionsToggle} aria-expanded={optionsOpen} aria-controls="studio-view-options" onClick={() => setOptionsOpen((open) => !open)}>View options <span aria-hidden="true">{optionsOpen ? "−" : "+"}</span></button>
        <Link prefetch={false} href="/contact#project-enquiry" className={styles.quote}>Start a project <StudioArrow /></Link>
      </div>
      <div id="studio-floor-plan" className={styles.floorPlan} role="group" aria-label="Studio floor plan" hidden={!mapOpen}>
        <div className={styles.floorPlanHead}>
          <p>Lift directory · choose a room</p>
          <button type="button" onClick={closeMap} aria-label="Close studio map">Close <span aria-hidden="true">×</span></button>
        </div>
        <div className={styles.floorRooms}>
          {mapRooms.map((area, index) => (
            <button key={area} ref={index === 0 ? firstMapRoom : undefined} type="button" aria-current={area === state.area ? "location" : undefined} onClick={() => {
              if (state.panel && state.area === area) heading.current?.focus({ preventScroll: true });
              onSelect(area);
            }}>
              <span aria-hidden="true">{String(areaOrder.indexOf(area) + 1).padStart(2, "0")}</span>
              {areaLabels[area]}
            </button>
          ))}
        </div>
        <span className={styles.floorEntry}>Sydney street entrance</span>
      </div>
      <div id="studio-view-options" className={styles.options} role="group" aria-label="View options" hidden={!optionsOpen}>
        <div className={styles.modeSwitch} role="group" aria-label="Display mode">
          <button type="button" aria-pressed={active} disabled={active} onClick={showThreeD}>3D view</button>
          <button type="button" aria-pressed={!active} onClick={showStill}>Still view</button>
        </div>
        {active && <>
          <label className={styles.quality}>Harbour light<select value={lighting} onChange={(event) => setLighting(event.target.value as HarbourLight)}>
            <option value="day">Day</option><option value="golden">Golden hour</option>
            <option value="dusk">Blue hour</option><option value="night">Night</option>
          </select></label>
          <label className={styles.quality}>Interior palette
            <select value={interior} onChange={(event) => setInterior(event.target.value as InteriorLight)}>
              <option value="harbour">Harbour glow</option>
              <option value="warm">Warm brass</option>
              <option value="cool">Cool daylight</option>
            </select>
          </label>
          <label className={styles.dimmer}>
            Room lights · {brightness}%
            <input type="range" aria-label="Room light intensity" aria-valuetext={`${brightness}%`}
              min={0} max={150} step={5} value={brightness} onChange={(event) => setBrightness(event.target.valueAsNumber)} />
          </label>
          {typeof document !== "undefined" && document.fullscreenEnabled && <button type="button" onClick={toggleFullscreen}>{fullscreen ? "Exit fullscreen" : "Enter fullscreen"}</button>}
          {screenError && <span role="status">Fullscreen is unavailable. You can keep exploring here.</span>}
          <label className={styles.quality}>Graphics quality<select value={quality} onChange={(event) => setQuality(event.target.value as Tier | "auto")}><option value="auto">Automatic</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="ultra">Ultra</option></select></label>
          <button type="button" aria-pressed={walking} onClick={() => { setWalking(!walking); setOptionsOpen(false); stage.current?.scrollIntoView({ block: "start", behavior: "instant" }); dispatch({ type: "walk" }); }}>{walking ? "Return to orbit view" : "Free exploration"}</button>
          {walkActive && <button type="button" aria-pressed={thirdPerson} onClick={() => {
            setThirdPerson((previous) => !previous);
            setOptionsOpen(false);
            stage.current?.scrollIntoView({ block: "start", behavior: "instant" });
            stage.current?.querySelector("canvas")?.focus({ preventScroll: true });
          }}>Third-person camera</button>}
          {!reduced && <button type="button" onClick={() => { setOptionsOpen(false); setWalking(false); stage.current?.scrollIntoView({ block: "start", behavior: "instant" }); dispatch({ type: "replay" }); }}>Replay arrival</button>}
          <button type="button" onClick={() => onView("reset")}>Reset view<small>Re-frames the current room</small></button>
          <button type="button" onClick={() => onView("entrance")}>Back to entrance<small>Shows the street outside the studio</small></button>
        </>}
        <p>{active ? hint : "Still view shows each room as an image with all of its details."}</p>
      </div>
      <p className={styles.accessNote} role={state.mode === "failed" ? "status" : undefined}>{modeNote}</p>
    </div>
  </section>;
}
