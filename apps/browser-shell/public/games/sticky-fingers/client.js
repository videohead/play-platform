// packages/hand-games/dist/src/marionette.mjs
var clamp = (x, a, b) => Math.min(b, Math.max(a, x));
var joints = [[0, 0], [-54, 77], [54, 77], [-33, 205], [33, 205], [-95, 145], [95, 145], [-135, 208], [135, 208], [-56, 298], [56, 298], [-69, 407], [69, 407]];
var hinges = [[1, 5], [5, 7], [2, 6], [6, 8], [3, 9], [9, 11], [4, 10], [10, 12]];
var pairs = [...hinges, [0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [0, 4], [0, 3], [1, 4], [2, 3]];
var link = [7, 9, 0, 10, 8];
var Puppet = class {
  constructor(x) {
    this.nodes = joints.map(([a, b], i) => ({ x: x + a, y: 655 + b, px: x + a, py: 655 + b, w: i === 0 ? 0.6 : i < 5 ? 0.43 : 1 }));
    this.bones = pairs.map(([a, b]) => [a, b, Math.hypot(joints[a][0] - joints[b][0], joints[a][1] - joints[b][1])]);
    this.time = 0;
  }
  advance(dt, tips2) {
    this.time += Math.min(0.08, dt);
    if (!this.lines)
      this.lines = tips2.map(([x, y], i) => ({ x, y, n: link[i] }));
    while (this.time >= 1 / 120) {
      this.time -= 1 / 120;
      for (const p of this.nodes) {
        const { x, y } = p;
        p.x += clamp(x - p.px, -9, 9) * 0.984;
        p.y += clamp(y - p.py, -9, 9) * 0.984 + 0.235;
        p.px = x;
        p.py = y;
      }
      for (const [i, l] of this.lines.entries()) {
        l.x += (tips2[i][0] - l.x) * 0.19;
        l.y += (tips2[i][1] - l.y) * 0.19;
      }
      const mid = this.lines[2], cx = clamp(mid.x, 119, 881), cy = clamp(590 + (mid.y - 254) * 0.55, 470, 671);
      for (let pass = 0; pass < 16; pass++) {
        const move = (p, x, y, k) => {
          p.x += (x - p.x) * k;
          p.y += (y - p.y) * k;
        };
        const crown = this.nodes[0];
        move(crown, cx, cy, 0.24);
        for (const sign of [-1, 1]) {
          const a = this.lines[2 + 2 * sign], b = this.lines[2 + sign];
          const shoulder = this.nodes[sign === 1 ? 2 : 1], hip = this.nodes[sign === 1 ? 4 : 3];
          move(shoulder, crown.x + sign * 54, crown.y + 77, 0.095);
          move(hip, crown.x + sign * 33, crown.y + 205, 0.09);
          const wx = clamp((a.x - mid.x) * sign * 0.48, 15, 126);
          const wy = clamp(97 + (a.y - mid.y) * 1.8, -134, 151);
          const scale2 = Math.min(1, 150 / Math.hypot(wx, wy));
          move(this.nodes[a.n], shoulder.x + sign * wx * scale2, shoulder.y + wy * scale2, 0.142);
          const angle = clamp(0.3 + (mid.y - b.y) * 0.014 + ((b.x - mid.x) * sign - 60) * 3e-3, -0.24, 1.96);
          move(this.nodes[b.n], hip.x + sign * Math.sin(angle) * 96, hip.y + Math.cos(angle) * 96, 0.16);
        }
        for (const [i, j, len] of this.bones) {
          const a = this.nodes[i], b = this.nodes[j], dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1, k = (d - len) / (d * (a.w + b.w));
          a.x += dx * k * a.w;
          a.y += dy * k * a.w;
          b.x -= dx * k * b.w;
          b.y -= dy * k * b.w;
        }
        for (const p of this.nodes) {
          if (p.y > 1110) {
            p.y = 1110;
            p.px = p.x + (p.px - p.x) * 0.55;
          }
          p.x = clamp(p.x, 20, 980);
          p.y = Math.max(270, p.y);
        }
      }
    }
  }
};
var ink = "#211c19";
function pen(g) {
  const path = (d, fill, stroke = ink, w = 2.2) => {
    const p = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (stroke) {
      g.lineWidth = w;
      g.strokeStyle = stroke;
      g.stroke(p);
    }
  };
  const oval = (x, y, a, b, c = ink, s = ink, w = 1.8) => {
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    if (c) {
      g.fillStyle = c;
      g.fill();
    }
    if (s) {
      g.lineWidth = w;
      g.strokeStyle = s;
      g.stroke();
    }
  };
  return { path, oval };
}
function figure(g, p, m, colors) {
  const [red, blue, gold, ivory, ink2] = colors;
  const { path, oval } = pen(g), q = p.nodes, dye = m ? blue : red;
  const pivot = (a, b) => {
    g.translate(a.x, a.y);
    g.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
  };
  function pin(x, y) {
    oval(x, y, 8, 8, gold);
    oval(x, y, 3, 3, ink2);
  }
  function limb(i) {
    const [u, v] = hinges[i], a = q[u], b = q[v], L = Math.hypot(a.x - b.x, a.y - b.y);
    g.save();
    pivot(a, b);
    g.scale(i % 4 < 2 ? 1 : -1, L / 100);
    const paint = i % 2 ? i >= 4 ? ink2 : ivory : dye;
    path("M-9 0 Q-26 14 -13 50 L-8 96 Q0 109 9 96 L13 54 Q26 15 9 0Z", paint);
    for (let r = -2; r <= 2; r++)
      path(`M${r * 4} 7q${r * 4} 17 0 51`, null, paint === ivory ? gold : ivory, 1);
    path("M-15 63H15L17 75H-17Z", gold);
    path("M-15 70H15", null, ink2, 1);
    if (i % 2) {
      if (i >= 4)
        path("M10 98Q6 116 -19 116L-46 114Q-56 104 -30 101L-7 90Z", ink2);
      else
        path("M7 94Q20 107 17 117L11 116Q9 137 -5 133L-10 106 -7 91Z", ivory);
    }
    pin(0, 0);
    pin(0, 100);
    g.restore();
  }
  for (const i of [4, 5, 6, 7, 0, 2])
    limb(i);
  g.save();
  pivot(q[0], { x: (q[3].x + q[4].x) / 2, y: (q[3].y + q[4].y) / 2 });
  if (m)
    g.scale(-1, 1);
  path("M-55 78 Q-24 143 -61 220 Q-20 253 0 222 Q20 252 61 220 Q22 145 55 78Z", dye);
  for (let i = -4; i <= 4; i++)
    path(`M${i * 10} 91 Q${i * 6} 160 ${i * 12} 221`, null, gold, 1.8);
  path("M-56 75L0 165 56 75 14 56 -17 56Z", ivory);
  for (let i = -7; i <= 7; i++)
    path(`M${i * 3} 61L${i * 7.8} 91 0 131Z`, null, ink2, 1.1);
  path("M-37 158 Q0 178 37 158L38 179 Q0 193 -38 179Z", ink2);
  oval(0, 175, 13, 13, gold);
  pin(0, 175);
  for (let x of [-53, 53])
    pin(x, 78);
  if (!m) {
    path("M-39 10Q-41 -35 7 -29Q52 -22 36 30L20 68 -23 72Z", ink2);
    path("M-18 8Q33 -14 37 14L92 43 31 36 17 62 -11 60Z", ivory);
    path("M24 26L82 40M20 50L5 50", null, ink2, 2);
    oval(10, 19, 12, 8);
    oval(14, 18, 3, 3, gold);
    path("M-53 4L-77 -38Q-36 -29 -16 -56L4 -31 63 -38 38 -6Z", red);
    path("M-65 -26Q-10 3 53 -28L37 -9 -52 3Z", gold);
    for (let k = 0; k < 8; k++)
      path(`M-35 -19Q-100 -94 -104 ${k * 8 - 29}Q-82 -83 -35 -19`, null, ink2, 1.4);
  } else {
    oval(0, 17, 46, 50, gold);
    path("M42 -3Q-21 -27 -10 34Q-4 62 31 52Q-6 96 -41 42Q-66 -23 7 -39Z", blue);
    for (let j = 0; j < 14; j++) {
      g.save();
      g.rotate(j * 0.32 - 2.5);
      path("M-3 -44L0 -66 4 -45", gold);
      g.restore();
    }
    path("M22 -5L57 28 28 31 37 46 17 58Q0 50 0 32Z", ivory);
    path("M-1 15Q13 4 28 14Q13 26 -1 15ZM20 40L35 39", ink2);
    oval(18, 14, 3, 3, ivory);
    oval(-29, 17, 7, 7, ivory);
    oval(-19, -57, 22, 23, null, ink2);
    oval(-19, -57, 37, 8, null, ink2);
    oval(-19, -57, 11, 11, red);
  }
  g.restore();
  for (const i of [1, 3])
    limb(i);
}

// packages/hand-games/dist/src/menagerie.mjs
var names = [
  "Flamingo",
  "Elephant",
  "La Volta",
  "Switchblade",
  "The Escapist",
  "Orchid Mantis",
  "Stag Beetle",
  "Atlas Moth",
  "Glass Cicada",
  "Thorn Wasp",
  "Orb Weaver",
  "Peacock Spider"
];
var palette = ["#c8352b", "#123e62", "#daa041", "#fff6dc", "#201b17"];
var TAU = 2 * Math.PI;
var length = Math.hypot;
var mix = (x, y, t) => x + (y - x) * t;
var between = ([ax, ay], [bx, by], t) => [mix(ax, bx, t), mix(ay, by, t)];
var cap = (u, limit) => Math.max(-limit, Math.min(limit, u));
var cuts = /* @__PURE__ */ new Map();
function cut(shape) {
  if (!cuts.has(shape))
    cuts.set(shape, new Path2D(shape));
  return cuts.get(shape);
}
function skeleton(nodes) {
  const { x, y } = nodes[0];
  const angle = Math.atan2(2 * x - nodes[3].x - nodes[4].x, nodes[3].y + nodes[4].y - 2 * y);
  const c = Math.cos(angle), s = Math.sin(angle);
  const q = nodes.map((p) => [(p.x - x) * c + (p.y - y) * s, (p.y - y) * c - (p.x - x) * s]);
  const halves = [-1, 1].map((sign, i) => {
    const local = (j) => [q[j + i][0] * sign, q[j + i][1]];
    return { sign, shoulder: local(1), elbow: local(5), hand: local(7), hip: local(3), knee: local(9), foot: local(11) };
  });
  return { x, y, angle, halves };
}
function drawCreature(g, p, index, colors = palette) {
  const [red, blue, gold, ivory, ink2] = colors;
  const { x, y, angle, halves } = skeleton(p.nodes);
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.lineCap = g.lineJoin = "round";
  function render(piece, fill, stroke, w) {
    if (fill) {
      g.fillStyle = fill;
      g.fill(piece);
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = w;
      g.stroke(piece);
    }
  }
  const shape = (d, f = null, s = ink2, w = 2) => render(cut(d), f, s, w);
  function oval(x2, y2, rx, ry = rx, f = ink2, s = ink2, w = 1.7) {
    g.beginPath();
    g.ellipse(x2, y2, rx, ry, 0, 0, TAU);
    if (f) {
      g.fillStyle = f;
      g.fill();
    }
    if (s) {
      g.strokeStyle = s;
      g.lineWidth = w;
      g.stroke();
    }
  }
  function mark(s, w, x2, y2, ...v) {
    g.beginPath();
    g.moveTo(x2, y2);
    if (v.length === 2)
      g.lineTo(...v);
    else if (v.length === 4)
      g.quadraticCurveTo(...v);
    else
      g.bezierCurveTo(...v);
    g.lineWidth = w;
    g.strokeStyle = s;
    g.stroke();
  }
  function at([x2, y2], a, sx, sy, draw) {
    g.save();
    g.translate(x2, y2);
    g.rotate(a);
    g.scale(sx, sy);
    draw();
    g.restore();
  }
  function sides(draw) {
    for (const half of halves)
      at([0, 0], 0, half.sign, 1, () => draw(half));
  }
  function bone(a, b, draw, thickness = 1) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    at(a, Math.atan2(-dx, dy), thickness, Math.max(0.01, length(dx, dy) * 0.01), draw);
  }
  function hatch(d, color = ink2, gap = 5, r = 105, a = 0, width = 1) {
    g.save();
    g.clip(cut(d));
    g.rotate(a);
    g.beginPath();
    for (let j = -r; j <= r; j += gap) {
      g.moveTo(j, -r);
      g.lineTo(j, r);
    }
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
    g.restore();
  }
  function sun(x2, y2, r, outer, count, tint, twist = 0, w = 1.3) {
    g.strokeStyle = tint;
    g.lineWidth = w;
    g.beginPath();
    for (let j = 0; j < count; j++) {
      const a = TAU * j / count;
      g.moveTo(x2 + r * Math.cos(a), y2 + r * Math.sin(a));
      g.lineTo(x2 + outer * Math.cos(a + twist), y2 + outer * Math.sin(a + twist));
    }
    g.stroke();
  }
  function pin(x2, y2, r = 6) {
    oval(x2, y2, r, r, gold, ink2, 1.8);
    mark(ink2, 1.7, x2 - r * 0.52, y2 + r * 0.36, x2 + r * 0.52, y2 - r * 0.36);
  }
  function eye(x2, y2, r = 9, hue = gold) {
    oval(x2, y2, r + 1, r + 1, hue);
    oval(x2, y2, 0.66 * r, 0.66 * r, ink2);
    oval(x2 - 0.22 * r, y2 - 0.26 * r, 0.18 * r, 0.18 * r, ivory, null);
  }
  function feather(x2, y2, a, w, h, col) {
    at([x2, y2], a, w, h, () => {
      shape("M0 0Q-24 19 -10 57Q-7 88 0 100Q17 51 13 32Q15 14 0 0Z", col, ink2, 1.6);
      mark(ink2, 1.3, 0, 6, 3, 57, 0, 95);
      for (let j = 12; j < 76; j += 9)
        mark(ink2, 1, -8 + j / 18, j, 0, j + 8, 9 - j / 22, j);
    });
  }
  function flamingo() {
    sides(({ hip, knee, foot }) => {
      for (const [a, b] of [[hip, knee], [knee, foot]]) {
        bone(a, b, () => {
          shape("M-5 0Q-2 12 -4 100H5Q3 52 8 1Z", red);
          mark(ivory, 1.4, 1, 4, 0, 90);
          for (let j = 12; j < 93; j += 8)
            mark(ink2, 0.9, -4, j, 2, j + 1);
        });
      }
      oval(...knee, 10, 11, red);
      pin(...knee, 5);
      at(foot, cap((knee[0] - foot[0]) / 95, 0.68), 1, 1, () => {
        shape("M-6 -5L-21 13Q-2 4 4 18Q12 7 40 17L4 -2Z", red);
        shape("M0 0L4 17M3 0L21 11");
        pin(0, 0, 4);
      });
    });
    const back = "M-64 103Q-104 110 -102 212L-121 250Q-62 216 -41 229Q77 242 66 143Q56 87 -13 105Z";
    shape(back, ink2);
    hatch(back, ivory, 6, 284, 0.66);
    oval(-10, 157, 83, 64, red);
    sides(({ shoulder, elbow, hand }) => {
      bone(shoulder, elbow, () => {
        for (let k = 0; k < 6; k++)
          feather(5, 14 + 13 * k, 1.1 - 0.11 * k, 1.45, 1.19, red);
        shape("M0 -11C51 -10 27 78 0 111Q-34 88 -37 43Q-46 -4 0 -11Z", ivory);
        for (let k = 0; k < 6; k++)
          feather(-25 + 8 * k, 4 + 5 * k, 0.2, 0.72, 0.6, red);
      });
      bone(elbow, hand, () => {
        for (let j = 0; j < 6; j++)
          feather(-12 + j * 6, 28 + j * 5, 0.68 - j * 0.15, 1, 1.05, ink2);
        for (let j = 0; j < 5; j++)
          feather(-16 + j * 9, 0, 0.34 - j * 0.11, 0.91, 0.84, red);
        pin(0, 0);
        pin(0, 100);
      });
    });
    const neck = "M-31 169C-101 123 -28 83 2 64Q27 46 7 27L27 9Q71 56 18 83C-52 120 -18 124 22 144Q35 162 17 192L-13 204Z";
    shape(neck, red);
    g.save();
    g.globalAlpha *= 0.24;
    shape(neck, ivory, null);
    g.restore();
    shape("M-20 170C-84 121 -9 89 11 73Q42 54 22 31", null, ivory, 4);
    for (let j = 0; j < 9; j++)
      mark(ink2, 1, -38 + j * 3, 116 + j * 4, -19 + j * 3, 138 + j * 3);
    for (let j = 0; j < 8; j++)
      mark(ink2, 1, 20 + j * 2, 62 - j * 4, 33 + j * 1.5, 71 - j * 4);
    for (let k = 0; k < 7; k++)
      mark(ivory, 1.1, -42 + k * 3, 149 + k * 3, -35 + k * 6, 176 + k * 3, -17 + k * 4, 188 + k * 3);
    shape("M-30 35Q-54 -15 -8 -28Q34 -37 46 14L41 43Q21 13 -4 33Q-21 42 -30 35Z", red);
    shape("M18 -14Q46 -14 57 6L48 30Q18 40 2 18L1 -1Z", ivory);
    shape("M40 22L56 4Q105 16 101 49Q101 69 81 88L76 48Z", ink2);
    shape("M40 23L61 2 89 17 72 47Z", ivory);
    shape("M48 19L76 32Q90 40 86 60", null, gold, 2);
    eye(21, 5, 9);
  }
  function elephant() {
    const [a, b] = halves;
    const sway = cap((a.hand[1] - b.hand[1]) * 37e-4, 0.69);
    function leg(top, knee, foot, pattern) {
      bone(top, knee, () => {
        shape("M-28 -5Q-46 38 -27 97Q0 118 23 102Q40 70 29 0Z", blue);
        for (let i = 0; i < 6; i++)
          mark(ivory, 1.1, -23 + i * 4, 3, -32 + i * 4, 24, -18 + i * 3, 84);
      });
      bone(knee, foot, () => {
        shape("M-25 -4Q-22 62 -35 90Q-46 120 13 116Q55 111 39 91Q22 66 25 0Z", blue);
        for (let j = 0; j < 9; j++)
          mark(ivory, 1.2, -22, j * 7, 2, j * 7 + 6, 24, j * 7);
        shape("M-30 65Q4 72 29 65L32 80Q0 90 -32 80Z", pattern);
        for (let j = 0; j < 5; j++)
          oval(-22 + 11 * j, 76, 3, 3, gold, ink2, 1);
        for (let j = 0; j < 3; j++)
          oval(-17 + 20 * j, 105, 10, 9, ivory);
        pin(0, 0, 8);
      });
    }
    sides(({ hip, knee, foot }) => leg(hip, knee, foot, red));
    oval(0, 144, 106, 117, blue);
    const cloth = "M-92 88L0 65 91 88 84 224 0 267 -85 224Z";
    shape(cloth, red);
    hatch(cloth, ink2, 8, 290, 0.32, 0.82);
    for (let i = 0; i < 4; i++)
      mark(i % 2 ? ink2 : gold, 3, -84, 195 + i * 7, 0, 269 + i * 7, 84, 195 + i * 7);
    sides(({ shoulder, elbow, hand }) => {
      leg(shoulder, elbow, hand, gold);
      at([23, 31], cap((hand[1] - 201) / 380, 0.43), 1, 1, () => {
        const ear = "M16 5C48 -57 124 -72 149 -25Q176 22 144 62Q134 67 133 98Q107 146 83 118Q34 99 16 5Z";
        shape(ear, blue);
        hatch(ear, ink2, 4.8, 215, -0.41);
        for (let j = 0; j < 17; j++) {
          const t = -0.46 + j * 0.085;
          mark(ivory, j % 2 ? 1 : 2, 23, 20, 69, 24 + j * 0.3, 29 + 115 * Math.cos(t), 21 + 93 * Math.sin(t));
        }
        shape("M34 -6Q101 -65 131 -26M85 111Q124 127 133 55", null, ivory, 2.2);
        pin(28, 15);
      });
    });
    shape("M-60 82Q-99 -27 -33 -46Q5 -56 35 -46Q100 -25 60 82L41 138Q0 164 -41 138Z", blue);
    sides(() => {
      for (let j = 0; j < 9; j++)
        mark(ivory, 1, 18 + j * 2, 109, 49 + j, 82, 46 + j * 2, 23 + j * 2);
      shape("M25 99Q67 137 103 76Q100 154 24 121Z", ivory);
      shape("M31 114Q64 132 93 100");
      shape("M24 49Q49 26 62 45L48 60Z", ivory);
      eye(43, 45, 9);
    });
    for (let j = 0; j < 6; j++)
      mark(ivory, 1.4, -27, 51 + j * 7, 0, 37 + j * 7, 27, 51 + j * 7);
    shape("M-65 -24Q0 -78 65 -24L50 -2 0 42 -51 -1Z", red);
    sun(0, -19, 11, 32, 30, gold, 0.1, 2);
    oval(0, -19, 16, 16, gold);
    oval(0, -19, 10, 10, ink2);
    g.save();
    g.translate(0, 85);
    g.rotate(sway * 0.34);
    for (let i = 0; i < 13; i++) {
      g.rotate(sway * 0.17 + (i > 7 ? -0.39 : 0));
      const w = 27 - i * 1.38;
      oval(0, 11, w, 20, blue);
      mark(ivory, 1.6, -w + 2, 10, -5, 1, w - 4, 6);
      mark(ink2, 1.6, -w + 2, 15, 0, 11, w - 2, 13);
      g.translate(0, 13);
    }
    oval(0, 10, 11, 9, ivory);
    oval(0, 10, 6, 4, ink2);
    g.restore();
  }
  function performer() {
    const diva = index === 2, punk = index === 3, coat = diva ? red : punk ? ink2 : blue;
    sides(({ hip, knee, foot, elbow, shoulder }) => {
      bone(hip, knee, () => {
        shape("M-27 -10Q-29 24 -14 100L18 100Q40 34 24 -9Z", diva ? ivory : ink2);
        for (let j = 0; j < 3; j++)
          mark(diva ? red : ivory, 1.6, 14 + j * 4, 4, 20 + j * 2, 47, 8 + j * 3, 87);
        if (punk)
          shape("M-18 37L23 18L16 28 -17 49L22 46 -20 63Z", ivory);
      });
      bone(knee, foot, () => {
        shape("M-12 -7Q-31 31 -6 99H11Q10 65 23 26L15 -6Z", diva ? ivory : ink2);
        if (punk)
          shape("M-21 23L19 32V83L-20 88Z", blue);
        for (let i = 0; i < 7; i++) {
          const y2 = 26 + i * 8;
          if (punk) {
            mark(ivory, 1.8, -9, y2, 10, y2 + 7);
            mark(ivory, 1.8, 10, y2, -9, y2 + 7);
          } else
            mark(diva ? red : gold, 1.6, -10, y2, 12, y2);
        }
        shape("M-11 91H15Q30 110 52 102Q46 119 22 117L-9 113Z", diva ? red : ink2);
        if (punk)
          shape("M-13 108L49 106V119H-13Z", gold);
        pin(0, 0, 7);
      });
      bone(shoulder, elbow, () => {
        shape("M-13 -3Q-4 -35 19 -8Q36 12 11 96H-12Z", coat);
        if (diva) {
          oval(2, 21, 33, 39, red);
          for (let i = -3; i <= 3; i++)
            mark(ivory, 2, i * 6, -9, i * 13, 23, i * 4, 55);
        } else {
          if (punk)
            shape("M19 0L38 -9 24 12 49 7 20 26 34 28 18 42Z", gold);
          mark(ivory, 1.7, 8, 2, 25, 23, 6, 92);
          shape("M-13 62L18 52 15 63 -13 70Z", red);
        }
      });
    });
    if (diva) {
      sides(({ hip, knee }) => bone(hip, knee, () => {
        const panel = "M-42 -15Q13 1 25 -12L83 136Q7 176 -41 144Z";
        shape(panel, red);
        hatch(panel, ivory, 9, 205, -0.28);
        shape("M-41 124Q16 152 76 117L79 128Q7 159 -41 135Z", gold);
      }));
    }
    shape("M-51 66Q0 54 51 66Q74 70 61 105L39 153 60 220 0 241 -60 220 -39 153 -61 105Q-70 76 -51 66Z", coat);
    if (diva) {
      shape("M-38 113Q0 94 38 113L32 193 0 221 -32 193Z", ink2);
      for (let j = 0; j < 7; j++) {
        mark(gold, 2, -31, 115 + j * 11, 27, 131 + j * 11);
        mark(gold, 2, 31, 115 + j * 11, -27, 131 + j * 11);
      }
      for (let k = -9; k <= 9; k++)
        at([0, 83], k * 0.149, 1, 0.76, () => {
          shape("M0 0L-10 -126 0 -158 10 -126Z", k % 2 ? ivory : gold);
          mark(ink2, 1, 0, -30, 0, -132);
          oval(0, -129, 4, 10, red);
        });
      for (let j = 0; j < 14; j++)
        oval(-49 + j * 7.5, 89 + 12 * Math.sin(j * Math.PI / 13), 5, 6, ivory);
    } else {
      shape("M-31 64H31L12 123 0 161 -12 123Z", ivory);
      if (punk) {
        shape("M-49 72L-8 94 -31 73 27 201 -32 135 -17 125 -53 106Z", blue);
        shape("M49 72L37 103 23 98 30 117 8 139 30 67Z", red);
        shape("M-48 174L44 160 47 182 -48 199Z", gold);
        for (let i = 0; i < 6; i++)
          oval(-35 + i * 13, 183 - i * 2, 4, 4, ink2);
        shape("M-41 145L-21 174M-29 132L6 192M40 137L11 150", null, ivory, 1.5);
        for (let i = 0; i < 8; i++)
          oval(-38 + i * 10, 194 - i * 1.8 + i * (7 - i) * 1.3, 6, 3.5, null, ivory, 1.4);
        for (let i = 0; i < 5; i++)
          mark(ivory, 1.8, -41 + i * 6, 69 + i * 11, -35 + i * 6, 69 + i * 11);
        sun(35, 120, 5, 13, 10, gold);
        oval(35, 120, 5, 5, red);
      } else {
        shape("M-38 53L-62 89 -27 98 -42 110 0 160 42 110 27 98 62 89 38 53 0 149Z", ink2);
        shape("M-32 77L0 87 32 77 27 101 0 93 -27 101Z", red);
        for (let i = 0; i < 4; i++)
          pin(0, 155 + i * 18, 5);
        shape("M-47 137L-15 146M-42 150L-12 156", null, ivory, 2);
      }
    }
    if (diva) {
      for (let k = 0; k < 18; k++) {
        const x2 = 47 * Math.cos(k * 0.349), y2 = 7 + 50 * Math.sin(k * 0.349);
        oval(x2, y2, 19, 20, blue);
        oval(x2, y2, 12, 14, ink2, ivory);
        oval(x2, y2, 4, 7, gold);
      }
    } else if (punk) {
      for (let k = -5; k <= 6; k++)
        at([1, 17], 0.2 * k, 1, 1, () => {
          shape("M-15 -35L4 -109 13 -40Z", k % 2 ? gold : red);
          mark(ink2, 1, 3, -85, -4, -41);
        });
      oval(-5, 10, 47, 53, ink2);
    } else {
      shape("M-43 2L-64 -76Q-11 -89 54 -81L32 5Z", ink2);
      shape("M-46 -27Q10 -16 39 -28L37 -5 -44 -4Z", red);
      shape("M-52 -71L-37 -27M-45 -72L-32 -25M-31 -70L-23 -36", null, ivory, 1.5);
    }
    shape("M-39 -7Q-24 -34 31 -14Q46 15 29 44L7 69 -19 63 -37 32Z", ivory);
    shape("M-30 9Q-13 -2 -4 9L-13 13 1 22 -19 32 -28 25Z", punk ? red : gold);
    shape("M-31 14Q-20 9 -8 16Q-21 22 -31 14ZM9 14Q20 7 32 12Q20 21 9 14Z", ink2);
    shape("M-31 5L-9 10M7 6L26 -1M7 12L13 31 1 34", null, ink2, 2.5);
    for (let k = 0; k < 6; k++) {
      mark(ink2, 0.9, 18 + k * 3, 22, 24 + k * 1.7, 19, 34, 19 + k * 1.9);
      mark(ink2, 0.9, -36 + k * 2, 25, -20 + k, 33, -14, 32 + k);
    }
    for (const x2 of [-18, 22])
      oval(x2, 14, 1.9, 2.3, ivory, null);
    if (diva) {
      shape("M-18 46Q-8 28 0 40Q12 30 18 43Q1 64 -18 46Z", red);
      oval(0, 45, 9, 6);
      for (const sign of [-1, 1]) {
        oval(sign * 42, 32, 8, 12, gold);
        oval(sign * 42, 53, 5, 10, ivory);
      }
    } else if (punk) {
      shape("M-19 45L19 42 2 52Z", ink2);
      oval(-45, 31, 13, 13, null, gold, 4);
      for (let i = 0; i < 5; i++)
        mark(ink2, 1.3, -31, 29 + i * 4, -23, 26 + i * 4);
    } else {
      shape("M-82 -18Q0 -9 77 -23Q42 8 -53 0Z", ink2);
      shape("M-61 -15Q-9 -8 55 -18", null, gold, 1.3);
      shape("M0 39Q-24 32 -45 47Q-13 52 0 42Q21 49 41 38Q22 31 0 39Z", ink2);
      oval(-20, 14, 17, 17, null, ink2, 4);
      oval(-20, 14, 15, 15, null, gold, 2);
      mark(ink2, 1, -35, 19, -52, 47, -23, 81);
    }
    if (!diva && !punk) {
      const [[a, b], [c, d]] = halves.map((h) => [h.hand[0] * h.sign, h.hand[1]]);
      const count = Math.ceil((length(c - a, b - d) + 60) / 12);
      for (let i = 0; i <= count; i++) {
        const u = i / count;
        const center = [mix(a, c, u), mix(b, d, u) + 52 * Math.sin(u * Math.PI)];
        at(center, Math.atan2(d - b + 52 * Math.PI * Math.cos(u * Math.PI), c - a), 1, 1, () => {
          oval(0, 0, 10, i % 2 ? 3 : 6, null, ink2, 2.5);
          mark(gold, 1.2, -6, -2, 6, -2);
        });
      }
    }
    sides(({ elbow, hand }) => {
      bone(elbow, hand, () => {
        shape("M-14 -3Q-18 37 -8 84H8Q19 39 14 -3Z", coat);
        shape("M-15 66H16L22 83H-20Z", diva ? red : gold);
        shape("M-10 85Q-17 110 -10 118L-1 113Q14 136 11 91Z", ivory);
        shape("M-1 96L-2 114M4 99L6 117M9 94L10 112", null, ink2, 1.3);
        if (!diva && !punk)
          oval(0, 89, 18, 15, null, ink2, 6);
        pin(0, 0);
        pin(0, 100, 5);
      });
    });
  }
  function entomology() {
    const mantis = index === 5, stag = index === 6, moth = index === 7, cicada = index === 8, wasp = index === 9;
    const spider = index >= 10, fan = index === 11;
    const dye = [red, blue, red, blue, gold, gold, blue][index - 5];
    function feelers() {
      sides(({ hand }) => {
        const tilt = cap((hand[1] - 202) / 490, 0.4);
        at([13, 12], tilt, 1, 1, () => {
          shape("M0 0Q22 -84 82 -68", null, ink2, moth ? 4 : 2);
          if (moth || wasp) {
            for (let i = 0; i < 20; i++) {
              const r = i / 19, x2 = 44 * r + 38 * r * r, y2 = -168 * r + 100 * r * r;
              const h = 12 * Math.sin(Math.PI * r) + 2;
              mark(ink2, 2, x2 - h * 0.6, y2 - h, x2 + h * 0.8, y2 + h);
            }
          }
          oval(82, -68, moth ? 5 : 3, moth ? 5 : 3, gold);
        });
      });
    }
    function compound(x2, y2, w, h, col) {
      at([x2, y2], 0.33, 1, 1, () => {
        oval(0, 0, w + 4, h + 4, col);
        oval(0, 0, w, h, ink2);
        for (let j = -3; j <= 3; j++)
          for (let i = -3; i <= 3; i++) {
            if (i * i + j * j > 11)
              continue;
            oval(i * w / 4 + j % 2, j * h / 4, w * 0.09, h * 0.08, i + j < 0 ? ivory : col, null);
          }
      });
    }
    function leg(a, b, c, size = 1, falciform = false, claw = true) {
      const striped = wasp || spider || cicada;
      bone(a, b, () => {
        if (falciform) {
          shape("M-6 -1Q-34 35 -15 79L-3 117Q31 79 9 -2Z", red);
          shape("M7 0Q-12 70 -7 96", null, ivory, 3);
          for (let k = 0; k < 9; k++)
            mark(ink2, 1.4, -16, k * 7 + 18, 5, k * 7 + 30);
        } else {
          shape("M-6 0Q-11 16 -8 42L-4 98H5Q13 33 6 0Z", mantis ? ivory : ink2);
          mark(mantis ? red : ivory, 1.5, -3, 4, -4, 47, 0, 94);
          if (striped) {
            for (let k = 0; k < 4; k++)
              mark(dye, 5, -5, 27 + k * 11, 7, 31 + k * 11);
          }
          if (stag)
            shape("M5 25L18 11 8 48 23 38 6 81Z", ink2);
          if (mantis)
            shape("M-7 38Q-38 61 -12 78L5 104Q29 42 -7 38Z", red);
        }
        pin(0, 0, 6);
      }, size);
      bone(b, c, () => {
        if (falciform) {
          shape("M-5 -5C-39 3 -25 98 14 135Q-4 101 3 36L13 1Z", ivory);
          for (let j = 0; j < 8; j++)
            at([0, 14 + 10 * j], -0.03 * j, 0.8, 0.8, () => shape("M-2 2L13 15 -3 -1Z", ink2));
          shape("M-26 12Q-19 84 -2 106", null, red, 3);
        } else {
          shape("M-7 -1Q-6 80 -2 103L5 100Q10 29 6 0Z", ink2);
          if (striped || moth)
            for (let j = 0; j < 6; j++)
              mark(j % 2 ? ivory : dye, 4, -4, 7 + 11 * j, 6, 11 + 11 * j);
          if (mantis) {
            shape("M2 8Q28 34 11 60L0 80 -7 63Q-21 30 2 8Z", ivory);
            hatch("M2 8Q28 34 11 60L0 80 -7 63Q-21 30 2 8Z", red, 5, 92, 0.65);
          }
          if (spider || stag)
            for (let i = 0; i < 8; i++)
              mark(ink2, 1.5, 4, 16 + i * 9, 12 + i % 2 * 6, 29 + i * 9);
        }
        if (claw) {
          shape("M0 98Q-8 112 -2 130L6 142M-3 129L-10 141", null, ink2, 2.6);
          oval(0, 102, 3, 4, ink2);
        }
        pin(0, 0, 7);
      }, size);
    }
    function undercarriage({ shoulder, elbow, hand, hip, knee, foot }) {
      const middle = between(elbow, knee, 0.46), tip = between(hand, foot, 0.45);
      const spread = spider ? 85 : 58;
      const knee2 = [middle[0] + spread, middle[1] + 12];
      leg([35, 139], knee2, [tip[0] + 57, tip[1] + 34], 0.86);
      if (spider) {
        const edge = between(shoulder, hand, 0.4);
        leg([27, 92], [edge[0] + 104, edge[1] - 73], [tip[0] + 101, tip[1] - 113], 0.82);
      }
      if (spider) {
        leg([23, 156], [knee[0] + 39, knee[1] - 34], knee, 1, false, false);
        bone(knee, foot, () => {
          shape("M-7 0L-2 109 2 120 4 103 7 0Z", ink2);
          for (let j = 0; j < 5; j++)
            mark(ivory, 4, -5, 16 + j * 10, 5, 21 + j * 10);
          pin(0, 0);
        });
      } else
        leg(hip, knee, foot, mantis ? 0.88 : 0.95);
    }
    function elytra() {
      sides(({ hand }) => {
        at([1, 101], cap(-0.025 + (hand[1] - 202) * 2e-3, 0.41), 1, 1, () => {
          const wing = "M0 5Q38 -20 58 24C94 134 53 185 0 190Z";
          shape(wing, blue);
          hatch(wing, ink2, 5, 214, -0.38);
          for (let j = 0; j < 8; j++)
            mark(j % 3 ? gold : ivory, j % 3 ? 1.3 : 2.4, 6 + j * 6, 18, 8 + j * 14, 94, 6 + j * 3, 180 - j * 2);
          shape("M4 6Q33 -3 48 15L36 27Q23 19 4 29Z", red);
          for (let j = 0; j < 5; j++)
            oval(13 + j * 8, 17, 2.3, 3.3, ivory);
          pin(12, 11);
        });
      });
      shape("M-12 96L0 118 12 96Z", gold);
    }
    function mothWing({ hand, elbow }) {
      const spread = cap((hand[0] - 130) / 95, 0.35);
      const flap = cap((hand[1] - 210) / 214, 0.88);
      at([20, 88], flap * 0.53, 1 + spread * 0.42, 1, () => {
        const lower = "M-4 3Q64 19 133 73Q157 125 114 201Q104 213 94 198Q67 221 61 193Q28 202 18 147Z";
        shape(lower, gold);
        for (let i = 0; i < 3; i++)
          at([0, -i * 9], 0, 1, 1, () => shape("M22 157Q30 190 58 171Q75 198 94 178Q119 193 135 130", null, i % 2 ? ivory : ink2, 4));
        for (let j = 0; j < 10; j++)
          mark(ink2, 1.6, 10, 17, 28 + j * 15, 105, 33 + j * 9, 175);
        oval(84, 122, 38, 44, ink2);
        sun(84, 122, 13, 31, 45, ivory, -0.27, 1.65);
        oval(84, 122, 23, 24, red);
        oval(84, 122, 12, 13, ink2);
        oval(76, 114, 5, 6, ivory);
      });
      at([23, 78], cap((elbow[1] - 136) / 151, 1) * 0.7 + flap * 0.28, 1 + spread * 0.5, 1, () => {
        const upper = "M-3 1C70 -74 161 -120 187 -76Q194 -51 163 -42Q136 -29 149 -12Q172 20 145 73Q115 97 82 79Q21 49 -3 1Z";
        shape(upper, red);
        hatch(upper, ink2, 5, 250, 0.21, 0.8);
        shape("M6 5Q128 -99 163 -79L137 -58Q106 -55 47 2L119 22Q92 56 78 57Z", gold);
        shape("M18 -2Q112 -85 170 -78Q173 -64 166 -53Q139 -41 145 -22Q97 -47 18 -2Z", ink2);
        shape("M39 4Q69 -18 108 -19L85 15Z", ivory);
        shape("M25 18Q153 29 151 10M59 62Q113 31 146 68", null, ivory, 6);
        shape("M57 56Q113 25 151 62", null, ink2, 4);
        for (let i = 0; i < 7; i++)
          mark(ink2, 1.5, 7, 3, 82 + i * 11, 25 - i * 7, 64 + i * 13, 65 - i * 6);
        eye(152, -66, 11, ivory);
        for (let i = 0; i < 6; i++)
          oval(83 + i * 10, 70 + 5 * Math.sin(i * 0.91), 3, 4, gold);
      });
    }
    function gauze({ hand }) {
      const angle2 = cap((hand[1] - 175) / 245, 0.66);
      for (let w = 0; w < 2; w++) {
        const a = wasp ? (w ? -0.58 : -0.18) + angle2 * 0.47 : (w ? 0.17 : 0.41) + angle2 * 0.31;
        at([27, 85], a, wasp ? 0.68 : 0.93, wasp ? 0.65 : w ? 0.88 : 0.95, () => {
          const wing = "M0 3Q108 -1 130 139Q145 210 102 250Q35 238 12 100Z";
          g.save();
          g.globalAlpha *= 0.68;
          shape(wing, ivory);
          g.restore();
          for (let j = 0; j < 7; j++)
            mark(j % 2 ? ink2 : blue, j === 6 ? 3 : 1.3, 1, 6, 9 + j * 17, 58, 46 + j * 19, 197, 103, 248);
          for (let k = 0; k < 5; k++)
            mark(ink2, 1.2, 25 + k * 13, 82 + k * 30, 43 + k * 9, 43 + k * 52, 80 + k * 11, 71 + k * 36);
          shape("M2 10Q97 14 125 131Q96 54 2 10Z", gold);
          for (let k = 0; k < 4; k++)
            oval(70 + k * 9, 192 + k * 10, 4, 7, blue);
        });
      }
    }
    function abdomen() {
      if (mantis) {
        shape("M-18 35L-14 90 -36 153 -21 190 0 265 28 208 35 160 15 100 15 32Z", ivory);
        sides(() => {
          for (let j = 0; j < 5; j++)
            at([j * 3, 108 + j * 15], -0.34 + j * 0.045, 0.95, 1.04, () => {
              shape("M-3 9Q22 -4 28 36Q38 75 0 104Q-10 72 -3 9Z", j % 2 ? red : ivory);
              shape("M0 21Q16 61 0 95", null, j % 2 ? ivory : red);
            });
        });
      } else if (wasp) {
        shape("M-25 109Q0 145 -31 168Q-73 225 0 337Q73 225 31 168Q0 145 25 109Z", ink2);
        for (let j = 0; j < 5; j++)
          at([0, 163 + j * 28], 0, [0.68, 0.95, 1, 0.84, 0.52][j], 1, () => {
            shape("M-42 1L-22 12 0 4 22 12 42 1 41 17Q0 43 -41 17Z", gold);
            mark(ink2, 1.8, -35, 10, 0, 35, 35, 10);
          });
        shape("M-6 321L0 371 6 321Z", ink2);
      } else if (spider) {
        const w = fan ? 89 : 72;
        oval(0, 206, w, fan ? 101 : 96, ink2);
        if (fan) {
          for (let j = 0; j < 30; j++)
            at([0, 206], TAU * j / 30, 1, 1, () => {
              shape("M-12 -51L-9 -102 0 -114 11 -102 9 -58Z", j % 2 ? blue : red);
              oval(0, -92, 4, 12, j % 2 ? ivory : gold);
            });
          sun(0, 206, 31, 80, 76, ivory, 0.46);
          oval(0, 206, 54, 59, blue, ink2, 4);
          sides(() => {
            shape("M0 175L29 159 48 195 15 190 26 218 0 251Z", red);
            oval(25, 229, 10, 16, ivory);
            oval(27, 225, 5, 7, gold);
          });
        } else {
          for (let i = 0; i < 20; i++)
            mark(blue, 3, -49 - Math.sin(i / 6) * 18, 139 + i * 7, 0, 148 + i * 7, 50 + Math.sin(i / 6) * 18, 140 + i * 7);
          shape("M-53 149L0 175 53 149 14 206 47 259 0 246 -47 259 -14 206Z", red);
          shape("M-37 164L0 188 37 164 7 209 26 238 0 223 -26 238 -7 209Z", gold);
          for (let j = 0; j < 11; j++)
            for (const h of [-1, 1])
              oval((49 + Math.sin(j * 0.28) * 10) * h, 148 + j * 12, 3, 5, ivory);
        }
      } else {
        for (let i = 0; i < 11; i++) {
          const w = (1 - i * 0.038) * (moth ? 36 : 55);
          oval(0, 135 + i * 15, w, 28, i % 2 ? ink2 : dye);
          mark(ivory, 1.6, -w * 0.8, 137 + i * 15, 0, 155 + i * 15, w * 0.8, 137 + i * 15);
        }
      }
    }
    function thorax() {
      if (mantis) {
        shape("M-37 85L-13 116H13L37 85 19 48H-19Z", red);
        shape("M0 38L17 81 0 120 -17 81Z", ivory);
        shape("M0 48V109M-26 71L-34 98M26 71L34 98");
      } else if (stag) {
        shape("M-49 55L-69 87Q0 130 69 87L49 55Q18 33 -49 55Z", ink2);
        for (let j = 0; j < 6; j++)
          mark(j % 2 ? gold : blue, 2, -51 - j * 2, 59 + j * 5, 0, 81 + j * 8, 51 + j * 2, 59 + j * 5);
      } else {
        oval(0, 92, spider ? 52 : 43, 61, dye);
        sun(0, 94, 14, 42, 62, ink2, 0.35, 1.5);
        if (moth)
          for (let k = 0; k < 8; k++)
            mark(gold, 6, -17, 55 + k * 10, 0, 72 + k * 10, 17, 55 + k * 10);
        else {
          shape("M-15 46L0 74 15 46 27 104 0 138 -27 104Z", ink2);
          shape("M0 68L-9 111 0 124 9 111Z", gold);
        }
      }
    }
    function head() {
      if (stag) {
        sides(() => {
          shape("M14 27C57 8 91 -42 16 -85L38 -44 22 -49 37 -22 9 -28 22 -2Z", ink2);
          shape("M23 17Q81 -26 27 -67M32 4Q68 -27 40 -51", null, gold, 1.7);
          shape("M30 24L86 -2 104 -23 104 -3 82 12", ink2);
        });
        shape("M-48 18L-39 -2H39L48 18 36 58H-36Z", blue);
        sides(() => {
          compound(37, 23, 9, 14, gold);
          mark(ivory, 1.3, 18, 6, 27, 30, 11, 46);
        });
        shape("M-7 8V45M7 8V45", null, ink2, 4);
      } else if (spider) {
        sides(() => {
          shape("M17 42Q54 58 11 91L23 63Q-7 69 7 43Z", ink2);
          shape("M33 34Q86 62 41 96Q63 53 23 50Z", dye);
        });
        oval(0, 24, fan ? 65 : 47, 41, ink2);
        sides(() => {
          eye(fan ? 21 : 15, 23, fan ? 19 : 10, fan ? gold : red);
          eye(fan ? 51 : 36, 24, fan ? 9 : 6, ivory);
          eye(8, -3, 4, gold);
          eye(24, 0, 5, red);
          for (let k = 0; k < 9; k++)
            mark(ink2, 1, 23 + k * 3, -3, 36 + k * 4, -20 + k * 3);
          mark(ivory, 2, 3, 49, 32, 60, 44, 39);
        });
      } else if (mantis) {
        feelers();
        shape("M-58 -4L0 9 58 -4Q44 49 0 68Q-44 49 -58 -4Z", ivory);
        sides(() => {
          compound(44, 16, 17, 26, red);
          shape("M22 17L6 22 0 56 17 41Z", red);
          mark(ink2, 2.5, 0, 57, 23, 51, 21, 76);
        });
      } else {
        feelers();
        oval(0, 27, 38, 37, ink2);
        sides(() => compound(cicada ? 43 : 31, 22, cicada ? 20 : 14, 22, dye));
        if (moth) {
          oval(0, 41, 18, 18, gold);
          shape("M15 42Q10 18 -6 30Q-21 48 -3 51Q11 52 5 39L-3 43", null, ink2, 2.5);
        } else {
          shape("M0 -12L18 21 0 61 -18 21Z", dye);
          shape("M0 14V57M-5 52Q-23 63 4 78M4 52Q21 63 0 78");
          for (let k = 0; k < 3; k++)
            oval(-8 + k * 8, 17 + k % 2 * 6, 4, 4, cicada ? red : ivory);
          if (cicada) {
            for (let k = 0; k < 5; k++)
              mark(ivory, 1.4, -12 + k, 29 + k * 4, 0, 37 + k * 4, 12 - k, 29 + k * 4);
          }
        }
      }
    }
    sides(undercarriage);
    abdomen();
    if (moth)
      sides(mothWing);
    if (cicada || wasp)
      sides(gauze);
    if (stag)
      elytra();
    thorax();
    sides(({ elbow, hand }) => {
      leg([mantis ? 14 : 29, 82], elbow, hand, mantis ? 1.2 : spider ? 1.08 : 0.83, mantis);
    });
    head();
  }
  if (index === 0)
    flamingo();
  else if (index === 1)
    elephant();
  else if (index < 5)
    performer();
  else
    entomology();
  g.restore();
}

// packages/hand-games/dist/src/strings.mjs
var inks = ["#ec402e", "#e79200", "#009874", "#2868eb", "#9c42d9"];
function tension(left, right, i, offset = 1.2) {
  const dx = offset + right[0] - left[0], dy = right[1] - left[1];
  const length2 = Math.hypot(dx, dy);
  const pitch = 146.83 * 2 ** (([0, 7, 12, 16, 21][i] + 8 * (length2 - 0.9)) / 12);
  return { length: length2, pitch, light: 1 - (left[1] + right[1]) / 2 };
}
var Instrument = class {
  constructor() {
    this.notes = [];
    this.active = 0;
  }
  async enable() {
    if (!this.ctx) {
      const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const master = this.master = ctx.createGain();
      master.gain.value = 0;
      const limiter = ctx.createDynamicsCompressor();
      master.connect(limiter).connect(ctx.destination);
    }
    await this.ctx.resume();
    this.enabled = true;
    this.mix();
  }
  mix() {
    const level = 0.62 / Math.max(1, this.active / 5);
    this.master.gain.setTargetAtTime(level, this.ctx.currentTime, 0.025);
  }
  createNote() {
    const ctx = this.ctx;
    const o = ctx.createOscillator(), filter = ctx.createBiquadFilter(), v = ctx.createGain(), pan = ctx.createStereoPanner();
    v.gain.value = 0;
    filter.type = "lowpass";
    filter.Q.value = 0.4;
    o.connect(filter).connect(v).connect(pan).connect(this.master);
    o.start();
    return { o, filter, v, pan, active: false };
  }
  mute() {
    this.enabled = false;
    for (const note of this.notes) {
      if (!note)
        continue;
      note.o.stop(this.ctx.currentTime + 0.08);
    }
    this.notes = [];
    this.active = 0;
    if (this.master)
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
  }
  play(i, info, energy, voice, finger = i % 5) {
    if (!this.enabled)
      return;
    if (!info && !this.notes[i]?.active)
      return;
    const note = this.notes[i] ??= this.createNote();
    const { o, v, filter, pan } = note, time = this.ctx.currentTime;
    if (note.active !== !!info) {
      note.active = !!info;
      this.active += info ? 1 : -1;
      this.mix();
    }
    if (info) {
      const kind = { glass: "sine", reed: "sawtooth", wire: "triangle" }[voice];
      if (o.type !== kind)
        o.type = kind;
      if (note.finger !== finger) {
        pan.pan.setTargetAtTime((finger - 2) * 0.23, time, 0.015);
        note.finger = finger;
      }
      if (energy < 1e-3)
        energy = 0;
      const cutoff = info.pitch * (1.35 + info.light * 4 + energy * 3);
      if (note.pitch !== info.pitch)
        o.frequency.setTargetAtTime(info.pitch, time, 0.035);
      if (note.cutoff !== cutoff)
        filter.frequency.setTargetAtTime(cutoff, time, 0.04);
      note.pitch = info.pitch;
      note.cutoff = cutoff;
    }
    const gain = info ? 0.018 + energy * 0.21 : 0;
    if (note.gain !== gain)
      v.gain.setTargetAtTime(gain, time, energy > 0.42 ? 9e-3 : 0.055);
    note.gain = gain;
  }
  close() {
    this.mute();
    this.ctx?.close().catch(() => {
    });
  }
};

// packages/hand-games/dist/src/strings.mjs?v=307e5605548a
var tips = [4, 8, 12, 16, 20];
var clamp2 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function fingertips(landmarks) {
  return tips.map((i) => [clamp2(1 - landmarks[i].x), clamp2(landmarks[i].y)]);
}

// packages/hand-games/dist/src/puppet-hands.mjs
var distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function cost(a, b) {
  if (!b)
    return 1;
  const future = Math.min(85, a.at - b.at);
  return Math.min(0.95, distance(a, { x: b.x + future * b.vx, y: b.y + future * b.vy })) + (a.label && b.label && a.label !== b.label ? 0.16 : 0);
}
var PuppetHands = class {
  two = false;
  slots = [null, null];
  pending = null;
  read(landmarks, labels = [], now = performance.now()) {
    const seen = landmarks.slice(0, 2).map((hand, i) => ({
      x: (hand[0].x + hand[9].x) * 0.5,
      y: (hand[0].y + hand[9].y) * 0.5,
      width: Math.max(distance(hand[5], hand[17]), distance(hand[0], hand[9]) * 0.77),
      source: hand,
      tips: fingertips(hand),
      label: labels[i],
      at: now
    }));
    const slots = this.slots;
    for (let i = 0; i < 2; i++)
      if (slots[i] && now - slots[i].at >= 480)
        slots[i] = null;
    if (!seen.length) {
      this.pending = null;
      return [];
    }
    let first = slots[1] && !slots[0] ? 1 : 0;
    if (slots[0] && slots[1]) {
      const total = (k) => cost(seen[0], slots[k]) + (seen[1] ? cost(seen[1], slots[1 - k]) : 0);
      if (total(1) < total(0))
        first = 1;
    } else if (seen[1] && cost(seen[1], slots[first]) < cost(seen[0], slots[first])) {
      seen.reverse();
    }
    const [a, b] = seen;
    const distinct = b && distance(a, b) > Math.max(0.055, 0.6 * Math.min(a.width, b.width));
    if (!this.two || !distinct) {
      slots[first ^ 1] = null;
      this.pending = null;
      seen.length = 1;
    } else if (!slots[first ^ 1]) {
      const last = this.pending;
      const same = last && now - last.at < 240 && distance(b, last) < 0.22;
      b.frames = same ? last.frames + 1 : 1;
      this.pending = b.frames < 3 ? b : null;
      if (this.pending)
        seen.length = 1;
    }
    seen.forEach((hand, j) => {
      const i = first ^ j, prior = slots[i];
      const dt = prior ? now - prior.at : Infinity;
      const smooth = dt < 190;
      hand.vx = smooth ? (hand.x - prior.x) / Math.max(32, dt) : 0;
      hand.vy = smooth ? (hand.y - prior.y) / Math.max(32, dt) : 0;
      if (smooth) {
        hand.tips = hand.tips.map((tip, f) => tip.map((x, k) => {
          const old = prior.tips[f][k];
          const blend = Math.min(0.88, 0.42 + Math.abs(x - old) * 6);
          return old + (x - old) * blend;
        }));
      }
      slots[i] = hand;
    });
    return seen.map((hand) => hand.source);
  }
  current(now, two = this.two) {
    this.two = two;
    if (!two) {
      this.pending = null;
      this.slots[0] ??= this.slots[1];
      this.slots[1] = null;
    }
    return this.slots.map((slot) => slot && now - slot.at < 480 ? slot.tips : null);
  }
};

// packages/hand-games/dist/src/sticky-stage.mjs
var radius = 442;
var turn = 2 * Math.PI;
function seatFrame(seat, count) {
  const angle = turn * seat / count, c = Math.cos(angle), s = Math.sin(angle);
  const size = Math.min(378, 760 * Math.sin(Math.PI / count));
  const project = ([u, v]) => {
    const x = (u - 0.5) * size, y = v * size - radius;
    return [500 + c * x - s * y, 500 + s * x + c * y];
  };
  const inverse = ([x, y]) => [0.5 + ((x - 500) * c + (y - 500) * s) / size, (radius + (y - 500) * c - (x - 500) * s) / size];
  return { project, inverse, size, angle };
}
var base = [[0.52, 0.155], [0.803, 0.324], [0.885, 0.494], [0.818, 0.661], [0.66, 0.812]];
var bases = [[0.26, 0.36], [0.45, 0.415], [0.49, 0.53], [0.46, 0.635], [0.385, 0.708]];
var scale = 0.565;
var anchor = (i) => [0.205, i ? 0.49 : -7e-3];
var tints = ["#e3ff52", "#ffc3eb", "#aadaff", "#ffb58c", "#acffdf", "#fee481", "#ccb9ff", "#ff9ba4"];
function drawSeat(g, frame, seat, hands, paper, video, mono) {
  g.save();
  g.translate(500, 500);
  g.rotate(frame.angle);
  g.translate(-frame.size / 2, -radius);
  g.scale(frame.size, frame.size);
  if (paper) {
    g.translate(1, 0);
    g.rotate(Math.PI / 2);
    const two = hands.every(Boolean);
    hands.forEach((h, i) => {
      if (!h)
        return;
      g.save();
      drawHand(g, h.map(([x, y]) => [y, 1 - x]), tints[seat], two ? scale : 1, two ? anchor(i) : [0, 0]);
      g.restore();
    });
  } else if (hands.some(Boolean) && video?.readyState >= 2 && video.videoWidth) {
    g.globalCompositeOperation = "multiply";
    if (mono)
      g.filter = "grayscale(1)";
    g.translate(1, 0);
    g.scale(-1, 1);
    g.drawImage(video, 0, 0, 1, 1);
  }
  g.restore();
}
function label(g, frame, seat, me, hands, custom) {
  const { angle, project } = frame;
  const x = 500 + 472 * Math.sin(angle), y = 500 - 472 * Math.cos(angle);
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillStyle = me ? "#e4ff43" : "#d7cdf9";
  g.font = "bold 27px DM, sans-serif";
  g.fillText(me ? "YOU" : String(seat + 1), x, y);
  if (custom)
    hands.forEach((hand, k) => {
      if (!hand)
        return;
      const [x2, y2] = project([hand.reduce((v, p) => v + p[0], 0) / 5, 0.15]);
      g.beginPath();
      g.arc(x2, y2, 18, 0, turn);
      g.fillStyle = "#190c40";
      g.fill();
      g.font = "bold 22px DM, sans-serif";
      g.fillStyle = "#fff";
      g.fillText(String(2 * seat + k + 1), x2, y2);
    });
}
function drawHand(g, tips2, tint, zoom, [dx, dy]) {
  const end = tips2.map(([x2, y2]) => [(x2 - dx) / zoom, (y2 - dy) / zoom]);
  g.translate(dx, dy);
  g.scale(zoom, zoom);
  const delta = (u) => end.reduce((d, p, i) => d + (p[u] - base[i][u]) * 0.17, 0);
  const x = delta(0), y = delta(1);
  g.lineCap = g.lineJoin = "round";
  function bones(i) {
    const a = bases[i], b = end[i];
    const ax = a[0] + x, ay = a[1] + y;
    g.beginPath();
    g.moveTo(ax, ay);
    g.quadraticCurveTo((ax + b[0]) * 0.5, (ay + b[1]) * 0.5 - 0.017, ...b);
  }
  const palm = new Path2D("M-.5 .43L.065 .43Q.133 .38 .26 .357L.46 .389Q.535 .519 .471 .669L.38 .728Q.246 .76 .078 .665L-.5 .69Z");
  for (const outline of [true, false]) {
    g.strokeStyle = g.fillStyle = outline ? "#25164b" : tint;
    g.save();
    g.translate(x, y);
    g.fill(palm);
    g.lineWidth = outline ? 0.035 : 0.022;
    g.stroke(palm);
    g.restore();
    end.forEach((point, i) => {
      bones(i);
      g.lineWidth = (i === 0 ? 0.108 : i === 4 ? 0.07 : 0.086) + (outline ? 0.01 : 0);
      g.stroke();
    });
  }
  g.strokeStyle = "#362359";
  g.lineWidth = 26e-4;
  end.forEach(([bx, by], i) => {
    const [ax, ay] = [bases[i][0] + x, bases[i][1] + y];
    for (const f of [0.44, 0.71]) {
      const mx = ax + (bx - ax) * f, my = ay + (by - ay) * f;
      g.beginPath();
      g.arc(mx, my, 0.018, 0, 2 * Math.PI);
      g.stroke();
    }
    bones(i);
    g.stroke();
  });
  g.save();
  g.translate(x, y);
  for (let i = 0; i < 11; i++) {
    g.beginPath();
    g.moveTo(-0.5, 0.452 + 0.018 * i);
    g.quadraticCurveTo(0.12, 0.47 + i * 0.017, 0.36, 0.405 + 0.028 * i);
    g.stroke();
  }
  g.restore();
}

// packages/hand-games/dist/src/presentation.js
var dyes = [
  ["#ff3763", "#2831c6", "#ffe740", "#fff7e5", "#180928"],
  ["#d44819", "#126260", "#e5a64c", "#fff4cb", "#261629"],
  ["#a5ff47", "#a940fc", "#00ecdd", "#f1fbff", "#0d0c24"],
  ["#4f4f4f", "#888888", "#bbbaba", "#ffffff", "#0a0a0a"]
];
function handStyles(fontUrl) {
  return `
@font-face{font-family:HandGameDM;src:url("${fontUrl}");font-weight:100 1000;font-display:swap}
.hand-game{box-sizing:border-box;width:100%;max-width:1260px;min-width:0;padding:28px;container-type:inline-size;font:16px/1.36 HandGameDM,sans-serif;letter-spacing:0}
.hand-game *{box-sizing:border-box;letter-spacing:0}
.hand-game .hand-layout{display:grid;gap:26px;align-items:start}
.hand-game .hand-title{margin:8px 0 24px;font-size:56px;line-height:.92;font-weight:1000;text-transform:uppercase;overflow-wrap:anywhere}
.hand-game .hand-stage{min-width:0;position:relative;isolation:isolate}
.hand-game canvas{display:block;width:100%;height:auto;touch-action:none;cursor:grab}
.hand-game canvas:active{cursor:grabbing}
.hand-game .hand-tools{min-width:0;display:grid;gap:18px}
.hand-game .hand-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.hand-game button,.hand-game select{font:inherit;color:inherit;min-width:0;max-width:100%;padding:10px 12px;cursor:pointer}
.hand-game button:disabled{opacity:.5;cursor:default}
.hand-game :focus-visible{outline:3px solid #ff7fb9;outline-offset:3px}
.hand-game output{display:block;min-height:2.8em;font:600 13px/1.4 monospace;text-transform:uppercase;overflow-wrap:anywhere}
.hand-game .hand-section{flex:1 0 100%;font:700 13px/1.4 monospace;text-transform:uppercase;margin:12px 0 2px;padding-top:12px;border-top:1px solid currentColor}
.hand-game .hand-help{flex:1 0 100%;font:14px/1.45 HandGameDM,sans-serif;border:1px solid currentColor;border-radius:8px;padding:8px 12px;margin:10px 0 0}
.hand-game .hand-help summary{cursor:pointer;font:700 13px/1.4 monospace;text-transform:uppercase}
.hand-game .hand-help-body{margin-top:8px}
.hand-game .hand-help-body p{margin:0 0 6px}
.hand-game .hand-help-label{font:700 12px/1.4 monospace;text-transform:uppercase;opacity:.75;margin:10px 0 4px}
.hand-game .hand-help-body ul{margin:0;padding-left:18px}
.hand-game .hand-help-body li{margin:3px 0}
.hand-game select{width:100%}
.hand-game [data-control^="pluck"]{flex:1;min-width:40px;display:grid;justify-items:center;gap:8px}
.hand-game [data-control^="pluck"]:before{content:"";width:16px;height:16px;border-radius:50%;background:var(--note);border:1px solid #ffffff70}
.hand-game[data-game="marionettes"]{--a:#ff3763;--b:#2831c6;--c:#ffe740;--p:#fff7e5;--k:#180928;background:var(--c);color:var(--k)}
.hand-game[data-game="marionettes"] .hand-layout{grid-template-columns:minmax(220px,.85fr) minmax(0,1.15fr)}
.hand-game[data-game="marionettes"] .hand-heading{grid-column:1;grid-row:1}
.hand-game[data-game="marionettes"] .hand-tools{grid-column:1;grid-row:2}
.hand-game[data-game="marionettes"] .hand-stage{grid-column:2;grid-row:1/3;background:var(--p);outline:2px solid var(--k);box-shadow:7px 7px var(--a),9px 9px var(--k)}
.hand-game[data-game="marionettes"] .hand-title{transform:rotate(-4deg)}
.hand-game[data-game="marionettes"] .hand-title span{background:var(--k);color:var(--p);display:inline-block;padding:0 4px}
.hand-game[data-game="marionettes"] .hand-title i{font:bold italic 1.26em/.72 Georgia,serif;color:var(--a);text-shadow:3px 1px var(--k)}
.hand-game[data-game="marionettes"] .hand-title b{display:inline-block;background:var(--b);color:var(--p);padding:0 4px;transform:rotate(6deg)}
.hand-game[data-game="marionettes"] button,.hand-game[data-game="marionettes"] select{border:1.7px solid var(--k);border-radius:0;background:var(--p)}
.hand-game[data-game="marionettes"] button:hover,.hand-game[data-game="marionettes"] select:hover{box-shadow:3px 3px var(--k)}
.hand-game[data-game="marionettes"] button[aria-pressed="true"]{background:var(--k);color:var(--p)}
.hand-game[data-game="sticky-fingers"]{background:#190c40;color:#fcfaff;--note:#e4ff43}
.hand-game[data-game="sticky-fingers"] .hand-layout{grid-template-columns:minmax(0,1.5fr) minmax(230px,1fr)}
.hand-game[data-game="sticky-fingers"] .hand-heading{grid-column:2;grid-row:1}
.hand-game[data-game="sticky-fingers"] .hand-tools{grid-column:2;grid-row:2}
.hand-game[data-game="sticky-fingers"] .hand-stage{grid-column:1;grid-row:1/3}
.hand-game[data-game="sticky-fingers"] .hand-title{color:#e4ff43;transform:skew(-10deg);font-weight:970}
.hand-game[data-game="sticky-fingers"] output{color:#d7cdf9}
.hand-game[data-game="sticky-fingers"] button,.hand-game[data-game="sticky-fingers"] select{border:1px solid #7863a9;border-radius:99px;background:transparent}
.hand-game[data-game="sticky-fingers"] option{background:#190c40;color:white}
.hand-game[data-game="sticky-fingers"] button[aria-pressed="true"]{background:#e4ff43;color:#190c40;border-color:#e4ff43}
.hand-game[data-game="sticky-fingers"] [data-control^="pluck"]{border-radius:8px;background:#291755;border-color:transparent}
@container(max-width:680px){
 .hand-game .hand-layout{display:flex!important;flex-direction:column;gap:20px}
 .hand-game .hand-heading,.hand-game .hand-tools,.hand-game .hand-stage{width:100%}
 .hand-game .hand-title{font-size:40px;margin:4px 0 10px}
 .hand-game[data-game="marionettes"] .hand-stage{max-width:420px;align-self:center}
}
@media(max-width:600px){.hand-game{padding:18px 12px}.hand-game .hand-title{font-size:36px}}
`;
}

// packages/hand-games/dist/src/client.js
function createHandClient(slug, base2) {
  const puppets = slug === "marionettes";
  let context, root, canvas;
  let state, unsubscribe, offMedia;
  let active = false, disposed = false, pending = false, dirty = false, tracking = false, generation = 0;
  let trackingStatus = "", frame = 0, previous = 0, lastSent = 0, message = "", lastPluck = 0, pulse = 0;
  let local = [null, null];
  let dragging;
  let stopTracking, video;
  let trackedTrack;
  let paletteIndex = 0;
  const tracker = new PuppetHands();
  const models = /* @__PURE__ */ new Map();
  const instrument = new Instrument();
  const nodes = /* @__PURE__ */ new Map();
  async function submit(type, payload = {}) {
    if (!context || !active || pending)
      return;
    pending = true;
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload });
      message = receipt.status === "rejected" ? receipt.error?.message ?? "Action rejected" : "";
    } catch (error) {
      message = String(error);
    } finally {
      pending = false;
      refresh();
    }
  }
  function haltTracker() {
    generation++;
    stopTracking?.();
    stopTracking = void 0;
    trackedTrack = void 0;
    if (video) {
      video.pause();
      video.srcObject = null;
      video = void 0;
    }
  }
  async function syncTracker() {
    const camera = context?.media?.tracks().find((item) => item.local && item.track.kind === "video")?.track;
    if (!active || !tracking || !camera) {
      haltTracker();
      trackingStatus = tracking && active ? "Enable the session camera to track hands." : "";
      refresh();
      return;
    }
    if (camera === trackedTrack)
      return;
    haltTracker();
    trackedTrack = camera;
    const version = generation;
    const preview = video = document.createElement("video");
    preview.muted = true;
    preview.playsInline = true;
    preview.srcObject = new MediaStream([camera]);
    try {
      await preview.play();
      const moduleUrl = new URL("../../tracking/hands.js", base2).href;
      const module = await import(
        /* @vite-ignore */
        moduleUrl
      );
      if (disposed || version !== generation)
        return;
      stopTracking = module.trackHands(preview, (landmarks, labels) => {
        tracker.read(landmarks, labels, performance.now());
        local = tracker.current(performance.now());
        dirty = true;
        trackingStatus = local.some(Boolean) ? "Hands tracked" : "No hands detected";
      }, () => {
        trackingStatus = "Hand tracker unavailable. Manual controls remain available.";
        tracking = false;
        haltTracker();
        refresh();
      });
    } catch {
      trackingStatus = "Hand tracking could not start.";
      tracking = false;
      haltTracker();
    }
    refresh();
  }
  function refresh() {
    if (!root || !context)
      return;
    const controls = root.querySelector("[data-controls]");
    const seated = state && Object.hasOwn(state.players, context.participantId ?? "");
    const order = [];
    const section = (key, text) => {
      order.push(key);
      if (!nodes.has(key)) {
        const heading = document.createElement("h3");
        heading.className = "hand-section";
        heading.textContent = text;
        nodes.set(key, heading);
      }
    };
    const button = (key, label2, click, options = {}) => {
      order.push(key);
      let element = nodes.get(key);
      if (!element) {
        element = document.createElement("button");
        element.type = "button";
        nodes.set(key, element);
      }
      if (element.textContent !== label2)
        element.textContent = label2;
      element.dataset.control = key;
      if (key.startsWith("pluck"))
        element.style.setProperty("--note", inks[Number(key.slice(5))]);
      const blocked = !active || (options.local ? false : pending) || options.disabled === true;
      if (element.disabled !== blocked)
        element.disabled = blocked;
      if (options.pressed === void 0)
        element.removeAttribute("aria-pressed");
      else
        element.setAttribute("aria-pressed", String(options.pressed));
      element.onclick = click;
      return element;
    };
    if (!seated && context.role !== "observer")
      button("join", "Join stage", () => void submit("ready"));
    if (seated) {
      section("input-heading", "Hands");
      button("hands", tracker.two ? "One hand" : "Two hands", () => {
        tracker.two = !tracker.two;
        if (!tracking) {
          local[1] = tracker.two ? local[0]?.map(([x, y]) => [1 - x, y]) ?? null : null;
          dirty = true;
        }
        refresh();
      }, { pressed: tracker.two, local: true });
      button("tracking", tracking ? "Manual controls" : "Track hands", () => {
        tracking = !tracking;
        if (!tracking) {
          local[0] ??= [[0.2, 0.5], [0.35, 0.4], [0.5, 0.35], [0.65, 0.4], [0.8, 0.5]];
          local[1] = tracker.two ? local[1] ?? local[0].map(([x, y]) => [1 - x, y]) : null;
          dirty = true;
        }
        void syncTracker();
      }, { pressed: tracking, local: true });
      if (puppets) {
        section("cast-heading", "Cast");
        order.push("costume");
        let select = nodes.get("costume");
        if (!select) {
          select = document.createElement("select");
          select.setAttribute("aria-label", "Puppet costume");
          [...names, "Bird mask", "Moon surveyor"].forEach((name, index) => select.add(new Option(name, String(index))));
          select.onchange = () => void submit("costume", { costume: Number(select.value) });
          nodes.set("costume", select);
        }
        const costume = String(state.players[context.participantId].costume);
        if (select.value !== costume)
          select.value = costume;
        order.push("palette");
        let palette2 = nodes.get("palette");
        if (!palette2) {
          palette2 = document.createElement("select");
          palette2.setAttribute("aria-label", "Stage colors");
          ["Pop", "Copper", "Ultraviolet", "Ink"].forEach((name, index) => palette2.add(new Option(name, String(index))));
          palette2.onchange = () => {
            paletteIndex = Number(palette2.value);
            ["a", "b", "c", "p", "k"].forEach((name, index) => root.style.setProperty(`--${name}`, dyes[paletteIndex][index]));
          };
          nodes.set("palette", palette2);
        }
        palette2.value = String(paletteIndex);
      } else {
        section("sound-heading", "Instrument");
        button("sound", instrument.enabled ? "Sound off" : "Sound on", () => {
          if (instrument.enabled) {
            instrument.mute();
            refresh();
          } else
            void instrument.enable().then(() => {
              if (disposed)
                instrument.close();
              else
                refresh();
            });
        }, { pressed: instrument.enabled, local: true });
        order.push("voice");
        let select = nodes.get("voice");
        if (!select) {
          select = document.createElement("select");
          select.setAttribute("aria-label", "String voice");
          for (const name of ["glass", "reed", "wire"])
            select.add(new Option(name, name));
          select.onchange = () => void submit("voice", { voice: select.value });
          nodes.set("voice", select);
        }
        if (select.value !== state.voice && document.activeElement !== select)
          select.value = state.voice;
        section("pluck-heading", "Pluck");
        for (let finger = 0; finger < 5; finger++)
          button(`pluck${finger}`, `Pluck ${finger + 1}`, () => void submit("pluck", { finger }));
      }
      button("leave", "Leave stage", () => {
        tracking = false;
        haltTracker();
        void submit("leave");
      });
    }
    order.forEach((key, index) => {
      const node = nodes.get(key);
      if (controls.children[index] !== node)
        controls.insertBefore(node, controls.children[index] ?? null);
    });
    while (controls.children.length > order.length)
      controls.lastElementChild.remove();
    for (const [key, node] of nodes)
      if (!order.includes(key)) {
        node.remove();
        nodes.delete(key);
      }
    root.querySelector("[data-status]").value = message || trackingStatus || `${Object.keys(state?.players ?? {}).length} players on stage`;
  }
  function position(event) {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width * 1e3, (event.clientY - box.top) / box.height * (puppets ? 1200 : 1e3)];
  }
  function project(id, hand, handIndex) {
    const ids = Object.keys(state?.players ?? {});
    const seat = ids.indexOf(id);
    if (!puppets)
      return hand.map((point) => seatFrame(seat, Math.max(2, ids.length)).project(point));
    const width = 1e3 / Math.max(1, ids.length);
    return hand.map(([x, y]) => [seat * width + width * (0.08 + x * 0.84), y * (puppets ? 400 : 600) + handIndex * 20]);
  }
  function draw(now) {
    if (!active || !canvas || !context)
      return;
    const graphics = canvas.getContext("2d");
    const dt = Math.min(0.08, (now - previous) / 1e3 || 0.016);
    previous = now;
    const palette2 = dyes[paletteIndex];
    graphics.fillStyle = puppets ? palette2[3] : "#190c40";
    graphics.fillRect(0, 0, canvas.width, canvas.height);
    const ids = Object.keys(state?.players ?? {});
    const hands = [];
    for (const id of ids)
      state.players[id].hands.forEach((hand, index) => {
        if (hand)
          hands.push({ points: project(id, id === context.participantId ? local[index] ?? hand : hand, index), id, index, costume: state.players[id].costume });
      });
    canvas.dataset.hands = String(hands.length);
    canvas.dataset.points = JSON.stringify(hands.filter((hand) => hand.id === context.participantId).map((hand) => hand.points));
    if (puppets) {
      graphics.fillStyle = palette2[2];
      graphics.fillRect(0, 425, 1e3, 775);
      graphics.fillStyle = palette2[4];
      graphics.fillRect(0, 1120, 1e3, 3);
    }
    if (!puppets) {
      graphics.strokeStyle = "#7863a9";
      graphics.lineWidth = 2;
      graphics.beginPath();
      graphics.arc(500, 500, radius, 0, Math.PI * 2);
      graphics.stroke();
      ids.forEach((id, seat) => {
        const frame2 = seatFrame(seat, Math.max(2, ids.length));
        const tips2 = state.players[id].hands.map((hand, index) => id === context.participantId ? local[index] ?? hand : hand);
        drawSeat(graphics, frame2, seat, tips2, true, null, false);
        label(graphics, frame2, seat, id === context.participantId, tips2, false);
      });
      const routes = hands.length > 1 ? hands.length : 0;
      for (let route = 0; route < routes; route++) {
        const left = hands[route], right = hands[(route + 1) % hands.length];
        for (let finger = 0; finger < 5; finger++) {
          const first = left.points[finger], last = right.points[finger];
          graphics.strokeStyle = inks[finger];
          graphics.lineWidth = 3;
          graphics.beginPath();
          graphics.moveTo(first[0], first[1]);
          graphics.lineTo(last[0], last[1]);
          graphics.stroke();
          const info = tension([first[0] / 1e3, first[1] / 1e3], [last[0] / 1e3, last[1] / 1e3], finger);
          instrument.play(route * 5 + finger, info, now < pulse && state?.pluck.finger === finger ? 0.8 : 0.02, state?.voice ?? "glass", finger);
        }
      }
      for (let index = routes * 5; index < instrument.notes.length; index++)
        instrument.play(index, null, 0, state?.voice ?? "glass");
    }
    for (const hand of hands) {
      if (puppets) {
        const key = `${hand.id}:${hand.index}`;
        const puppet = models.get(key) ?? new Puppet(hand.points[2][0]);
        models.set(key, puppet);
        puppet.advance(dt, hand.points);
        for (let finger = 0; finger < 5; finger++) {
          const point = hand.points[finger], line = puppet.lines[finger], node = puppet.nodes[line.n];
          if (!node)
            continue;
          graphics.strokeStyle = palette2[4];
          graphics.beginPath();
          graphics.moveTo(point[0], point[1]);
          graphics.lineTo(node.x, node.y);
          graphics.stroke();
        }
        if (hand.costume < names.length)
          drawCreature(graphics, puppet, hand.costume, palette2);
        else
          figure(graphics, puppet, hand.costume - names.length, palette2);
      }
      hand.points.forEach(([x, y], finger) => {
        graphics.fillStyle = inks[finger];
        graphics.beginPath();
        graphics.arc(x, y, 12, 0, Math.PI * 2);
        graphics.fill();
      });
    }
    for (const key of models.keys())
      if (!hands.some((hand) => `${hand.id}:${hand.index}` === key))
        models.delete(key);
    if (dirty && !pending && now - lastSent >= Math.max(110, ids.length * 30)) {
      dirty = false;
      lastSent = now;
      void submit("hands", { hands: local });
    }
    frame = requestAnimationFrame(draw);
  }
  function receive(snapshot) {
    if (snapshot.gameInstanceId !== context?.gameInstanceId || !snapshot.state)
      return;
    state = snapshot.state;
    if (root)
      root.dataset.revision = String(snapshot.revision);
    const mine = state.players[context.participantId ?? ""];
    if (mine && !dirty && !dragging && !tracking)
      local = structuredClone(mine.hands);
    if (state.pluck.seq !== lastPluck) {
      lastPluck = state.pluck.seq;
      pulse = performance.now() + 250;
    }
    refresh();
  }
  return {
    async initialize(next) {
      context = next;
      root = document.createElement("section");
      root.dataset.game = slug;
      root.className = "hand-game";
      const style = document.createElement("style");
      style.textContent = handStyles(new URL("../../tracking/fonts/dm-sans.woff2", base2).href);
      const layout = document.createElement("div");
      layout.className = "hand-layout";
      const heading = document.createElement("header");
      heading.className = "hand-heading";
      const title = document.createElement("h2");
      title.className = "hand-title";
      title.setAttribute("aria-label", puppets ? "Marionettes" : "Sticky Fingers");
      if (puppets) {
        const first = document.createElement("span");
        first.textContent = "Mari";
        const middle = document.createElement("i");
        middle.textContent = "o";
        const last = document.createElement("b");
        last.textContent = "nettes";
        title.append(first, middle, document.createElement("br"), last);
      } else
        title.append("Sticky", document.createElement("br"), "Fingers");
      const controls = document.createElement("div");
      controls.dataset.controls = "";
      controls.className = "hand-controls";
      const tools = document.createElement("div");
      tools.className = "hand-tools";
      tools.append(controls);
      const stage = document.createElement("div");
      stage.className = "hand-stage";
      canvas = document.createElement("canvas");
      canvas.width = 1e3;
      canvas.height = puppets ? 1200 : 1e3;
      canvas.setAttribute("aria-label", puppets ? "Puppet stage" : "Shared strings");
      canvas.onpointerdown = (event) => {
        if (tracking || !state?.players[context.participantId])
          return;
        const [x, y] = position(event);
        let distance2 = Infinity;
        local.forEach((hand, index) => hand && project(context.participantId, hand, index).forEach((point, finger) => {
          const current = Math.hypot(point[0] - x, point[1] - y);
          if (current < distance2) {
            distance2 = current;
            dragging = { hand: index, finger };
          }
        }));
        canvas.setPointerCapture(event.pointerId);
      };
      canvas.onpointermove = (event) => {
        if (!dragging)
          return;
        const [x, y] = position(event), ids = Object.keys(state.players), width = 1e3 / ids.length, seat = ids.indexOf(context.participantId);
        const point = puppets ? [((x - seat * width) / width - 0.08) / 0.84, (y - dragging.hand * 20) / 400] : seatFrame(seat, Math.max(2, ids.length)).inverse([x, y]);
        local[dragging.hand][dragging.finger] = [Math.max(0, Math.min(1, point[0])), Math.max(0, Math.min(1, point[1]))];
        dirty = true;
      };
      canvas.onpointerup = canvas.onpointercancel = () => {
        dragging = void 0;
      };
      const status = document.createElement("output");
      status.dataset.status = "";
      const helpBox = document.createElement("details");
      helpBox.className = "hand-help";
      const helpSummary = document.createElement("summary");
      helpSummary.textContent = "How to play";
      const helpBody = document.createElement("div");
      helpBody.className = "hand-help-body";
      const list = (label2, items) => {
        const p = document.createElement("p");
        p.className = "hand-help-label";
        p.textContent = label2;
        const ul = document.createElement("ul");
        for (const item of items) {
          const li = document.createElement("li");
          li.textContent = item;
          ul.append(li);
        }
        helpBody.append(p, ul);
      };
      const goal = document.createElement("p");
      goal.textContent = puppets ? "Pull five strings per hand to animate a shared puppet cast. Drag your fingertips on the stage, or opt into hand tracking from the session camera." : "Stretch and pluck shared strings with up to two hands per player. Everyone shares one seat ring; sound starts only when enabled.";
      helpBody.append(goal);
      list("Steps", puppets ? [
        "Press Join stage to take a seat on the puppet stage.",
        "Drag your fingertips on the canvas, or press Track hands to drive them from the session camera.",
        "Five strings per hand map to the puppet\u2019s limbs; small pulls give tiny movements.",
        "Pick a costume and a stage palette from the dropdowns."
      ] : [
        "Press Join stage; everyone shares the same seat ring.",
        "Drag your fingertips on the strings, or press Track hands for camera tracking.",
        "Pluck a string (buttons 1-5) to sound it.",
        "Pick an instrument voice: glass, reed, or wire."
      ]);
      list("Controls", [
        "One hand / Two hands toggles the second hand.",
        "Track hands / Manual controls switches input mode (tracking is opt-in and local).",
        ...puppets ? ["Puppet costume and Stage colors dropdowns."] : ["Sound on / Sound off \u2014 audio starts only when enabled.", "Instrument dropdown and Pluck 1-5 buttons."]
      ]);
      helpBox.append(helpSummary, helpBody);
      heading.append(title, status, helpBox);
      stage.append(canvas);
      layout.append(heading, stage, tools);
      root.append(style, layout);
      next.mountElement.append(root);
      unsubscribe = next.onSnapshot(receive);
      offMedia = next.media?.onChange(() => void syncTracker());
      receive(await next.getSnapshot());
    },
    async start() {
      active = true;
      refresh();
      frame = requestAnimationFrame(draw);
    },
    async pause() {
      active = false;
      cancelAnimationFrame(frame);
      haltTracker();
      instrument.mute();
    },
    async resume() {
      active = true;
      refresh();
      frame = requestAnimationFrame(draw);
      void syncTracker();
    },
    async stop() {
      active = false;
      cancelAnimationFrame(frame);
      haltTracker();
      instrument.mute();
    },
    async dispose() {
      disposed = true;
      active = false;
      cancelAnimationFrame(frame);
      haltTracker();
      instrument.close();
      unsubscribe?.();
      offMedia?.();
      root?.remove();
      root = void 0;
      context = void 0;
      models.clear();
      nodes.clear();
    }
  };
}

// games/sticky-fingers/client/client.ts
function create() {
  return createHandClient("sticky-fingers", import.meta.url);
}
export {
  create
};
