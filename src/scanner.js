// Loads the face and hand models and runs them on this device.
const BASE = "vendor/mediapipe/";
const MODELS = { face: "face_landmarker.task", hand: "hand_landmarker.task" };
const SIZES = { "vision_wasm_internal.wasm.gz": 3813630, "face_landmarker.task": 3758596, "hand_landmarker.task": 7819105 };

let engine = null;
const ready = {};

async function download(name, onBytes) {
  const res = await fetch(BASE + name);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const reader = res.body.getReader(), chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return new Blob(chunks);
    chunks.push(value);
    onBytes(value.length);
  }
}

async function loadEngine(onBytes) {
  const [lib, zipped] = await Promise.all([import("../vendor/mediapipe/vision_bundle.mjs"), download("vision_wasm_internal.wasm.gz", onBytes)]);
  const wasm = await new Response(zipped.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const url = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
  return { lib, files: { wasmLoaderPath: BASE + "vision_wasm_internal.js", wasmBinaryPath: url } };
}

/** Resolves to a function: (image | canvas | video) => landmarks or null. */
export function getDetector(view, onProgress = () => {}) {
  return (ready[view] ??= (async () => {
    const total = SIZES[MODELS[view]] + (engine ? 0 : SIZES["vision_wasm_internal.wasm.gz"]);
    let got = 0;
    const onBytes = (n) => onProgress(Math.min(1, (got += n) / total));
    engine ??= loadEngine(onBytes);
    const [{ lib, files }, model] = await Promise.all([engine, download(MODELS[view], onBytes)]);
    const options = { baseOptions: { modelAssetBuffer: new Uint8Array(await model.arrayBuffer()), delegate: "CPU" }, runningMode: "IMAGE" };
    const task = view === "face"
      ? await lib.FaceLandmarker.createFromOptions(files, { ...options, numFaces: 1 })
      : await lib.HandLandmarker.createFromOptions(files, { ...options, numHands: 1 });
    return (source) => {
      const out = task.detect(source);
      return (view === "face" ? out.faceLandmarks : out.landmarks)[0] ?? null;
    };
  })().catch((e) => { delete ready[view]; engine = null; throw e; }));
}
