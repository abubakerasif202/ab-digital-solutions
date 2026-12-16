import assert from "node:assert/strict";
import { test } from "node:test";
import { isWalkable, planWalkRoute, walkAnchor, walkCameraClearance, walkStride } from "../app/studio/world/sim/walk.ts";
import { departments } from "../app/studio/departments.ts";
import { layout } from "../app/studio/world/world-layout.ts";

function assertWalkableRoute(start, goal, floor, route) {
  assert.ok(route);
  assert.deepEqual(route.at(-1), goal);
  let previous = start;
  for (const point of route) {
    const steps = Math.max(1, Math.ceil(Math.hypot(point.x - previous.x, point.z - previous.z) / .035));
    for (let step = 1; step <= steps; step++) {
      const fraction = step / steps;
      const position = {
        x: previous.x + (point.x - previous.x) * fraction,
        z: previous.z + (point.z - previous.z) * fraction,
      };
      assert.ok(isWalkable(position, floor), JSON.stringify(position));
    }
    previous = point;
  }
}

test("clear tap destinations use a direct route", () => {
  const start = walkAnchor("reception");
  const goal = { x: 1, z: 7 };
  assert.deepEqual(planWalkRoute(start, goal), [goal]);
});

test("tap routing detours around the reception counter", () => {
  const start = { x: -5, z: 6 };
  const goal = { x: -5, z: 0 };
  const route = planWalkRoute(start, goal);
  assertWalkableRoute(start, goal, 0, route);
  assert.ok(route.length > 1);
});

test("a tap across the facade routes through the opening", () => {
  const start = { x: 4, z: 8 };
  const goal = { x: 4, z: 11 };
  const route = planWalkRoute(start, goal);
  assertWalkableRoute(start, goal, 0, route);
  const [before, after] = [start, ...route].reduce((crossing, point, index, vertices) =>
    index > 0 && vertices[index - 1].z < layout.facadeZ && point.z >= layout.facadeZ
      ? [vertices[index - 1], point]
      : crossing, []);
  const ratio = (layout.facadeZ - before.z) / (after.z - before.z);
  const crossingX = before.x + (after.x - before.x) * ratio;
  assert.ok(Math.abs(crossingX - layout.door.x) < layout.door.width / 2 - .28);
});

test("upper-floor routes avoid furnished display bays and rooftop seating", () => {
  const room = departments.development;
  const start = { x: room.x - 2, z: room.z + 1 };
  const goal = { x: room.x - 2, z: room.z - 2.85 };
  const upperRoute = planWalkRoute(start, goal, room.floor);
  assertWalkableRoute(start, goal, room.floor, upperRoute);
  assert.ok(upperRoute.length > 1);
  const roofStart = { x: -6.8, z: 0 };
  const roofGoal = { x: -6.8, z: -6.5 };
  const roofRoute = planWalkRoute(roofStart, roofGoal, departments.rooftop.floor);
  assertWalkableRoute(roofStart, roofGoal, departments.rooftop.floor, roofRoute);
  assert.ok(roofRoute.length > 1);
});

test("invalid and blocked taps are rejected, and every elevated spawn is walkable", () => {
  const start = walkAnchor("reception");
  for (const goal of [{ x: -5, z: 4.2 }, { x: 0, z: 12.1 }, { x: NaN, z: 0 }]) {
    assert.equal(planWalkRoute(start, goal), null);
  }
  for (const [name, { floor }] of Object.entries(departments)) {
    assert.ok(isWalkable(walkAnchor(name), floor), name);
  }
});

test("third-person boom retracts before fixtures and the roof edge", () => {
  const nearCounter = { x: -5, z: 6 };
  const acrossCounter = { x: -5, z: 3 };
  const counterFraction = walkCameraClearance(nearCounter, acrossCounter);
  assert.ok(counterFraction > 0 && counterFraction < .34);
  assert.ok(isWalkable({ x: -5, z: nearCounter.z + (acrossCounter.z - nearCounter.z) * counterFraction }));
  assert.equal(walkCameraClearance(nearCounter, { x: -2, z: 7 }), 1);
  const roof = departments.rooftop.floor;
  const edgeFraction = walkCameraClearance({ x: 0, z: 7 }, { x: 0, z: 10 }, roof);
  assert.ok(edgeFraction > .3 && edgeFraction < 1 / 3);
  assert.equal(walkCameraClearance({ x: 0, z: 8.5 }, { x: 0, z: 10 }, roof), 0);
});

test("walk stride maintains distance across frame rates and brakes promptly", () => {
  for (const fps of [24, 60, 120]) {
    let speed = 0;
    let distance = 0;
    for (let i = 0; i < fps; i++) {
      const stride = walkStride(speed, 0, 3.1, 0, 1 / fps);
      speed = stride.vx;
      distance += stride.x;
    }
    assert.ok(Math.abs(distance - 2.84167) < .00001);
    const brake = walkStride(speed, 0, 0, 0, .25);
    assert.ok(brake.vx < .01 && brake.x < .13);
    assert.ok(walkStride(0, speed, 0, -3.1, .04).vz < 0);
  }
});
