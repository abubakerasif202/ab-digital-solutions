// "The smallest move in Adelaide": every sprite position is a pure function of time and measured geometry.

export const DURATION = 6400;

export interface Rect { x: number; y: number; w: number; h: number }

export interface Geometry {
  scale: number;
  ground: number;
  phoneEdge: number;
  berryHomeY: number;
  landX: number;
  /** Truck positions are the x of its rear (left) end; it faces right. */
  startX: number;
  startY: number;
  loadX: number;
  dockX: number;
  punnetX: number;
  tyreX: number;
  tyreFromX: number;
}

export const TRUCK_LENGTH = 150;
export const WHEEL_RADIUS = 14;
export const BERRY_RADIUS = 11;

/** Wide: the truck reverses out of the MRK preview and delivers at the tyre preview. */
export function wideGeometry(fresh: Rect, phone: Rect, mrk: Rect, tyres: Rect): Geometry {
  const scale = Math.min(1.3, Math.max(0.7, fresh.h / 420));
  const ground = fresh.y + fresh.h - 18;
  const phoneEdge = phone.x + phone.w;
  const gap = fresh.x + fresh.w - phoneEdge;
  const landX = phoneEdge + gap * 0.28;
  const loadX = landX + 46 * scale;
  const dockX = tyres.x + tyres.w * 0.14;
  const punnetX = dockX + (TRUCK_LENGTH + 44) * scale;
  return {
    scale,
    ground,
    phoneEdge,
    berryHomeY: phone.y + phone.h * 0.62,
    landX,
    startX: mrk.x + mrk.w * 0.36,
    startY: mrk.y + mrk.h - 8,
    loadX,
    dockX,
    punnetX,
    tyreX: punnetX + 44 * scale,
    tyreFromX: tyres.x + tyres.w + 40,
  };
}

/** Narrow: the whole story fits inside the Fresh Stop artwork. */
export function narrowGeometry(fresh: Rect, phone: Rect): Geometry {
  const scale = Math.min(0.72, Math.max(0.52, fresh.w / 540));
  const ground = fresh.y + fresh.h - 12;
  const landX = fresh.x + fresh.w * 0.17;
  const loadX = landX + 30 * scale;
  const dockX = fresh.x + fresh.w * 0.3;
  const punnetX = Math.min(dockX + (TRUCK_LENGTH + 40) * scale, fresh.x + fresh.w - 62 * scale);
  return {
    scale,
    ground,
    phoneEdge: phone.x,
    berryHomeY: phone.y + phone.h * 0.7,
    landX,
    startX: fresh.x + fresh.w + 30,
    startY: ground,
    loadX,
    dockX,
    punnetX,
    tyreX: punnetX + 36 * scale,
    tyreFromX: fresh.x + fresh.w + 30,
  };
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Progress of the window [from, to] in seconds. */
const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const arc = (p: number, height: number) => 4 * height * p * (1 - p);

export interface Pose {
  berry: { x: number; y: number; squash: number; rotate: number; peeking: boolean; visible: boolean };
  shadow: { x: number; size: number };
  truck: { x: number; y: number; visible: boolean; tilt: number; sink: number; wheel: number; lift: number; reversing: boolean };
  tyre: { x: number; angle: number; squash: number; visible: boolean };
  punnet: boolean;
  leaf: { progress: number; visible: boolean };
  caption: boolean;
  stamp: number;
}

export function pose(ms: number, g: Geometry, direction: 1 | -1 = 1): Pose {
  const t = Math.min(DURATION, Math.max(0, ms)) / 1000;
  const s = g.scale;
  const r = BERRY_RADIUS * s;
  const deck = 30 * s;

  // Truck: reverse off the preview ledge, overshoot, wait, correct, then drive forward.
  let x = g.startX;
  let y = g.startY;
  if (t >= 1.35) {
    const back = easeInOut(span(t, 1.35, 1.95));
    const over = g.loadX - 12 * s;
    x = mix(g.startX, over, back);
    const drop = span(t, 1.55, 1.95);
    y = mix(g.startY, g.ground, drop * drop) - arc(span(t, 1.35, 1.75), 12 * s);
    if (t >= 2.05) x = mix(over, g.loadX, easeOut(span(t, 2.05, 2.2)));
  }
  if (t >= 3.1) x = mix(g.loadX, g.dockX, easeInOut(span(t, 3.1, 4.4)));
  const wheel = ((x - (t >= 3.1 ? g.loadX : g.startX)) / (WHEEL_RADIUS * s)) * (180 / Math.PI);
  const landing = arc(span(t, 1.95, 2.15), 5 * s);
  const loaded = span(t, 2.9, 3.05);
  const sink = landing + 6 * s * loaded * (1 - span(t, 4.55, 4.8));
  const tilt = arc(span(t, 4.4, 4.75), 4);
  const lift = t < 2.75 ? easeInOut(span(t, 2.2, 2.55)) : 1 - easeInOut(span(t, 2.8, 3.05));

  // Berry: two rocks, a pause, pop free, two diminishing bounces, ride, launch, punnet.
  const homeX = g.phoneEdge - direction * 1;
  let bx = homeX;
  let by = g.berryHomeY;
  let squash = 1;
  let rotate = 0;
  if (t < 0.6) {
    rotate = t < 0.4 ? Math.sin((t / 0.4) * Math.PI * 4) * 16 : 0;
    bx += rotate * 0.18;
  } else if (t < 1.35) {
    const fall = span(t, 0.6, 0.98);
    bx = mix(homeX, g.landX, span(t, 0.6, 1.35));
    if (t < 0.98) by = mix(g.berryHomeY, g.ground - r, fall * fall) - arc(fall, 40 * s);
    else if (t < 1.2) by = g.ground - r - arc(span(t, 0.98, 1.2), 22 * s);
    else by = g.ground - r - arc(span(t, 1.2, 1.35), 7 * s);
    squash = 1 - 0.28 * arc(span(t, 0.94, 1.04), 1) - 0.14 * arc(span(t, 1.17, 1.24), 1);
    rotate = (bx - homeX) * 3;
  } else {
    const liftX = x - 14 * s;
    bx = g.landX;
    by = g.ground - r;
    if (t >= 2.55) {
      const roll = easeInOut(span(t, 2.55, 2.8));
      bx = mix(g.landX, liftX, roll);
      rotate = roll * 240;
    }
    if (t >= 2.8) {
      bx = liftX;
      by = mix(g.ground - r, g.ground - deck - r, 1 - lift) + sink;
    }
    const launchX = g.dockX - 14 * s;
    const bumperX = g.tyreX - 10 * s;
    const bumperY = g.ground - 46 * s;
    if (t >= 4.55) {
      const fly = span(t, 4.55, 4.95);
      bx = mix(launchX, bumperX, fly);
      by = mix(g.ground - deck - r, bumperY, fly) - arc(fly, 90 * s);
      rotate = fly * 540;
    }
    if (t >= 4.95) {
      const drop = span(t, 4.95, 5.25);
      bx = mix(bumperX, g.punnetX, drop);
      by = mix(bumperY, g.ground - 16 * s, drop * drop) - arc(drop, 26 * s);
      rotate = 540 + drop * 180;
    }
  }

  const tyreIn = easeOut(span(t, 3.5, 4.3));
  const tyreX = mix(g.tyreFromX, g.tyreX, tyreIn);
  const grounded = t >= 0.6 && t < 2.8;

  return {
    berry: { x: bx, y: by, squash, rotate, peeking: t < 0.72, visible: true },
    shadow: { x: bx, size: grounded ? clamp(1 - (g.ground - r - by) / (90 * s)) : 0 },
    truck: { x, y, visible: t >= 1.35, tilt, sink, wheel, lift, reversing: t >= 1.35 && t < 2.2 },
    tyre: { x: tyreX, angle: ((tyreX - g.tyreX) / (20 * s)) * (180 / Math.PI), squash: 1 - 0.18 * arc(span(t, 4.9, 5.1), 1), visible: t >= 3.5 },
    punnet: t >= 3.9,
    leaf: { progress: span(t, 5.25, 6.1), visible: t >= 5.25 },
    caption: t >= 2.6 && t < 3.6,
    stamp: easeOut(span(t, 5.45, 5.7)),
  };
}
