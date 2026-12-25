import { averagePatches, measurePatch, patchProblem } from "./color.js";
import { SIGNALS, VIEWS, readSignals } from "./signals.js";
import { framingProblem, placeFace, placeHand } from "./landmarks.js";
import { TESTED } from "./model.js";
import { getDetector } from "./scanner.js";
import { NUTRIENTS, QUESTIONS } from "./knowledge.js";
import { assess, BANDS } from "./engine.js";
import { drawFace, drawHand, DEMO_ANSWERS } from "./demo.js";

const $ = (id) => document.getElementById(id);
const MAX_SIDE = 1200, HOLD_MS = 1100;
const SOURCES = { photo: "Photo", sign: "Visible sign", symptom: "Symptom", risk: "Diet or health" };

const state = { view: "face", photos: { face: null, hand: null }, answers: new Set(), sample: false, scanning: null, error: "" };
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
  const photo = { canvas, pixels: g.getImageData(0, 0, canvas.width, canvas.height), patches: {}, problems: {}, landmarks: null };
  photo.sites = Object.fromEntries(VIEWS[view].points.map((p) => [p.id, p.at.map((at) => [...at])]));
  photo.radius = Math.min(canvas.width, canvas.height) * 0.02;
  state.photos[view] = photo;
  measure(view);
  return photo;
}

/** Hand the AI's landmarks to a photo, so every spot is placed automatically. */
function applyLandmarks(view, photo, landmarks) {
  const { width, height } = photo.canvas;
  const placed = (view === "face" ? placeFace : placeHand)(landmarks, width, height);
  Object.assign(photo, { landmarks, sites: placed.sites, radius: Math.max(4, placed.radius) });
}

function measure(view) {
  const photo = state.photos[view];
  const { width, height } = photo.canvas;
  for (const p of VIEWS[view].points) {
    const found = photo.sites[p.id].map(([x, y]) => measurePatch(photo.pixels, x * width, y * height, Math.max(3, photo.radius * p.size)));
    const issues = found.map((patch) => patchProblem(patch, { expectSkin: p.skin, expectWhite: p.white }));
    const good = found.filter((_, i) => !issues[i]);
    photo.patches[p.id] = good.length ? averagePatches(good) : found.find(Boolean) ?? null;
    photo.problems[p.id] = good.length ? null : issues[0];
  }
}

const usable = (photo) => Object.fromEntries(Object.entries(photo?.patches ?? {}).filter(([id]) => !photo.problems[id]));
const allSignals = () => ["face", "hand"].flatMap((v) => readSignals(usable(state.photos[v])));
const say = (text) => { $("notice").textContent = text; };

/** Swapping in a real photo must not leave sample data behind. */
function leaveSample() {
  if (!state.sample) return;
  state.sample = false;
  state.photos = { face: null, hand: null };
  state.answers.clear();
  syncForm();
}

async function loadDetector(view) {
  return getDetector(view, (part) => { if (state.view === view) say(part < 1 ? `Getting the AI ready: ${Math.round(part * 100)}%` : "Starting the AI"); });
}

/** Find the face or hand in a still photo, then show what was measured. */
async function scanPhoto(view) {
  const photo = state.photos[view];
  state.scanning = view;
  render();
  let message = `Couldn't find a ${view}. Drag each circle onto the spot it names, or try another photo.`;
  try {
    const detect = await loadDetector(view);
    const landmarks = detect(photo.canvas);
    if (landmarks) { applyLandmarks(view, photo, landmarks); message = ""; }
  } catch {
    message = "The AI couldn't load. Drag each circle onto the spot it names instead.";
  }
  if (state.photos[view] !== photo) return;
  measure(view);
  if (state.view === view && photo.landmarks) { say(`Reading your ${view}`); await sweep(photo); }
  if (state.photos[view] !== photo) return;
  state.scanning = null;
  photo.message = message;
  render();
  if (state.view === view) $("reportTitle").focus({ preventScroll: true });
}

async function sweep(photo) {
  drawFocus($("mesh"), photo.landmarks, photo.canvas.width, photo.canvas.height);
  $("frame").classList.add("scanning");
  $("sweep").hidden = false;
  await new Promise((r) => setTimeout(r, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300));
  $("sweep").hidden = true;
  $("frame").classList.remove("scanning");
}

/** Friendly corner brackets around whatever the AI found. */
function drawFocus(canvas, landmarks, w, h) {
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, w, h);
  if (!landmarks) return;
  const xs = landmarks.map((p) => p.x * w), ys = landmarks.map((p) => p.y * h), pad = Math.min(w, h) * 0.05;
  brackets(g, Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad, Math.min(w, h) * 0.011);
}

function brackets(g, x0, y0, x1, y1, width) {
  const arm = Math.min(x1 - x0, y1 - y0) * 0.17, r = arm * 0.5;
  g.strokeStyle = "#fff"; g.lineWidth = width; g.lineCap = "round";
  g.shadowColor = "#15382a55"; g.shadowBlur = width * 1.5;
  for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) {
    g.beginPath(); g.moveTo(x, y + sy * arm); g.lineTo(x, y + sy * r); g.quadraticCurveTo(x, y, x + sx * r, y); g.lineTo(x + sx * arm, y); g.stroke();
  }
  g.shadowBlur = 0;
}

/** The welcome picture: our sample face or hand with the scan frame around it. */
const art = {};
function drawIdle() {
  const c = $("idle"), box = c.getBoundingClientRect(), { view } = state;
  if (!box.width) return;
  const scale = Math.min(2, devicePixelRatio || 1), pic = (art[view] ??= view === "face" ? drawFace() : drawHand());
  c.width = box.width * scale; c.height = box.height * scale;
  const g = c.getContext("2d"), size = Math.min(c.width / pic.width, c.height / pic.height);
  g.translate((c.width - pic.width * size) / 2, c.height - pic.height * size); g.scale(size, size);
  g.drawImage(pic, 0, 0);
  if (view === "face") brackets(g, 150, 190, 570, 715, 8); else brackets(g, 165, 120, 700, 770, 8);
}

function render() {
  const { view } = state, photo = state.photos[view], live = !!stream, scanning = state.scanning === view;
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === view));
  $("hero").dataset.state = live || photo ? "busy" : "idle";
  $("welcome").hidden = !!photo && !scanning;
  $("report").hidden = !photo || scanning;
  $("cameraBtn").textContent = `Scan my ${view}`;
  $("cameraBtn").disabled = live || scanning;
  $("idle").style.display = live || photo ? "none" : "block";
  $("frame").hidden = live || !photo;
  $("live").hidden = $("shootBtn").hidden = $("cancelBtn").hidden = !live;
  if (!live) $("hold").hidden = true;
  if (photo) {
    const c = $("canvas");
    c.width = photo.canvas.width; c.height = photo.canvas.height;
    c.getContext("2d").drawImage(photo.canvas, 0, 0);
    drawFocus($("mesh"), null, c.width, c.height);
    $("markers").replaceChildren(...(scanning ? [] : VIEWS[view].points.flatMap((p) => photo.sites[p.id].map((_, i) => marker(view, p, i)))));
    if (!scanning) say(photo.message || (state.sample ? "Sample illustration. " : "") + (photo.landmarks ? "AI placed these circles. Drag any that look off." : "Drag a circle to see the readings change."));
    renderReport();
  } else if (!live) {
    say(state.error || VIEWS[view].tip);
    drawIdle();
  }
}

function marker(view, point, index) {
  const photo = state.photos[view], twin = photo.sites[point.id].length > 1;
  const labelled = photo.sites[point.id].every(([x]) => x <= photo.sites[point.id][index][0]);
  const node = el("button", { type: "button", class: "marker", "aria-label": `${point.label} marker${twin ? ` ${index + 1}` : ""}. Use arrow keys to move.` }, labelled ? el("span", {}, point.label) : null);
  const place = () => {
    const [x, y] = photo.sites[point.id][index];
    node.style.left = `${x * 100}%`; node.style.top = `${y * 100}%`;
    node.classList.toggle("bad", !!photo.problems[point.id]);
  };
  const move = (x, y) => {
    photo.sites[point.id][index] = [Math.min(0.98, Math.max(0.02, x)), Math.min(0.98, Math.max(0.02, y))];
    measure(view); place(); renderReport();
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
    const [x, y] = photo.sites[point.id][index], size = e.shiftKey ? 0.04 : 0.01;
    move(x + step[0] * size, y + step[1] * size);
  });
  place();
  return node;
}

const listNames = (items) => new Intl.ListFormat("en").format(items.map((n) => (n.kind === "Vitamin" && n.name.startsWith("V") ? n.name.replace("V", "v") : n.name.toLowerCase())));

function renderReport() {
  const { view } = state, photo = state.photos[view], other = view === "face" ? "hand" : "face";
  const whose = state.sample ? `the sample ${view}` : `your ${view}`;
  const signals = readSignals(usable(photo)), flagged = signals.filter((s) => s.flagged);
  $("reportTitle").textContent = !signals.length ? "Couldn't read this photo" : flagged.length ? `${flagged.length} ${flagged.length === 1 ? "sign" : "signs"} noticed on ${whose}` : `No signs noticed on ${whose}`;
  $("otherBtn").textContent = state.photos[other] ? `See ${other} scan` : `Scan ${other} next`;
  const fits = assess([], flagged.map((s) => s.id)).results.slice(0, 3).map((r) => r.nutrient);
  $("readings").replaceChildren(
    el("div", { class: "swatches" }, ...VIEWS[view].points.map((p) => {
      const m = photo.patches[p.id];
      return el("div", {},
        el("svg", { "aria-hidden": "true", preserveAspectRatio: "none", viewBox: "0 0 1 1" }, el("rect", { width: 1, height: 1, fill: m ? `rgb(${m.rgb.join(" ")})` : "none" })),
        el("p", {}, p.label));
    })),
    ...VIEWS[view].points.filter((p) => photo.problems[p.id]).map((p) => el("p", { class: "problem" }, `${p.label}: ${photo.problems[p.id]}`)),
    ...signals.map(signalRow),
    ...(view === "hand" && ["nail", "finger", "paper"].every((id) => usable(photo)[id]) && !signals.some((s) => s.trained)
      ? [el("p", { class: "problem" }, "Haemoglobin check skipped: these colours are too different from the photos the AI learned from. Try daylight and plain white paper.")] : []),
    ...(signals.length ? [el("div", { class: fits.length ? "guess" : "guess clear" },
      el("strong", {}, fits.length ? `Could fit low ${listNames(fits)}` : "Nothing points to a deficiency here"),
      el("p", {}, fits.length ? "A photo alone is a weak clue. Your answers make this much more reliable." : "Some deficiencies don't show on skin, so the questions still help."))] : []),
  );
}

function signalRow(s) {
  const [lo, hi] = s.range, pos = (v) => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100;
  const cut = pos(s.limit), below = s.flagWhen === "below";
  return el("article", { class: s.flagged ? "signal on" : "signal" },
    el("header", {}, s.label, el("span", { class: "state" }, s.flagged ? "Noticed" : "Not noticed")),
    el("svg", { viewBox: "0 0 100 16", preserveAspectRatio: "none", role: "img", "aria-label": `${s.unit}: ${s.value.toFixed(1)}` },
      el("rect", { class: "track", x: 0, y: 5, width: 100, height: 6 }),
      el("rect", { class: "zone", x: below ? 0 : cut, y: 5, width: below ? cut : 100 - cut, height: 6 }),
      el("rect", { class: "needle", x: Math.min(99, pos(s.value)), y: 0, width: 1, height: 16 })),
    s.trained ? el("p", { class: "basis" }, `Trained on ${TESTED.patients} patients with blood tests. In testing it caught ${Math.round(TESTED.caught * 10)} in 10 low results and wrongly flagged ${Math.round((1 - TESTED.cleared) * 10)} in 10 others. Not yet tested on phone photos.`) : null);
}

/* ---------- live camera ---------- */

async function openCamera() {
  const view = state.view;
  state.error = "";
  let opened;
  try {
    if (!navigator.mediaDevices) throw new Error("unavailable");
    opened = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: view === "face" ? "user" : "environment", width: { ideal: 1280 }, height: { ideal: 960 } } });
  } catch {
    state.error = "Couldn't open the camera. Allow camera access, or upload a photo instead.";
    render();
    return;
  }
  if (stream || state.view !== view) { opened.getTracks().forEach((t) => t.stop()); return; }
  stream = opened;
  $("video").srcObject = opened;
  $("live").classList.toggle("mirror", opened.getVideoTracks()[0].getSettings().facingMode !== "environment");
  drawFocus($("overlay"), null, 1, 1);
  render();
  say(VIEWS[view].tip);
  await $("video").play().catch(() => {});
  try {
    const detect = await loadDetector(view);
    if (stream === opened) autoCapture(view, detect, opened);
  } catch {
    if (stream === opened) say("The AI couldn't load. Line yourself up and select Take photo now.");
  }
}

/** Watch the camera and take the photo once the face or hand holds still. */
async function autoCapture(view, detect, source) {
  const video = $("video");
  let heldSince = 0, last = null;
  $("hold").hidden = false;
  while (stream === source) {
    if (video.videoWidth) {
      const w = video.videoWidth, h = video.videoHeight, found = detect(video);
      drawFocus($("overlay"), found, w, h);
      const spot = found && [found[view === "face" ? 1 : 9].x, found[view === "face" ? 1 : 9].y];
      const steady = spot && last && Math.hypot(spot[0] - last[0], spot[1] - last[1]) < 0.02;
      const problem = framingProblem(view, found, w, h);
      last = spot;
      if (problem || !steady) heldSince = 0;
      else heldSince ||= performance.now();
      const held = heldSince ? (performance.now() - heldSince) / HOLD_MS : 0;
      $("holdBar").style.transform = `scaleX(${Math.min(1, held)})`;
      const text = problem ?? "Hold still";
      if ($("notice").textContent !== text) say(text);
      if (held >= 1) { capture(); return; }
    }
    await new Promise((r) => setTimeout(r, 90));
  }
}

function capture() {
  const v = $("video"), view = state.view;
  if (!v.videoWidth) return;
  leaveSample();
  newPhoto(view, v, v.videoWidth, v.videoHeight);
  stopCamera();
  scanPhoto(view);
}
function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $("video").srcObject = null;
}

$("cameraBtn").onclick = openCamera;
$("cancelBtn").onclick = () => { stopCamera(); render(); };
$("shootBtn").onclick = capture;
$("file").onchange = async (e) => {
  const file = e.target.files[0], view = state.view;
  e.target.value = "";
  if (!file) return;
  state.error = "";
  stopCamera();
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch { state.error = "Couldn't read that file. Try a JPG or PNG."; render(); return; }
  leaveSample();
  newPhoto(view, bitmap, bitmap.width, bitmap.height);
  bitmap.close();
  scanPhoto(view);
};
$("retakeBtn").onclick = () => { if (state.sample) leaveSample(); else state.photos[state.view] = null; render(); };
$("otherBtn").onclick = () => setView(state.view === "face" ? "hand" : "face");
$("demoBtn").onclick = () => {
  stopCamera();
  state.error = "";
  state.view = "face";
  newPhoto("face", drawFace(), 720, 900);
  newPhoto("hand", drawHand(), 720, 900);
  state.sample = true;
  state.answers = new Set(DEMO_ANSWERS);
  syncForm();
  scanPhoto("face");
};
function setView(view) { state.view = view; state.error = ""; stopCamera(); render(); }
document.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => setView(b.dataset.view)));
new ResizeObserver(() => { if (!stream && !state.photos[state.view]) drawIdle(); }).observe($("stage"));

$("atlas").append(...SIGNALS.map((s) => el("div", {}, el("dt", {}, s.label), el("dd", {}, `Can fit low ${listNames(NUTRIENTS.filter((n) => n.evidence[s.id]))}`))));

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
  const names = listNames(top.slice(0, 3).map((r) => r.nutrient));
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
  if (stream) { stopCamera(); render(); }
  for (const id of ["photos", "questions", "results"]) $(id).hidden = id !== step;
  document.querySelectorAll("[data-step]").forEach((b) => (b.dataset.step === step ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  if (step === "results") renderResults();
  $(step).querySelector("h1").focus({ preventScroll: true });
  window.scrollTo(0, 0);
  if (step === "photos") render();
}
document.querySelectorAll("[data-step],[data-go]").forEach((b) => (b.onclick = () => go(b.dataset.step ?? b.dataset.go)));
render();
