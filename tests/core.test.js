import { test } from "node:test";
import assert from "node:assert/strict";
import { rgbToLab, measurePatch, patchProblem } from "../src/color.js";
import { readSignals, SIGNALS } from "../src/signals.js";
import { assess, PHOTO_CAP } from "../src/engine.js";
import { NUTRIENTS, QUESTIONS, OTHER_CAUSES } from "../src/knowledge.js";

const near = (x, y, tol = 0.1) => assert.ok(Math.abs(x - y) < tol, `${x} is not near ${y}`);
const image = (paint, size = 60) => {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) data.set([...paint(i % size, (i / size) | 0), 255], i * 4);
  return { data, width: size, height: size };
};
const patch = (rgb) => measurePatch(image(() => rgb), 30, 30, 12);

test("Lab conversion matches reference values", () => {
  const white = rgbToLab(255, 255, 255), red = rgbToLab(255, 0, 0);
  near(white.L, 100); near(white.a, 0); near(white.b, 0);
  near(red.L, 53.24); near(red.a, 80.09); near(red.b, 67.2);
});
test("flat patches are smooth, noisy patches are rough", () => {
  near(patch([200, 150, 130]).roughness, 0, 0.001);
  const noisy = measurePatch(image((x, y) => ((x + y) % 2 ? [220, 170, 150] : [180, 130, 110])), 30, 30, 12);
  assert.ok(noisy.roughness > 5);
});
test("bad patches are rejected with a reason", () => {
  assert.match(patchProblem(patch([255, 255, 255])), /bright/);
  assert.match(patchProblem(patch([6, 6, 6])), /dark/);
  assert.match(patchProblem(patch([60, 90, 200]), { expectSkin: true }), /skin/);
  assert.match(patchProblem(measurePatch(image((x) => (x < 30 ? [230, 180, 160] : [60, 40, 30])), 30, 30, 12)), /edge/);
  assert.equal(patchProblem(null).startsWith("Too close"), true);
});
test("light, medium and deep skin all pass the quality check", () => {
  for (const rgb of [[241, 205, 184], [198, 134, 104], [141, 85, 54], [84, 50, 36], [58, 36, 28]])
    assert.equal(patchProblem(patch(rgb), { expectSkin: true }), null, String(rgb));
});
test("pale lips flag by contrast, on light and deep skin alike", () => {
  const flag = (cheek, lip) => readSignals({ cheek: patch(cheek), lip: patch(lip) }).find((s) => s.id === "photo_pale_lips").flagged;
  assert.equal(flag([225, 180, 158], [196, 112, 108]), false);
  assert.equal(flag([225, 180, 158], [222, 178, 160]), true);
  assert.equal(flag([95, 60, 44], [128, 62, 58]), false);
  assert.equal(flag([95, 60, 44], [98, 64, 50]), true);
});
test("signals need every point they compare", () => {
  assert.deepEqual(readSignals({ lip: patch([200, 120, 110]) }), []);
});
test("photos alone never get past 'few signs'", () => {
  const { results } = assess([], SIGNALS.map((s) => s.id));
  assert.ok(results.length);
  for (const r of results) { assert.equal(r.band, "weak"); assert.ok(r.score <= PHOTO_CAP + 1e-9); }
});
test("a classic iron picture ranks iron first", () => {
  const { results } = assess(["pale", "tired", "ice", "heavy_periods"]);
  assert.equal(results[0].nutrient.id, "iron"); assert.equal(results[0].band, "strong");
});
test("one kind of evidence cannot reach 'worth testing'", () => {
  const { results } = assess(["pale", "spoon_nails", "brittle_nails", "mouth_cracks"]);
  assert.equal(results[0].nutrient.id, "iron"); assert.equal(results[0].band, "some");
});
test("urgent symptoms raise advice; no answers give no results", () => {
  assert.equal(assess(["chest_pain"]).urgent.length, 1);
  assert.deepEqual(assess([]), { urgent: [], results: [] });
});
test("knowledge base has no dangling ids", () => {
  const ids = new Set([...SIGNALS.map((s) => s.id), ...QUESTIONS.flatMap((g) => g.items.map(([id]) => id))]);
  for (const n of NUTRIENTS) for (const id of Object.keys(n.evidence)) assert.ok(ids.has(id), `${n.id}: ${id}`);
  for (const id of Object.keys(OTHER_CAUSES)) assert.ok(ids.has(id), id);
});
