// Draws illustrated sample photos so anyone can try the app without a camera.
const HAIR = "#4a2a22";

function base() {
  const c = document.createElement("canvas");
  c.width = 720; c.height = 900;
  const g = c.getContext("2d"), bg = g.createLinearGradient(0, 0, 0, 900);
  bg.addColorStop(0, "#ffe9cf"); bg.addColorStop(1, "#ffc894");
  g.fillStyle = bg; g.fillRect(0, 0, 720, 900);
  return [c, g];
}
const oval = (g, x, y, rx, ry, fill, blur = 0, rot = 0) => { g.save(); if (blur) g.filter = `blur(${blur}px)`; g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); g.restore(); };
const pill = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const shape = (g, d, fill, blur = 0) => { g.save(); if (blur) g.filter = `blur(${blur}px)`; g.fillStyle = fill; g.fill(new Path2D(d)); g.restore(); };
const line = (g, d, color, width, blur = 0) => { g.save(); if (blur) g.filter = `blur(${blur}px)`; g.strokeStyle = color; g.lineWidth = width; g.lineCap = "round"; g.stroke(new Path2D(d)); g.restore(); };

/* Foods that carry the nutrients the app checks for. */
function orange(g, x, y, r, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  oval(g, 0, 0, r, r, "#f5821f"); oval(g, 0, 0, r * 0.9, r * 0.9, "#fff1d9");
  for (let i = 0; i < 8; i++) { g.save(); g.rotate((i * Math.PI) / 4); shape(g, `M0 ${-r * 0.1} C${r * 0.36} ${-r * 0.45} ${r * 0.34} ${-r * 0.8} 0 ${-r * 0.82} C${-r * 0.34} ${-r * 0.8} ${-r * 0.36} ${-r * 0.45} 0 ${-r * 0.1} Z`, "#ff9f3d"); g.restore(); }
  g.restore();
}
function leaf(g, x, y, r, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  shape(g, `M0 ${r} C${-r * 0.9} ${r * 0.4} ${-r * 0.7} ${-r * 0.6} 0 ${-r} C${r * 0.7} ${-r * 0.6} ${r * 0.9} ${r * 0.4} 0 ${r} Z`, "#4f9d5d");
  line(g, `M0 ${r * 1.35} L0 ${-r * 0.7} M0 ${r * 0.4} L${r * 0.36} ${r * 0.05} M0 ${r * 0.4} L${-r * 0.36} ${r * 0.05} M0 ${-r * 0.1} L${r * 0.3} ${-r * 0.42} M0 ${-r * 0.1} L${-r * 0.3} ${-r * 0.42}`, "#a9d8a2", r * 0.07);
  g.restore();
}
function berries(g, x, y, r) {
  for (const [dx, dy] of [[-0.9, 0.2], [0.9, 0.35], [0, -0.75]]) {
    oval(g, x + dx * r, y + dy * r, r, r, "#5868b8"); oval(g, x + dx * r, y + dy * r, r * 0.34, r * 0.34, "#36458f"); oval(g, x + dx * r - r * 0.4, y + dy * r - r * 0.4, r * 0.18, r * 0.18, "#a9b5ea");
  }
}

export function drawFace() {
  const [c, g] = base();
  orange(g, 92, 250, 62, 0.2); leaf(g, 632, 210, 62, 0.5); berries(g, 96, 560, 27); orange(g, 640, 575, 44, 0.5); leaf(g, 66, 410, 36, -0.7); oval(g, 655, 385, 15, 23, "#b9763f", 0, 0.5); oval(g, 618, 415, 15, 23, "#c98850", 0, -0.4);
  // Hair, neck and top
  oval(g, 360, 118, 82, 74, HAIR);
  shape(g, "M150 470 C120 250 210 145 360 145 C510 145 600 250 570 470 C575 560 545 610 500 630 L220 630 C175 610 145 560 150 470 Z", HAIR);
  shape(g, "M296 600 L296 750 C296 800 424 800 424 750 L424 600 Z", "#cf966f");
  shape(g, "M296 672 C330 712 390 712 424 672 L424 640 L296 640 Z", "#b67d5a", 8);
  shape(g, "M70 900 C82 790 180 748 290 742 C312 800 408 800 430 742 C540 748 638 790 650 900 Z", "#2f8f6b");
  line(g, "M290 742 C312 802 408 802 430 742", "#237355", 9);
  // Ears and head
  for (const s of [-1, 1]) { oval(g, 360 + s * 183, 440, 27, 40, "#d9a07a"); oval(g, 360 + s * 183, 482, 9, 9, "#ffd23f"); }
  const head = "M360 205 C480 205 545 290 542 420 C540 560 455 680 360 682 C265 680 180 560 178 420 C175 290 240 205 360 205 Z";
  shape(g, head, "#e3ab86");
  g.save(); g.clip(new Path2D(head));
  for (const s of [-1, 1]) { oval(g, 360 + s * 105, 512, 44, 32, "#e7a184", 14); oval(g, 360 + s * 80, 464, 36, 12, "#b98068", 6); }
  g.restore();
  // Eyes and brows
  for (const s of [-1, 1]) {
    const x = 360 + s * 80, X = (d) => x + s * d;
    const eye = `M${X(-36)} 424 C${X(-22)} 390 ${X(20)} 388 ${X(38)} 420 C${X(22)} 444 ${X(-20)} 446 ${X(-36)} 424 Z`;
    shape(g, eye, "#fffaf5");
    g.save(); g.clip(new Path2D(eye)); oval(g, x, 417, 22, 23, "#6b3f27"); oval(g, x, 417, 12, 12, "#2a1510"); oval(g, x + 8, 408, 7, 7, "#fff"); oval(g, x - 7, 425, 3.5, 3.5, "#ffffffcc"); g.restore();
    line(g, `M${X(-36)} 423 C${X(-22)} 390 ${X(20)} 388 ${X(40)} 418`, "#3a1f18", 6);
    line(g, `M${X(33)} 407 L${X(46)} 398`, "#3a1f18", 5);
    line(g, `M${X(-36)} 358 C${X(-14)} 338 ${X(22)} 338 ${X(46)} 358`, "#4a2a22", 11);
  }
  // Nose and smile
  line(g, "M344 512 C350 524 370 524 376 512", "#b97d5f", 6);
  line(g, "M352 430 C348 460 346 480 344 496", "#d69c78", 7, 3);
  shape(g, "M292 570 C318 562 342 560 360 566 C378 560 402 562 428 570 C405 584 385 588 360 588 C335 588 315 584 292 570 Z", "#c98570");
  shape(g, "M292 570 C315 586 335 588 360 588 C385 588 405 586 428 570 C412 614 386 626 360 626 C334 626 308 614 292 570 Z", "#dba086");
  line(g, "M286 566 C312 586 336 588 360 588 C384 588 408 586 434 566", "#8d4c3e", 5);
  // Fringe
  shape(g, "M176 430 C160 270 240 175 372 178 C500 180 565 275 544 430 C532 350 500 300 452 268 C400 312 262 300 226 326 C198 350 184 385 176 430 Z", HAIR);
  line(g, "M250 235 C300 205 350 198 400 204", "#7a4a3a", 8, 2);
  return c;
}

export function drawHand() {
  const [c, g] = base();
  g.save(); g.translate(360, 480); g.rotate(-0.03); g.shadowColor = "#a8602030"; g.shadowBlur = 24; g.shadowOffsetY = 8; pill(g, -262, -440, 524, 1000, 14, "#e3e8e8"); g.restore();
  orange(g, 100, 200, 60, 0.3); leaf(g, 640, 160, 58, 0.5); berries(g, 92, 520, 26); leaf(g, 90, 690, 40, -0.6); orange(g, 640, 740, 46, 0.1);
  const skin = g.createLinearGradient(180, 0, 560, 0);
  skin.addColorStop(0, "#d59b76"); skin.addColorStop(0.4, "#e6b08b"); skin.addColorStop(1, "#d69c77");
  const finger = (x, y, len, w, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    const f = g.createLinearGradient(-w / 2, 0, w / 2, 0);
    f.addColorStop(0, "#d2976f"); f.addColorStop(0.45, "#e8b38e"); f.addColorStop(1, "#d49a73");
    pill(g, -w / 2, -len, w, len + 60, w / 2, f);
    pill(g, -w * 0.31, -len + 9, w * 0.62, w * 0.86, w * 0.28, "#e9bda2");
    line(g, `M${-w * 0.3} ${-len + 16} C${-w * 0.2} ${-len + 5} ${w * 0.2} ${-len + 5} ${w * 0.3} ${-len + 16}`, "#fff3ea", 4);
    line(g, `M${-w * 0.31} ${-len + w * 0.7} C${-w * 0.2} ${-len + w * 1.02} ${w * 0.2} ${-len + w * 1.02} ${w * 0.31} ${-len + w * 0.7}`, "#bd8160", 2);
    for (const at of [0.62, 0.3]) for (const d of [-5, 3, 10]) line(g, `M${-w * 0.27} ${-len * at + d} C0 ${-len * at + d - 4} 0 ${-len * at + d - 4} ${w * 0.27} ${-len * at + d}`, "#b77b5a90", 2.5);
    g.restore();
  };
  shape(g, "M265 900 L262 740 C200 690 195 600 205 480 C260 440 450 440 510 490 C520 600 500 690 455 745 L458 900 Z", skin);
  finger(500, 640, 250, 72, 0.72);
  finger(246, 500, 235, 58, -0.2); finger(318, 480, 300, 66, -0.06); finger(394, 480, 315, 68, 0.05); finger(468, 500, 280, 64, 0.17);
  shape(g, "M225 560 C240 480 480 470 495 560 C500 660 460 720 360 725 C260 720 220 660 225 560 Z", "#e6b08b", 12);
  for (const [x, y] of [[238, 500], [316, 484], [394, 482], [468, 500]]) oval(g, x, y, 22, 15, "#cf946f", 7);
  return c;
}

export const DEMO_ANSWERS = ["pale", "brittle_nails", "tired", "cold", "heavy_periods"];
