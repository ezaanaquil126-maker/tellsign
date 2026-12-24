// Draws illustrated sample photos so anyone can try the app without a camera.
const SKIN = "#d8ab90", SHADE = "#b98a76", HAIR = "#2c2430";

function base() {
  const c = document.createElement("canvas");
  c.width = 720; c.height = 800;
  const g = c.getContext("2d");
  g.fillStyle = "#b9c8cf"; g.fillRect(0, 0, 720, 800);
  return [c, g];
}
const oval = (g, x, y, rx, ry, fill, rot = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
const pill = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

export function drawFace() {
  const [c, g] = base();
  oval(g, 360, 350, 232, 280, HAIR);
  pill(g, 285, 590, 150, 220, 30, "#c4957c");
  pill(g, 130, 725, 460, 200, 90, "#3d5a66");
  oval(g, 360, 400, 190, 250, SKIN);
  g.fillStyle = HAIR; g.beginPath(); g.moveTo(165, 350); g.quadraticCurveTo(230, 130, 400, 150); g.quadraticCurveTo(540, 170, 556, 350); g.quadraticCurveTo(500, 245, 380, 235); g.quadraticCurveTo(240, 240, 165, 350); g.fill();
  for (const x of [285, 435]) {
    oval(g, x, 398, 46, 24, SHADE);
    oval(g, x, 362, 38, 19, "#f3efec"); oval(g, x, 362, 17, 18, "#4a3328"); oval(g, x + 5, 356, 5, 5, "#fff");
    pill(g, x - 44, 318, 88, 11, 6, HAIR);
  }
  g.strokeStyle = SHADE; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); g.moveTo(364, 385); g.quadraticCurveTo(396, 468, 350, 474); g.stroke();
  oval(g, 360, 540, 62, 24, "#d3a28c");
  g.strokeStyle = "#9b6a5b"; g.lineWidth = 4; g.beginPath(); g.moveTo(300, 534); g.quadraticCurveTo(360, 542, 420, 534); g.stroke();
  return c;
}

export function drawHand() {
  const [c, g] = base();
  pill(g, 262, 640, 200, 200, 40, SKIN);
  g.save(); g.translate(500, 600); g.rotate(0.62); pill(g, -38, -215, 72, 250, 36, SKIN); pill(g, -22, -203, 40, 50, 18, "#dcb49d"); g.restore();
  pill(g, 214, 385, 292, 330, 74, SKIN);
  [[216, 215], [292, 135], [368, 165], [442, 260]].forEach(([x, top]) => {
    const w = x === 442 ? 60 : 70;
    pill(g, x, top, w, 480 - top, 35, SKIN);
    pill(g, x + 13, top + 12, w - 26, 54, 20, "#dcb49d");
    oval(g, x + w / 2, 425, 24, 19, "#c99b82");
    g.strokeStyle = SHADE; g.lineWidth = 3;
    for (const d of [0, 9]) { g.beginPath(); g.moveTo(x + 18, top + 128 + d); g.lineTo(x + w - 18, top + 128 + d); g.stroke(); }
  });
  return c;
}

export const DEMO_ANSWERS = ["pale", "brittle_nails", "tired", "cold", "heavy_periods"];
