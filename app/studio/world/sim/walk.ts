import type { Area } from "../../studio-state";
import { departments, isDepartment } from "../../departments";
import { layout } from "../world-layout";
import { STAFF_OBSTACLES } from "./staff-behavior";

export type WalkPoint = { x: number; z: number };
type Footprint = readonly [minX: number, maxX: number, minZ: number, maxZ: number];
type WalkArea = { bounds: Footprint; obstacles: Footprint[] };

const visitorRadius = .28;
const cornerClearance = .04;
const doorLeft = layout.door.x - layout.door.width / 2;
const doorRight = layout.door.x + layout.door.width / 2;
const raisedBounds: Footprint = [-10.5, 10.5, -8, 8];
const occupiedStations = new Set(["designer-desk+chair", "developer", "review-display"]);

function walkArea(bounds: Footprint, fixtures: readonly Footprint[]): WalkArea {
  return {
    bounds,
    obstacles: fixtures.map(([minX, maxX, minZ, maxZ]) =>
      [minX - visitorRadius, maxX + visitorRadius, minZ - visitorRadius, maxZ + visitorRadius]),
  };
}

const ground = walkArea([-10.65, 10.65, -7.68, layout.road.z0 - visitorRadius], [
  [-11.4, doorLeft + .06, layout.facadeZ - .06, layout.facadeZ + .06],
  [doorRight - .06, 11.4, layout.facadeZ - .06, layout.facadeZ + .06],
  ...[-7, -3].map((x): Footprint => [x - .08, x + .08, 2.52, 2.68]), // Reception arch posts.
  [-6.95, -3.05, 1.27, 1.39], // Fluted reception screen.
  [-7.8, -3.4, 3.095, 3.945], // Work surface behind reception.
  [-7.9, -2.1, 3.8, 4.7], // Reception counter.
  [-9.79, -7.41, 5.16, 6.64], // Angled reception bench.
  [-10.45, .65, -5.25, -4.55], // Exhibition screens and stands.
  [1.25, 8.68, .25, .35], // Glazed atelier partition.
  [3.8, 7.4, 2.5, 6.1], // Meeting table.
  [2.5, 3.85, 3.65, 4.95], // Meeting chairs.
  [7.35, 8.7, 3.65, 4.95],
  [4.95, 6.25, 1.2, 2.57],
  [4.95, 6.25, 6.03, 7.4],
  ...[2.2, 4.4, 6.6, 8.8].map((x): Footprint => [x - .7, x + .7, -5.1, -3.7]),
  ...[-10.5, 10.5].flatMap((x) => [-7.8, 7.8].map((z): Footprint =>
    [x - .12, x + .12, z - .12, z + .12])),
  [-.12, .12, -7.92, -7.68],
  ...STAFF_OBSTACLES.filter(({ id }) => occupiedStations.has(id)).map((obstacle): Footprint =>
    obstacle.kind === "rect"
      ? [obstacle.x0, obstacle.x1, obstacle.z0, obstacle.z1]
      : [obstacle.x - obstacle.r, obstacle.x + obstacle.r, obstacle.z - obstacle.r, obstacle.z + obstacle.r]),
]);
const levelOne = walkArea(raisedBounds, Object.values(departments)
  .filter((room) => room.floor === 6)
  .flatMap(({ x, z }): Footprint[] => [
    [x - 3.33, x + 3.33, z - 2.16, z - 1.39],
    [x - 3.2, x - 1.35, z - 1.46, z + .4],
    [x + 1.35, x + 3.2, z - 1.46, z + .4],
  ]));
const terrace = walkArea(raisedBounds, [
  // The glazed study is open towards the terrace entrance only.
  [-9.63,-3.37,1.06,1.16], [-9.65,-9.55,1.1,6.6], [-3.45,-3.35,1.1,6.6],
  [-4.23,-3.53,1.22,1.98],
  [-8.1,-4.9,1.45,3.25], [-9.7,-8.35,.78,1.22], [-9.55,-8.55,3.55,4.55],
  [-2.25, 2.25, -5.13, -4.07],
  ...[-6.8, 6.8].flatMap((x): Footprint[] => [
    [x - 2.1, x + 2.1, -5.2, -4.11],
    [x - 1.03, x + 1.03, -3.66, -2.6],
  ]),
  ...[-8.42, 8.42].map((x): Footprint => [x - .463, x + .463, -5.614, -5.042]),
]);

function getWalkArea(floor: number) {
  return floor > 10 ? terrace : floor > 0 ? levelOne : ground;
}

export function walkBounds(floor = 0) {
  return getWalkArea(floor).bounds;
}

function contains({ x, z }: WalkPoint, [minX, maxX, minZ, maxZ]: Footprint) {
  return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
}

function canOccupy(point: WalkPoint, area: WalkArea) {
  return contains(point, area.bounds) && !area.obstacles.some((obstacle) => contains(point, obstacle));
}

export function isWalkable(point: WalkPoint, floor = 0): boolean {
  return canOccupy(point, getWalkArea(floor));
}

// Clip each segment axis to the obstacle slabs. An overlap within [0, 1] is a collision.
function obstacleEntry(start: WalkPoint, end: WalkPoint, [minX, maxX, minZ, maxZ]: Footprint) {
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  if (dx === 0 && (start.x < minX || start.x > maxX)) return Infinity;
  if (dz === 0 && (start.z < minZ || start.z > maxZ)) return Infinity;
  const txMin = dx === 0 ? -Infinity : ((dx > 0 ? minX : maxX) - start.x) / dx;
  const txMax = dx === 0 ? Infinity : ((dx > 0 ? maxX : minX) - start.x) / dx;
  const tzMin = dz === 0 ? -Infinity : ((dz > 0 ? minZ : maxZ) - start.z) / dz;
  const tzMax = dz === 0 ? Infinity : ((dz > 0 ? maxZ : minZ) - start.z) / dz;
  const entry = Math.max(txMin, tzMin, 0);
  return entry <= Math.min(txMax, tzMax, 1) ? entry : Infinity;
}

export function walkCameraClearance(start: WalkPoint, end: WalkPoint, floor = 0): number {
  const area = getWalkArea(floor);
  if (!canOccupy(start, area) || !Number.isFinite(end.x) || !Number.isFinite(end.z)) return 0;
  const [minX, maxX, minZ, maxZ] = area.bounds;
  let fraction = Infinity;
  if (end.x < minX || end.x > maxX) fraction = Math.min(fraction, ((end.x < minX ? minX : maxX) - start.x) / (end.x - start.x));
  if (end.z < minZ || end.z > maxZ) fraction = Math.min(fraction, ((end.z < minZ ? minZ : maxZ) - start.z) / (end.z - start.z));
  for (const obstacle of area.obstacles) fraction = Math.min(fraction, obstacleEntry(start, end, obstacle));
  return fraction <= 1 ? Math.max(0, fraction - .01) : 1;
}

export function planWalkRoute(start: WalkPoint, goal: WalkPoint, floor = 0): WalkPoint[] | null {
  const area = getWalkArea(floor);
  if (!canOccupy(start, area) || !canOccupy(goal, area)) return null;
  const clear = (from: WalkPoint, to: WalkPoint) =>
    area.obstacles.every((obstacle) => obstacleEntry(from, to, obstacle) === Infinity);
  if (clear(start, goal)) return [goal];

  const corners = area.obstacles.flatMap(([minX, maxX, minZ, maxZ]) =>
    [minX - cornerClearance, maxX + cornerClearance].flatMap((x) =>
      [minZ - cornerClearance, maxZ + cornerClearance].map((z) => ({ x, z }))));
  const nodes = [start, goal, ...corners.filter((point) => canOccupy(point, area))];
  const distances = Array<number>(nodes.length).fill(Infinity);
  const previous = Array<number>(nodes.length).fill(-1);
  const visited = Array<boolean>(nodes.length).fill(false);
  distances[0] = 0;

  // Find the shortest route on the visibility graph of walkable corners.
  for (let step = 0; step < nodes.length; step++) {
    let current = -1;
    let closest = Infinity;
    for (let index = 0; index < nodes.length; index++) {
      if (!visited[index] && distances[index] < closest) {
        current = index;
        closest = distances[index];
      }
    }
    if (current === -1 || current === 1) break;
    visited[current] = true;
    const from = nodes[current];
    for (let index = 1; index < nodes.length; index++) {
      if (visited[index]) continue;
      const to = nodes[index];
      const distance = closest + Math.hypot(to.x - from.x, to.z - from.z);
      if (distance >= distances[index] || !clear(from, to)) continue;
      distances[index] = distance;
      previous[index] = current;
    }
  }
  if (previous[1] === -1) return null;
  const route: WalkPoint[] = [];
  for (let index = 1; index !== 0; index = previous[index]) route.push(nodes[index]);
  return route.reverse();
}

// Integrate the exponential velocity curve, not just its end-of-frame sample.
// This keeps travel and stopping distance consistent across adaptive frame rates.
export function walkStride(vx: number, vz: number, targetX: number, targetZ: number, dt: number) {
  const stopping = targetX === 0 && targetZ === 0;
  const reversing = vx * targetX + vz * targetZ < 0;
  const response = stopping ? 24 : reversing ? 20 : 12;
  const blend = -Math.expm1(-response * dt);
  const travel = blend / response;
  return {
    vx: vx + (targetX - vx) * blend,
    vz: vz + (targetZ - vz) * blend,
    x: targetX * dt + (vx - targetX) * travel,
    z: targetZ * dt + (vz - targetZ) * travel,
  };
}

export function moveVisitor(start: WalkPoint, delta: WalkPoint, floor = 0): WalkPoint {
  if (!isWalkable(start, floor) || !Number.isFinite(delta.x) || !Number.isFinite(delta.z)) return start;
  const extent = Math.max(1, Math.hypot(delta.x, delta.z) / 30);
  const dx = delta.x / extent, dz = delta.z / extent;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .09));
  let { x, z } = start;
  for (let i = 0; i < steps; i++) {
    if (isWalkable({ x: x + dx / steps, z }, floor)) x += dx / steps;
    if (isWalkable({ x, z: z + dz / steps }, floor)) z += dz / steps;
  }
  return { x, z };
}

const anchors: Record<Exclude<Area, keyof typeof departments>, WalkPoint> = {
  reception: { x: -1.4, z: 6.6 }, gallery: { x: -4.9, z: -.7 },
  services: { x: 5.5, z: -2.2 }, consultation: { x: 1.6, z: 7.35 },
};

export function walkAnchor(area: Area, outside = false): WalkPoint {
  if (outside) return { x: layout.door.x, z: 11 };
  if (isDepartment(area)) return { x: departments[area].x, z: departments[area].z + 2.3 };
  return { ...anchors[area] };
}
