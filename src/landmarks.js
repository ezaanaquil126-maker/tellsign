// Turns AI landmarks into places to measure. Pure functions, tested under Node.
// Face: 478-point MediaPipe mesh. Hand: 21 joints. All positions are 0-1.

const mean = (lm, ids) => ids.reduce(([x, y], i) => [x + lm[i].x / ids.length, y + lm[i].y / ids.length], [0, 0]);
const lerp = (a, b, t) => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
const gap = (a, b, w, h) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);

export function placeFace(lm, w, h) {
  return {
    sites: {
      cheek: [mean(lm, [50, 205]), mean(lm, [280, 425])],
      undereye: [mean(lm, [230, 119]), mean(lm, [450, 348])],
      lip: [mean(lm, [14, 17])],
    },
    radius: gap(lm[234], lm[454], w, h) * 0.03,
  };
}

export function placeHand(lm, w, h) {
  return {
    sites: {
      nail: [lerp(lm[8], lm[7], 0.2), lerp(lm[12], lm[11], 0.2), lerp(lm[16], lm[15], 0.2)],
      finger: [lerp(lm[7], lm[6], 0.35), lerp(lm[11], lm[10], 0.35), lerp(lm[15], lm[14], 0.35)],
      paper: [lerp(lm[12], lm[11], -0.9), lerp(lm[16], lm[15], -0.9)].map((p) => p.map((v) => Math.min(0.97, Math.max(0.03, v)))),
      knuckle: [mean(lm, [10]), mean(lm, [14])],
      back: [mean(lm, [0, 5, 9, 17])],
    },
    radius: gap(lm[0], lm[9], w, h) * 0.045,
  };
}

/** Says how to fix the framing, or null when it is good enough to measure. */
export function framingProblem(view, lm, w, h) {
  if (!lm) return view === "face" ? "Looking for your face" : "Looking for your hand";
  const xs = lm.map((p) => p.x), ys = lm.map((p) => p.y);
  if (Math.min(...xs) < 0.01 || Math.max(...xs) > 0.99 || Math.min(...ys) < 0.01 || Math.max(...ys) > 0.99) return "Move back so it all fits";
  if (Math.max(...ys) - Math.min(...ys) < 0.35) return "Move closer";
  if (view === "face") {
    const right = gap(lm[1], lm[234], w, h), left = gap(lm[1], lm[454], w, h);
    if (Math.max(right, left) / Math.min(right, left) > 1.9) return "Look straight at the camera";
  }
  return null;
}
