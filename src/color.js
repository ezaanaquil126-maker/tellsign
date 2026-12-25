// Colour maths. Pure functions: no DOM, so they run under Node in the tests.

export const toLinear = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const labF = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);

/** sRGB (0-255) to CIE L*a*b*, D65 white point. */
export function rgbToLab(r, g, b) {
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const x = labF((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047);
  const y = labF(0.2126729 * R + 0.7151522 * G + 0.072175 * B);
  const z = labF((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883);
  return { L: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

const median = (list) => {
  const s = Float64Array.from(list).sort();
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Measure a circular patch of an ImageData-like object.
 * Medians are used so a stray hair or highlight does not move the reading.
 */
export function measurePatch({ data, width, height }, cx, cy, radius) {
  const x0 = Math.max(0, Math.floor(cx - radius)), x1 = Math.min(width - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius)), y1 = Math.min(height - 1, Math.ceil(cy + radius));
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const grid = new Float64Array(Math.max(0, w * h)).fill(NaN);
  const Ls = [], as = [], bs = [], rs = [], gs = [], bl = [];
  let clipped = 0;

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) continue;
      const i = (y * width + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (Math.max(r, g, b) >= 254 || Math.max(r, g, b) <= 4) clipped++;
      const lab = rgbToLab(r, g, b);
      grid[(y - y0) * w + (x - x0)] = lab.L;
      Ls.push(lab.L); as.push(lab.a); bs.push(lab.b);
      rs.push(r); gs.push(g); bl.push(b);
    }
  }
  if (Ls.length < 12) return null;

  // Roughness: how far each pixel's lightness sits from its 3x3 neighbourhood.
  let sum = 0, n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let local = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) local += grid[(y + dy) * w + x + dx];
      const d = grid[y * w + x] - local / 9;
      if (!Number.isNaN(d)) { sum += d * d; n++; }
    }
  }
  const mean = Ls.reduce((s, v) => s + v, 0) / Ls.length;
  return {
    L: median(Ls), a: median(as), b: median(bs),
    rgb: [median(rs), median(gs), median(bl)].map(Math.round),
    spread: Math.sqrt(Ls.reduce((s, v) => s + (v - mean) ** 2, 0) / Ls.length),
    roughness: n ? Math.sqrt(sum / n) : 0,
    clipped: clipped / Ls.length,
  };
}

/** Returns a plain-language problem with a patch, or null if it is usable. */
export function patchProblem(p, { expectSkin = false, expectWhite = false } = {}) {
  if (!p) return "Too close to the edge. Move the marker inward.";
  if (expectWhite && (p.L < 50 || Math.hypot(p.a, p.b) > 22)) return "Not found. Lay your hand on white paper so the AI can correct for your lighting.";
  if (p.clipped > 0.05 || (p.L > 94 && !expectWhite)) return "Too bright to read. Use softer light.";
  if (p.L < 10) return "Too dark to read. Move closer to a window.";
  if (p.spread > 11) return "Covers an edge or shadow. Move it to an even area.";
  if (expectSkin) {
    const hue = (Math.atan2(p.b, p.a) * 180) / Math.PI;
    if (hue < 5 || hue > 95 || Math.hypot(p.a, p.b) < 5) return "This doesn't look like skin. Move the marker.";
  }
  return null;
}

/** Average several usable patches of the same feature, such as both cheeks. */
export function averagePatches(list) {
  const avg = (get) => list.reduce((s, p) => s + get(p), 0) / list.length;
  const out = Object.fromEntries(["L", "a", "b", "spread", "roughness", "clipped"].map((k) => [k, avg((p) => p[k])]));
  out.rgb = [0, 1, 2].map((i) => Math.round(avg((p) => p.rgb[i])));
  return out;
}
