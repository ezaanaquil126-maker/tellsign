// Runs the trained low-haemoglobin model. Must match features() in training/train.py.
import { toLinear } from "./color.js";
import { MODEL } from "./model.js";

/** Tint of nail and finger with the light's own colour divided out using white paper. */
export function hbFeatures({ nail, finger, paper }) {
  const tint = (rgb) => {
    const [r, g, b] = rgb.map((v, i) => Math.log(toLinear(Math.max(v, 1)) / toLinear(Math.max(paper[i], 1))));
    return [r - g, g - b];
  };
  return [...tint(nail), ...tint(finger)];
}

/** 0 to 1: how closely the colours match patients with low haemoglobin. Null when they look like nobody in the training data. */
export function lowHbScore(colours) {
  const z = hbFeatures(colours).map((v, i) => (v - MODEL.mean[i]) / MODEL.sd[i]);
  if (z.some((v) => !(Math.abs(v) <= 5))) return null; // every training patient is within 5
  return 1 / (1 + Math.exp(-(MODEL.bias + z.reduce((s, v, i) => s + v * MODEL.weights[i], 0))));
}
