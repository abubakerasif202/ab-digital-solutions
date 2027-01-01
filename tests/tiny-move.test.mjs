import assert from "node:assert/strict";
import test from "node:test";
import { DURATION, narrowGeometry, pose, wideGeometry } from "../app/components/home/tiny-move/story.ts";

const fresh = { x: 0, y: 0, w: 540, h: 500 };
const phone = { x: 160, y: 20, w: 220, h: 450 };
const wide = wideGeometry(fresh, phone, { x: 560, y: 0, w: 660, h: 220 }, { x: 560, y: 300, w: 660, h: 200 });
const narrow = narrowGeometry({ x: 0, y: 0, w: 342, h: 460 }, { x: 75, y: 18, w: 192, h: 412 });

for (const [name, g, right] of [["wide", wide, 1220], ["narrow", narrow, 342]]) {
  test(`tiny move (${name}): starts at rest, delivers into the punnet and stays in frame`, () => {
    const start = pose(0, g);
    assert.equal(start.truck.visible, false);
    assert.equal(start.tyre.visible, false);
    assert.equal(start.stamp, 0);
    const end = pose(DURATION, g);
    assert.ok(Math.abs(end.berry.x - g.punnetX) < 0.5, "berry ends in the punnet");
    assert.ok(Math.abs(end.berry.y - (g.ground - 16 * g.scale)) < 0.5);
    assert.equal(end.stamp, 1);
    assert.ok(g.punnetX < right && g.tyreX < right, "punnet and tyre are inside the artwork");
  });

  test(`tiny move (${name}): nothing teleports between frames and wheels follow distance`, () => {
    let previous = pose(0, g);
    for (let ms = 16; ms <= DURATION; ms += 16) {
      const next = pose(ms, g);
      assert.ok(Math.hypot(next.berry.x - previous.berry.x, next.berry.y - previous.berry.y) < 24, `berry jumps at ${ms}ms`);
      previous = next;
    }
    const a = pose(3400, g).truck;
    const b = pose(3900, g).truck;
    assert.ok(Math.abs((b.wheel - a.wheel) - ((b.x - a.x) / (14 * g.scale)) * (180 / Math.PI)) < 1e-6);
  });
}
