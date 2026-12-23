var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// original:sherlock-hums/ant-trail.mjs
var columns = 6;
var rows = 4;
var total = columns * rows;
function random(seed) {
  let z = seed >>> 0;
  return () => {
    z = Math.imul(z, 1664525) + 1013904223 >>> 0;
    return z / 4294967296;
  };
}

// original:sherlock-hums/ant-body.js
var tau = 2 * Math.PI;
var black = "#160f0a";
var shells = ["#944324", "#542e26", "#783312", "#373d36", "#6d3b24", "#622520", "#47383a", "#9b5322"];
function oval(g, x, y, a, b, paint, angle = 0) {
  g.beginPath();
  g.ellipse(x, y, a, b, angle, 0, tau);
  g.fillStyle = paint;
  g.fill();
}
function line(g, x, y, u, v, c, w = 1) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
function cut(g, d, fill, stroke = black, w = 0.8) {
  const path2 = new Path2D(d);
  if (fill) {
    g.fillStyle = fill;
    g.fill(path2);
  }
  if (stroke) {
    g.lineWidth = w;
    g.strokeStyle = stroke;
    g.stroke(path2);
  }
  return path2;
}
function stamp(radius, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = radius * 8;
  const c = canvas.getContext("2d");
  c.setTransform(4, 0, 0, 4, radius * 4, radius * 4);
  c.lineCap = "round";
  draw(c);
  return (g) => g.drawImage(canvas, -radius, -radius, radius * 2, radius * 2);
}
function chitin(g, rand, base, d, r) {
  const grad = g.createRadialGradient(-r * 0.21, -r * 0.66, 0.6, -r * 0.19, -r * 0.29, r * 1.27);
  grad.addColorStop(0, "#dfba87");
  grad.addColorStop(0.11, base);
  grad.addColorStop(0.51, "#2e1b12");
  grad.addColorStop(0.77, "#110d0b");
  grad.addColorStop(1, base);
  const shape = cut(g, d, grad, black, 1.2);
  g.save();
  g.clip(shape);
  for (let k = 0; k < 210; k++) {
    const x = (rand() - 0.5) * r * 2, y = (rand() - 0.5) * r * 2;
    line(g, x, y, x + rand() * 2, y + rand() * 0.7, k % 2 ? "#efddb53d" : "#00000079", 0.2 + rand() * 0.65);
  }
  g.restore();
}
function abdomen(g, rand, base, i) {
  g.scale(1 + (i % 3 - 1) * 0.08, 0.96 + (i % 4 - 2) * 0.065);
  chitin(g, rand, base, "M35 -2 Q34 -22 12 -26C-9 -29 -31 -17 -38 0C-29 17 -9 28 10 26Q32 21 35 -2Z", 34);
  for (const [j, h] of [26, 25, 21, 14].entries()) {
    const x = 18 - j * 14;
    cut(g, `M${x} -${h} q-16 ${h} 0 ${2 * h}`, null, black, 2.25);
    cut(g, `M${x - 1.5} -${h - 1} q-16 ${h - 1} 0 ${2 * h - 2}`, null, "#e3b678a3", 0.85);
    for (let y = 1 - h; y < h; y += 2) {
      const u = x - 8 + 8 * (y / h) ** 2;
      line(g, u, y, u - 3, -0.95 + y, "#caaa776d", 0.45);
    }
  }
  for (const sign of [-1, 1]) for (let k = 0; k < 34; k++) {
    const x = rand() * 53 - 31, y = sign * (23 - (x - 3) ** 2 / 117);
    line(g, x, y, x - 4 - rand() * 2, y + sign * (rand() * 5 + 2), "#342216cf", 0.48);
  }
  cut(g, "M-21 -14Q-13 -20 -7 -20M-1 -21Q6 -23 10 -22M19 -20Q23 -19 25 -15", null, "#ffeac39e", 1.25);
}
function thorax(g, rand, base, i) {
  cut(g, "M-49 -2Q-48 -10 -44 -11Q-39 -11 -38 -3L-35 -3Q-31 -10 -24 -5L-14 0L-24 5Q-31 10 -35 3L-38 3Q-39 11 -44 11Q-48 10 -49 2Z", base);
  for (let j = 0; j < 2; j++) {
    oval(g, -44 + j * 14, 0, 5, 8, black);
    oval(g, -44 + j * 14, -5, 2.5, 1, "#d2b384");
  }
  for (const sign of [-1, 1]) {
    const tooth = 7 + 3 * (i % 4);
    cut(g, `M-7 0L-${tooth + 13} ${sign * (tooth + 9)}L-18 0Z`, base);
  }
  chitin(g, rand, base, "M-25 0Q-26 -11 -14 -12L-5 -11Q7 -23 19 -14Q26 -9 28 0Q26 9 19 14Q7 23 -5 11L-14 12Q-26 11 -25 0Z", 23);
  cut(g, "M-4 -10Q-3 -2 -4 10M-15 -12Q-10 0 -15 12", null, black, 2);
  cut(g, "M-16 -9Q-9 -11 -7 -8M1 -14Q9 -16 15 -14M18 -13L22 -8", null, "#fff8debd", 1);
}
function skull(g, rand, base, i) {
  const jaw = [24, 16, 31, 21, 13, 24, 19, 12][i], skirt = [2, 5, 1, 6, 1, 3, 0, 1][i];
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(1, sign);
    chitin(g, rand, base, `M12 -14L16 -29Q${25 + jaw} -31 ${30 + jaw} 0L${21 + jaw} -9l-2 4 -2 -10 -3 4 -3 -9L15 -13Z`, 30);
    cut(g, `M24 -26Q${23 + jaw} -24 ${28 + jaw} -7`, null, "#bd895f", 1);
    g.restore();
  }
  chitin(g, rand, base, `M-34 0Q-41 -${51 + skirt} -15 -${37 + skirt}Q9 -43 29 -27L35 0L29 27Q9 43 -15 ${37 + skirt}Q-41 ${51 + skirt} -34 0Z`, 39);
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(1, sign);
    oval(g, 1, -36, 10, 6, "#0e0b09", 0.18);
    for (let j = 0; j < 3; j++) for (let k = 0; k < 7; k++) {
      const x = -7 + k * 2.4 + j % 2;
      oval(g, x, -40 + j * 2.4 + x * 0.21, 1, 0.87, j ? "#6e5a3c" : "#eedebe");
    }
    for (let j = 0; j < 22; j++) {
      const x = rand() * 32 - 28, y = -(34 + skirt * 0.9 + rand() * 4);
      line(g, x, y, x - 3, y - rand() * 5, black, 0.47);
    }
    cut(g, "M12 -31Q30 -22 31 -10M-30 -29L-23 -36", null, "#eee2b6a6", 1);
    g.restore();
  }
}
function segment(g, x, y, u, v, r, tint) {
  line(g, x, y, u, v, black, r);
  line(g, x, y - 0.45, u, v - 0.45, tint, r * 0.58);
  if (r > 2.4) {
    line(g, x, y - r * 0.34, u, v - r * 0.32, "#e3d5b9b7", 0.67);
    oval(g, u, v, r * 0.62, r * 0.56, black);
    oval(g, u - 0.4, v - 0.7, r * 0.35, r * 0.19, tint);
  }
}
function feet(g, base, stride) {
  for (const sign of [-1, 1]) for (let i = 0; i < 3; i++) {
    const phase = stride + i * Math.PI + (sign < 0 ? Math.PI : 0);
    const forward = Math.sin(phase), lift = Math.max(0, Math.cos(phase));
    const x = [14, 0, -16][i], y = sign * 8;
    const knee = [29, 4, -36][i] + 5 * forward, ky = sign * ([32, 31, 29][i] - 5 * lift);
    const heel = [61, 0, -68][i] + 11 * forward, hy = sign * ([46, 54, 47][i] - 8 * lift);
    const toe = heel + [13, 5, -14][i] + 3 * forward, ty = hy + sign * 9;
    segment(g, x, y, knee, ky, 5.8, base);
    segment(g, knee, ky, heel, hy, 3.2, base);
    for (let j = 1; j < 6; j++) {
      const t = j / 6, px = knee + t * (heel - knee), py = ky + t * (hy - ky);
      line(g, px, py, px - 2, py + sign * 3.8, "#251a13", 0.55);
    }
    segment(g, heel, hy, toe, ty, 1.9, base);
    for (let j = 1; j < 5; j++) oval(g, heel + (toe - heel) * j / 5, hy + (ty - hy) * j / 5, 1.32, 1.16, black);
    line(g, toe, ty, toe + 3, ty + sign * 2, black, 1.2);
    line(g, toe, ty, toe - 1, ty + sign * 3, black, 1.1);
  }
}
function feelers(g, base, stride, attention) {
  for (const sign of [-1, 1]) {
    const t = stride * 0.27 + sign * 2;
    const x = 49 + Math.sin(t) * 5, y = sign * (47 + 4 * Math.cos(t * 0.74));
    segment(g, 18, sign * 21, x, y, 2.9, base);
    let u = x, v = y;
    for (let i = 0; i < 10; i++) {
      const angle = (0.2 * Math.cos(t * 0.4) + 0.3 - 0.113 * i - 0.55 * attention) * sign;
      const a = u + 4.9 * Math.cos(angle), b = v + 4.9 * Math.sin(angle);
      line(g, u, v, a, b, black, i > 7 ? 2.6 : 1.35);
      oval(g, a, b, i > 7 ? 1.7 : 1.1, i > 7 ? 1.7 : 1, base);
      u = a;
      v = b;
    }
  }
}
function antBody(index) {
  const rand = random(29343 + index * 101), base = shells[index];
  const tail = stamp(52, (g2) => abdomen(g2, rand, base, index));
  const mid = stamp(52, (g2) => thorax(g2, rand, base, index));
  const head = stamp(69, (g2) => skull(g2, rand, base, index));
  const canvas = document.createElement("canvas");
  canvas.className = "formic";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = canvas.height = 634;
  const g = canvas.getContext("2d");
  g.lineCap = "round";
  g.lineJoin = "round";
  function draw({ angle, neck, back, stride, attention }) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 634, 634);
    g.setTransform(1.68, 0, 0, 1.68, 317, 317);
    g.save();
    g.rotate(neck);
    g.translate(-53, 0);
    const rotation = back - neck;
    g.save();
    g.rotate(rotation);
    feet(g, base, stride);
    g.save();
    g.translate(-32, 0);
    g.rotate(rotation);
    g.translate(-42, 0);
    tail(g);
    g.restore();
    mid(g);
    g.restore();
    g.restore();
    g.rotate(angle);
    feelers(g, base, stride, attention);
    head(g);
  }
  return { canvas, draw };
}

// original:sherlock-hums/nest.js
if (document.documentElement.hasAttribute("data-ants")) {
  const plate = document.createElement("div");
  plate.className = "specimens";
  plate.setAttribute("aria-hidden", "true");
  for (const [i, angle] of [[0, -0.16], [3, 0.2], [5, -0.26]]) {
    const specimen = antBody(i);
    specimen.draw({ angle, neck: angle, back: angle + 0.055, stride: i + 0.35, attention: 0 });
    plate.append(specimen.canvas);
  }
  document.getElementById("showname").before(plate);
}

// original:playtest/green-wear-photos.js
function photo(id, label, file, size, crop, bounds, edge, mirror = 0) {
  const [x, y, width, height] = bounds;
  return {
    id,
    label,
    x,
    y,
    width,
    height,
    src: new URL(`./green-wear-photos/${file}.jpg`, import.meta.url).href,
    photo: { size, crop, edge, mirror }
  };
}
function photoImage(item, key, unit = 1, cx = 0) {
  const { size: [w, h], crop, edge, mirror } = item.photo;
  const [x, y, width, height] = crop.split(" ").map(Number);
  const image = `<image width="${w}" height="${h}" href="${item.src}" clip-path="url(#${key})"/>`;
  const wire = item.id === "lorgnon" ? `<g stroke="#6c4d31" stroke-width="8">
    <path d="M151 136C144 161 95 138 65 133C28 126 18 186 59 185C79 186 131 130 155 158M300 127C302 93 395 67 415 119" fill="none"/>
    <g fill="#c59751" fill-opacity=".12"><ellipse cx="227" cy="135" rx="73" ry="69"/>
    <ellipse cx="485" cy="131" rx="71" ry="69"/></g>
  </g>` : "";
  return `<g transform="translate(${cx + unit * item.x} ${unit * item.y}) scale(${unit * item.width / width} ${unit * item.height / height}) translate(${-x} ${-y})">
    <defs><clipPath id="${key}"><path clip-rule="evenodd" d="${edge}"/></clipPath></defs>
    ${wire}${image}
    ${mirror ? `<g transform="translate(${2 * mirror} 0) scale(-1 1)">${image}</g>` : ""}
  </g>`;
}
var photoWigs = [
  photo(
    "regency",
    "Regency curls",
    98176,
    [600, 371],
    "47 34 505 315",
    [-0.78, -0.63, 1.56, 0.96],
    "M52 222Q53 211 62 209Q55 193 75 181Q72 164 98 141Q100 113 147 104L188 83L165 81Q168 70 189 67Q191 51 225 54L242 44L247 51Q284 37 312 37L359 41Q379 50 388 56Q413 55 422 66Q451 45 455 92Q462 117 479 138L506 168Q523 173 536 192Q553 206 543 231Q538 262 503 249Q498 285 462 284Q424 284 418 298Q424 312 402 318Q374 315 371 290Q369 273 385 267Q360 266 360 250C355 234 311 229 288 242Q269 247 259 236Q232 228 215 256Q240 266 229 298Q227 312 198 317Q162 324 141 342Q125 341 129 316Q156 332 173 307Q141 320 124 294Q109 292 105 271Q75 295 59 243Q49 237 52 222Z"
  ),
  photo(
    "court",
    "Court sweep",
    156975,
    [475, 625],
    "91 53 428 374",
    [-0.96, -0.55, 1.92, 1.67],
    "M306 59Q280 68 252 75Q215 80 172 109Q134 137 125 175Q110 197 111 245Q91 302 101 348L117 395L132 419L150 414L155 377L165 358Q188 349 193 331Q205 370 240 352Q261 330 240 317Q220 343 215 314L219 279Q233 273 244 255Q275 258 287 231Q291 210 268 220Q267 239 251 230Q234 200 280 171L306 157Z",
    305
  ),
  photo(
    "filigree",
    "Silver ringlets",
    "metal",
    [960, 720],
    "110 11 844 663",
    [-1.055, -0.627, 2.11, 1.658],
    "M533 81L501 66L489 49L466 70L415 47L350 22L282 30L243 28L191 54Q164 74 165 117L136 138L118 178Q111 250 168 248L175 235L178 309Q142 329 161 348L199 369L181 380Q192 391 203 382L208 402L186 422Q137 439 149 483L168 492L201 475L225 481L257 459L239 448L265 446Q274 436 237 416L269 409L260 381L278 338Q267 308 298 283L333 286L347 325L343 368Q366 398 337 424L342 461L333 486L341 516L333 560L346 585L344 607L364 665L399 650L392 629L404 616L397 594L405 568L395 532L382 517L388 471L386 437L396 397L387 366L396 351L385 315Q417 303 438 286L468 295L501 265L533 254Z",
    532
  )
];
var piece = (group, anchor, ...args) => ({ group, anchor, ...photo(...args) });
var photoPieces = [
  piece(
    "Clothes",
    "neck",
    "scarlet",
    "Embroidered cape",
    174306,
    [450, 625],
    "55 70 328 432",
    [-270, -32, 525, 691],
    "M58 367L107 140Q130 93 200 74Q223 99 232 99L263 80Q323 102 346 155L378 376L364 378L366 448L346 484L330 497L303 473L302 436L309 381L292 388L290 453L247 497L234 351L229 165L216 198L203 384L187 498L142 426L144 468L100 451L95 414L89 388Z"
  ),
  piece(
    "Clothes",
    "neck",
    "ochre",
    "Reboux cape",
    106686,
    [511, 625],
    "24 50 458 459",
    [-251, -37, 502, 503],
    "M161 137L163 107L170 97L161 86Q173 64 210 63L222 58L230 79L260 103L282 77L317 70L345 111L340 134Q386 154 413 241L411 248L479 429Q449 419 431 421Q385 436 383 452Q375 464 332 463Q311 462 294 492Q268 515 226 475L180 470Q147 448 141 454L92 453Q72 478 48 441L29 442L97 258L98 228L119 179Z"
  ),
  piece(
    "Hats",
    "brow",
    "plume",
    "Feather bonnet",
    168438,
    [429, 624],
    "182 26 216 256",
    [-120, -164, 256, 291],
    "M192 212L196 198L207 195L196 179L213 156L204 144L193 154L202 128L210 96L222 89L210 85L231 73L245 77L240 64L266 78L255 59L275 67L273 43L288 64L301 44L307 70L333 61L329 70L361 63L351 69L379 84L367 86L375 106L369 117L377 145L373 152L385 179L377 190L389 211L378 214L383 266L362 276L347 251Q333 199 302 188L241 175Q213 182 200 218Z"
  ),
  piece(
    "Glasses",
    "eyes",
    "lorgnon",
    "Loop spectacles",
    117455,
    [600, 247],
    "29 49 533 161",
    [-121, -31, 198, 60],
    "M31 165Q32 126 68 130C114 143 144 162 151 127Q161 78 214 65L213 57L234 55L237 65Q284 73 300 117Q351 64 414 114Q433 65 475 61L477 53L499 55L499 61C603 87 559 217 478 201Q431 194 413 130Q402 80 333 99Q305 106 301 140C294 213 199 234 161 170Q144 131 74 181Q38 200 31 165Z M35 162Q38 126 73 137Q118 152 142 149Q111 150 70 180Q37 192 35 162Z M155 134C164 46 289 47 298 134C293 224 156 228 155 134Z M418 128C423 44 547 38 555 130C552 218 420 222 418 128Z"
  ),
  piece(
    "Props",
    "lapel",
    "garnet",
    "Bird brooch",
    465244,
    [599, 505],
    "55 111 473 255",
    [-41, -21, 82, 44],
    "M61 176Q62 158 85 164L219 193Q225 177 222 146Q247 104 274 121Q249 156 296 171Q388 117 456 184Q525 181 522 243L500 240L493 262Q510 307 477 337L442 310Q447 271 403 270Q368 274 385 327Q379 365 344 361Q355 323 320 321L286 345L260 308L91 361Q70 362 67 347Z"
  )
];

// original:playtest/green-wear-hair.js
var wig = (id, label, x, y, width, height) => ({
  id,
  label,
  x,
  y,
  width,
  height,
  src: new URL(`./places/hair-${id}.webp`, import.meta.url).href
});
var wigs = [
  wig("wave", "Waves", -0.915, -0.645, 1.74, 1.74),
  wig("coil", "Curls", -1.025, -0.84, 2.08, 2.08),
  wig("silver", "Silver", -0.79, -0.62, 1.64, 1.64),
  wig("blunt", "Blunt cut", -0.95, -0.735, 1.84, 1.84),
  wig("bouffant", "Bouffant", -1.105, -0.95, 2.21, 2.21),
  wig("powder", "Powdered", -0.965, -0.72, 2.03, 2.03),
  ...photoWigs
];
var hairAlphaFilter = (id) => `<filter id="${id}"><feComponentTransfer>
  <feFuncA type="linear" slope="1.62" intercept="-.58"/>
</feComponentTransfer></filter>`;
function wigImage(wig2, filter, unit = 41, cx = 50) {
  if (wig2.photo) return photoImage(wig2, filter, unit, cx);
  const rect = `x="${cx + unit * wig2.x}" y="${unit * wig2.y}" width="${unit * wig2.width}" height="${unit * wig2.height}"`;
  return `<defs>${hairAlphaFilter(filter)}</defs><image filter="url(#${filter})" href="${wig2.src}" ${rect}/>`;
}

// original:sherlock-hums/scenes.mjs
var sets = {
  verona: { photo: "verona", props: ["letter", "rose"], costumes: ["pearl", "plume"], lens: [[29, 34, 69, 0], [77, 46, 104, -6]] },
  train: { photo: "train", props: ["ticket", "pencil"], costumes: ["cloche", "rail"], lens: [[21, 49, 106, -5], [76, 32, 93, 0]] },
  lighthouse: { photo: "light", props: ["cup", "watch"], costumes: ["wool", "oilskin"], lens: [[23, 57, 108, 8], [77, 36, 99, 9]] },
  observatory: { photo: "telescope", props: ["apple", "glass"], costumes: ["orbit", "velvet"], lens: [[30, 39, 85, -15], [78, 26, 62, 14]] },
  salon: { photo: "salon", props: ["bag", "ticket"], costumes: ["plumage", "cravat"], lens: [[32, 47, 100, 0], [75, 28, 72, 0]] },
  heath: { photo: "heath", props: ["cup", "knife"], costumes: ["root", "thorns", "root"], lens: [[18, 35, 94, 19], [50, 44, 104, 0], [83, 35, 94, -19]] },
  window: { photo: "window", props: ["ticket", "pencil"], costumes: ["fedora", "bun"], lens: [[24, 55, 110, -4], [74, 24, 71, 0]] },
  shop: { photo: "shop", props: ["watch", "cup"], costumes: ["cap", "lens", "bowler"], lens: [[17, 36, 102, -6], [51, 31, 81, 0], [84, 36, 103, 5]] },
  ship: { photo: "ship", props: ["letter", "watch"], costumes: ["navy", "wool"], lens: [[21, 28, 76, -12], [70, 51, 110, -11]] },
  customs: { photo: "customs", props: ["apple", "glass"], costumes: ["rail", "fedora", "rail"], lens: [[17, 34, 93, 0], [51, 48, 109, 0], [84, 23, 66, 0]] },
  news: { photo: "telescope", props: ["pencil", "letter"], costumes: ["bob", "storm"], lens: [[25, 41, 93, 0], [76, 29, 80, 0]] },
  mirror: { photo: "salon", props: ["fan", "comb"], costumes: ["sun", "plumage"], lens: [[50, 49, 100, 0], [85, 21, 71, 8]] },
  diamond: { photo: "shop", props: ["microphone", "baseball"], marks: [[0.5, 0.634], [0.906, 0.792]], costumes: ["booth", "coach"], lens: [[25, 38, 88, 5], [75, 36, 88, -5]] },
  removal: { photo: "salon", props: ["hat", "cup"], marks: [[0.14, 0.824], [0.87, 0.84]], costumes: ["porter", "hauler"], lens: [[24, 29, 64, -8], [76, 38, 86, 8]] },
  council: { photo: "heath", props: ["gavel", "pencil"], marks: [[0.105, 0.768], [0.895, 0.768]], costumes: ["chair", "resident", "minutes"], lens: [[18, 29, 80, 0], [50, 37, 86, 0], [82, 29, 80, 0]] },
  nest: { photo: "heath", props: ["apple", "letter"], costumes: ["ant", "ant"], lens: [[24, 36, 83, 0], [72, 36, 83, 0]] }
};
var filmProps = Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, k === "news" ? [] : v.props]));
var rooms = [
  ["Music room", "A guest killed the pianist at midnight.", "rose", "watch"],
  ["Dressing room", "A guest stabbed the magician backstage.", "comb", "ticket"],
  ["Opera house", "A guest poisoned the tenor before his high note.", "fan", "rose"],
  ["Observatory", "The astronomer died before she could name the new star.", "glass", "watch"],
  ["Glasshouse", "The botanist was found under the night-blooming orchid.", "apple", "cup"],
  ["Dead letter office", "The postmaster died with an unmailed confession in his hand.", "pencil", "letter"]
];
var stories = {};
for (const [set, title, premise, roles, question, caught, escaped] of [
  ["nest", "The Queen Is Dead", "The queen was poisoned in the nursery. Every passing ant swaps a note.", "Poisoner / Worker", "Who doctored the honeydew?", "The nurse scrapes the last poison off the egg.", "The new queen asks for the same breakfast."],
  ["salon", "Tea Through the Window", "The hostess is dead. The tea came through the window. The hand never went back out.", "Killer / Caller", "Who poured the last cup?", "The gardener identifies the glove.", "The house rings for more hot water."],
  ["ship", "The Missing Coast", "Somewhere between Lisbon and Tangier, a spy copied a treaty map. A fishing village hangs in the balance.", "Spy / Delegate", "Who copied the map?", "The captain holds the film up to daylight.", "By dawn the village changes countries."],
  ["lighthouse", "Seven Seconds of Dark", "The keeper was pushed between flashes. His daughter saw a sleeve.", "Killer / Visitor", "Who pushed the keeper?", "His daughter recognizes the cuff.", "The sea gives back one shoe."],
  ["customs", "Diplomatic Fruit", "Two embassies claim the same apple. Someone swallowed the microfilm inside it.", "Courier / Official", "Who ate the dispatch?", "The courier asks for water and a lawyer.", "Both ambassadors are served the core."],
  ["observatory", "A Private Moon", "During the eclipse someone flashed a submarine timetable across the strait.", "Agent / Observer", "Who signalled the fleet?", "The fleet receives a correction.", "Every submarine surfaces at once."],
  ["news", "Dead Air", "A missing anchor just read tomorrow\u2019s obituaries. Someone here spliced the tape.", "Forger / Crew", "Who cut the tape?", "A studio light reveals the seam.", "The anchor begins reading your names."],
  ["heath", "The Crow Inquest", "The bellringer hangs from an oak with a feather under his tongue.", "Killer / Mourner", "Who silenced the bells?", "The crows give back the rope.", "The village wakes to a thirteenth chime."]
]) {
  const props2 = set === "salon" ? ["cup", "fan"] : sets[set].props;
  stories[rooms.length] = { set, title, roles: roles.split(" / "), question, caught, escaped };
  rooms.push([title, premise, ...props2]);
}
var common = ["hat", "pipe", "lens", "knife"];
var objects = [.../* @__PURE__ */ new Set([...common, ...rooms.flatMap((r) => r.slice(2)), ...Object.values(filmProps).flat()])];

// original:sherlock-hums/atelier.js
var repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
var path = (d, f = "#171712", s = "#191614") => `<path d="${d}" fill="${f}" stroke="${s}"/>`;
var lines = (d) => path(d, "none");
var pearl = (x, y, r = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffceb"/>`;
var hair = repeat(20, (i) => `<path d="M${27 + i % 5} 37Q${23 - i * 0.2} ${i - 18} 54 -2T72 35" stroke-width=".4" fill="none" stroke="${i % 3 ? "#171311" : "#ad7657"}"/>`);
var peak = (hue, stamp2) => path("M28 6L20 -6Q53 -24 80 -4L72 7Z", hue) + path("M27 3H73Q67 15 29 9Z") + path("M28 3H72V0H28Z", "#b78536") + stamp2;
var plume = repeat(11, (i) => path(`M37 1Q${-4 + i * 2} -34 ${7 + i * 3} ${i - 15}Q22 -26 37 1`, i % 2 ? "#dbbb7f" : "#121c28"));
var curls = repeat(19, (i) => `<g transform="rotate(${i * 12 - 108} 50 22)">${path("M45 0q-4 -13 7 -10q9 4 0 14Z", "#352118") + lines("M48 -5q8 -4 2 5")}</g>`);
var wool = path("M26 6Q32 -25 66 -12L75 6Z", "#373831") + path("M25 -1Q45 -4 75 0V10Q44 5 25 10Z", "#e2e0c6") + repeat(22, (i) => lines(`M${26 + 2.2 * i} .3v6`));
var hats = {
  booth: path("M22 25C18 -24 83 -24 78 25H74C76 -18 24 -18 26 25Z", "#262620") + path("M24 13Q28 -12 61 -6L75 7L57 0 30 2Z", "#36261f") + [22, 78].map((x) => `<g transform="translate(${x} 28)"><ellipse rx="6" ry="12" fill="#17211e"/><ellipse rx="3" ry="9" fill="#c7955a"/>${lines("M0 -6V6M-2 -5V5M2 -5V5")}</g>`).join(""),
  coach: path("M23 9Q26 -15 50 -15Q77 -15 77 10Z", "#963520") + lines("M37 6Q34 -6 50 -15Q66 -6 63 6") + path("M23 7Q50 -1 77 8Q67 16 50 14Q33 11 8 16Q13 11 23 7Z", "#1e3f39") + pearl(50, -15, 1.7) + path("M46 -8H54V-6H51V1H54V3H46V1H49V-6H46Z", "#fff7dc", "none"),
  porter: hair,
  hauler: path("M25 7Q17 -5 38 -13Q72 -22 88 6L68 8Z", "#4c4a43") + path("M29 6L87 6Q72 17 28 10Z") + lines("M28 1Q55 -12 81 -1M54 -12Q53 -2 45 5"),
  chair: path("M24 20Q19 -20 50 -11Q86 -24 77 26L65 1L58 6L53 1Q31 10 29 5Z", "#b9b9ad") + repeat(7, (i) => path(`M${30 + i * 3} 3q8 -12 18 -11`, "none", "#74756b")),
  minutes: path("M18 44Q8 5 29 -7Q47 -22 70 -4Q82 4 82 39L71 43Q76 12 40 1Q20 16 29 41Z", "#352118") + repeat(9, (i) => path(`M${34 + i * 3} -5Q${76 + i} 10 ${73 + i} 39`, "none", "#885c3a")) + repeat(7, (i) => path(`M${32 + i} ${i - 7}Q${11 + i} 17 ${19 + i} 40`, "none", "#885c3a")),
  pearl: hair + repeat(14, (i) => pearl(29 + i * 3, 6 - 10 * Math.sin(Math.PI * i / 13), 1.8)),
  plume: plume + path("M20 -7Q36 -14 64 -9L88 2 63 6 14 2Z", "#45162a"),
  rail: peak("#2c3039", pearl(50, -4, 3)),
  navy: peak("#fffceb", pearl(50, -5, 3)),
  cloche: path("M23 11Q30 -28 60 -13Q81 -7 77 26L64 7Z", "#702413") + path("M14 9L80 3 86 7 12 18Z", "#b56d30"),
  bowler: path("M24 4Q22 -19 48 -21Q73 -22 76 5L88 4Q68 15 12 6Z"),
  fedora: path("M21 2L26 -17 42 -14 70 -18 79 6 96 10 3 7Z", "#433d37") + path("M22 -5L77 -2 79 6 21 2Z"),
  wool,
  oilskin: path("M13 12Q23 -10 39 -8Q68 -15 95 20L73 13Q74 34 83 49L71 40 67 11 32 6 25 33Z", "#cf8f20"),
  orbit: repeat(4, (i) => `<ellipse cx="49" cy="8" rx="${31 + i * 4}" ry="7" fill="none" transform="rotate(${i * 15 - 20} 49 8)"/>`) + pearl(19, -4, 4),
  velvet: hair + path("M46 0Q61 -29 87 -8Q85 16 60 3Z"),
  plumage: curls + plume + path("M11 -5Q25 -16 71 -12L95 -2 88 2 7 1Z", "#301c30") + repeat(15, (i) => pearl(23 + i * 4, -4 - Math.sin(i) * 2, 1.55)),
  cravat: hair + path("M28 5 Q26 -8 62 -8Q71 -7 80 12L58 0 31 14Z"),
  root: repeat(21, (i) => path(`M${25 + i * 2} 5q${i - 6} -17 ${2 * i - 21} ${-11 - i % 5 * 4}l${9 - i} 10L52 0Z`, i % 2 ? "#544838" : "#17120f")),
  thorns: curls + repeat(12, (i) => path(`M${21 + i * 5} 3l${i - 6} ${-12 - i % 3 * 6} 4 14Z`)),
  bun: pearl(50, -16, 10) + curls,
  cap: path("M17 -3Q38 -25 79 4L72 11 27 5 10 4Z", "#534032") + lines("M26 -6L51 4 66 -3M19 1L75 6"),
  lens: hair + path("M39 0V-14H66L61 1Z", "#e7d9bc") + pearl(52, -6, 6) + pearl(52, -6, 2),
  bob: path("M21 46Q8 -17 45 -12T79 48L67 42 66 5 30 12 32 49Z") + repeat(14, (i) => path(`M${22 + i * 0.45} 4l1 34`, "none", "#c2a28d")),
  storm: hair + path("M21 13Q30 -18 66 -16L80 9 68 14 64 3 25 19Z", "#204593"),
  sun: repeat(30, (i) => `<g transform="rotate(${i * 8 - 116} 50 26)">${path("M47 1L48 -24 53 0Z", i % 2 ? "#ea862d" : "#fad761")}</g>`) + curls
};
function clothing(k) {
  if (k === "coach") return path("M0 104Q3 78 28 74L37 67L50 79L63 67L72 74Q97 78 100 104Z", "#fff5d4") + repeat(15, (i) => path(`M${8 + i * 6} ${84 - 11 * Math.sin(i * Math.PI / 14)}V104`, "none", "#33534f")) + path("M31 71L36 66L50 77L64 66L69 71L52 83V104H48V83Z", "#aa321b") + pearl(50, 85) + pearl(50, 95);
  if (k === "booth" || k === "porter" || k === "hauler") {
    const shirt = path("M0 104Q7 77 29 72L36 67L50 79L64 67L72 72Q93 75 100 104Z", "#ece7d5");
    const braces = path("M12 79L20 75L32 104H24ZM88 79L80 75L68 104H76Z", k === "booth" ? "#24433f" : "#322f2e");
    return shirt + braces + path("M35 67L30 72L38 85L50 78L62 85L70 72L65 67L50 78Z", "#fffdec") + (k === "hauler" ? path("M32 76L50 80L67 76L52 86L66 97L47 91Z") : path("M39 75L50 78L61 75V85L50 82L39 85Z", k === "booth" ? "#ac2b1c" : "#302b26")) + pearl(50, 90, 1.2) + pearl(50, 96, 1.2);
  }
  if (k === "resident") return path("M2 104L9 81L23 76Q15 54 31 63Q47 78 50 77Q60 72 69 63Q85 54 77 76L90 81L98 104Z", "#495444") + path("M25 62Q50 81 75 62L65 75L50 83L35 75Z", "#29302b") + lines("M50 82V104M17 81L22 104M83 81L78 104") + path("M36 76L37 94M65 76L64 99", "none", "#f1e4b4");
  if (k === "chair" || k === "minutes") return path("M1 104Q6 78 27 75L33 68L50 77L67 68L73 75Q94 78 99 104Z", k === "chair" ? "#1a2343" : "#4f2238") + path("M33 68L50 77L67 68L50 104Z", "#e5edf3") + lines("M28 75L21 83L30 84L26 88L44 104M72 75L79 83L70 84L74 88L56 104") + (k === "chair" ? path("M42 75L58 75L53 82L58 104H42L47 82Z", "#aa342a") : pearl(50, 78, 3));
  const high = ["pearl", "plume", "thorns", "root", "sun"].includes(k);
  const cape = path("M1 104Q6 78 29 76L31 67 50 81 69 67 72 75Q98 78 100 104Z", k === "storm" || k === "bob" ? "#123692" : k === "oilskin" ? "#b07112" : "#1e1b19");
  if (high) return cape + repeat(46, (i) => {
    const a = i * Math.PI / 46, wide = k === "sun" ? 52 : k === "root" ? 27 : 44;
    return path(`M50 68L${50 + wide * Math.cos(a)} ${68 + 23 * Math.sin(a)}l-3 ${i % 2 ? 1 : 3}Z`, k === "thorns" || k === "root" ? "#443f34" : i % 3 ? "#fff8e4" : "#ae9268");
  });
  if (["wool", "oilskin", "storm"].includes(k)) return cape + path("M19 67L50 77 81 65 74 90 30 95Z", "#615446") + repeat(26, (i) => path(`M${22 + i * 2.2} ${70 + 9 * Math.sin(i * 0.13)}l2 12`, "none", "#e5dccb"));
  if (k === "plumage") return cape + repeat(5, (j) => repeat(16, (i) => pearl(26 + i * 3, 70 + j * 3 + 12 * Math.sin(i / 5), 1.6)));
  return cape + path("M31 66L46 74 50 95 54 75 69 66 64 81 51 99 35 81Z", "#fffbea") + path("M19 78L28 69 48 100 23 85 33 82ZM81 78L72 69 52 100 77 85 67 82Z", "#4b4742") + path(k === "cravat" ? "M36 72L63 73 42 93 60 96 56 73Z" : "M42 75L58 75 53 83 54 98 47 98 48 82Z", k === "bob" ? "#b32113" : "#21171d");
}
function undress(a) {
  a.el.querySelector(".wardrobe")?.remove();
  a.el.style.removeProperty("--roll");
  delete a.el.dataset.costume;
  delete a.el.dataset.hair;
  a.adjust = null;
}
var sceneHair = { chair: "silver", minutes: "blunt", porter: "coil", cravat: "wave", bun: "powder", bob: "bouffant" };
function dress(a, k, shift, hair2 = "") {
  const style = hair2 || a.el.closest(".movie") && sceneHair[k] || "";
  if (a.el.dataset.costume !== k || a.el.dataset.hair !== style) {
    undress(a);
    const coat2 = document.createElement("div");
    coat2.className = "wardrobe";
    const wig2 = wigs.find((w) => w.id === style);
    const filter = "hair-" + a.id;
    const topper = wig2 ? wigImage(wig2, filter) : style ? "" : hats[k] || "";
    coat2.innerHTML = `<svg viewBox="0 0 100 100" stroke="#15120f" stroke-width=".43" stroke-linejoin="round"><g transform="translate(0 7)">${topper}</g>${k === "news" ? "" : clothing(k)}</svg>`;
    a.el.append(coat2);
    a.el.dataset.costume = k;
    a.el.dataset.hair = style;
  }
  const coat = a.el.querySelector(".wardrobe");
  a.adjust = () => {
    const h = a.head, scale = h ? Math.min(1.35, Math.max(0.45, h.width / 0.41)) : 1;
    coat.style.transformOrigin = "50% 37%";
    coat.style.transform = "rotate(" + (h?.roll || 0) * (a.el.classList.contains("self") ? -1 : 1) + "rad)";
    const x = h ? a.el.classList.contains("self") ? 1 - h.x : h.x : 0.5;
    coat.style.width = 100 * scale + "%";
    coat.style.left = 100 * (x - scale * 0.5) + "%";
    coat.style.top = 100 * ((h?.y ?? 0.08) - 0.07 * scale) + "%";
    shift?.();
  };
  a.adjust();
}
var photo2 = (set) => 'url("' + new URL("./" + sets[set].photo + ".jpg", import.meta.url).href + '")';
function scenery(set) {
  const ink3 = "#1c1813", c = "#fbefda";
  const windows = repeat(4, (i) => path(`M${i * 100 + 50} 420l-22 214h50l-12 -214Z`, ink3));
  const rig = repeat(14, (i) => path(`M${i * 18 + 110} 0L${i * 21 - 140} 620`, "none", c));
  const disk = (x, y, r) => repeat(9, (i) => `<circle cx="${x}" cy="${y}" r="${r + i * 3}" fill="none" stroke="${i % 2 ? ink3 : c}" stroke-width="1.8"/>`);
  const band = (text, x, y, sz) => `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-weight="900" letter-spacing="-2" font-size="${sz}" stroke="none" fill="${c}">${text}</text>`;
  const frames = {
    verona: path("M0 410H494V441H0ZM0 596H406V640H0Z", ink3) + windows,
    train: path("M0 42L1000 130V0H0Z M568 0L533 640H597L601 0Z", ink3) + band("III", 848, 84, 74),
    lighthouse: rig + path("M0 579L1000 546 1000 557 0 591Z", c),
    observatory: disk(300, 298, 212) + disk(780, 205, 148),
    salon: path("M540 0H590V640H540ZM933 0H970V640H933ZM560 456H1000V478H560ZM552 134H975V144H552Z", "#403122"),
    heath: repeat(17, (i) => path(`M${i * 60} 650l${i * 4 - 31} -${85 + i % 5 * 21} 58 170Z`, ink3)),
    window: path("M548 0H1000V174H548ZM550 453H1000V640H550ZM551 0H574V640H551ZM905 0H1000V640H905Z", "#1c322e") + band("II", 732, 145, 80) + band("BILLETS", 653, 530, 46),
    shop: repeat(8, (i) => path(`M${i * 125} 0h125v75q-62 100 -125 0Z`, i % 2 ? "#913224" : c)),
    ship: rig + path("M0 640L1000 502V518L0 655Z M334 0L468 640H502L370 0Z", ink3),
    customs: path("M0 551H1000V640H0ZM691 0H712V640H691ZM712 419H1000V444H712Z", "#872411") + band("DOUANE", 427, 608, 48),
    news: path("M0 518H1000V640H0Z", "#143493") + path("M0 521H248V640H0Z", "#d73221") + band("HOME", 36, 603, 58) + band("THE EVENING BULLETIN", 280, 601, 49),
    mirror: disk(498, 325, 266) + disk(846, 352, 112)
  };
  return `<svg aria-hidden="true" viewBox="0 0 1000 640" preserveAspectRatio="none">${frames[set] || ""}</svg>`;
}

// original:sherlock-hums/room-objects.js
var ink = "#181815";
var paper = "#fffef6";
var svg = (view, body) => '<svg viewBox="' + view + '" aria-hidden="true" fill="' + paper + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + body + "</svg>";
var props = {
  microphone: { name: "Broadcast microphone", width: 0.109, art: svg(
    "0 0 100 164",
    '<path fill="#212a29" d="M43 100H57V142Q80 144 88 155V161H12V155Q21 144 43 142Z"/><path d="M47 115V143M23 153Q46 144 72 152" fill="none" stroke="#cfb794"/><path fill="#bca785" d="M5 55H14V87C14 120 86 120 86 87V55H95V87C95 131 5 131 5 87Z"/><rect x="17" y="3" width="66" height="100" rx="30" fill="#e4d5af"/><rect x="23" y="9" width="54" height="88" rx="24" fill="#182622"/><path d="M28 25H72M24 32H76M24 39H76M24 46H76M24 53H76M24 60H76M24 67H76M24 74H76M27 81H73" stroke="#e4d5af" stroke-width="3"/><path d="M47 7H53V96H47Z" fill="#cab894"/><rect x="12" y="40" width="76" height="27" fill="#a42f18"/><text x="50" y="60" text-anchor="middle" stroke="none" font-family="Georgia,serif" font-weight="bold" font-size="19" letter-spacing="3">AM</text><circle cx="9" cy="75" r="6"/><circle cx="91" cy="75" r="6"/>'
  ) },
  baseball: { name: "Baseball", width: 0.091, art: svg(
    "0 0 100 100",
    '<circle cx="50" cy="50" r="47" fill="#f8efd2"/><path d="M94 34A46 46 0 0 1 13 76Q75 106 94 34" fill="#d1b98e" stroke="none"/><g transform="rotate(-34 50 50)" stroke="#a62e18" fill="none"><path d="M27 10Q54 50 27 90M73 10Q46 50 73 90"/>' + Array.from({ length: 11 }, (_, i) => {
      const t = i / 10, x = 27 + 54 * t * (1 - t), y = 11 + 78 * t, d = 3.5 - 7 * t;
      return `<path d="M${x - 4} ${y + d}l8 ${-2 * d}m${92 - 2 * x} 0l8 ${2 * d}"/>`;
    }).join("") + "</g>"
  ) },
  gavel: { name: "Council gavel", width: 0.153, art: svg(
    "0 0 158 128",
    '<g transform="rotate(31 57 46)"><path d="M47 41H92L100 37H157Q165 46 157 55H100L92 51H47Z" fill="#562e20"/><path d="M107 41H156" stroke="#cca671"/><path fill="#4b2d25" d="M28 5H86V19H82V73H86V87H28V73H32V19H28Z"/><path d="M27 16H87V22H27ZM27 70H87V76H27Z" fill="#886753"/><path d="M32 32H82V60H32Z" fill="#daa759"/><path stroke="#f2cd90" d="M40 7V14M40 24V68M40 78V85M46 35V57" stroke-width="3"/></g>'
  ) },
  bag: { name: "Black leather handbag", width: 0.138, art: svg(
    "0 0 160 123",
    '<path d="M51 46C43 -7 117 -7 109 46" fill="none" stroke-width="9"/><path d="M51 45C45 -6 116 -5 109 45" fill="none" stroke="white"/><path d="M26 37H134L155 91L146 115H14L5 91Z" fill="#222"/><path d="M9 91Q80 126 151 91M21 67H139L86 84H74Z" fill="none" stroke="white" stroke-width="1.3"/><rect x="22" y="37" width="116" height="7" rx="3"/><rect x="70" y="73" width="20" height="13" rx="3"/><circle cx="74" cy="32" r="5"/><circle cx="86" cy="32" r="5"/><circle cx="80" cy="79" r="2" fill="#111"/>'
  ) },
  rose: { name: "Rose", width: 0.116, art: svg(
    "0 0 110 80",
    '<path d="M7 74Q50 48 76 32" fill="none" stroke-width="4"/><path d="M22 65Q22 32 43 32Q46 49 22 65ZM42 54Q59 39 84 60Q64 68 42 54Z" fill="#74736c"/><path d="M56 19Q52 4 72 6Q84 -2 91 9Q111 11 102 28Q100 48 85 41Q70 56 63 38Q42 35 56 19Z" fill="#35342e"/><path stroke="#eee" fill="none" d="M60 15Q69 8 87 24Q77 39 70 26Q65 14 91 11M59 19Q54 38 88 38Q102 27 95 18M29 54L39 38M52 55L75 60"/>'
  ) },
  watch: { name: "Pocket watch", width: 0.086, art: svg(
    "0 0 80 85",
    '<circle cx="40" cy="10" r="8"/><path d="M33 13H47V23H33Z" fill="#292820"/><circle cx="40" cy="49" r="34" fill="#55544e"/><circle cx="40" cy="49" r="29"/><circle cx="40" cy="49" r="24" fill="none" stroke-width="4" stroke-dasharray="1.3 11.26"/><path d="M40 29V49L55 54" stroke-width="3"/><circle cx="40" cy="49" r="3" fill="#12120f"/>'
  ) },
  comb: { name: "Tortoiseshell comb", width: 0.122, art: svg(
    "0 0 112 65",
    '<path d="M5 12Q55 -5 107 12V25H5Z" fill="#33322e"/>' + Array.from({ length: 20 }, (_, i) => '<path d="M' + (6 + i * 5) + ' 24l2 36 2-36Z" fill="#464640"/>').join("") + '<path d="M12 16Q55 1 97 16" stroke="#fff" fill="none"/>'
  ) },
  ticket: { name: "Rail ticket", width: 0.129, art: svg(
    "0 0 128 76",
    '<path d="M4 4H124V26Q106 38 124 48V72H4V48Q22 36 4 26Z" fill="#e7e2d5"/><path d="M21 12H109V64H21Z" fill="none"/><path d="M24 20H86M24 55H86M95 12V64" stroke-dasharray="3 3"/><text x="27" y="44" font-family="serif" font-size="18" fill="#25231e" stroke="none">ONE WAY</text><circle cx="100" cy="43" r="5" fill="#171714"/>'
  ) },
  pencil: { name: "Pencil", width: 0.142, art: svg(
    "0 0 155 44",
    '<path d="M3 39L23 26 145 4 150 18 26 39Z" fill="#94948f"/><path d="M3 39L23 26 26 39Z"/><path d="M3 39L13 34 14 39Z" fill="#171714"/><path d="M26 32L132 12M130 7L135 20M135 6L140 19" fill="none"/>'
  ) },
  glass: { name: "Spyglass", width: 0.148, art: svg(
    "0 0 150 70",
    '<path d="M8 9L135 26V43L8 62Z" fill="#33312c"/><path d="M22 21L128 31" stroke="#fff" stroke-width="3"/><path d="M6 5H18V65H6ZM51 13H60V58H51ZM93 19H100V51H93ZM132 20H145V49H132Z" fill="#aba99f"/><ellipse cx="7" cy="35" rx="6" ry="30" fill="#5e605c"/>'
  ) },
  apple: { name: "Apple", width: 0.086, art: svg(
    "0 0 90 99",
    '<path d="M44 34Q51 9 36 4M46 21Q55 2 79 9Q61 30 46 21" fill="#67675f" stroke-width="4"/><path d="M45 29Q5 12 5 49Q8 91 29 95L45 91 59 95Q80 98 85 53Q87 14 45 29Z" fill="#3a3832"/><path d="M17 57Q12 35 29 35M32 84Q58 88 73 64" fill="none" stroke="#f5f4e9" stroke-width="3"/>'
  ) },
  cup: { name: "Cracked teacup", width: 0.117, art: svg(
    "0 0 110 80",
    '<path d="M70 24C112 4 119 56 74 54L77 46C106 47 104 17 75 31Z"/><ellipse cx="48" cy="68" rx="44" ry="8" fill="#999993"/><path d="M9 18Q11 66 40 66H57Q82 64 86 18Z"/><ellipse cx="47" cy="18" rx="39" ry="10" fill="#aba9a0"/><ellipse cx="47" cy="20" rx="31" ry="6" fill="#26251e"/><path d="M61 29L51 39 58 41 48 57M18 46Q43 57 78 45" fill="none"/>'
  ) },
  fan: { name: "Folding fan", width: 0.128, art: svg(
    "0 0 130 90",
    '<path d="M65 84L3 35Q65 -23 127 35Z" fill="#d8d5c7"/>' + Array.from({ length: 12 }, (_, i) => '<path transform="rotate(' + (i * 9 - 49.5) + ' 65 84)" d="M65 84L62 7H68Z" fill="#252522"/>').join("") + '<circle cx="65" cy="84" r="4"/>'
  ) },
  letter: { name: "Confession", width: 0.105, art: svg(
    "0 0 115 93",
    '<path d="M9 4H103L107 86 54 83 48 89 6 87Z"/><path d="M21 17H65M21 25H91M21 33H84M21 41H94M21 49H64M21 57H89M21 65H53" stroke-width="1.4"/><circle cx="86" cy="70" r="14" fill="#22211e"/><circle cx="86" cy="70" r="10" stroke="#fff" fill="none"/>'
  ) },
  hat: { name: "Top hat", x: 0.085, y: 0.192, width: 0.145, art: svg(
    "0 0 140 99",
    '<path fill="#181815" d="M6 68Q70 84 134 64Q140 83 79 91Q13 92 6 68Z"/><path fill="#292925" d="M30 13Q67 22 111 10L104 76Q68 89 37 78Z"/><ellipse cx="70" cy="12" rx="41" ry="7" fill="#46463f"/><path fill="#aaa99f" d="M36 60Q71 68 106 57L105 70Q69 79 37 72Z"/><path d="M42 23 47 57M50 26 52 57M12 72Q73 92 130 68" stroke="#f1f0e8" fill="none" stroke-width="1.3"/><path d="M93 61 102 58 102 67 94 69Z"/>'
  ) },
  pipe: { name: "Pipe", x: 0.231, y: 0.869, width: 0.135, art: svg(
    "0 0 130 74",
    '<path d="M9 20Q39 34 55 20Q49 49 56 51Q68 51 77 34Q90 12 122 13L122 20Q94 20 88 40Q69 73 34 68Q10 65 9 20Z" fill="#272724"/><ellipse cx="32" cy="20" rx="24" ry="8" fill="#bbb9ac"/><ellipse cx="32" cy="20" rx="18" ry="4" fill="#181815"/><path d="M17 33Q17 55 29 57M44 61Q62 63 73 48M91 27Q103 16 117 16" fill="none" stroke="#faf9ee"/><path d="M69 45 80 52 85 45 75 39Z"/>'
  ) },
  lens: { name: "Magnifier", x: 0.663, y: 0.868, width: 0.103, art: svg(
    "0 0 100 110",
    '<path d="M57 58 69 51 94 100Q91 108 82 105Z" fill="#252522"/><path d="M56 63 70 54 75 64 61 73Z"/><circle cx="38" cy="36" r="32" fill="#fff" fill-opacity=".38" stroke-width="7"/><circle cx="38" cy="36" r="32" fill="none" stroke-width="2" stroke="#eee"/><path d="M18 35Q23 13 43 15" fill="none" stroke="white" stroke-width="4"/>'
  ) },
  knife: { name: "Stage knife", x: 0.844, y: 0.87, width: 0.176, art: svg(
    "0 0 170 48",
    '<path d="M4 33 105 12 109 36Q33 52 4 33Z"/><path d="M4 33Q43 43 108 30L109 36Q34 52 4 33Z" fill="#9c9b94"/><path d="M104 14 151 5Q168 3 165 17L161 23 111 31Z" fill="#292925"/><path d="M100 7 105 6 113 39 107 40Z"/><circle cx="121" cy="20" r="3"/><circle cx="149" cy="14" r="3"/>'
  ) }
};

// original:sherlock-hums/overture.mjs
var beats = { melody: 2400, request: 7200, wait: 13e3, cry: 3800, reveal: 5900, case: 8100 };

// original:sherlock-hums/overture-plates.js
var ink2 = "#181815";
var ivory = "#fcfbf3";
var grey = "#73736a";
var cloth = "<defs>" + [
  ["house-lines", ivory, grey, 28, 4],
  ["house-silk", ink2, "#a4a397", -27, 5]
].map(([id, paper2, color, angle, w]) => `<pattern id="${id}" width="${w}" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><rect width="${w}" height="5" fill="${paper2}"/><path d="M1 0v5" stroke="${color}" stroke-width=".78"/></pattern>`).join("") + "</defs>";

// original:sherlock-hums/overture-scene.js
var { cry, reveal } = beats;
var lightCues = [
  [0, 0],
  [cry, 0.33],
  [cry + 330, 0.88],
  [cry + 760, 0.42],
  [cry + 1090, 0.94],
  [cry + 1320, 0.65],
  [reveal - 410, 1],
  [reveal, 1],
  [reveal + 870, 0]
];

// original:sherlock-hums/parlour.js
var clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function layer(grid, name, tag = "div") {
  const el = document.createElement(tag);
  el.className = name;
  grid.append(el);
  return el;
}
function place(el, x, y, w) {
  el.style.left = 100 * x + "%";
  el.style.top = 100 * y + "%";
  el.style.width = 100 * w + "%";
}
var PropShelf = class {
  constructor(grid, screens, command, stage) {
    Object.assign(this, { grid, screens, command, stage });
    this.items = {};
  }
  display(s, layout) {
    this.state = s;
    this.layout = layout;
    for (const [key, el] of Object.entries(this.items)) {
      if (!layout[key]) {
        if (this.drag?.el === el) this.drag = null;
        el.remove();
        delete this.items[key];
      }
    }
    for (const key in layout) {
      if (!this.items[key]) {
        const el = this.items[key] = layer(this.grid, "object", "button");
        el.innerHTML = props[key].art;
        el.dataset.item = key;
        el.disabled = !!this.stage;
        if (!this.stage) this.bind(key, el);
      }
      if (!s.props[key].wearer) this.items[key].style.removeProperty("z-index");
      this.position(key);
    }
  }
  clear() {
    for (const el of Object.values(this.items)) el.remove();
    this.items = {};
    this.drag = null;
  }
  bind(key, el) {
    const post = (action, data = {}, rev = this.state.props[key].rev) => this.command("prop", { item: key, action, rev, ...data });
    const toggle = () => {
      const item = this.state.props[key];
      post(item.wearer ? "return" : "wear", { wearer: this.state.me });
    };
    el.onclick = (e) => {
      if (e.detail === 0) toggle();
    };
    el.onpointerdown = (e) => {
      if (this.drag || !e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      this.drag = { el, x: e.clientX, y: e.clientY, rev: this.state.props[key].rev, id: e.pointerId };
    };
    const pos = (e) => {
      const box = this.grid.getBoundingClientRect();
      return { x: clamp((e.clientX - box.left) / box.width, 0.082, 0.918), y: clamp((e.clientY - box.top) / box.height, 0.084, 0.915) };
    };
    el.onpointermove = (e) => {
      const d = this.drag;
      if (!d || d.el !== el || d.id !== e.pointerId) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
      d.moved = true;
      const { x, y } = pos(e);
      el.classList.add("carried");
      place(el, x, y, props[key].width);
    };
    el.onpointerup = (e) => {
      const d = this.drag;
      if (!d || d.el !== el || d.id !== e.pointerId) return;
      this.drag = null;
      el.classList.remove("carried");
      if (d.rev !== this.state.props[key].rev) return this.position(key);
      if (!d.moved) return toggle();
      const { x, y } = pos(e);
      const q = this.state.players.find((q2) => {
        if (q2.id !== this.state.me && !q2.bot) return false;
        const a = this.screens.get(q2.id).seat;
        return Math.abs(a.x - x) < a.w * 0.28 && Math.abs(a.y - a.w * 0.8 - y) < a.w * 0.49;
      });
      post(q ? "wear" : "drop", q ? { wearer: q.id } : { x, y }, d.rev).then(() => this.position(key));
    };
    el.onlostpointercapture = el.onpointercancel = () => {
      if (this.drag?.el === el) {
        this.drag = null;
        el.classList.remove("carried");
        this.position(key);
      }
    };
    el.onkeydown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        post("return");
        return;
      }
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      const item = this.state.props[key];
      const x = (item.x ?? this.layout[key][0]) + 0.03 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
      const y = (item.y ?? this.layout[key][1]) + 0.03 * ((e.key === "ArrowDown") - (e.key === "ArrowUp"));
      post("drop", { x: clamp(x, 0.082, 0.918), y: clamp(y, 0.085, 0.91) });
    };
  }
  position(key) {
    const p = props[key], item = this.state.props[key], el = this.items[key];
    if (this.drag?.el === el) return;
    const owner = this.screens.get(item.wearer);
    el.classList.toggle("worn", !!owner);
    const opening = this.state.intro;
    const other = owner && item.wearer !== this.state.me && !this.state.players.find((p2) => p2.id === item.wearer)?.bot;
    if (opening) {
      el.disabled = !!(this.stage || other || this.state.paused || opening.scare !== null);
      el.setAttribute("aria-pressed", String(item.wearer === this.state.me));
    } else {
      el.disabled = !!this.stage;
      el.removeAttribute("aria-pressed");
    }
    const label = p.name + (other ? " \xB7 In use" : owner ? " \xB7 Return" : opening ? " \xB7 Take or drag" : " \xB7 Wear or drag");
    el.title = label;
    el.setAttribute("aria-label", label);
    if (!owner) {
      const width = opening && key !== "hat" ? Math.min(0.123, p.width) : p.width;
      return place(el, item.x ?? this.layout[key][0], item.y ?? this.layout[key][1], width);
    }
    const { x, y, w, back } = owner.seat;
    const left = owner.el.classList.contains("shoulder-left");
    const head = owner.head;
    const dx = head ? (owner.el.classList.contains("self") ? 1 - head.x : head.x) - 0.5 : owner.track ? 0 : owner.el.classList.contains("has-partner") ? left ? 0.07 : -0.07 : 0;
    const cx = x + dx * w, cy = y + ((head?.y ?? (owner.track ? 0.02 : 0.085)) - 1) * w * 1.5625;
    const size = w * (head?.width ?? (owner.track ? 0.49 : 0.37));
    const sign = left ? -1 : 1;
    el.classList.toggle("reverse", left);
    if (key === "hat") place(el, cx, Math.max(size * 0.31, cy + 0.025 * size), size * 1.47);
    if (key === "pipe") place(el, cx - sign * 0.34 * size, cy + size * 2.06, size * 0.93);
    if (key === "lens") place(el, cx + sign * 0.27 * size, cy + size * 1.48, size * 0.78);
    if (key === "glass") place(el, cx - sign * 0.49 * size, cy + size * 1.39, size * 1.23);
    if (key === "comb") place(el, cx + 0.03 * w, Math.max(0.065, cy + size * 0.22), 0.83 * size);
    if (key === "watch") place(el, cx, y - 0.47 * w, w * 0.28);
    if (["microphone", "baseball", "gavel"].includes(key)) {
      const width = w * (key === "gavel" ? 0.46 : key === "baseball" ? 0.31 : 0.29);
      const px = clamp(cx + (cx < 0.5 ? 1 : -1) * w * 0.28, width * 0.55, 1 - width * 0.55);
      place(el, px, y - 0.53 * w, width);
    }
    if (key === "rose") place(el, cx + sign * w * 0.25, y - 0.44 * w, w * 0.4);
    if (["letter", "pencil", "ticket", "cup", "apple", "fan", "bag"].includes(key)) {
      const width = w * (key === "apple" ? 0.37 : key === "cup" ? 0.46 : 0.52);
      const px = clamp(cx - sign * w * 0.26, width * 0.51, 1 - width * 0.51);
      place(el, px, y - 0.48 * w, width);
    }
    if (key === "knife") place(el, x - sign * w * 0.32, y - 0.22 * w, w * 0.6);
    el.style.zIndex = back ? "4" : "8";
  }
};

// original:sherlock-hums/comedy-sets.js
var repeat2 = (n, paint) => Array.from({ length: n }, (_, i) => paint(i)).join("");
var plane = (z, art) => `<svg aria-hidden="true" style="z-index:${z}" viewBox="0 0 1000 640" preserveAspectRatio="none">${art}</svg>`;
var arch = (x, y) => `<g transform="translate(${x} ${y})" stroke="#fff0ce" fill="none" stroke-width="3">
  <path d="M-35 240L-14 20H14L35 240M-14 25L19 77H-19L25 145H-25L33 223M14 25L-19 77M19 77L-25 145M25 145L-33 223"/>
  <rect x="-60" y="-20" width="120" height="43" fill="#1a332b"/>
  ${repeat2(12, (i) => `<circle cx="${-49 + i % 6 * 19.6}" cy="${-8 + Math.floor(i / 6) * 19}" r="7" fill="#fff0ce" stroke="none"/>`)}
</g>`;
function diamond() {
  return plane(1, `<g fill="#fff0ce">
      <path d="M0 100L110 33 149 89 220 68 292 113 464 81 717 110 945 42 1000 86V0H0Z" fill="#16372f"/>
      ${arch(100, 169)}${arch(900, 169)}
      <g transform="translate(500 320) rotate(45)" stroke="#ffeccc">
        <rect x="-180" y="-180" height="360" width="360" fill="#a5331d" stroke-width="9"/>
        <rect x="-149" y="-149" height="298" width="298" fill="#173e34" stroke-width="3"/>
        <path d="M-154 -154H-123V-123H-154ZM123 123H154V154H123ZM-154 123H-123V154H-154Z"/>
        <circle r="34" fill="#a5331d" stroke-width="4"/>
      </g>
      <path d="M835 20H974V78H835Z" fill="#a5331d" stroke="#fff0ce" stroke-width="4"/>
      <text x="905" y="63" text-anchor="middle" font-size="36" font-family="Display, sans-serif" letter-spacing="3">ON AIR</text>
    </g>`) + plane(5, `<path d="M0 503H1000V640H0Z" fill="#1b302a"/>
      <path d="M0 503H1000M0 523H1000M0 623H1000" stroke="#ecd9b1" stroke-width="5"/>
      <g transform="translate(500 538)" fill="#ffeccc" stroke="#ffeccc">
        <path d="M-289 0H289L265 68H-265Z" fill="#0a201c" stroke-width="2"/>
        ${repeat2(53, (i) => `<path d="M${-260 + i * 10} 2v${i % 5 ? 11 : 22}" stroke-width="2"/>`)}
        ${repeat2(6, (i) => `<text x="${-225 + 90 * i}" y="54" stroke="none" text-anchor="middle" font-size="32" font-family="Display, sans-serif">${55 + 20 * i}</text>`)}
        <path d="M0 -4V68" stroke="#fc5428" stroke-width="8"/>
        ${[-351, 351].map((x) => `<g transform="translate(${x} 36)"><circle r="33" stroke-width="3" fill="#19221b"/><circle r="26" stroke-width="2" fill="none"/><path d="M-17 -17L0 0" stroke-width="5"/></g>`).join("")}
      </g>`);
}
function removal() {
  const ivory2 = "#ede9d9", ebony = "#171716";
  return plane(1, `<g stroke="${ebony}" fill="none">
      <path d="M328 0L389 515M675 0L617 540" stroke-width="15"/>
      <path d="M328 0L389 515M675 0L617 540" stroke="${ivory2}" stroke-width="8" stroke-dasharray="3 6"/>
      <path d="M0 393L1000 613V675H0Z" fill="${ebony}"/>
    </g>`) + plane(5, `<g transform="translate(104 339) rotate(13)" fill="${ebony}" stroke="${ivory2}" stroke-width="2">
      <path d="M0 0H824V236H0Z"/>
      <path d="M-10 -9H834V9H-10ZM-10 97H834V108H-10ZM-10 179H834V191H-10Z"/>
      <path d="M72 23H752V85H72ZM77 28H747V80H77Z" fill="none"/>
      <text x="412" y="69" fill="${ivory2}" stroke="none" text-anchor="middle" font-family="Georgia,serif" font-size="41" letter-spacing="9">FORTE</text>
      <path d="M184 54H310M514 54H640" stroke-width="4"/>
      ${repeat2(35, (i) => `<rect x="${27 + i * 22}" y="112" width="21" height="62" fill="${ivory2}" stroke="${ebony}" stroke-width="1"/>`)}
      ${repeat2(34, (i) => [2, 6].includes(i % 7) ? "" : `<rect x="${41 + i * 22}" y="111" width="14" height="39" stroke="${ebony}"/>`)}
      ${[18, 770].map((x) => `<path d="M${x} 32h35v48h-35zM${x + 8} 45h19v22h-19z" fill-rule="evenodd" fill="#bfa073"/>`).join("")}
    </g>
    <path d="M0 0H1000V640H0Z" fill="none" stroke="${ebony}" stroke-width="34"/>
    <rect x="21" y="8" width="958" height="624" rx="27" fill="none" stroke="${ivory2}" stroke-width="2"/>
    <path d="M8 8V639M992 8V639" stroke="${ivory2}" stroke-width="8" stroke-dasharray="13 27"/>`);
}
function council() {
  const ice = "#ebf5fc", navy = "#182346", teal = "#008179";
  return plane(1, `<path d="M0 0H1000V108H0ZM0 420H1000V530H0Z" fill="${navy}"/>
    <path d="M0 102H1000M0 425H1000" stroke="#9da4b4" stroke-width="13"/>
    <path d="M0 397H1000M93 107V417M343 107V417M657 107V417M907 107V417" stroke="${ice}" stroke-width="9"/>
    <g transform="translate(500 136)" fill="${navy}" stroke="#d8b672" stroke-width="4">
      <circle r="121"/><circle r="111" stroke-width="1"/>
      <path d="M-73 0L0 -56L73 0ZM-67 11H67M-67 76H67M-82 90H82" stroke-width="8"/>
      ${repeat2(5, (i) => `<path d="M${i * 27 - 54} 20V65" stroke-width="12"/>`)}
      <path d="M0 -98L6 -85L20 -84L9 -75L12 -61L0 -69L-12 -61L-9 -75L-20 -84L-6 -85Z"/>
    </g>`) + plane(5, `<path fill="#543420" d="M0 470H1000V640H0Z"/>
    <path stroke="#8e6448" stroke-width="12" d="M0 480H1000"/>
    <path fill="#824e34" d="M311 493H689V640H311Z"/>
    <path stroke="#bd8661" stroke-width="8" d="M307 495H693"/>
    ${[303, 645, 723].map((x) => `<g transform="translate(${x} ${x === 645 ? 488 : 470})" fill="#151920" stroke="#151920">
      <path d="M0 0q0 -44 -29 -77" fill="none" stroke-width="5"/>
      <path d="M-41 -90l19 24" stroke-width="15" stroke-linecap="round"/>
      <ellipse cy="2" rx="17" ry="6"/>
    </g>`).join("")}
    <path d="M0 536H1000V640H0Z" fill="${ice}"/>
    <path d="M0 536H225L177 640H0Z" fill="${teal}"/>
    <path d="M0 613H1000V640H0Z" fill="${navy}"/>
    <path d="M239 536L203 613" stroke="#e7ae30" stroke-width="13"/>
    <g font-family="Sans, sans-serif" font-weight="900">
      <text x="29" y="592" font-size="50" fill="${ice}">CH. 7</text>
      <text x="254" y="595" font-size="58" fill="${navy}" letter-spacing="1">CITY COUNCIL</text>
    </g>`);
}
var comedySets = { diamond, removal, council };

// original:sherlock-hums/cinema-stage.js
var newsLens = [[28, 48, 87, 0], [72, 48, 87, 0]];
var FilmStage = class {
  constructor(grid, screens, command, stage) {
    this.props = new PropShelf(grid, screens, command, stage);
    this.grid = grid;
    this.screens = screens;
    grid.classList.add("movie");
    this.frame = document.createElement("div");
    this.frame.className = "surround";
    grid.append(this.frame);
    this.card = document.createElement("div");
    this.card.className = "slate";
    grid.append(this.card);
  }
  update(s) {
    const t = s.show || { title: "Cold Read", index: -1, set: "train", roles: s.players.map((q) => ({ id: q.id, name: q.name })) };
    if (this.grid.dataset.set !== t.set) {
      this.grid.dataset.set = t.set;
      if (t.set === "news") {
        this.grid.style.removeProperty("--photo");
        this.frame.innerHTML = '<div class="broadcastBug"><b></b><time></time></div><div class="broadcastLine"><strong></strong><span></span></div>';
      } else {
        this.grid.style.setProperty("--photo", photo2(t.set));
        this.frame.innerHTML = comedySets[t.set]?.() || scenery(t.set);
      }
    }
    if (t.set === "news") {
      const bug = this.frame.querySelector(".broadcastBug");
      const strap = this.frame.querySelector(".broadcastLine");
      const lead = t.roles.find((q) => q.id === t.actor);
      bug.querySelector("b").textContent = t.finished ? "OFF AIR" : t.index < 0 || !t.edition ? "REHEARSAL" : "ON AIR";
      bug.querySelector("time").textContent = (/* @__PURE__ */ new Date()).toISOString().slice(11, 16) + " UTC";
      const weather = lead === t.roles[1] && t.index === 2, desk = lead === t.roles[0] || lead === t.roles[1];
      strap.querySelector("strong").textContent = weather ? "WEATHER" : lead && !desk ? "REPORT" : "NEWS";
      strap.querySelector("span").textContent = t.finished ? "End of bulletin" : weather ? t.edition?.weather?.line || "The local forecast" : (desk && t.index === 1 ? t.edition?.custom || t.edition?.headline?.title : null) || t.title;
    }
    const setup = sets[t.set];
    const lens = t.set === "news" ? newsLens : setup.lens;
    const leads = t.leads || 2;
    this.grid.dataset.leads = leads;
    this.card.textContent = t.finished ? "End" : t.title + "   /   " + (t.index < 0 ? "Cast" : t.index + 1 + " of " + t.count);
    const active = t.roles.findIndex((q) => q.id === t.actor);
    const pin = t.roles.findIndex((q) => q.id === t.window);
    const inset = t.set !== "news" ? -1 : pin >= 0 ? pin : active >= leads ? active : -1;
    for (const [i, role] of t.roles.entries()) {
      const a = this.screens.get(role.id);
      const slot = inset < 0 && active >= leads ? i === active ? 0 : i === 0 ? active : i : i;
      const principal = slot < leads;
      const back = comedySets[t.set] ? [11, 25] : [14, 31];
      const window2 = i === inset;
      a.el.classList.toggle("inset", window2);
      const [x, w, y, roll] = window2 ? [81, 29, 69, 0] : inset >= 0 && principal ? inset < leads ? [33, 48, 87, 0] : [19 + i * 32, 38, 87, 0] : principal ? lens[slot] : [8 + 84 * (slot - leads + 0.5) / (t.roles.length - leads), ...back, 0];
      a.el.style.setProperty("--place", x + "%");
      a.seat = { x: x / 100, w: w / 100, y: y / 100 };
      a.el.style.width = w + "%";
      a.el.style.bottom = 100 - y + "%";
      a.el.style.zIndex = window2 ? "8" : principal ? String(3 + Number(i === active)) : "7";
      a.el.dataset.slot = slot;
      const style = t.set === "mirror" && principal ? ["sun", "plumage", "navy", "thorns", "bob", "plume"][(Math.max(0, t.index) + slot) % 6] : setup.costumes[slot];
      const hair2 = t.hair?.[role.id];
      if (t.set === "news" && !hair2) undress(a);
      else dress(a, t.set === "news" ? "news" : style || "witness", () => {
        for (const k in this.props.items) if (s.props?.[k]?.wearer === role.id) this.props.position(k);
      }, hair2);
      a.el.style.setProperty("--roll", roll + "deg");
      a.el.querySelector(".caption").textContent = role.name;
      a.el.classList.toggle("onCue", i === active);
    }
    if (!s.props || !filmProps[t.set].length) this.props.display(s, {});
    else {
      const [a, b] = filmProps[t.set];
      const [left, right] = setup.marks || [[0.095, 0.9], [0.905, 0.9]];
      this.props.display(s, { [a]: left, [b]: right });
    }
  }
  close() {
    this.props.clear();
    this.frame.remove();
    this.grid.style.removeProperty("--photo");
    this.card.remove();
    this.grid.classList.remove("movie");
    delete this.grid.dataset.set;
    delete this.grid.dataset.leads;
    for (const a of this.screens.values()) {
      const { el } = a;
      undress(a);
      for (const k of ["width", "bottom", "z-index"]) el.style.removeProperty(k);
      el.style.removeProperty("--place");
      delete el.dataset.slot;
      delete el.dataset.costume;
      el.querySelector(".wardrobe")?.remove();
      el.classList.remove("onCue", "inset");
    }
  }
};
function foley(choir, kind) {
  if (!kind) return;
  const group = choir._group("film", 2.6, 0.23);
  if (!group) return;
  const c = choir.ctx;
  function strike(hz2, delay, duration, volume, end = hz2, hold = 0) {
    const osc = c.createOscillator(), gain = c.createGain(), start = group.t + delay;
    osc.frequency.setValueAtTime(hz2, start);
    osc.frequency.exponentialRampToValueAtTime(end, start + duration);
    gain.gain.setValueAtTime(1e-4, start);
    gain.gain.linearRampToValueAtTime(volume, start + 8e-3);
    if (hold) gain.gain.setValueAtTime(volume, start + hold);
    gain.gain.exponentialRampToValueAtTime(1e-4, start + duration);
    osc.connect(gain).connect(group.input);
    group.play(osc, delay, duration);
  }
  if (kind === "crack") {
    strike(3800, 0, 0.041, 0.18, 1570);
    strike(1630, 2e-3, 0.087, 0.17, 591);
    strike(495, 4e-3, 0.19, 0.23, 301);
    for (const f of [196, 294, 392, 494, 659]) {
      strike(f, 0.24, 0.49, 0.048, f, 0.4);
      strike(2 * f, 0.24, 0.47, 0.025, 2 * f, 0.39);
      strike(3 * f, 0.24, 0.44, 0.012, 3 * f, 0.36);
    }
  }
  if (kind === "piano") {
    for (const [i, f] of [988, 784, 659, 523, 392, 330, 262, 196, 147, 110, 116.5, 123.5].entries()) {
      const delay = Math.min(i * 0.053, 0.48), low = i >= 9;
      strike(f, delay, low ? 1.36 : 0.43, low ? 0.105 : 0.091);
      strike(f * 2.006, delay, low ? 0.59 : 0.21, 0.042);
      strike(f * 4.047, delay, 0.11, 0.032);
    }
  }
  if (kind === "gavel") {
    strike(2680, 0, 0.038, 0.19, 1790);
    strike(867, 1e-3, 0.12, 0.19, 739);
    strike(288, 3e-3, 0.25, 0.26, 207);
    strike(114, 5e-3, 0.32, 0.16, 95);
  }
  if (kind === "thunder") for (let i = 0; i < 16; i++) strike(74 + i * 7, i * 0.053, 1.63, 0.055, 27 + i);
  if (kind === "tick") for (let i = 0; i < 5; i++) strike(i % 2 ? 1660 : 1250, i * 0.46, 0.06, 0.14, 430);
  if (kind === "fog") for (const f of [83, 123, 166, 207]) strike(f, 0.18, 2.35, 0.069, f * 0.98);
  if (kind === "dial") for (let i = 0; i < 5; i++) strike(1120 - i * 44, i * 0.155, 0.081, 0.064, 570);
  if (kind === "bell") for (const ratio of [1, 2.01, 2.74, 4.13]) strike(339 * ratio, 0, 2.5, 0.13 / ratio);
  if (kind === "knock") for (const time of [0, 0.24, 0.65]) {
    strike(155, time, 0.16, 0.21, 60);
    strike(752, time, 0.07, 0.08, 119);
  }
  if (kind === "rails") {
    for (let i = 0; i < 10; i++) strike(i % 2 ? 127 : 87, 0.18 * i + (i % 2 ? 0.05 : 0), 0.16, 0.15, 48);
    for (const f of [293, 349, 392]) strike(f, 0.55, 1.8, 0.048, f * 0.91);
  }
}

// original:sherlock-hums/choir.js
var book = {
  recognition: { slide: 0.22, score: [
    [0, 0, 0, 38, 50, 57, 62, 45, 69],
    [0.43, 0.57, 0.3, 38, 50, 57, 62, 45, 69],
    [0.96, 0.37, 0.7, 38, 50, 57, 62, 45, 69],
    [1.28, 0.92, 2.3, 38, 54, 62, 66, 45, 69],
    [1.93, 0.47, 1, 38, 54, 62, 66, 45, 69],
    [2.21, 0.83, 2.1, 43, 55, 64, 67, 50, 71],
    [2.84, 0.35, 0.6, 43, 55, 64, 67, 50, 71],
    [3.26, 1, 2.9, 38, 57, 66, 69, 50, 73],
    [3.86, 0.77, 1.45, 38, 57, 66, 69, 50, 73],
    [4.46, 0.36, 0.1, 38, 57, 64, 69, 50, 73],
    [4.84, 0, 0, 38, 57, 64, 69, 50, 73]
  ] },
  suspicion: { slide: 0.52, score: [
    [0, 0, 0, 35, 54, 55, 62, 47, 66],
    [0.63, 0.6, 0.1, 35, 54, 55, 62, 47, 66],
    [1.19, 0.9, 1.38, 36, 54, 55, 62, 47, 66],
    [1.86, 0.15, 0.1, 36, 54, 55, 62, 47, 66],
    [2.62, 0.78, 3.82, 36, 53, 56, 63, 48, 68],
    [3.16, 0.31, 0.4, 36, 53, 56, 63, 48, 68],
    [3.93, 0.99, 1.95, 35, 54, 55, 62, 47, 67],
    [4.46, 0.4, 0.43, 35, 54, 54.1, 61, 47, 66],
    [4.72, 0, 0, 35, 54, 54.1, 61, 47, 66]
  ] },
  revolt: { slide: 0.097, score: [
    [0, 0, 0, 41, 53, 60, 65, 48, 72],
    [0.23, 1, 2.88, 41, 53, 60, 65, 48, 72],
    [0.59, 0.1, 0, 41, 53, 60, 65, 48, 72],
    [0.82, 0.8, 2.2, 41, 56, 60, 68, 48, 72],
    [1.16, 0.11, 0, 41, 56, 60, 68, 48, 72],
    [1.43, 1, 3.1, 40, 55, 62, 67, 47, 74],
    [1.87, 0.05, 0.1, 40, 55, 62, 67, 47, 74],
    [2.06, 0.78, 1.6, 39, 54, 63, 66, 46, 75],
    [2.28, 0.18, 0, 39, 54, 63, 66, 46, 75],
    [2.55, 1, 3.6, 38, 53, 65, 68, 45, 74],
    [3.12, 0.47, 0.3, 38, 53, 65, 68, 45, 74],
    [3.57, 1, 2.6, 37, 56, 68, 71, 44, 76],
    [4.11, 0.85, 2.96, 37, 56, 68, 71, 44, 76],
    [4.31, 0, 0, 37, 56, 68, 71, 44, 76]
  ] },
  grief: { slide: 0.58, score: [
    [0, 0, 0.1, 41, 56, 65, 68, 48, 72],
    [0.7, 0.45, 0.65, 41, 56, 65, 68, 48, 72],
    [1.42, 0.98, 2.64, 41, 56, 65, 68, 48, 72],
    [1.98, 0.55, 1.36, 41, 55, 64, 67, 48, 72],
    [2.3, 0.08, 0, 41, 55, 64, 67, 48, 72],
    [2.56, 0.58, 1.3, 41, 55, 64, 67, 48, 72],
    [2.78, 0.21, 0.45, 41, 55, 64, 67, 48, 72],
    [3.34, 0.91, 2.04, 37, 53, 63, 68, 44, 72],
    [4.16, 0.6, 1.2, 37, 53, 61, 68, 44, 70],
    [4.86, 0.25, 0.3, 36, 51, 60, 67, 43, 68],
    [5.38, 0, 0, 36, 51, 60, 67, 43, 68]
  ] },
  wonder: { slide: 0.38, score: [
    [0, 0, 0, 34, 53, 58, 62, 46, 65],
    [0.46, 0.52, 0.4, 34, 53, 58, 62, 46, 65],
    [1.03, 0.67, 1.3, 34, 53, 62, 65, 46, 69],
    [1.57, 0.93, 2.05, 34, 55, 65, 69, 46, 72],
    [2.22, 0.56, 1.42, 34, 55, 65, 69, 46, 72],
    [2.95, 0.87, 3.54, 39, 58, 67, 70, 46, 74],
    [3.54, 0.61, 2.18, 39, 58, 67, 70, 46, 74],
    [4.15, 0.94, 2.82, 34, 60, 69, 72, 50, 77],
    [4.78, 0.57, 0.86, 34, 60, 69, 72, 50, 77],
    [5.22, 0, 0, 34, 60, 69, 72, 50, 77]
  ] }
};
var vowels = [[253, 1030, 2280], [316, 806, 2180], [476, 931, 2460], [746, 1238, 2570], [319, 2130, 2910]];
var profiles = [
  // Vocal tract scale, stereo position, vibrato, tuning in cents, gain.
  [0.88, -0.08, 4.31, -5, 1.13],
  [1.01, -0.52, 5.04, 4, 0.93],
  [1.13, 0.48, 5.41, -2, 0.85],
  [1.08, -0.79, 4.89, 7, 0.78],
  [0.95, 0.72, 4.67, -7, 0.88],
  [1.18, 0.18, 5.72, 3, 0.68]
];
var clip = (x) => Math.max(0, Math.min(1, x));
var ease = (x) => {
  const t = clip(x);
  return t * t * (3 - 2 * t);
};
var hz = (note) => 440 * 2 ** ((note - 69) / 12);
var between = (a, b, t) => a + (b - a) * t;
function sources(c) {
  const harmonics = new Float32Array(58), cosines = new Float32Array(58);
  for (let j = 1; j < harmonics.length; j++) {
    harmonics[j] = (0.87 + 0.13 * Math.cos(j * 2.4)) * j ** -0.93;
    cosines[j] = 0.18 * Math.sin(j * 2.2) * harmonics[j];
  }
  const wave = c.createPeriodicWave(cosines, harmonics);
  const rate = c.sampleRate, noise = c.createBuffer(1, rate, rate);
  let n = 77;
  const random2 = () => (n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 2147483648 - 1;
  const sample = noise.getChannelData(0);
  for (let i = 0; i < sample.length; i++) sample[i] = random2();
  const room = c.createBuffer(2, Math.floor(rate * 1.46), rate);
  for (let side = 0; side < 2; side++) {
    const imp = room.getChannelData(side);
    let v = 0, energy2 = 0;
    for (let i = Math.floor(rate * 0.027); i < imp.length; i++) {
      v = 0.78 * v + 0.22 * random2();
      imp[i] = v * Math.exp(-4.7 * i / rate);
      energy2 += imp[i] ** 2;
    }
    const scale = 0.68 / Math.sqrt(energy2);
    for (let j = 0; j < imp.length; j++) imp[j] *= scale;
    for (let k = 0; k < 4; k++) imp[Math.round((0.039 + side * 5e-3 + k * 0.014) * rate)] = 0.28 / (k + 1);
  }
  return { wave, noise, room };
}
var Choir = class {
  constructor(context = null) {
    this.ctx = context;
    this.enabled = true;
    this.groups = /* @__PURE__ */ new Map();
    this.owns = !context;
    this.closed = false;
  }
  // Call from a click or key press. A blocked audio device needn't block play.
  async unlock() {
    if (this.closed) return false;
    try {
      this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (this.owns && this.ctx.state !== "running") await this.ctx.resume();
      return true;
    } catch {
      this.enabled = false;
      return false;
    }
  }
  mute(yes) {
    this.enabled = !yes;
    if (yes) this.hush();
  }
  // Lower the score and hum under dialogue. Live callers keep their own mix.
  duck(speaking) {
    this.speaking = speaking;
    if (!this.mix) return;
    const gain = this.mix.gain, now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(speaking ? 0.18 : 1, now, speaking ? 0.012 : 0.19);
  }
  _fade(key) {
    const g = this.groups.get(key);
    if (!g) return;
    const now = this.ctx.currentTime;
    this.groups.delete(key);
    g.master.gain.setTargetAtTime(0, now, 5e-3);
    for (const source of g.sources) source.stop(now + 0.035);
    g.timer.stop(now + 0.045);
  }
  hush() {
    for (const key of this.groups.keys()) this._fade(key);
  }
  close() {
    this.hush();
    this.enabled = false;
    this.closed = true;
    if (this.owns && this.ctx?.state !== "closed") this.ctx?.close().catch(() => {
    });
  }
  _group(key, seconds, wet = 0.29) {
    const c = this.ctx;
    if (!c || !this.enabled || this.closed || c.state === "closed") return;
    if (!this.bank) {
      this.bank = sources(c);
      const limiter = this.limiter = c.createWaveShaper();
      limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.84 * Math.tanh((i - 2048) / 1575));
      this.mix = c.createGain();
      this.mix.gain.value = this.speaking ? 0.18 : 1;
      limiter.connect(this.mix).connect(c.destination);
    }
    this._fade(key);
    const input = c.createGain(), master = c.createGain(), room = c.createConvolver(), echo = c.createGain();
    room.normalize = false;
    room.buffer = this.bank.room;
    echo.gain.value = wet;
    input.connect(master);
    input.connect(room).connect(echo).connect(master);
    master.connect(this.limiter);
    const t = c.currentTime + 0.022, sourcesList = [];
    const timer = c.createConstantSource();
    timer.onended = () => {
      if (this.groups.get(key)?.timer === timer) this.groups.delete(key);
      input.disconnect();
      master.disconnect();
      room.disconnect();
    };
    timer.start(t);
    timer.stop(t + seconds + 1.46);
    const play = (src, delay = 0, d = seconds) => {
      sourcesList.push(src);
      src.start(t + delay);
      src.stop(t + delay + d);
    };
    const group = { input, t, seconds, play, master, timer, sources: sourcesList };
    this.groups.set(key, group);
    return group;
  }
  _voice(g, piece2, index, amount, skip, solo = false) {
    const c = this.ctx;
    const [size, position, rate, cents, weight] = profiles[index];
    const { score, slide } = piece2;
    const length = score.at(-1)[0], lag = solo ? 0 : 0.038 * index;
    const count = Math.ceil(g.seconds * 145) + 1;
    const curves = Array.from({ length: 8 }, () => new Float32Array(count));
    const [pitch, twin, level, breath, open, ...formants] = curves;
    let j = 1;
    for (let k = 0; k < count; k++) {
      const elapsed = g.seconds * k / (count - 1);
      const time = length * clip((elapsed + skip - lag) / (length - lag));
      while (j < score.length - 1 && time > score[j][0]) j++;
      const a = score[j - 1], b = score[j], progress = ease((time - a[0]) / (b[0] - a[0]));
      const fraction = ease(1 - (b[0] - time) / Math.min(b[0] - a[0], slide * (1 + 0.07 * index)));
      const amp = between(a[1], b[1], progress), v = between(a[2], b[2], progress);
      const vibrato = (solo ? 0.049 : 0.142) * ease(time / 0.64) * Math.sin(6.28318 * rate * time + 0.28 * Math.sin(time * 4.81) + index);
      const drift = 0.045 * Math.sin(time * 3.9 + index * 2);
      const note = between(a[3 + (solo ? 0 : index)], b[3 + (solo ? 0 : index)], fraction) + cents * 0.01 + vibrato + drift - 0.65 * Math.exp(-time * 10) - 0.24 * ease(1 - (length - time) / 0.24);
      pitch[k] = hz(note);
      twin[k] = hz(note + 0.085 + 0.034 * Math.sin(2.2 * time + index)) * (index === 0 ? 0.5 : 1);
      level[k] = amount * weight * amp * ease(elapsed / 0.032) * (0.96 + 0.04 * Math.sin(19 * time + index));
      breath[k] = 0.016 + 0.038 * ease(1 - time / 0.38) + 0.04 * ease(1 - (length - time) / 0.45);
      open[k] = 0.55 + 0.65 * ease(v / 2);
      const pos = Math.floor(v);
      for (let q = 0; q < 3; q++) {
        formants[q][k] = size * between(vowels[pos][q], vowels[pos + 1][q], v - pos);
      }
    }
    const curve = (param, values) => param.setValueCurveAtTime(values, g.t, g.seconds);
    const bus = c.createGain(), pan = c.createStereoPanner(), mouth = c.createGain();
    curve(bus.gain, level);
    curve(mouth.gain, open);
    pan.pan.value = solo ? 0 : position;
    mouth.connect(bus);
    bus.connect(pan).connect(g.input);
    const osc = c.createOscillator();
    osc.setPeriodicWave(this.bank.wave);
    curve(osc.frequency, pitch);
    const send = (from, to, vol) => {
      const tap = c.createGain();
      tap.gain.value = vol;
      from.connect(tap).connect(to);
    };
    const air = c.createBufferSource(), flow = c.createGain(), larynx = c.createGain();
    air.buffer = this.bank.noise;
    air.loop = true;
    air.playbackRate.value = 1 + index * 0.013;
    curve(flow.gain, breath);
    air.connect(flow).connect(larynx);
    osc.connect(larynx);
    for (let q = 0; q < 3; q++) {
      const resonator = c.createBiquadFilter();
      resonator.type = "bandpass";
      resonator.Q.value = [5.7, 8.1, 10.4][q];
      curve(resonator.frequency, formants[q]);
      larynx.connect(resonator);
      send(resonator, mouth, [1.07, 0.72, 0.46][q]);
    }
    const shadow = c.createOscillator();
    curve(shadow.frequency, twin);
    send(shadow, bus, index === 0 ? 0.123 : 0.064);
    send(osc, bus, 0.19);
    g.play(air);
    g.play(osc);
    g.play(shadow);
  }
  chant(kind = "recognition", count = 3, offsetSeconds = 0) {
    if (kind === "silent") {
      this._fade("chorus");
      return 0;
    }
    const piece2 = Object.hasOwn(book, kind) ? book[kind] : book.recognition;
    const n = Math.min(6, Math.max(3, Math.round(count) || 3));
    const skip = Math.max(0, Number(offsetSeconds) || 0);
    const left = piece2.score.at(-1)[0] - skip;
    if (left < 0.07) return 0;
    const g = this._group("chorus", left, 0.36);
    if (!g) return 0;
    for (let i = 0; i < n; i++) this._voice(g, piece2, i, 0.545 / Math.sqrt(n), skip);
    return left;
  }
  sing(note, part = 0, level = 1) {
    if (!Number.isFinite(note)) return;
    const m = Math.min(84, Math.max(36, note));
    const g = this._group("guide" + part, 0.67, 0.21);
    if (g) this._voice(g, { slide: 0.12, score: [[0, 0, 0, m], [0.078, 0.82, 1, m], [0.32, 1, 2, m], [0.51, 0.75, 0.95, m], [0.67, 0, 0, m]] }, (part + 1) % 6, 0.46 * level, 0, true);
  }
  sting(type) {
    const score = { alibi: [38, 50, 45, 38], accuse: [57, 58, 50], verdict: [38, 50, 57, 66, 73] };
    const notes = score[type] || (type === "join" ? [55, 62, 69] : [79, 74]);
    const g = this._group("bell", 1.85, 0.27);
    if (!g) return;
    const c = this.ctx;
    notes.forEach((m, i) => {
      const delay = i * (type === "alibi" ? 0.31 : type === "accuse" ? 0.19 : type === "verdict" ? 0.108 : 0.071);
      for (const [k, ratio] of [1, 2.011, 2.71, 4.14].entries()) {
        const at = g.t + delay, o = c.createOscillator(), gain = c.createGain(), pan = c.createStereoPanner();
        const hz0 = hz(m) * ratio, d = (type === "message" ? 0.28 : 0.8) / (1 + k * 0.41);
        o.frequency.setValueAtTime(hz0 * 1.029, at);
        o.frequency.exponentialRampToValueAtTime(hz0, at + 0.032);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime((type === "message" ? 0.052 : 0.089) * [1, 0.49, 0.26, 0.12][k], at + 7e-3);
        gain.gain.exponentialRampToValueAtTime(1e-5, at + d);
        pan.pan.value = (i % 2 ? 1 : -1) * 0.33;
        o.connect(gain).connect(pan).connect(g.input);
        g.play(o, delay, d + 0.02);
      }
    });
  }
};

// original:sherlock-hums/portraits/panorama.js
var wrap = (a) => (a % 360 + 360) % 360;
var turnStep = 360 / 24;
var deg = Math.PI / 180;
var halfPortraitHeight = 116 / 210;
var lights = [
  [255, 34, 92],
  [29, 85, 255],
  [255, 193, 3],
  [12, 175, 65],
  [142, 51, 255],
  [255, 96, 16],
  [0, 169, 253],
  [226, 40, 195]
];
var powers = lights.map((c) => c.map((v) => (v / 255) ** 2));
var energy = Array.from({ length: 256 }, (_, mask) => [0, 1, 2].map((k) => powers.reduce((sum, p, i) => sum + (mask & 1 << i ? p[k] : 0), 0)));
var white = { rgb: [255, 255, 255], fill: "white" };
var mixes = /* @__PURE__ */ new Map();
var expose = (x) => -Math.expm1(-2 * x);
function mix(mask, all = 255) {
  if (!mask) return white;
  if (!(all & all - 1)) all = 255;
  if (mask === all) return white;
  const key = all << 8 | mask;
  if (mixes.has(key)) return mixes.get(key);
  const rgb = energy[mask].map((v, k) => {
    const total2 = energy[all][k];
    const ratio = total2 ? expose(v) / expose(total2) : 0;
    return Math.round(255 * (0.16 + 0.84 * Math.sqrt(ratio)));
  });
  const color = { rgb, fill: "rgb(" + rgb.join(",") + ")" };
  mixes.set(key, color);
  return color;
}
var pigments = [346, 240, 120, 189, 282, 56, 219, 318];
var wheel = [
  [255, 63, 69],
  [255, 101, 47],
  [255, 151, 25],
  [255, 192, 13],
  [255, 220, 6],
  [156, 216, 32],
  [42, 197, 92],
  [33, 195, 183],
  [48, 121, 255],
  [111, 86, 242],
  [175, 76, 223],
  [244, 73, 158]
];
var lerp = (a, b, t) => a + (b - a) * t;
var inks = Array.from({ length: 256 }, (_, mask) => {
  let x = 0, y = 0, n = 0;
  const product = [255, 255, 255];
  pigments.forEach((h, i) => {
    if (!(mask & 1 << i)) return;
    x += Math.cos(h * deg);
    y += Math.sin(h * deg);
    n++;
    const base = mix(1 << i).rgb;
    for (let k = 0; k < 3; k++) product[k] *= lerp(1, base[k] / 255, 0.56);
  });
  const hue = wrap(Math.atan2(y, x) / deg) / 30;
  const index = Math.floor(hue);
  const strength = Math.min(1, Math.hypot(x, y) / Math.max(1, Math.sqrt(n * 0.66)));
  const paint = wheel[index].map((c, k) => {
    const pigment = lerp(c, wheel[(index + 1) % 12][k], hue - index);
    return lerp(lerp(130, pigment, strength), 255, 0.38 ** n);
  });
  return { paint, product, n };
});

// original:sherlock-hums/portraits/wireframe.js
var wireframe_exports = {};
__export(wireframe_exports, {
  FCOUNT: () => FCOUNT,
  VCOUNT: () => VCOUNT,
  packed: () => packed
});
var VCOUNT = 2421;
var FCOUNT = 2318;
var packed = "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";

// original:sherlock-hums/portraits/people.js
var meshes = /* @__PURE__ */ new Map();
function geometry(wire) {
  if (meshes.has(wire)) return meshes.get(wire);
  const { VCOUNT: VCOUNT3, FCOUNT: FCOUNT3, packed: packed3 } = wire ? wireframe_exports : bright;
  const stride = wire ? 4 : 3;
  const bytes = atob(packed3);
  let cursor = 0;
  function next() {
    let n = 0, b = 0, shift = 0;
    do {
      b = bytes.charCodeAt(cursor++);
      n |= (b & 127) << shift;
      shift += 7;
    } while (b & 128);
    return n & 1 ? -(n + 1) / 2 : n / 2;
  }
  const v = new Float32Array(VCOUNT3 * 12), prev = new Int32Array(12);
  for (let i = 0; i < v.length; i++) {
    const k = i % 12;
    prev[k] += next();
    v[i] = prev[k] / (k < 3 ? 1e4 : 2200);
  }
  const count = FCOUNT3 * stride, faces = new Uint16Array(count * 2);
  let index = 0;
  for (let i = 0; i < count; i++) {
    faces[i] = index += next();
    faces[count + i + stride - 1 - 2 * (i % stride)] = index + VCOUNT3;
  }
  const base = { v, faces, VCOUNT: VCOUNT3 };
  meshes.set(wire, base);
  return base;
}
var presets = [
  [0.16, -0.43, -0.37, 11, 1, 0.54, -0.12],
  [0.73, 0.5, 0.08, -13, 2, 0.04, 0.13],
  [0.06, -0.3, 0.57, -8, -2, 0.19, 0.08],
  [0.84, -0.45, -0.18, 10, -3, 0.24, -0.12],
  [0.24, 0.38, -0.56, 15, 0, 0.33, -0.11],
  [0.42, 0.02, 0.27, -9, -1, 0.36, 0.04],
  [0.43, -0.48, 0.52, 6, 3, 0.19, -0.06],
  [0.23, 0.48, -0.14, -4, -2, 0.06, 0.06]
];
var clamp2 = (x, a, b) => Math.min(b, Math.max(a, x));
var smooth = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
var sq = (t) => t * t;
var radians = (d) => d * Math.PI / 180;
function bust(index = 0, control = {}, skin = "bright") {
  const [age, build, shape, yaw, pitch, smile, gaze] = presets[(index >>> 0) % 8];
  const p = { age, build, shape, yaw, pitch, smile, gaze, blink: 0, brow: 0, jaw: 0, ...control };
  const { v, faces, VCOUNT: VCOUNT3 } = geometry(skin === "wireframe"), points = new Float32Array(VCOUNT3 * 2 * 3);
  const eyes = [], s = Math.sin(radians(p.yaw)), c = Math.cos(radians(p.yaw));
  const a = Math.sin(radians(p.pitch)), b = Math.cos(radians(p.pitch));
  const eyeX = 0.29076 + 463e-5 * p.build - 947e-5 * p.shape;
  const headWidth = 1 + 0.036 * p.build;
  function pose(x, y, z, weight, out, id) {
    const px = c * x + s * (z + 0.62);
    const pz = c * (z + 0.62) - s * x;
    const py = b * (y + 0.34) - a * pz - 0.34;
    const depth = a * (y + 0.34) + b * pz - 0.62;
    out[id] = x + weight * (px - x);
    out[id + 1] = y + weight * (py - y);
    out[id + 2] = z + weight * (depth - z);
  }
  for (let side = 0; side < 2; side++) {
    const sign = side ? -1 : 1;
    const eye = [];
    pose(eyeX * sign * headWidth, 0, 0, 1, eye, 0);
    eyes.push(eye);
    for (let i = 0; i < VCOUNT3; i++) {
      const j = i * 12;
      let x = v[j] + v[j + 3] * p.age + v[j + 6] * p.build + v[j + 9] * p.shape;
      let y = v[j + 1] + v[j + 4] * p.age + v[j + 7] * p.build + v[j + 10] * p.shape;
      let z = v[j + 2] + v[j + 5] * p.age + v[j + 8] * p.build + v[j + 11] * p.shape;
      const head = smooth((y + 1.54) / 0.82);
      const front = smooth((z + 0.12) / 0.23);
      if (front) {
        const eye2 = Math.exp(-sq((x - eyeX) / 0.155));
        const lip = Math.exp(-sq((x - 0.205) / 0.115) - sq((y + 0.6) / 0.13)) * front;
        y += lip * 0.087 * p.smile;
        x += lip * 0.029 * p.smile;
        y += front * eye2 * p.brow * 0.08 * Math.exp(-sq((y - 0.155) / 0.105));
        y -= front * eye2 * p.blink * 0.095 * Math.exp(-sq((y - 0.04) / 0.057));
        y -= p.jaw * 0.135 * smooth((-y - 0.59) / 0.085) * front;
        z += p.jaw * 0.026 * smooth((-y - 0.59) / 0.085) * front;
      }
      x *= headWidth * head + (1 - head) * (0.77 + p.build * 0.07);
      if (y < -1.18) y += skin === "wireframe" ? smooth((-y - 1.18) / 0.73) * (0.074 + p.build * 0.18) : 0.05 * smooth((-y - 1.18) / 0.75);
      pose(sign * x, y, z, head, points, 3 * (side * VCOUNT3 + i));
    }
  }
  return { points, faces, eyes, pose: p };
}
function vertexLight(points, faces) {
  const normals = new Float32Array(points.length);
  for (let i = 0; i < faces.length; i += 4) {
    const a = 3 * faces[i], b = 3 * faces[i + 1], c = 3 * faces[i + 2], d = 3 * faces[i + 3];
    const x = points[c] - points[a], y = points[c + 1] - points[a + 1], z = points[c + 2] - points[a + 2];
    const u = points[d] - points[b], v = points[d + 1] - points[b + 1], w = points[d + 2] - points[b + 2];
    const nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
    const inv = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    for (let j = i; j < i + 4; j++) {
      const k = 3 * faces[j];
      normals[k] += nx * inv;
      normals[k + 1] += ny * inv;
      normals[k + 2] += nz * inv;
    }
  }
  const values = new Float32Array(points.length / 3);
  for (let i = 0; i < points.length; i += 3) {
    const nx = normals[i], ny = normals[i + 1], nz = normals[i + 2];
    const light = (-nx * 0.43 + ny * 0.55 + nz * 0.72) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    values[i / 3] = clamp2(217 + light * 46, 156, 254);
  }
  return values;
}
function project({ points, faces, eyes, pose }, ink3, wire) {
  const values = wire ? vertexLight(points, faces) : null;
  const D = 3, W = 210 * D, H = 232 * D, scale = 68 * D;
  const originX = W * 0.5, originY = 81 * D;
  const depth = new Float32Array(W * H).fill(-1e3);
  const pixels = new Uint8ClampedArray(W * H);
  const projected = new Float32Array(points.length);
  for (let i = 0; i < points.length; i += 3) {
    projected[i] = originX + points[i] * scale;
    projected[i + 1] = originY - points[i + 1] * scale;
    projected[i + 2] = points[i + 2] * scale;
  }
  for (const [x, y, z] of eyes) {
    const cx = originX + x * scale, cy = originY - y * scale, r = 0.149 * scale;
    for (let Y = Math.floor(cy - r); Y <= cy + r; Y++) for (let X = Math.floor(cx - r); X <= cx + r; X++) {
      const dx = (X - cx) / r, dy = (Y - cy) / r;
      const f = 1 - dx * dx - dy * dy;
      if (f <= 0) continue;
      const k = Y * W + X;
      depth[k] = z * scale + Math.sqrt(f) * r;
      const iris = Math.hypot(dx - pose.gaze - Math.sin(radians(pose.yaw)), dy - 0.06 - Math.sin(radians(pose.pitch)));
      pixels[k] = wire ? iris < 0.148 ? 60 : iris < 0.33 ? 145 : iris < 0.38 ? 90 : 201 + 38 * f : iris < 0.36 ? 52 : 117 + 50 * f;
    }
  }
  function triangle(ai, bi, ci) {
    const a = ai * 3, b = bi * 3, c = ci * 3;
    const x0 = projected[a], x1 = projected[b], x2 = projected[c];
    const y0 = projected[a + 1], y1 = projected[b + 1], y2 = projected[c + 1];
    const u = x1 - x0, v = y1 - y0, s = x2 - x0, t = y2 - y0;
    const area = u * t - v * s;
    if (area >= -1e-3) return;
    const minX = Math.max(1, Math.floor(Math.min(x0, x1, x2)));
    const maxX = Math.min(W - 2, Math.ceil(Math.max(x0, x1, x2)));
    const minY = Math.max(1, Math.floor(Math.min(y0, y1, y2)));
    const maxY = Math.min(H - 2, Math.ceil(Math.max(y0, y1, y2)));
    const z0 = projected[a + 2], z1 = projected[b + 2], z2 = projected[c + 2];
    const nx = t * (z1 - z0) - v * (z2 - z0), ny = s * (z1 - z0) - u * (z2 - z0), nz = -area;
    const light = (-nx * 0.42 + ny * 0.55 + nz * 0.72) / Math.hypot(nx, ny, nz);
    const flat = 255 * clamp2(0.59 + 0.53 * light, 0.35, 1);
    const weight = wire ? clamp2(Math.sqrt(-area) / 16, 0.36, 1) : 0;
    const ha = -area / Math.hypot(x2 - x1, y2 - y1);
    const hb = -area / Math.hypot(s, t);
    const hc = -area / Math.hypot(u, v);
    const stroke = D * (wire ? 0.14 + 0.17 * weight : 0.21);
    const edge = wire ? 82 + (1 - weight) * 32 : flat * 0.52;
    for (let Y = minY; Y <= maxY; Y++) for (let X = minX; X <= maxX; X++) {
      const dy = Y - y0, dx = X - x0;
      const B = (dx * t - dy * s) / area, C = (u * dy - v * dx) / area, A = 1 - B - C;
      if (A < -1e-6 || B < -1e-6 || C < -1e-6) continue;
      const z = A * z0 + B * z1 + C * z2, k = Y * W + X;
      if (z <= depth[k]) continue;
      if (Y > 155 * D && Y > (225 - 39 * Math.pow(Math.abs(X - originX) / (97 * D), 2.9)) * D) continue;
      depth[k] = z;
      const fill = wire ? A * values[ai] + B * values[bi] + C * values[ci] : flat;
      const dist = wire ? Math.min(A * ha, C * hc) : Math.min(A * ha, B * hb, C * hc);
      const alpha = clamp2(stroke + 0.5 - dist, 0, 1);
      pixels[k] = fill + (edge - fill) * alpha;
    }
  }
  const stride = wire ? 4 : 3;
  for (let i = 0; i < faces.length; i += stride) {
    triangle(faces[i], faces[i + 1], faces[i + 2]);
    if (wire) triangle(faces[i + 2], faces[i + 3], faces[i]);
  }
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d"), image = ctx.createImageData(W, H);
  for (let k = W; k < depth.length - W; k++) {
    const z = depth[k];
    if (z === -1e3) continue;
    const i = k * 4;
    if (wire) {
      const cliff2 = z - Math.min(depth[k - 1], depth[k + 1], depth[k - W], depth[k + W]);
      const shade = cliff2 > 7 ? 63 : pixels[k];
      const tint = 0.4 + 0.41 * smooth((shade - 100) / 125);
      for (let c = 0; c < 3; c++) image.data[i + c] = shade * (1 - tint + tint * ink3[c] / 255);
      image.data[i + 3] = 248;
      continue;
    }
    const cliff = z - Math.min(depth[k - D] ?? -1e3, depth[k + D] ?? -1e3, depth[k - W * D] ?? -1e3, depth[k + W * D] ?? -1e3);
    const value = cliff > 18 ? 0.23 : pixels[k] / 255;
    for (let c = 0; c < 3; c++) image.data[i + c] = ink3[c] * value;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}
var cache = /* @__PURE__ */ new Map();
function portrait(index = 0, control, number = (index >>> 0) % 8 + 1, skin = "bright") {
  const wire = skin === "wireframe";
  const ink3 = wire && number === 3 ? [176, 109, 49] : mix(1 << number - 1).rgb;
  const id = (index >>> 0) % 8;
  const key = [wire, id, number].join("/");
  if (!control && cache.has(key)) return cache.get(key);
  const data = project(bust(id, control, skin), ink3, wire);
  const svg2 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 232" aria-hidden="true"><image width="210" height="232" href="${data}"/></svg>`;
  if (!control) cache.set(key, svg2);
  return svg2;
}
var VCOUNT2 = 233;
var FCOUNT2 = 397;
var packed2 = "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";
var bright = { VCOUNT: VCOUNT2, FCOUNT: FCOUNT2, packed: packed2 };

// original:sherlock-hums/wire-art.js
var seats = [1, 2, 4, 3, 5, 1, 7, 8];
function portrait2(index = 0) {
  return portrait(index, void 0, seats[index], "wireframe");
}
export {
  Choir,
  FilmStage,
  foley,
  portrait2 as portrait,
  wigs
};
