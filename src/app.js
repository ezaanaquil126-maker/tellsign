import { measurePatch, patchProblem } from "./color.js";
import { VIEWS, readSignals } from "./signals.js";
import { QUESTIONS } from "./knowledge.js";
import { assess, BANDS } from "./engine.js";
import { drawFace, drawHand, DEMO_ANSWERS } from "./demo.js";

const $ = (id) => document.getElementById(id);
const MAX_SIDE = 1200;
const SOURCES = { photo: "Photo", sign: "Visible sign", symptom: "Symptom", risk: "Diet or health" };

const state = { view: "face", photos: { face: null, hand: null }, answers: new Set(), sample: false };
let stream = null;

/** Tiny DOM builder. Text is always set as text, never parsed as HTML. */
function el(tag, props = {}, ...children) {
  const svg = ["svg", "rect"].includes(tag);
  const node = svg ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...children.filter((c) => c != null));
  return node;
}

/* ---------- photos ---------- */

function newPhoto(view, source, w, h) {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.drawImage(source, 0, 0, canvas.width, canvas.height);
  const photo = { canvas, pixels: g.getImageData(0, 0, canvas.width, canvas.height), points: {}, patches: {}, problems: {} };
  for (const p of VIEWS[view].points) photo.points[p.id] = [...p.at];
  state.photos[view] = photo;
  measure(view);
}

function measure(view) {
  const photo = state.photos[view];
  const { width, height } = photo.canvas;
  for (const p of VIEWS[view].points) {
    const [x, y] = photo.points[p.id];
    const patch = measurePatch(photo.pixels, x * width, y * height, Math.min(width, height) * 0.02);
    photo.patches[p.id] = patch;
    photo.problems[p.id] = patchProblem(patch, { expectSkin: p.skin });
  }
}

const usable = (photo) => Object.fromEntries(Object.entries(photo?.patches ?? {}).filter(([id]) => !photo.problems[id]));
const allSignals = () => ["face", "hand"].flatMap((v) => readSignals(usable(state.photos[v])));

/** Swapping in a real photo must not leave sample data behind. */
function leaveSample() {
  if (!state.sample) return;
  state.sample = false;
  state.photos = { face: null, hand: null };
  state.answers.clear();
  syncForm();
}

function renderPhotos() {
  const { view } = state, photo = state.photos[view], live = !!stream;
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === view));
  $("tip").textContent = VIEWS[view].tip;
  $("emptyTitle").textContent = view === "face" ? "Add a photo of your face" : "Add a photo of the back of your hand";
  $("empty").hidden = live || !!photo;
  $("frame").hidden = live || !photo;
  $("video").hidden = $("shootBtn").hidden = $("cancelBtn").hidden = !live;
  $("retakeBtn").hidden = live || !photo;
  if (photo) {
    const c = $("canvas");
    c.width = photo.canvas.width; c.height = photo.canvas.height;
    c.getContext("2d").drawImage(photo.canvas, 0, 0);
    $("markers").replaceChildren(...VIEWS[view].points.map((p) => marker(view, p)));
    $("notice").textContent = state.sample ? "Sample illustration. Drag the circles to see readings change." : "Drag each circle onto the spot it names.";
  } else if (!live && !$("notice").dataset.error) $("notice").textContent = "";
  renderReadings();
}

function marker(view, point) {
  const photo = state.photos[view];
  const node = el("button", { type: "button", class: "marker", "aria-label": `${point.label} marker. Use arrow keys to move.` }, el("span", {}, point.label));
  const place = () => {
    const [x, y] = photo.points[point.id];
    node.style.left = `${x * 100}%`; node.style.top = `${y * 100}%`;
    node.classList.toggle("flip", x > 0.6);
    node.classList.toggle("bad", !!photo.problems[point.id]);
  };
  const move = (x, y) => {
    photo.points[point.id] = [Math.min(0.98, Math.max(0.02, x)), Math.min(0.98, Math.max(0.02, y))];
    measure(view); place(); renderReadings();
  };
  node.addEventListener("pointerdown", (e) => node.setPointerCapture(e.pointerId));
  node.addEventListener("pointermove", (e) => {
    if (!node.hasPointerCapture(e.pointerId)) return;
    const box = $("canvas").getBoundingClientRect();
    move((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  });
  node.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const [x, y] = photo.points[point.id], size = e.shiftKey ? 0.04 : 0.01;
    move(x + step[0] * size, y + step[1] * size);
  });
  place();
  return node;
}

function renderReadings() {
  const photo = state.photos[state.view];
  if (!photo) {
    $("readings").replaceChildren(el("p", { class: "hint" }, "Add a photo and the colour and texture of each spot will show up here. Spots are compared with your own skin, not with a standard skin colour."));
    return;
  }
  const points = VIEWS[state.view].points;
  $("readings").replaceChildren(
    el("div", { class: "swatches" }, ...points.map((p) => {
      const m = photo.patches[p.id];
      return el("div", {},
        el("svg", { "aria-hidden": "true", preserveAspectRatio: "none", viewBox: "0 0 1 1" }, el("rect", { width: 1, height: 1, fill: m ? `rgb(${m.rgb.join(" ")})` : "none" })),
        el("p", {}, p.label, el("small", {}, m ? `Light ${m.L.toFixed(0)}, red ${m.a.toFixed(0)}` : "No reading")));
    })),
    ...points.filter((p) => photo.problems[p.id]).map((p) => el("p", { class: "problem" }, `${p.label}: ${photo.problems[p.id]}`)),
    ...readSignals(usable(photo)).map(signalRow),
  );
}

function signalRow(s) {
  const [lo, hi] = s.range, pos = (v) => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100;
  const cut = pos(s.limit), below = s.flagWhen === "below";
  return el("article", { class: s.flagged ? "signal on" : "signal" },
    el("header", {}, s.label, el("span", { class: "state" }, s.flagged ? "Noticed" : "Not noticed")),
    el("svg", { viewBox: "0 0 100 16", preserveAspectRatio: "none", "aria-hidden": "true" },
      el("rect", { class: "track", x: 0, y: 5, width: 100, height: 6 }),
      el("rect", { class: "zone", x: below ? 0 : cut, y: 5, width: below ? cut : 100 - cut, height: 6 }),
      el("rect", { class: "needle", x: Math.min(99, pos(s.value)), y: 0, width: 1, height: 16 })),
    el("small", {}, `${s.unit}: ${s.value.toFixed(1)}`));
}

function fail(message) {
  $("notice").dataset.error = "1";
  $("notice").textContent = message;
}
const clearError = () => delete $("notice").dataset.error;

async function openCamera() {
  clearError();
  const view = state.view;
  try {
    if (!navigator.mediaDevices) throw new Error("unavailable");
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: view === "face" ? "user" : "environment", width: { ideal: 1920 } } });
    $("video").srcObject = stream;
    renderPhotos();
    $("notice").textContent = VIEWS[view].tip;
    await $("video").play();
  } catch {
    closeCamera();
    fail("Couldn't open the camera. Allow camera access, or choose a photo instead.");
  }
}
function closeCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $("video").srcObject = null;
  renderPhotos();
}

$("cameraBtn").onclick = openCamera;
$("cancelBtn").onclick = closeCamera;
$("shootBtn").onclick = () => {
  const v = $("video");
  if (!v.videoWidth) return;
  leaveSample();
  newPhoto(state.view, v, v.videoWidth, v.videoHeight);
  closeCamera();
};
$("file").onchange = async (e) => {
  const file = e.target.files[0], view = state.view;
  e.target.value = "";
  if (!file) return;
  clearError();
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    leaveSample();
    newPhoto(view, bitmap, bitmap.width, bitmap.height);
    bitmap.close();
    renderPhotos();
  } catch { fail("Couldn't read that file. Try a JPG or PNG."); }
};
$("retakeBtn").onclick = () => { if (state.sample) leaveSample(); else state.photos[state.view] = null; renderPhotos(); };
$("demoBtn").onclick = () => {
  clearError();
  newPhoto("face", drawFace(), 720, 800);
  newPhoto("hand", drawHand(), 720, 800);
  state.sample = true;
  state.answers = new Set(DEMO_ANSWERS);
  syncForm(); renderPhotos();
};
document.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => { state.view = b.dataset.view; clearError(); if (stream) closeCamera(); else renderPhotos(); }));

/* ---------- questions ---------- */

$("form").append(...QUESTIONS.map((g) => el("fieldset", {}, el("legend", {}, g.title),
  el("div", { class: "chips" }, ...g.items.map(([id, label]) => el("label", { class: "chip" },
    el("input", { type: "checkbox", value: id, onchange: (e) => (e.target.checked ? state.answers.add(id) : state.answers.delete(id)) }), el("span", {}, label)))))));
function syncForm() { document.querySelectorAll("#form input").forEach((i) => (i.checked = state.answers.has(i.value))); }
$("clearBtn").onclick = () => { state.answers.clear(); syncForm(); };

/* ---------- results ---------- */

function renderResults() {
  const { urgent, results } = assess(state.answers, allSignals().filter((s) => s.flagged).map((s) => s.id));
  const strong = results.filter((r) => r.band === "strong"), top = strong.length ? strong : results.filter((r) => r.band === "some");
  const names = new Intl.ListFormat("en").format(top.slice(0, 3).map((r) => r.nutrient.name.replace(/^(?!Vitamin)./, (c) => c.toLowerCase()).replace("Vitamin", "vitamin")));
  $("resultTitle").textContent = !results.length ? "Nothing stood out" : strong.length ? `Worth asking about ${names}` : top.length ? `Some signs point to ${names}` : "Only weak signs so far";
  $("resultLead").textContent = (state.sample ? "These are sample results. " : "") + (!results.length
    ? "No answers or photo readings matched a deficiency. If something still feels off, see a doctor."
    : "This shows how much of what you entered fits each nutrient. It is not a chance of having a deficiency.");
  $("urgent").replaceChildren(...(urgent.length ? [el("div", { class: "urgent", role: "alert" }, el("h2", {}, "Get medical help first"), el("ul", {}, ...urgent.map((u) => el("li", {}, u))))] : []));
  $("list").replaceChildren(...(results.length ? [el("div", { class: "key" }, ...Object.entries(SOURCES).map(([k, v]) => el("span", {}, el("i", { class: `dot ${k}` }), v)))] : []),
    ...results.map((r, i) => resultCard(r, i === 0)));
}

function resultCard({ nutrient, band, reasons }, open) {
  const FULL = 12;
  let x = 0;
  const order = Object.keys(SOURCES);
  const bars = [...reasons].sort((a, b) => order.indexOf(a.source) - order.indexOf(b.source)).map((r) => {
    const w = Math.min((r.weight / FULL) * 100, 100 - x), bar = el("rect", { class: r.source, x, y: 0, width: Math.max(0, w - 0.4), height: 14 });
    x += w;
    return bar;
  });
  return el("details", { class: `result ${band}`, open },
    el("summary", {}, el("h2", {}, nutrient.name, el("small", {}, nutrient.kind)),
      el("svg", { viewBox: "0 0 100 14", preserveAspectRatio: "none", "aria-hidden": "true" }, el("rect", { class: "track", width: 100, height: 14 }), ...bars),
      el("span", { class: "band" }, BANDS[band])),
    el("div", { class: "detail" },
      el("div", {}, el("h3", {}, "Why it's listed"), el("ul", {}, ...reasons.map((r) => el("li", {}, el("i", { class: `dot ${r.source}` }), r.label, r.otherCause ? el("small", {}, `Can also be ${r.otherCause}`) : null)))),
      el("div", {}, el("h3", {}, "Test to ask about"), el("p", {}, nutrient.test), el("h3", {}, "Foods that contain it"), el("p", {}, nutrient.foods))));
}
$("printBtn").onclick = () => { document.querySelectorAll(".result").forEach((d) => (d.open = true)); window.print(); };

/* ---------- navigation ---------- */

function go(step) {
  if (stream) closeCamera();
  for (const id of ["photos", "questions", "results"]) $(id).hidden = id !== step;
  document.querySelectorAll("[data-step]").forEach((b) => (b.dataset.step === step ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  if (step === "results") renderResults();
  $(step).querySelector("h1").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
document.querySelectorAll("[data-step],[data-go]").forEach((b) => (b.onclick = () => go(b.dataset.step ?? b.dataset.go)));
renderPhotos();
