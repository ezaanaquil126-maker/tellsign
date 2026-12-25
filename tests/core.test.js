import { test } from "node:test";
import assert from "node:assert/strict";
import { averagePatches, rgbToLab, measurePatch, patchProblem } from "../src/color.js";
import { readSignals, SIGNALS, VIEWS } from "../src/signals.js";
import { framingProblem, placeFace, placeHand } from "../src/landmarks.js";
import { MESH } from "./fixtures/landmarks.js";
import { lowHbScore } from "../src/hemoglobin.js";
import { MODEL } from "../src/model.js";
import { PATIENTS } from "./fixtures/patients.js";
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

const points = (list) => list.map(([x, y]) => ({ x, y: y / 1.25 }));
const face = points(MESH.face), hand = points(MESH.hand);

test("face spots land in the right order and stay symmetrical", () => {
  const { sites, radius } = placeFace(face, 720, 900);
  assert.ok(sites.undereye[0][1] < sites.cheek[0][1] && sites.cheek[0][1] < sites.lip[0][1]);
  assert.ok(sites.cheek[0][0] < sites.lip[0][0] && sites.lip[0][0] < sites.cheek[1][0]);
  assert.ok(radius > 5 && radius < 30);
});
test("hand spots run from nail to knuckle to back", () => {
  const { sites } = placeHand(hand, 720, 900);
  assert.ok(sites.nail[0][1] < sites.knuckle[0][1] && sites.knuckle[0][1] < sites.back[0][1]);
});
test("the AI places every spot the app measures", () => {
  assert.deepEqual(Object.keys(placeFace(face, 720, 900).sites).sort(), VIEWS.face.points.map((p) => p.id).sort());
  assert.deepEqual(Object.keys(placeHand(hand, 720, 900).sites).sort(), VIEWS.hand.points.map((p) => p.id).sort());
});
test("framing advice covers missing, far, cropped and turned faces", () => {
  const map = (fn) => face.map((p) => ({ x: fn(p.x), y: p.y }));
  assert.equal(framingProblem("face", face, 720, 900), null);
  assert.match(framingProblem("face", null, 720, 900), /Looking/);
  assert.match(framingProblem("face", face.map((p) => ({ x: 0.4 + p.x * 0.2, y: 0.4 + p.y * 0.2 })), 720, 900), /closer/);
  assert.match(framingProblem("face", map((x) => x - 0.3), 720, 900), /back/);
  const turned = face.map((p, i) => (i === 1 ? { x: face[454].x - 0.08, y: p.y } : p));
  assert.match(framingProblem("face", turned, 720, 900), /straight/);
});
test("two patches average into one", () => {
  const both = averagePatches([patch([200, 150, 130]), patch([180, 130, 110])]);
  assert.deepEqual(both.rgb, [190, 140, 120]);
});

test("the browser gives real patients the same score as training did", () => {
  for (const p of PATIENTS) near(lowHbScore(p), p.score, 0.002);
});
test("a tinted or dimmer light does not change the haemoglobin score", () => {
  const { nail, finger, paper } = PATIENTS[2];
  const toSrgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const lit = (rgb) => rgb.map((v, i) => { const c = v / 255; return toSrgb((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * [0.8, 0.65, 0.45][i]); });
  near(lowHbScore({ nail: lit(nail), finger: lit(finger), paper: lit(paper) }), lowHbScore({ nail, finger, paper }), 0.002);
});
test("colours unlike any training patient get no score", () => {
  assert.equal(lowHbScore({ nail: [60, 90, 200], finger: [200, 150, 130], paper: [230, 230, 230] }), null);
});
test("the haemoglobin check needs white paper", () => {
  assert.match(patchProblem(patch([200, 140, 90]), { expectWhite: true }), /white paper/);
  assert.equal(patchProblem(patch([225, 228, 226]), { expectWhite: true }), null);
  const hand = { nail: patch([200, 150, 140]), finger: patch([205, 160, 135]), back: patch([200, 150, 125]) };
  assert.equal(readSignals(hand).some((s) => s.id === "photo_low_hb"), false);
  assert.ok(MODEL.limit > 0 && MODEL.limit < 1);
});
