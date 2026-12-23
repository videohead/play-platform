// packages/deck-games/dist/src/rules/social/print.mjs
var tau = Math.PI * 2;
function word(c, t, x, y, size2, ink10, align = "center", font = "Deck, sans-serif", weight = 630) {
  c.fillStyle = ink10;
  c.font = weight + " " + size2 + "px " + font;
  c.textBaseline = "middle";
  c.textAlign = align;
  c.fillText(String(t), x, y);
}
function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function disc(c, x, y, r, color, outline = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  if (outline) {
    c.strokeStyle = color;
    c.lineWidth = outline;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function line(c, x, y, x1, y1, w, color) {
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x1, y1);
  c.lineWidth = w;
  c.stroke();
}
var choose = (e, n) => Math.floor(e.rand() * n);
var limit = (n, a, b) => Math.max(a, Math.min(b, n));
var press = (p) => p.action >= 0 || p.tap;
var scores = (e) => e.players.map(() => 0);
var local = (s, e) => "You " + s.pts[e.me] + "  \xB7  Lead " + Math.max(...s.pts);
var label = (i, e) => i === e.me ? "YOU" : String(i + 1);
function cameo(c, e, i, x, y, r, bg, ink10) {
  c.save();
  disc(c, x, y, r, bg);
  c.clip();
  if (!e.video(i, x - r, y - r, r * 2, r * 2))
    word(c, label(i, e), x, y + 1, i === e.me ? r * 0.65 : r, ink10);
  c.restore();
  disc(c, x, y, r, ink10, i === e.me ? 3 : 1);
}
function clock(c, age, max, ink10) {
  box(c, 0, 0, 1e3 * (1 - age / max), 6, ink10);
}

// packages/deck-games/dist/src/rules/social/navigation.mjs
var lime = "#ddff5a";
var sea = "#002931";
var chalk = "#a4e9db";
function dive(s, e) {
  s.x = 500;
  s.y = 335;
  s.age = 0;
  s.bearing = -1;
  s.hold = 0;
  const a = tau * e.rand();
  s.goal = [500 + Math.cos(a) * 352, 330 + Math.sin(a) * 194];
  s.call = e.players.map(() => -1);
}
function direction(s) {
  const [a, b] = s.goal;
  return (Math.round(Math.atan2(b - s.y, a - s.x) * 4 / Math.PI) + 8) % 8;
}
var helm = {
  id: "borrowed-eyes",
  title: "Borrowed Eyes",
  paper: sea,
  ink: chalk,
  accent: lime,
  duration: 65,
  how: "Guide a pilot to a wreck only the crew can see.",
  solo: "Trade places with a diver",
  rules: "Pilots steer toward the arrows with a pointer. Crew tap the chart to send a direction. Hold over the wreck to recover it. The pilot changes after each dive.",
  buttons: ["Signal wreck"],
  init(e) {
    const s = { pilot: 0, count: 0 };
    dive(s, e);
    return s;
  },
  bot(s, e, i) {
    if (i !== s.pilot)
      return { action: Math.round(s.age * 20) % 8 === 0 ? 0 : -1 };
    const a = s.bearing * Math.PI / 4, d = s.bearing < 0 ? 0 : 58;
    return { x: (s.x + d * Math.cos(a)) / 1e3, y: (s.y + d * Math.sin(a)) / 625 };
  },
  step(s, e) {
    s.age += e.dt;
    const pilot = e.players[s.pilot];
    e.players.forEach((p, i) => {
      if (i === s.pilot || !press(p))
        return;
      s.call[i] = p.action === 0 ? direction(s) : (Math.round(Math.atan2(p.y * 625 - s.y, p.x * 1e3 - s.x) * 4 / Math.PI) + 8) % 8;
      s.bearing = s.call[i];
      s.from = i;
      s.sent = s.age;
    });
    if (s.age - s.sent > 1.3)
      s.bearing = -1;
    const dx = pilot.x * 1e3 - s.x, dy = pilot.y * 625 - s.y, k = Math.min(0.23, 9 / Math.max(1, Math.hypot(dx, dy)));
    const near = Math.hypot(s.goal[0] - s.x, s.goal[1] - s.y) < 53;
    if (!near || !pilot.bot) {
      s.x = limit(s.x + dx * k, 55, 945);
      s.y = limit(s.y + dy * k, 115, 565);
    }
    s.hold = near ? s.hold + 1 : 0;
    if (s.hold >= 7 || s.age > 12) {
      if (s.hold >= 7)
        s.count++;
      s.pilot = (s.pilot + 1) % e.players.length;
      dive(s, e);
    }
  },
  view(s, e, i) {
    const { goal, ...publicData } = s;
    if (i !== s.pilot && i >= 0)
      publicData.goal = goal;
    return publicData;
  },
  draw(c, s, e) {
    for (let j = 0; j < 60; j++) {
      c.beginPath();
      for (let x2 = -10; x2 < 1020; x2 += 10) {
        const y2 = 94 + j * 9 + 10 * Math.sin(j * 0.19 + x2 * 0.015) + 5 * Math.cos(x2 * 0.026 - j * 0.27);
        c.lineTo(x2, y2);
      }
      c.strokeStyle = j % 6 ? "#14454a" : "#296366";
      c.lineWidth = 1;
      c.stroke();
    }
    word(c, s.goal ? "CREW   /   SIGNAL THE WRECK" : "PILOT   /   FOLLOW THE SIGNAL", 32, 46, 31, lime, "left");
    word(c, Math.ceil(12 - s.age) + " s", 960, 46, 32, chalk, "right", "monospace");
    if (s.goal) {
      const [x2, y2] = s.goal;
      for (let j = 0; j < 5; j++)
        disc(c, x2, y2, 16 + 9 * j, lime, 2);
      line(c, x2 - 30, y2 - 30, x2 + 30, y2 + 30, 5, lime);
      line(c, x2 + 30, y2 - 30, x2 - 30, y2 + 30, 5, lime);
    }
    const { x, y } = s;
    disc(c, x, y, 45, s.hold ? lime : chalk);
    cameo(c, e, s.pilot, x, y, 35, sea, chalk);
    if (s.bearing !== -1) {
      c.save();
      c.translate(x, y);
      c.rotate(s.bearing * Math.PI / 4);
      line(c, 52, 0, 105, 0, 6, lime);
      for (const sign of [-1, 1])
        line(c, 85, 18 * sign, 105, 0, 6, lime);
      c.restore();
    }
    if (s.hold)
      disc(c, x, y, 49 + s.hold * 3, lime, 4);
  },
  status: (s, e) => "Wrecks " + s.count + "  \xB7  Pilot " + label(s.pilot, e) + (s.hold ? "  \xB7  Hold here" : "")
};
var ivory = "#ffebca";
var brick = "#9d2611";
var black = "#241d13";
var floor = (i, n) => 120 + 380 * i / (n - 1);
var hotel = {
  id: "hotel-portage",
  title: "Hotel Portage",
  paper: ivory,
  ink: black,
  accent: brick,
  duration: 65,
  how: "Pass a passenger between neighboring lifts without a fall.",
  solo: "Run a three-lift hotel",
  bots: 2,
  rules: "Move vertically to steer your lift. Line up with the next lift. Only the carrier can tap to pass. A missed transfer costs one delivery. Reverse direction at the end.",
  buttons: ["Pass"],
  init(e) {
    return { y: e.players.map((_, i) => floor(i, e.players.length)), turn: 0, way: 1, deliveries: 0, age: 0, flash: 0 };
  },
  bot(s, e, i) {
    const target = i === s.turn ? s.y[i + s.way] : s.y[s.turn] + Math.sin(e.t * 1.3 + i) * 53;
    return { y: target / 625, action: i === s.turn && s.age > 0.75 && Math.abs(target - s.y[i]) < 43 ? 0 : -1 };
  },
  step(s, e) {
    const n = e.players.length;
    s.age += e.dt;
    s.flash = Math.max(0, s.flash - 1);
    e.players.forEach((p, i) => s.y[i] += limit(limit(p.y * 625, 115, 500) - s.y[i], -13, 13));
    if (s.age > 0.3 && press(e.players[s.turn])) {
      if (Math.abs(s.y[s.turn] - s.y[s.turn + s.way]) < 52) {
        s.turn += s.way;
        if (s.turn === 0 || s.turn === n - 1) {
          s.way *= -1;
          s.deliveries++;
        }
      } else {
        s.flash = 11;
        s.deliveries = Math.max(0, s.deliveries - 1);
      }
      s.age = 0;
    }
  },
  draw(c, s, e) {
    const dx = 932 / s.y.length, next2 = s.turn + s.way;
    const ok = Math.abs(s.y[s.turn] - s.y[next2]) < 52;
    word(c, s.flash ? "MISSED" : ok ? "PASS NOW" : "ALIGN LIFTS", 33, 42, 38, brick, "left", "Georgia");
    word(c, s.way > 0 ? "EAST   \u2192" : "\u2190   WEST", 967, 42, 25, black, "right", "monospace");
    box(c, 34, 83, 932, 464, s.flash ? brick : black);
    s.y.forEach((y, i) => {
      const x = 34 + dx * (i + 0.5), w = Math.min(dx - 24, 142);
      for (let j = 0; j < 12; j++)
        line(c, x - w / 2, 101 + 38 * j, x + w / 2, 101 + 38 * j, 2, "#75634b");
      line(c, x - 11, 83, x - 11, y, 2, ivory);
      line(c, x + 11, 83, x + 11, y, 2, ivory);
      box(c, x - w / 2, y - 35, w, 70, i === s.turn ? brick : ivory);
      if (i === s.turn)
        camPassenger(c, e, i, x, y);
      else
        word(c, i === next2 ? s.way > 0 ? "\u2190" : "\u2192" : "\xB7", x, y, 45, black);
      word(c, label(i, e), x, 584, 23, i === s.turn ? brick : black);
    });
    function camPassenger(c2, e2, i, x, y) {
      if (!e2.video(i, x - 34, y - 33, 68, 68))
        word(c2, s.way > 0 ? "\u2192" : "\u2190", x, y, 48, ivory);
    }
  },
  status: (s, e) => "Deliveries " + s.deliveries + "  \xB7  " + label(s.turn, e) + " \u2192 " + label(s.turn + s.way, e)
};
var pink = "#fe84cf";
var navy = "#151328";
var paper = "#ece8ff";
var moves = [[-1, 0], [1, 0], [0, -1], [0, 1]];
function places(s) {
  return moves.map(([x, y]) => [x + s.at % 7, y + Math.floor(s.at / 7)]).map(([x, y]) => x < 0 || x >= 7 || y < 0 || y >= 5 ? -1 : x + 7 * y);
}
var parliament = {
  id: "night-council",
  title: "Night Council",
  paper: navy,
  ink: paper,
  accent: pink,
  duration: 60,
  how: "Vote on the next move of a shared city walker.",
  solo: "Chair three opinionated voters",
  bots: 3,
  rules: "Tap a neighboring block or an arrow. Every three seconds the most popular route wins. The chair breaks ties. Collect pink districts and avoid black ones.",
  buttons: ["Left", "Right", "Up", "Down"],
  init(e) {
    return {
      at: 17,
      chair: 0,
      age: 0,
      votes: e.players.map(() => -1),
      score: 0,
      city: Array.from({ length: 35 }, (_, i) => i === 17 ? 0 : choose(e, 4) === 0 ? -2 : choose(e, 3) === 0 ? 3 : 1)
    };
  },
  bot(s, e, i) {
    const options = places(s);
    const pref = options.map((j, k) => j < 0 ? -99 : s.city[j] + Math.sin(i * 4 + k * 5 + s.at) * 2);
    const n = options[pref.indexOf(Math.max(...pref))];
    return { x: (210 + 96 * (n % 7)) / 1e3, y: (135 + 96 * Math.floor(n / 7)) / 625, tap: s.age === 8 + i * 2 };
  },
  step(s, e) {
    const options = places(s);
    e.players.forEach((p, i) => {
      if (!press(p))
        return;
      const x = p.x * 1e3 - 210 - s.at % 7 * 96, y = p.y * 625 - 135 - Math.floor(s.at / 7) * 96;
      const d = p.action >= 0 ? p.action : Math.abs(x) > Math.abs(y) ? x < 0 ? 0 : 1 : y < 0 ? 2 : 3;
      if (options[d] !== -1)
        s.votes[i] = d;
    });
    if (++s.age >= 60) {
      const v = moves.map((_, k) => s.votes.filter((a) => a === k).length + (s.votes[s.chair] === k ? 0.5 : 0));
      if (Math.max(...v) > 0) {
        s.at = options[v.indexOf(Math.max(...v))];
        s.score += s.city[s.at];
        s.city[s.at] = 0;
      }
      s.votes.fill(-1);
      s.chair = (s.chair + 1) % e.players.length;
      s.age = 0;
    }
  },
  draw(c, s, e) {
    box(c, 0, 0, 1e3 * (1 - s.age / 60), 7, pink);
    word(c, "COUNCIL   /   " + label(s.chair, e) + " CHAIRS", 42, 45, 26, paper, "left", "monospace");
    word(c, "+3       +1       \u22122", 936, 45, 25, pink, "right");
    const sites = places(s);
    s.city.forEach((v, i) => {
      const x = 210 + i % 7 * 96, y = 135 + Math.floor(i / 7) * 96, k = sites.indexOf(i);
      box(c, x - 43, y - 43, 86, 86, v === 3 ? pink : v === 1 ? paper : v < 0 ? "#030209" : "#322c52");
      if (i === s.at) {
        cameo(c, e, s.chair, x, y, 34, navy, pink);
        return;
      }
      if (k >= 0) {
        word(c, "\u2190\u2192\u2191\u2193"[k], x, y - 5, 39, v > 0 ? navy : paper);
        const votes = s.votes.flatMap((a, j) => a === k ? [j] : []);
        votes.forEach((j, n) => disc(c, x + (n - (votes.length - 1) / 2) * 10, y + 29, 4, j === e.me ? "#0da564" : v > 0 ? navy : paper));
      } else
        word(c, v || "", x, y, 22, v > 0 ? navy : paper);
    });
  },
  status: (s, e) => "City " + s.score + "  \xB7  " + (s.votes[e.me] < 0 ? "Vote now" : "Your vote " + "\u2190\u2192\u2191\u2193"[s.votes[e.me]])
};
var navigation_default = [helm, hotel, parliament];

// packages/deck-games/dist/src/rules/social/decisions.mjs
function ballot(game, period, freeze) {
  const start = (s, e) => {
    s.age = 0;
    s.choice = e.players.map(() => -1);
    s.outcome = null;
    game.deal(s, e);
  };
  return {
    ...game,
    init(e) {
      const s = { pts: scores(e), round: 0, ...game.setup?.(e) };
      start(s, e);
      return s;
    },
    bot(s, e, i) {
      if (s.age === Math.floor(freeze * 0.59) + i * 2)
        return game.decide(s, e, i);
      return { x: 0.5, y: 0.5 };
    },
    step(s, e) {
      if (s.age === period) {
        s.round++;
        start(s, e);
      }
      if (++s.age > freeze)
        return;
      e.players.forEach((p, i) => {
        if (press(p))
          s.choice[i] = game.vote ? game.vote(s, p, i) : p.action >= 0 ? p.action : Math.min(2, Math.floor(p.x * 3));
      });
      if (s.age === freeze)
        s.outcome = game.resolve(s, e);
    },
    view(s, e, i) {
      const { choice, ...visible } = s;
      return { ...visible, choice: choice.map((v, j) => s.outcome || i === j ? v : -1), remaining: Math.max(0, freeze - s.age) };
    },
    status(s, e) {
      return (s.outcome ? s.outcome.note : game.hint(s, e)) + "  \xB7  " + local(s, e);
    }
  };
}
var apricot = "#fbb477";
var dark = "#2a1225";
var hot = "#ed4c3e";
var colors = [hot, "#b582f4", apricot];
var venues = ["RUBY", "IRIS", "SOL"];
var clubs = ballot({
  id: "velvet-rope",
  title: "Velvet Rope",
  paper: dark,
  ink: "#ffe7ce",
  accent: hot,
  duration: 56,
  bots: 3,
  how: "Find a club with space before the doors close.",
  solo: "Outguess the crowd",
  rules: "Pick one door in secret. If more people arrive than the posted capacity, nobody there scores. Smaller clubs pay more. Change your mind until closing.",
  buttons: ["Ruby", "Iris", "Sol"],
  deal(s, e) {
    const sizes = [1, Math.max(2, Math.ceil(e.players.length * 0.38)), Math.max(2, Math.ceil(e.players.length * 0.62))];
    const k = choose(e, 3);
    s.max = sizes.map((_, i) => sizes[(i + k) % 3]);
  },
  decide(s, e, i) {
    const sample = choose(e, 3);
    return { action: s.last?.[sample] >= s.max[sample] && i % 2 ? (sample + 1) % 3 : sample };
  },
  resolve(s, e) {
    const n = s.max.map((v, k) => s.choice.filter((t) => t === k).length);
    s.last = n;
    s.choice.forEach((v, i) => {
      if (v >= 0 && n[v] <= s.max[v])
        s.pts[i] += Math.ceil(5 / s.max[v]);
    });
    return { note: "Doors closed" };
  },
  hint: (s, e) => s.choice[e.me] < 0 ? "Choose a door" : "Going to " + venues[s.choice[e.me]],
  draw(c, s, e) {
    clock(c, s.age, 140, hot);
    s.max.forEach((cap, k) => {
      const x = 169 + 331 * k, color = colors[k], chosen = k === s.choice[e.me];
      const list = s.choice.flatMap((a, i) => a === k ? [i] : []);
      const shut = s.outcome && list.length > cap;
      c.save();
      c.beginPath();
      c.arc(x, 228, 143, Math.PI, 2 * Math.PI);
      c.lineTo(x + 143, 555);
      c.lineTo(x - 143, 555);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.clip();
      if (shut)
        for (let j = -500; j < 500; j += 16)
          line(c, x + j, 555, x + j + 360, 0, 5, dark);
      else {
        for (let j = 0; j < 13; j++)
          disc(c, x, 249, 136 - 5 * j, dark, 1);
        disc(c, x, 249, 75, dark);
        word(c, cap, x, 244, 119, color, "center", "Georgia");
        word(c, "CAPACITY", x, 408, 23, dark, "center", "monospace");
        word(c, "+" + Math.ceil(5 / cap), x, 480, 68, dark);
      }
      c.restore();
      word(c, venues[k], x, 47, 39, color, "center", "Georgia");
      if (shut) {
        box(c, x - 141, 226, 282, 65, dark);
        word(c, "FULL", x, 257, 44, color);
      }
      if (chosen)
        box(c, x - 134, 607, 268, 6, color);
      list.forEach((i, j) => cameo(c, e, i, x + (j - (list.length - 1) / 2) * Math.min(47, 250 / list.length), 562, Math.min(28, 126 / list.length), dark, color));
    });
  }
}, 140, 99);
var ink = "#041e13";
var money = "#c1fcb5";
var red = "#ff5732";
var auction = ballot({
  id: "face-value",
  title: "Face Value",
  paper: money,
  ink,
  accent: "#a12813",
  duration: 64,
  bots: 2,
  how: "Bid on living portraits with a budget that lasts eight lots.",
  solo: "Bid against collectors",
  rules: "Tap the price scale to submit a sealed bid. Only the highest bidder pays. A tie burns the portrait. Each portrait scores its printed value. Spend your 18 coins across eight lots.",
  buttons: ["Bid 1", "Bid 3", "Bid 5"],
  setup: (e) => ({ wallet: e.players.map(() => 18) }),
  deal(s, e) {
    s.value = 2 + choose(e, 8);
    s.subject = s.round % e.players.length;
  },
  decide(s, e, i) {
    return { x: (1 + Math.round(s.value * e.rand() * 0.55)) / 9, tap: true };
  },
  vote(s, p, i) {
    return Math.min(s.wallet[i], p.action >= 0 ? [1, 3, 5][p.action] : Math.max(0, Math.min(8, Math.floor((p.x * 1e3 - 68) / 96))));
  },
  resolve(s) {
    const price = Math.max(...s.choice), i = s.choice.indexOf(price);
    if (price <= 0 || s.choice.lastIndexOf(price) !== i)
      return { note: price > 0 ? "Tie \xB7 lot burned" : "No bids" };
    s.pts[i] += s.value;
    s.wallet[i] -= price;
    return { note: "Seat " + (i + 1) + " paid " + price };
  },
  hint: (s, e) => s.wallet[e.me] + " coins left",
  draw(c, s, e) {
    clock(c, s.age, 160, ink);
    word(c, "LOT " + (s.round + 1), 30, 56, 27, ink, "left", "monospace");
    word(c, s.wallet[e.me] + " LEFT", 975, 56, 27, ink, "right", "monospace");
    const x = 500, y = 230;
    for (let j = 0; j < 78; j++) {
      c.save();
      c.translate(x, y);
      c.rotate(j * Math.PI / 39);
      c.beginPath();
      c.ellipse(0, 0, 365, 80 + s.value * 8, 0, 0, tau);
      c.strokeStyle = ink;
      c.lineWidth = 0.75;
      c.stroke();
      c.restore();
    }
    disc(c, x, y, 162, money);
    cameo(c, e, s.subject, x, y, 148, money, ink);
    disc(c, 803, 334, 76, red);
    word(c, "+" + s.value, 803, 334, 69, ink, "center", "Georgia");
    box(c, 0, 408, 1e3, 217, money);
    if (s.outcome) {
      const w = 900 / s.choice.length;
      s.choice.forEach((a, i) => {
        const x2 = 50 + w * (i + 0.5);
        word(c, label(i, e), x2, 461, 23, ink);
        word(c, Math.max(0, a), x2, 548, 75, ink, "center", "Georgia");
      });
    } else {
      word(c, "YOUR SEALED BID", 500, 452, 27, ink, "center", "monospace");
      for (let j = 0; j < 9; j++) {
        const x2 = 68 + 96 * j, selected = s.choice[e.me] === j;
        if (selected)
          box(c, x2, 480, 94, 97, ink);
        word(c, j, x2 + 47, 532, 52, selected ? money : ink);
        if (j > s.wallet[e.me])
          line(c, x2 + 20, 560, x2 + 74, 500, 4, red);
      }
    }
  }
}, 160, 115);
var sea2 = "#093ea0";
var sun = "#ffe163";
var foam = "#fcf8ed";
var raft = ballot({
  id: "life-raft",
  title: "Life Raft",
  paper: sea2,
  ink: foam,
  accent: sun,
  duration: 60,
  bots: 3,
  how: "Catch fish for yourself or plug a leak for everyone.",
  solo: "Share a boat with three rivals",
  rules: "Choose Repair or Fish privately each tide. Each repair restores one plank. Each fisher gets two fish. If the hull hits zero, everyone loses their catch and starts over.",
  buttons: ["Repair", "Fish"],
  selectedAction: (s, e) => s.choice[e.me],
  setup: (e) => ({ hull: 5, wrecks: 0 }),
  deal(s, e) {
    s.damage = 1 + choose(e, Math.ceil(e.players.length * 0.64));
  },
  decide(s, e, i) {
    return { action: s.hull <= s.damage + 1 || e.rand() < (i % 2 ? 0.4 : 0.3) ? 0 : 1 };
  },
  vote: (s, p) => p.action >= 0 ? p.action : p.x < 0.5 ? 0 : 1,
  resolve(s) {
    const repairs = s.choice.filter((x) => x === 0).length;
    s.hull = Math.min(6, s.hull + repairs - s.damage);
    if (s.hull <= 0) {
      s.hull = 5;
      s.wrecks++;
      s.pts.fill(0);
      return { note: "Shipwreck \xB7 catch lost" };
    }
    s.choice.forEach((v, i) => {
      if (v === 1)
        s.pts[i] += 2;
    });
    return { note: repairs + " repairs" };
  },
  hint: (s, e) => ["Choose", "Repair", "Fish"][s.choice[e.me] + 1],
  draw(c, s, e) {
    clock(c, s.age, 120, sun);
    word(c, "HULL    " + s.hull + " / 6", 36, 54, 31, foam, "left");
    word(c, "LEAK    \u2212" + s.damage, 967, 54, 31, sun, "right");
    const h = 380 + (5 - s.hull) * 18;
    for (let j = 0; j < 27; j++) {
      const y = h + j * 12;
      c.beginPath();
      for (let x = -5; x <= 1005; x += 5)
        c.lineTo(x, y + 9 * Math.sin(e.t * 1.3 + x * 0.019 + j * 0.17) + 5 * Math.cos(x * 0.034 - e.t + j));
      c.strokeStyle = foam;
      c.lineWidth = j % 3 === 0 ? 3 : 1;
      c.stroke();
    }
    for (let j = 0; j < 6; j++)
      box(c, 85 + j * 139, h - 37, 134, 25, j < s.hull ? sun : "#132865");
    const w = 820 / s.choice.length;
    s.choice.forEach((a, i) => {
      const x = 90 + (i + 0.5) * w;
      cameo(c, e, i, x, h - 121, Math.min(66, w * 0.43), sea2, foam);
      word(c, a < 0 ? "\xB7" : a ? "FISH" : "FIX", x, h - 218, 25, sun, "center", "monospace");
    });
  }
}, 120, 81);
var decisions_default = [clubs, auction, raft];

// packages/deck-games/dist/src/rules/social/prints.mjs
var sand = "#ffd653";
var brown = "#372013";
var coral = "#fb5728";
var eggshell = "#fffaef";
var goods = ["Salt", "Tea", "Tin"];
var pigment = [eggshell, "#139075", coral];
function token(c, type, x, y, r) {
  const ink10 = pigment[type];
  if (type === 0)
    disc(c, x, y, r, ink10);
  if (type === 1) {
    c.beginPath();
    c.moveTo(x - r, y + r);
    c.lineTo(x, y - r);
    c.lineTo(x + r, y + r);
    c.fillStyle = ink10;
    c.fill();
  }
  if (type === 2)
    box(c, x - r, y - r, 2 * r, 2 * r, ink10);
}
function order(s, e, i) {
  const options = [0, 1, 2].filter((k) => s.stock[i][k] < 2);
  return options[choose(e, options.length)];
}
var trade = {
  id: "horse-trade",
  title: "Horse Trade",
  duration: 56,
  ink: brown,
  paper: sand,
  accent: coral,
  bots: 2,
  how: "Send one good clockwise and collect pairs to fill orders.",
  solo: "Trade with two merchants",
  rules: "Pick a parcel to send right. Everyone trades at once. Collect two of the symbol by your seat to fill an order. If you wait, your largest pile ships.",
  buttons: goods,
  init(e) {
    const s = { pts: scores(e), age: 0, stock: e.players.map(() => [1, 1, 1]), send: scores(e).fill(-1), last: [], order: [] };
    s.order = e.players.map((_, i) => order(s, e, i));
    return s;
  },
  bot(s, e, i) {
    const possible = [0, 1, 2].filter((k) => k !== s.order[i] && s.stock[i][k]);
    const neighbor = s.order[(i + 1) % s.order.length];
    return { action: s.age === 24 ? possible.includes(neighbor) && e.rand() > 0.45 ? neighbor : possible[choose(e, possible.length)] : -1 };
  },
  step(s, e) {
    e.players.forEach((p, i) => {
      if (!press(p))
        return;
      const a = p.action >= 0 ? p.action : Math.min(2, Math.floor(p.x * 3));
      if (s.stock[i][a])
        s.send[i] = a;
    });
    if (++s.age < 80)
      return;
    s.age = 0;
    s.last = s.send.map((a, i) => a === -1 ? s.stock[i].indexOf(Math.max(...s.stock[i])) : a);
    s.last.forEach((a, i) => {
      s.stock[i][a]--;
      s.stock[(i + 1) % s.stock.length][a]++;
    });
    s.send.fill(-1);
    s.order.forEach((a, i) => {
      if (s.stock[i][a] < 2)
        return;
      s.pts[i]++;
      s.stock[i][a] -= 2;
      s.stock[i][choose(e, 3)]++;
      s.stock[i][choose(e, 3)]++;
      s.order[i] = order(s, e, i);
    });
  },
  view(s, e, i) {
    return { ...s, send: s.send.map((v, j) => j === i ? v : -1) };
  },
  draw(c, s, e) {
    clock(c, s.age, 80, brown);
    const w = 958 / s.order.length;
    word(c, "ORDERS", 25, 48, 23, brown, "left", "monospace");
    word(c, "SHIP RIGHT    \u2192", 976, 48, 23, brown, "right", "monospace");
    s.order.forEach((v, i) => {
      const x = 20 + w * (i + 0.5);
      box(c, x - w / 2 + 2, 84, w - 4, 216, brown);
      word(c, label(i, e), x, 113, 22, eggshell);
      token(c, v, x, 197, Math.min(46, w * 0.3));
      word(c, "\xD7 2", x, 269, 25, sand);
      const d = Math.min(25, w * 0.12);
      if (s.last.length) {
        token(c, s.last[i], x - 13, 336, 12);
        word(c, "\u2192", x + 18, 335, 26, brown);
      }
      let k = 0;
      s.stock[i].forEach((n, a) => {
        for (let j = 0; j < n; j++)
          token(c, a, x + (k++ - 1) * d * 2.4, 391, d);
      });
    });
    for (let i = 0; i < 3; i++) {
      const x = 21 + 321 * i;
      box(c, x, 461, 314, 131, s.send[e.me] === i ? coral : brown);
      token(c, i, x + 49, 526, 22);
      word(c, goods[i] + " \xD7 " + s.stock[e.me][i], x + 182, 526, 36, eggshell);
      if (!s.stock[e.me][i])
        line(c, x, 461, x + 314, 592, 6, sand);
    }
  },
  status: (s, e) => "Need two " + goods[s.order[e.me]] + "  \xB7  " + local(s, e)
};
var cream = "#f7f4ef";
var coal = "#1d1513";
var wine = "#ab1238";
var kinds = ["crown", "ring", "wings", "roots"];
function inkblot(c, type, seed) {
  let n = seed;
  const rand = () => {
    n = Math.imul(n, 1664525) + 1013904223 >>> 0;
    return n / 4294967296;
  };
  const lobes = Array.from({ length: 42 }, () => [22 + rand() * 112, rand() * 182 - 91, 6 + rand() * 52, 4 + rand() * 23, rand() * tau]);
  const dust = Array.from({ length: 135 }, () => [rand() * 248, rand() * 310 - 155, rand() ** 4 * 5]);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(500, 271);
    c.scale(side, 1);
    c.fillStyle = coal;
    for (const args of lobes) {
      c.beginPath();
      c.ellipse(...args, 0, tau);
      c.fill();
    }
    for (const [x, y, r] of dust)
      disc(c, x, y, r, coal);
    for (let j = 0; j < 7; j++) {
      c.beginPath();
      const k = (j + 1) / 7;
      if (type === 0)
        c.ellipse(k * 112, -116, 12, 93 - 40 * k, k * 0.4, 0, tau);
      if (type === 2)
        c.ellipse(145, 6, 183, 21, k * 1.2 - 0.94, 0, tau);
      if (type === 3)
        c.ellipse(62 * k, 72, 11, 107 + 7 * j, -k * 0.59, 0, tau);
      c.fill();
    }
    if (type === 1) {
      disc(c, 0, 0, 137, coal, 34);
      disc(c, 0, 0, 74, cream);
      disc(c, 0, 0, 28, coal);
    }
    c.restore();
  }
}
function fresh(s, e) {
  const n = e.players.length;
  s.age = 0;
  s.odd = n === 2 && e.rand() < 0.5 ? -1 : choose(e, n);
  const a = choose(e, 4), b = (a + 1 + choose(e, 3)) % 4;
  s.blots = e.players.map((_, i) => i === s.odd ? b : a);
  s.seed = choose(e, 9999);
  s.vote = scores(e).fill(-1);
  s.reveal = false;
}
var blot = {
  id: "blot-test",
  title: "Blot Test",
  duration: 72,
  paper: cream,
  ink: coal,
  accent: wine,
  how: "Describe a private inkblot and find the person with a different print.",
  solo: "Read a witness statement",
  rules: "Describe your print out loud. With two seats, vote same or different. With three or more, tap the odd seat. Correct votes earn a point. A bot leaves a written clue.",
  buttons: ["Same", "Different"],
  selectedAction: (s) => s.mine,
  init(e) {
    const s = { pts: scores(e) };
    fresh(s, e);
    return s;
  },
  bot(s, e, i) {
    return {
      tap: s.age === 142,
      x: (s.odd + 1.5) / e.players.length,
      action: s.age === 142 && e.players.length === 2 ? +(s.odd !== -1) : -1
    };
  },
  step(s, e) {
    if (s.age === 240)
      fresh(s, e);
    const n = e.players.length;
    if (++s.age <= 184)
      e.players.forEach((p, i) => {
        if (!press(p))
          return;
        if (p.bot)
          s.vote[i] = e.rand() < 0.8 ? n === 2 ? +(s.odd !== -1) : s.odd : choose(e, n);
        else if (n === 2)
          s.vote[i] = p.action >= 0 ? p.action : +(p.x >= 0.5);
        else if (p.action < 0)
          s.vote[i] = Math.min(n - 1, Math.floor(p.x * n));
      });
    if (s.age === 184) {
      s.reveal = true;
      s.vote.forEach((v, i) => {
        if (v === (n === 2 ? +(s.odd !== -1) : s.odd))
          s.pts[i]++;
      });
    }
  },
  view(s, e, i) {
    const { vote, blots, odd, ...publicState } = s;
    return {
      ...publicState,
      print: blots[i] ?? -1,
      mine: vote[i] ?? -1,
      clues: blots.map((k, j) => e.players[j].bot ? kinds[k] : ""),
      result: s.reveal ? blots.length === 2 ? +(odd !== -1) : odd : -1
    };
  },
  draw(c, s, e) {
    clock(c, s.age, 240, wine);
    const n = e.players.length;
    word(c, s.reveal ? "RESULT" : "PRIVATE PRINT", 27, 45, 24, wine, "left", "monospace");
    word(c, n === 2 ? "Compare" : "Find the odd print", 970, 45, 26, coal, "right", "Georgia");
    if (s.print >= 0)
      inkblot(c, s.print, s.seed);
    const w = 1e3 / n;
    for (let i = 0; i < n; i++) {
      const x = w * i, hit2 = s.reveal && s.result === i, mine = s.mine === i;
      if (s.clues[i])
        word(c, s.clues[i], x + w / 2, 506, 23, coal, "center", "Georgia");
      if (n === 2)
        continue;
      box(c, x + 3, 534, w - 6, 83, hit2 ? wine : mine ? coal : "#e5dfd9");
      const t = n === 2 ? ["Same", "Different"][i] : label(i, e);
      word(c, t + (mine ? " \u2022" : ""), x + w / 2, 572, 32, hit2 || mine ? cream : coal);
    }
  },
  status: (s, e) => (s.reveal ? s.mine === s.result ? "Correct" : "Miss" : "Describe before voting") + "  \xB7  " + local(s, e)
};
var prints_default = [trade, blot];

// packages/deck-games/dist/src/rules/social/index.mjs
var social_default = [...navigation_default, ...decisions_default, ...prints_default];

// packages/deck-games/dist/src/rules/atelier/ink.mjs
var TAU = 2 * Math.PI;
var clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var hit = (p) => p.tap || p.action === 0;
var aim = (x, y, tap = false) => ({ x: clamp(x / 1e3), y: clamp(y / 625), tap, down: false, action: -1 });
var text = (c, value, x, y, size2, ink10, align = "left", mono = false) => {
  c.font = (mono ? "500 " : "700 ") + size2 + "px " + (mono ? "Plex,monospace" : "Deck,Arial,sans-serif");
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = ink10;
  c.fillText(value, x, y);
};
function line2(c, x1, y1, x2, y2, ink10, width = 2) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = ink10;
  c.lineWidth = width;
  c.stroke();
}
function path(c, points, ink10, edge, width = 2) {
  c.beginPath();
  for (const [x, y] of points)
    c.lineTo(x, y);
  if (ink10) {
    c.closePath();
    c.fillStyle = ink10;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke();
  }
}
function circle(c, x, y, r, ink10, edge, width = 2) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (ink10) {
    c.fillStyle = ink10;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke();
  }
}
function badge(c, x, y, i, ink10, paper10, r = 18) {
  circle(c, x, y, r, ink10);
  text(c, i + 1, x, y, Math.round(1.19 * r), paper10, "center");
}
function bar(c, x, y, w, h, pct, ink10, back) {
  c.fillStyle = back;
  c.fillRect(x, y, w, h);
  c.fillStyle = ink10;
  c.fillRect(x, y, w * clamp(pct), h);
}
var ticks = (n, f) => Array.from({ length: n }, (_, i) => f(i));
var scores2 = (s, e) => "You " + s.points[e.me] + "  \xB7  Best " + Math.max(...s.points);

// packages/deck-games/dist/src/rules/atelier/mobile.mjs
var ink2 = "#211d18";
var paper2 = "#f5eee1";
var red2 = "#ec4027";
var green = "#007458";
var colors2 = [red2, "#2069ad", "#9272cc", "#217867", "#e7b224", "#8c2f46", "#137ea0", "#9d5731"];
var place = (x) => 500 + 345 * (x * 2 - 1);
var result = (s) => Math.abs(s.angle) < 0.031 && Math.abs(s.speed) < 0.085;
function shift(s, e) {
  const n = e.players.length;
  s.weight = (e.rand() < 0.5 ? -1 : 1) * (0.28 + 0.52 * e.rand());
  s.hold = 0;
  s.bias = e.players.map(() => 0.3 * e.rand() - 0.15);
  if (n > 2)
    s.bias = s.bias.map((v) => v * 2 / n);
}
var mobile_default = {
  id: "counterpoise",
  title: "Counterpoise",
  how: "Slide the suspended weights until the bar hangs level.",
  solo: "Balance with a partner",
  rules: "Slide sideways to move your numbered weight. Keep the beam level for a second. Each balance shifts the black weight.",
  ink: ink2,
  paper: paper2,
  accent: red2,
  duration: 55,
  buttons: [],
  init(e) {
    const s = { angle: 0, speed: 0, points: 0 };
    shift(s, e);
    return s;
  },
  bot(s, e, i) {
    return aim(500 + s.bias[i] * 345, 300);
  },
  step(s, e) {
    const load = e.players.reduce((sum, p) => sum + 2 * p.x - 1, s.weight);
    s.load = load;
    const torque = clamp(load * 0.32, -0.24, 0.24);
    s.speed += (torque - s.angle) * 1.75 - s.speed * 0.46;
    s.angle += s.speed * e.dt;
    s.hold = result(s) && Math.abs(load) < 0.145 ? s.hold + e.dt : 0;
    if (s.hold >= 1) {
      s.points++;
      shift(s, e);
    }
  },
  draw(c, s, e) {
    const ok = s.hold > 0;
    text(c, "LEVELS  /  " + s.points, 36, 42, 25, ink2, "left", true);
    text(c, ok ? "HOLD" : s.load === void 0 ? "SLIDE \u2194" : s.load > 0 ? "\u2190 LEFT" : "RIGHT \u2192", 778, 40, 31, ok ? green : red2, "center");
    line2(c, 500, 0, 500, 187, ink2, 3);
    c.setLineDash([5, 9]);
    line2(c, 42, 187, 958, 187, ok ? green : "#8b8178", 2);
    c.setLineDash([]);
    const onBar = (x2) => [500 + (x2 - 500) * Math.cos(s.angle), 187 + (x2 - 500) * Math.sin(s.angle)];
    line2(c, ...onBar(60), ...onBar(940), ink2, 6);
    circle(c, 500, 187, 12, paper2, ink2, 5);
    const [bx, by] = onBar(500 + 345 * s.weight);
    line2(c, bx, by, bx, by - 45, ink2);
    path(c, [[bx - 22, by - 44], [bx + 8, by - 73], [bx + 34, by - 52], [bx - 4, by - 26]], ink2);
    const order2 = e.players.map((_, i) => i).sort((a, b) => (a === e.me) - (b === e.me));
    order2.forEach((i) => {
      const [x2, y] = onBar(place(e.players[i].x));
      const bottom = y + 89 + i * 113 % 141;
      const hue = colors2[i];
      line2(c, x2, y, x2, bottom, ink2);
      circle(c, x2, y, 6, hue, ink2);
      c.save();
      c.translate(x2, bottom);
      c.rotate(-s.angle * 0.7 + Math.cos(e.t * 1.8 + i) * 0.09);
      c.fillStyle = hue;
      if (i % 3 === 0) {
        c.beginPath();
        c.ellipse(0, 0, 64, 32, -0.32, 0, TAU);
        c.fill();
      } else if (i % 3 === 1)
        path(c, [[-18, -42], [65, 5], [-48, 41]], hue);
      else
        path(c, [[-46, -19], [29, -37], [45, 32], [-12, 44]], hue);
      const live = e.video?.(i, -52, -87, 104, 104);
      c.restore();
      badge(c, x2, bottom + (live ? 16 : 0), i, i === e.me ? ink2 : paper2, i === e.me ? paper2 : ink2, 16);
    });
    const x = place(e.players[e.me].x);
    line2(c, 155, 559, 845, 559, "#c4b9a5", 3);
    line2(c, 500, 543, 500, 575, ink2, 2);
    badge(c, x, 559, e.me, ink2, paper2, 21);
    text(c, "YOU", x, 600, 18, ink2, "center", true);
    bar(c, 155, 535, 690, 4, s.hold, green, "#d7cec1");
  },
  status(s, e) {
    return "Balanced " + s.points + " \xB7 " + (s.hold ? "Hold steady" : s.load === void 0 ? "Slide sideways" : s.load > 0 ? "Move left" : "Move right") + " \xB7 You " + (e.me + 1);
  }
};

// packages/deck-games/dist/src/rules/atelier/nib.mjs
var paper3 = "#071823";
var ink3 = "#cefff4";
var accent = "#fbae55";
var landscape = (s, i) => (s.points + i) % 2 === 0;
function retarget(s, e) {
  let x, y;
  for (let n = 0; n < 12; n++) {
    x = Math.round(120 + 760 * e.rand());
    y = Math.round(118 + 394 * e.rand());
    if (Math.hypot(s.x - x, s.y - y) > 200)
      break;
  }
  s.tx = x;
  s.ty = y;
}
var axes = (s, i) => landscape(s, i) ? "HORIZONTAL \u2194" : "VERTICAL \u2195";
var nib_default = {
  id: "split-nib",
  title: "Split Nib",
  how: "Share a pen and guide it through gold rings as the controls swap.",
  solo: "Trade axes with a bot",
  rules: "Follow the axis at the top. One team steers left and right, the other up and down. Touch the gold ring to trade axes.",
  ink: ink3,
  paper: paper3,
  accent,
  duration: 55,
  buttons: [],
  init(e) {
    const s = { points: 0, x: 500, y: 313, trail: [], vx: 0, vy: 0 };
    retarget(s, e);
    return s;
  },
  bot(s, e, i) {
    return aim(s.tx, s.ty);
  },
  step(s, e) {
    let dx = 0, dy = 0, nx = 0, ny = 0;
    e.players.forEach((p, i) => {
      if (landscape(s, i)) {
        dx += p.x * 1e3;
        nx++;
      } else {
        dy += p.y * 625;
        ny++;
      }
    });
    const x = Math.max(44, Math.min(956, nx ? dx / nx : s.tx));
    const y = Math.max(84, Math.min(555, ny ? dy / ny : s.ty));
    s.vx = 0.66 * s.vx + (x - s.x) * 0.09;
    s.vy = 0.66 * s.vy + (y - s.y) * 0.09;
    s.x = Math.min(956, Math.max(44, s.x + s.vx));
    s.y = Math.min(555, Math.max(84, s.y + s.vy));
    s.trail.push([Math.round(s.x), Math.round(s.y)]);
    if (s.trail.length > 165)
      s.trail.shift();
    if (Math.hypot(s.x - s.tx, s.y - s.ty) < 42) {
      s.points++;
      retarget(s, e);
    }
  },
  draw(c, s, e) {
    for (let x = 50; x < 1e3; x += 50)
      for (let y = 75; y < 565; y += 50) {
        circle(c, x, y, x % 250 === 0 ? 2 : 1, "#306170");
      }
    c.save();
    c.beginPath();
    c.rect(0, 69, 1e3, 500);
    c.clip();
    c.translate(500, 312.5);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        c.save();
        c.scale(sx, sy);
        c.translate(-500, -312.5);
        if (s.trail.length < 48) {
          const loop = ticks(201, (i) => [500 + 250 * Math.sin(i * 0.0942 + 0.2), 312 + 178 * Math.cos(i * 0.12566)]);
          path(c, loop, null, "#19404e", 1.8);
        }
        for (let i = 0; i < s.trail.length; i += 10) {
          const part = s.trail.slice(i, i + 11);
          c.globalAlpha = (i + 12) / (s.trail.length + 12) * (sx === 1 && sy === 1 ? 1 : 0.43);
          path(c, part, null, "#53f6df", 3);
          if (i % 20 === 0)
            line2(c, part[0][0], part[0][1], 500, 313, "#1b6b77", 1);
        }
        c.restore();
      }
    c.restore();
    const horizontal = landscape(s, e.me);
    line2(c, 0, s.y, 1e3, s.y, horizontal ? "#346270" : ink3, 1.4);
    line2(c, s.x, 69, s.x, 568, horizontal ? ink3 : "#346270", 1.4);
    circle(c, s.tx, s.ty, 42, "#25292f", accent, 4);
    circle(c, s.tx, s.ty, 30, null, accent, 1);
    text(c, s.points + 1, s.tx, s.ty, 25, accent, "center", true);
    circle(c, s.x, s.y, 17, ink3, paper3, 3);
    circle(c, s.x, s.y, 4, paper3);
    text(c, "YOU  /  " + axes(s, e.me), 30, 34, 27, ink3);
    text(c, "RINGS  " + s.points, 967, 34, 23, accent, "right", true);
    e.players.forEach((_, i) => {
      const x = 500 + (i - (e.players.length - 1) / 2) * 85;
      text(c, i + 1 + (landscape(s, i) ? " \u2194" : " \u2195"), x, 599, 23, i === e.me ? ink3 : "#77a09f", "center");
    });
  },
  status(s, e) {
    return s.points + " rings \xB7 Move " + (landscape(s, e.me) ? "sideways" : "up and down");
  }
};

// packages/deck-games/dist/src/rules/atelier/light.mjs
var paper4 = "#080719";
var ink4 = "#f8f6ff";
var accent2 = "#ebfb72";
var pigment2 = ["#f63835", "#26ed56", "#2b56fc"];
var colors3 = (mask) => {
  const rgb = [0, 0, 0];
  mask.forEach((on, i) => {
    if (on)
      rgb[i % 3] = 255;
  });
  return "rgb(" + rgb.join(",") + ")";
};
function next(s, e) {
  const wanted = ticks(e.players.length, (i) => e.rand() < 0.58);
  if (!wanted.some(Boolean))
    wanted[s.points % e.players.length] = true;
  if (wanted.every((on, i) => on === s.wanted[i]))
    wanted[0] = !wanted[0];
  if (!wanted.some(Boolean))
    wanted[1] = true;
  s.wanted = wanted;
  s.hold = 0;
  s.x = 295 + Math.round(410 * e.rand());
  s.y = 230 + Math.round(182 * e.rand());
}
function distance(p, s) {
  return Math.hypot(p.x * 1e3 - s.x, p.y * 625 - s.y);
}
var matches = (p, i, s) => s.wanted[i] ? distance(p, s) < 67 : distance(p, s) > 146;
var light_default = {
  id: "light-leaks",
  title: "Light Leaks",
  how: "Mix a stage color by deciding whose light gets into the aperture.",
  solo: "Mix three lamps",
  bots: 2,
  rules: "Move your lamp. Only the numbers shown at the top should light the white ring. Others move clear until the exposure finishes.",
  ink: ink4,
  paper: paper4,
  accent: accent2,
  duration: 58,
  buttons: [],
  init(e) {
    const s = { wanted: [], points: 0 };
    next(s, e);
    return s;
  },
  bot(s, e, i) {
    const a = e.t * 0.65 + i * 2.4;
    return s.wanted[i] ? aim(s.x + 42 * Math.cos(a), s.y + 42 * Math.sin(a)) : aim(s.x < 500 ? 848 : 150, 116 + 390 * (0.5 + 0.5 * Math.sin(a)));
  },
  step(s, e) {
    if (e.players.every((p, i) => matches(p, i, s)))
      s.hold += e.dt;
    else
      s.hold = 0;
    if (s.hold >= 1.1) {
      s.points++;
      next(s, e);
    }
  },
  draw(c, s, e) {
    const color = colors3(s.wanted);
    const sockets = e.players.map((_, i) => 500 + (i - (e.players.length - 1) / 2) * 91);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const [i, p] of e.players.entries()) {
      const x = 1e3 * p.x, y = 625 * p.y, paint = pigment2[i % 3];
      const halo = c.createRadialGradient(x, y, 60, x, y, 155);
      halo.addColorStop(0, paint);
      halo.addColorStop(0.36, paint + "ce");
      halo.addColorStop(0.4, paint + "55");
      halo.addColorStop(1, paint + "00");
      circle(c, x, y, 155, halo);
      line2(c, sockets[i], 550, x, y, paint + "8a", 2);
    }
    c.restore();
    circle(c, s.x, s.y, 89, null, "#000", 9);
    circle(c, s.x, s.y, 89, null, ink4, 5);
    c.setLineDash([3, 7]);
    circle(c, s.x, s.y, 67, null, "#191832", 2);
    c.setLineDash([]);
    for (const i of e.players.map((_, i2) => i2).sort((a, b) => (a === e.me) - (b === e.me))) {
      const p = e.players[i];
      const x = Math.min(975, Math.max(25, p.x * 1e3)), y = Math.min(521, Math.max(98, p.y * 625));
      c.save();
      c.globalAlpha = 0.45;
      const live = e.video?.(i, x - 74, y - 74, 148, 148);
      c.restore();
      const cy = live ? Math.min(y + 40, 521) : y;
      if (i === e.me)
        circle(c, x, cy, 26, paper4, ink4, 3);
      badge(c, x, cy, i, paper4, ink4, i === e.me ? 20 : 15);
    }
    c.fillStyle = paper4;
    c.fillRect(0, 0, 1e3, 75);
    c.fillRect(0, 548, 1e3, 77);
    circle(c, 48, 37, 20, color);
    text(c, "IN  /  " + s.wanted.flatMap((on, i) => on ? [i + 1] : []).join("  "), 87, 38, 28, ink4);
    text(c, "PRINTS  " + s.points, 965, 38, 23, ink4, "right", true);
    bar(c, 0, 75, 1e3, 6, s.hold / 1.1, color, "#38334c");
    e.players.forEach((p, i) => {
      badge(c, sockets[i], 584, i, pigment2[i % 3], paper4, 20);
      if (matches(p, i, s))
        circle(c, sockets[i], 584, 25, null, ink4, 2);
    });
    const mine = e.players[e.me];
    const cue = matches(mine, e.me, s) ? "HOLD" : s.wanted[e.me] ? "IN" : "OUT";
    text(c, "P" + (e.me + 1) + "  " + cue, 22, 585, 24, accent2);
  },
  status(s, e) {
    return s.points + " prints \xB7 Lamp " + (e.me + 1) + (s.wanted[e.me] ? " in the ring" : " outside the ring");
  }
};

// packages/deck-games/dist/src/rules/atelier/slip.mjs
var paper5 = "#fff6af";
var ink5 = "#301455";
var accent3 = "#ff3651";
function speed(i, t) {
  return 1.36 + i * 0.046 + t * 0.01;
}
var shuttle = (phase) => 534 + 354 * Math.sin(phase);
var slip_default = {
  id: "slip-index",
  title: "Slip Index",
  how: "Print at the instant your moving notch crosses the red stripe.",
  solo: "Race another press",
  rules: "Watch the lane marked YOU. Tap anywhere as your white notch crosses red. A bullseye scores three. A miss costs one.",
  ink: ink5,
  paper: paper5,
  accent: accent3,
  duration: 42,
  buttons: ["Print"],
  init(e) {
    const list = (f) => e.players.map(f);
    return { phase: list((_, i) => e.rand() * 6 + i), cool: list(() => 0), mark: list(() => 0), last: list(() => 0), points: list(() => 0) };
  },
  bot(s, e, i) {
    const p = s.phase[i], aimAt = 74 * Math.sin(Math.floor(p / Math.PI + 0.5) * 1.73 + i);
    return aim(534, 300, Math.abs(shuttle(p) - 534 - aimAt) < 20 && !s.cool[i]);
  },
  step(s, e) {
    e.players.forEach((p, i) => {
      s.cool[i] = Math.max(0, s.cool[i] - 1);
      if (hit(p) && !s.cool[i]) {
        const offset = shuttle(s.phase[i]) - 534;
        const delta = Math.abs(offset) < 20 ? 3 : Math.abs(offset) < 57 ? 1 : -1;
        s.points[i] = Math.max(0, s.points[i] + delta);
        s.cool[i] = 17;
        s.mark[i] = offset;
        s.last[i] = delta;
      }
      s.phase[i] += speed(i, e.t) * e.dt;
    });
  },
  draw(c, s, e) {
    const h = 506 / e.players.length;
    text(c, "YOU  /  " + (e.me + 1), 28, 34, 26, ink5, "left", true);
    text(c, "\u2193 PRINT", 534, 34, 25, accent3, "center");
    text(c, "PTS", 948, 34, 23, ink5, "center", true);
    e.players.forEach((p, i) => {
      const y = 70 + i * h, mine = e.me === i;
      if (mine) {
        c.fillStyle = ink5;
        c.fillRect(0, y, 1e3, h);
      }
      const x = shuttle(s.phase[i]);
      const yes = mine ? paper5 : ink5;
      c.save();
      c.beginPath();
      c.rect(138, y + 5, 761, h - 10);
      c.clip();
      c.strokeStyle = yes;
      c.lineWidth = 4;
      c.beginPath();
      for (let j = -60; j <= 60; j++) {
        const a = 520 + j * 10, b = 520 + j * 11.2 + 7 * Math.sin(s.phase[i] * 1.6);
        c.moveTo(a, y);
        c.lineTo(a - 16, y + h);
        c.moveTo(b, y);
        c.lineTo(b + 5, y + h);
      }
      c.stroke();
      c.restore();
      c.fillStyle = accent3;
      c.fillRect(477, y + 5, 114, h - 10);
      line2(c, 534, y + 7, 534, y + h - 7, ink5, 3);
      c.fillStyle = ink5;
      c.fillRect(x - 11, y + 4, 22, h - 8);
      c.fillStyle = "white";
      c.fillRect(x - 7, y + 4, 14, h - 8);
      badge(c, 38, y + h / 2, i, yes, mine ? ink5 : paper5, 21);
      if (mine)
        text(c, "YOU", 74, y + h / 2, 21, paper5);
      text(c, s.points[i], 948, y + h / 2, 32, yes, "center", true);
      if (s.cool[i] > 2) {
        const gain = s.last[i];
        const mx = 534 + s.mark[i];
        c.fillStyle = gain > 0 ? "#82ffcc" : "#f2baff";
        c.fillRect(mx - 30, y + h / 2 - 20, 60, 40);
        text(c, (gain > 0 ? "+" : "") + gain, mx, y + h / 2, 25, ink5, "center");
      }
    });
    text(c, "MISS  \u22121", 140, 600, 21, ink5, "left", true);
    text(c, "CENTER  +3", 534, 600, 21, ink5, "center", true);
    text(c, "EDGE  +1", 900, 600, 21, ink5, "right", true);
  },
  status(s, e) {
    return scores2(s, e) + " \xB7 Lane " + (e.me + 1) + (s.cool[e.me] ? " \xB7 " + (s.last[e.me] > 0 ? "+" : "") + s.last[e.me] : "");
  }
};

// packages/deck-games/dist/src/rules/atelier/crease.mjs
var paper6 = "#e0e4e2";
var ink6 = "#122838";
var accent4 = "#be4229";
var turns = ["#97c6cd", "#e6ad99", "#cab1ca", "#b5c095", "#9fb4d0"];
var rect = [[56, 85], [944, 85], [944, 569], [56, 569]];
function destination(s, e) {
  for (let i = 0; i < 9; i++) {
    s.goal = [144 + Math.round(e.rand() * 712), 165 + Math.round(e.rand() * 324)];
    if (Math.hypot(s.goal[0] - s.p[0], s.goal[1] - s.p[1]) > 270)
      break;
  }
  s.clock = 0;
}
function fold(s, p) {
  const x = p.x * 1e3, y = p.y * 625;
  const dx = x - s.p[0], dy = y - s.p[1], len = Math.hypot(dx, dy) || 1;
  const distance3 = ([a, b]) => (a - x) * dx + (b - y) * dy;
  const polygon = [], ends2 = [];
  for (let i = 0; i < 4; i++) {
    const a = rect[i], b = rect[(i + 1) % 4], da = distance3(a), db = distance3(b);
    if (da <= 0)
      polygon.push(a);
    if (da <= 0 !== db <= 0) {
      const fraction = da / (da - db);
      const pt = [a[0] + fraction * (b[0] - a[0]), a[1] + fraction * (b[1] - a[1])];
      polygon.push(pt);
      ends2.push(pt);
    }
  }
  const reflect = (point) => [point[0] - 2 * distance3(point) * dx / (len * len), point[1] - 2 * distance3(point) * dy / (len * len)];
  return { x, y, ends: ends2, polygon, flap: polygon.map(reflect), landing: [x + dx, y + dy] };
}
var within = ([x, y]) => x > 70 && x < 930 && y > 100 && y < 554;
var error = (s, point) => Math.hypot(s.goal[0] - point[0], s.goal[1] - point[1]);
var crease_default = {
  id: "soft-corner",
  title: "Soft Corner",
  how: "Fold a black dot onto a red seal, then pass the paper.",
  solo: "Share a sheet",
  rules: "Take turns tapping halfway between the black dot and the red seal. The dot lands as far past the crease as it started behind it. A miss leaves the next fold to your partner.",
  ink: ink6,
  paper: paper6,
  accent: accent4,
  duration: 58,
  buttons: ["Fold"],
  init(e) {
    const s = { p: [208, 385], turn: 0, points: 0, folds: [], feedback: "" };
    destination(s, e);
    return s;
  },
  bot(s, e, i) {
    const amount = s.points % 3 === 1 ? 0.57 : 0.49;
    return aim(s.p[0] + (s.goal[0] - s.p[0]) * amount, s.p[1] + (s.goal[1] - s.p[1]) * amount, s.turn === i && s.clock > 1.8);
  },
  step(s, e) {
    s.clock += e.dt;
    const p = e.players[s.turn];
    if (hit(p) && s.clock > 0.12) {
      const { landing, flap } = fold(s, p);
      if (error(s, landing) < 43) {
        s.points++;
        s.feedback = "SEALED";
        s.p = s.goal;
        destination(s, e);
      } else if (within(landing)) {
        s.p = landing.map(Math.round);
        s.feedback = "TRY AGAIN";
      } else
        s.feedback = "OFF PAGE";
      s.folds.push(flap.map(([a, b]) => [Math.round(a), Math.round(b)]));
      if (s.folds.length > 7)
        s.folds.shift();
    } else if (s.clock >= 5)
      s.feedback = "PASS";
    else
      return;
    s.turn = (s.turn + 1) % e.players.length;
    s.clock = 0;
  },
  draw(c, s, e) {
    const mine = e.me === s.turn;
    const f = fold(s, e.players[s.turn]);
    text(c, mine ? "YOUR FOLD" : "PLAYER " + (s.turn + 1) + "  /  FOLDING", 56, 40, 28, ink6);
    if (s.clock < 1)
      text(c, s.feedback, 500, 40, 23, accent4, "center", true);
    text(c, "SEALS  " + s.points, 944, 40, 24, ink6, "right", true);
    c.save();
    c.shadowColor = "#1a2d3344";
    c.shadowOffsetY = 9;
    c.shadowBlur = 13;
    path(c, rect, "#fffdf5");
    c.restore();
    c.save();
    c.beginPath();
    c.rect(56, 85, 888, 484);
    c.clip();
    c.globalCompositeOperation = "multiply";
    s.folds.forEach((shape, i) => path(c, shape, turns[i % turns.length] + "92", "#aebdc4", 1));
    path(c, f.polygon, "#9aabb93c");
    path(c, f.flap, turns[s.turn % turns.length] + "ae", ink6, 1);
    c.globalCompositeOperation = "source-over";
    c.setLineDash([5, 8]);
    if (f.ends.length === 2)
      line2(c, ...f.ends[0], ...f.ends[1], ink6, 4);
    line2(c, ...s.p, ...f.landing, ink6, 2);
    c.setLineDash([]);
    circle(c, ...s.goal, 43, accent4 + "42", accent4, 4);
    circle(c, ...s.goal, 33, null, accent4, 1);
    circle(c, ...s.p, 21, ink6, "#fffdf5", 3);
    circle(c, ...f.landing, 21, error(s, f.landing) < 43 ? accent4 : "#ffffffac", ink6, 3);
    circle(c, f.x, f.y, 8, ink6);
    c.restore();
    bar(c, 56, 592, 888, 6, 1 - s.clock / 5, ink6, "#bbbfbe");
  },
  status(s, e) {
    return s.points + " seals \xB7 " + (e.me === s.turn ? "Your fold" : "Player " + (s.turn + 1) + " folds next");
  }
};

// packages/deck-games/dist/src/rules/atelier/estate.mjs
var ink7 = "#28251c";
var paper7 = "#fbf5dc";
var accent5 = "#b43a15";
var dyes = ["#fbaf94", "#92d1b2", "#d8bcfe", "#f6d856", "#7dbbde", "#d8e28a", "#f0acd6", "#cfbd99"];
var dot = (p) => [Math.round(clamp(p.x * 1e3, 43, 957)), Math.round(clamp(p.y * 625, 103, 515))];
var distance2 = ([x, y], [a, b]) => (x - a) ** 2 + (y - b) ** 2;
var place2 = (s, e) => e.players.map((p, i) => s.locks[i] || dot(p));
function owner(points, star) {
  let best = Infinity, winner = -1;
  points.forEach((p, i) => {
    const d = distance2(p, star);
    if (d === best)
      winner = -1;
    if (d < best) {
      best = d;
      winner = i;
    }
  });
  return winner;
}
function territory(points, i) {
  let poly = [[20, 80], [980, 80], [980, 538], [20, 538]];
  const me = points[i];
  for (let j = 0; j < points.length; j++) {
    if (i === j)
      continue;
    const them = points[j], side = (p) => distance2(p, me) - distance2(p, them);
    const next2 = [];
    poly.forEach((a, k) => {
      const b = poly[(k + 1) % poly.length];
      const x = side(a), y = side(b);
      if (x <= 0)
        next2.push(a);
      if (x <= 0 !== y <= 0)
        next2.push([a[0] + (b[0] - a[0]) * x / (x - y), a[1] + (b[1] - a[1]) * x / (x - y)]);
    });
    poly = next2;
  }
  return poly;
}
function refresh(s, e) {
  s.time = 0;
  s.locks = e.players.map(() => null);
  s.stars = ticks(24, (i) => [80 + i % 6 * 153 + Math.floor(e.rand() * 70), 117 + Math.floor(i / 6) * 112 + Math.floor(e.rand() * 55), i % 5 === 0 ? 3 : 1]);
}
var estate_default = {
  id: "minor-estates",
  title: "Minor Estates",
  how: "Claim the most dots by moving your flag before the borders freeze.",
  solo: "Play against two cartographers",
  bots: 2,
  rules: "Move your numbered flag. Each dot belongs to its nearest flag at the bell. Diamonds count triple. Press Plant flag early for two extra points.",
  ink: ink7,
  paper: paper7,
  accent: accent5,
  duration: 56,
  buttons: ["Plant flag"],
  init(e) {
    const s = { points: e.players.map(() => 0) };
    refresh(s, e);
    return s;
  },
  bot(s, e, i) {
    const star = s.stars[(i * 5 + Math.floor(e.t / 7) * 7) % 24];
    return {
      ...aim(star[0] + 100 * Math.sin(i + s.time), star[1] + 55 * Math.cos(i + s.time)),
      action: s.time >= 3.4 + i % 3 * 0.69 ? 0 : -1
    };
  },
  step(s, e) {
    if (s.time < 5) {
      e.players.forEach((p, i) => {
        if (!s.locks[i] && p.action === 0)
          s.locks[i] = dot(p);
      });
    }
    const prev = s.time;
    s.time += e.dt;
    if (prev < 5 && s.time >= 5) {
      const points = place2(s, e);
      s.stars.forEach((a) => {
        const winner = owner(points, a);
        if (winner >= 0)
          s.points[winner] += a[2];
      });
      s.locks.forEach((locked, i) => {
        if (locked)
          s.points[i] += 2;
      });
      s.locks = points;
    }
    if (s.time >= 6.99 && e.t < 56)
      refresh(s, e);
  },
  draw(c, s, e) {
    const here = place2(s, e), done = s.time >= 5;
    text(c, done ? "BORDERS FROZEN" : s.locks[e.me] ? "PLANTED  +2" : "PLANT  /  +2", 26, 35, 27, ink7);
    text(c, "\u25C6  3       \u2022  1", 490, 35, 26, ink7, "center");
    text(c, done ? "FINAL MAP" : (5 - s.time).toFixed(1) + " s", 970, 35, 27, ink7, "right", true);
    bar(c, 20, 69, 960, 6, 1 - s.time / 5, accent5, "#e2dfca");
    here.forEach((_, i) => path(c, territory(here, i), dyes[i], ink7, 1.5));
    for (const [x, y, points] of s.stars) {
      const win = owner(here, [x, y]);
      if (win === e.me)
        circle(c, x, y, 16, null, "white", 3);
      if (points === 3)
        path(c, [[x - 10, y], [x, y - 13], [x + 10, y], [x, y + 13]], ink7);
      else
        circle(c, x, y, 6, ink7);
    }
    for (const i of here.map((_, i2) => i2).sort((a, b) => (a === e.me) - (b === e.me))) {
      const p = here[i];
      if (i === e.me)
        circle(c, ...p, 26, null, "white", 5);
      badge(c, ...p, i, ink7, paper7, 20);
      if (s.locks[i] && !done)
        line2(c, p[0] - 16, p[1] + 23, p[0] + 16, p[1] + 23, ink7, 5);
      const col = 960 / here.length, x = 20 + i * col;
      c.fillStyle = dyes[i];
      c.fillRect(x, 552, col - 1, 60);
      text(c, (i === e.me ? "YOU" : i + 1) + " \xB7 " + s.points[i], x + col / 2, 584, 22, ink7, "center");
    }
  },
  status(s, e) {
    return scores2(s, e) + " \xB7 " + (s.time >= 5 ? "Scored" : s.locks[e.me] ? "Planted" : "Move your flag");
  }
};

// packages/deck-games/dist/src/rules/atelier/unpick.mjs
var paper8 = "#f3e6fa";
var ink8 = "#3d123e";
var accent6 = "#bd2861";
var yarn = ["#db2c68", "#047179", "#4a41c9", "#bc521f", "#173156", "#1b8730", "#8e2e90", "#694226"];
var row = (n, i) => 94 + (i + 0.5) * 480 / n;
var index = (p, n) => clamp(Math.floor((p.y * 625 - 94) / 480 * n), 0, n - 1);
function crosses(a) {
  let k = 0;
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < i; j++)
      if (a[j] > a[i])
        k++;
  return k;
}
function tangle(s, e) {
  const n = Math.min(8, 5 + s.points);
  s.pins = ticks(n, (i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(e.rand() * i);
    [s.pins[i], s.pins[j]] = [s.pins[j], s.pins[i]];
  }
  s.picks = e.players.map(() => -1);
  s.wait = 0;
  s.idle = 0;
}
var unpick_default = {
  id: "unpick",
  title: "Unpick",
  how: "Exchange thread ends together until the loom has no crossings.",
  solo: "With a patient weaver",
  rules: "Tap two rows to exchange their right ends. Match the numbers on both sides. Another player can work on other rows at the same time.",
  ink: ink8,
  paper: paper8,
  accent: accent6,
  duration: 62,
  buttons: ["Pick row"],
  init(e) {
    const s = { points: 0 };
    tangle(s, e);
    return s;
  },
  bot(s, e, i) {
    if (i !== e.players.findIndex((p) => p.bot))
      return aim(965, 56);
    const k = s.picks[i];
    const target = k === -1 ? s.pins.findIndex((a, j) => a !== j) : s.pins[k];
    return aim(930, row(s.pins.length, target), s.idle > (k === -1 ? 6 : 0.87) && target >= 0);
  },
  step(s, e) {
    if (s.wait > 0) {
      if (!--s.wait)
        tangle(s, e);
      return;
    }
    s.idle += e.dt;
    const a = s.pins;
    for (const [i, p] of e.players.entries()) {
      if (!hit(p))
        continue;
      s.idle = 0;
      const prev = s.picks[i], next2 = index(p, a.length);
      if (prev === -1) {
        s.picks[i] = next2;
        continue;
      }
      ;
      [a[prev], a[next2]] = [a[next2], a[prev]];
      s.picks = s.picks.map((v) => v === prev || v === next2 ? -1 : v);
      if (!crosses(a)) {
        s.wait = 18;
        s.points++;
        break;
      }
    }
  },
  draw(c, s, e) {
    const n = s.pins.length, k = s.picks[e.me], at = index(e.players[e.me], n);
    text(c, s.wait ? "CLEAR" : crosses(s.pins) + "  CROSSINGS", 32, 43, 27, ink8);
    text(c, "CLOTH  " + s.points, 968, 43, 23, ink8, "right", true);
    line2(c, 32, 77, 968, 77, ink8);
    c.fillStyle = "#ccb2e555";
    c.fillRect(23, row(n, at) - 221 / n, 954, 442 / n);
    s.pins.forEach((left2, right2) => {
      const y0 = row(n, left2), y1 = row(n, right2), selected = k === right2;
      const shade = yarn[left2];
      for (let j = -4; j <= 4; j++) {
        const pts = ticks(41, (t) => {
          const u = t / 40;
          return [100 + 800 * u, y0 + (y1 - y0) * u * u * (3 - 2 * u) + j * 2.5 + 3 * Math.sin(25 * u + j * 0.7)];
        });
        path(c, pts, null, shade, selected ? 3 : 1.4);
      }
      badge(c, 73, y0, left2, paper8, shade, 21);
      circle(c, 73, y0, 22, null, shade);
      if (selected)
        circle(c, 929, y1, 30, null, ink8, 4);
      badge(c, 929, y1, left2, shade, "#fff", 21);
      if (left2 === right2)
        circle(c, 974, y1, 5, ink8);
    });
    s.picks.forEach((v, i) => {
      if (v < 0)
        return;
      const x = 855 - i * 39, y = row(n, v);
      badge(c, x, y, i, i === e.me ? ink8 : paper8, i === e.me ? "white" : ink8, 17);
    });
    text(c, k === -1 ? "Pick the first row" : "Pick another row to swap", 500, 599, 23, ink8, "center");
  },
  status(s, e) {
    return s.points + " clear \xB7 " + crosses(s.pins) + " crossings \xB7 " + (s.picks[e.me] < 0 ? "Tap a row" : "Tap a second row");
  }
};

// packages/deck-games/dist/src/rules/atelier/elbow.mjs
var paper9 = "#1528be";
var ink9 = "#fff9e9";
var accent7 = "#fff357";
var size = 103;
var left = 139.5;
var top = 119;
var X = (x) => left + (x + 0.5) * size;
var Y = (y) => top + (y + 0.5) * size;
var xy = (j) => [X(j % 7), Y(Math.floor(j / 7))];
function cell(p) {
  const x = Math.floor((p.x * 1e3 - left) / size), y = Math.floor((p.y * 625 - top) / size);
  return x >= 0 && x < 7 && y >= 0 && y < 4 ? y * 7 + x : -1;
}
function trace(s, tiles) {
  let x = 0, y = s.entry, d = 1;
  const route = [[left - 52, Y(y)]], touch = [];
  while (x >= 0 && x < 7 && y >= 0 && y < 4 && touch.length < 57) {
    const j = y * 7 + x;
    route.push([X(x), Y(y)]);
    touch.push(j);
    d = tiles[j] ? 3 - d : d ^ 1;
    x += [0, 1, 0, -1][d];
    y += [-1, 0, 1, 0][d];
  }
  route.push([X(x), Y(y)]);
  return { route, touch, exit: x + "," + y };
}
function board(s, e) {
  s.entry = Math.floor(e.rand() * 4);
  s.tiles = ticks(28, () => e.rand() < 0.5 ? 1 : 0);
  const initial = trace(s, s.tiles);
  const trial = s.tiles.slice();
  let goal = null;
  for (let i = 0; i < Math.min(5, s.points + 2); i++) {
    const { touch } = trace(s, trial);
    trial[touch[Math.floor(e.rand() * touch.length)]] ^= 1;
    const next2 = trace(s, trial);
    if (next2.exit !== initial.exit)
      goal = next2;
  }
  if (!goal) {
    const bounce = s.tiles.slice();
    const down = s.entry < 3;
    bounce[s.entry * 7] = down ? 1 : 0;
    bounce[(s.entry + (down ? 1 : -1)) * 7] = down ? 0 : 1;
    goal = trace(s, bounce);
    if (goal.exit === initial.exit) {
      bounce[s.entry * 7] ^= 1;
      if (s.entry > 0 && s.entry < 3)
        bounce[(s.entry - 1) * 7] = 1;
      goal = trace(s, bounce);
    }
  }
  s.goal = goal.exit;
  s.gate = goal.route.at(-1);
  s.hold = s.idle = 0;
}
var elbow_default = {
  id: "elbow-room",
  title: "Elbow Room",
  how: "Turn the mirrors to route a yellow ray into the open ring.",
  solo: "Solve with a helper",
  rules: "Tap a diagonal to flip it. Bend the yellow path from the filled dot to the empty ring. Keep it connected for half a second.",
  ink: ink9,
  paper: paper9,
  accent: accent7,
  duration: 60,
  buttons: ["Turn mirror"],
  init(e) {
    const s = { points: 0 };
    board(s, e);
    return s;
  },
  bot(s, e, i) {
    if (s.idle < 7 || i !== e.players.findIndex((p) => p.bot))
      return aim(950, 570);
    const { touch } = trace(s, s.tiles);
    const j = touch.find((q) => {
      const tmp = s.tiles.slice();
      tmp[q] ^= 1;
      return trace(s, tmp).exit === s.goal;
    }) ?? touch[Math.floor(touch.length / 2)];
    return aim(...xy(j), true);
  },
  step(s, e) {
    s.idle += e.dt;
    const touched = /* @__PURE__ */ new Set();
    e.players.forEach((p) => {
      const j = cell(p);
      if (j >= 0 && hit(p) && !touched.has(j)) {
        s.tiles[j] ^= 1;
        touched.add(j);
        s.idle = 0;
      }
    });
    if (trace(s, s.tiles).exit === s.goal)
      s.hold += e.dt;
    else
      s.hold = 0;
    if (s.hold >= 0.5) {
      s.points++;
      board(s, e);
    }
  },
  draw(c, s, e) {
    const { route } = trace(s, s.tiles);
    text(c, "ROUTES  " + s.points, 28, 32, 25, ink9, "left", true);
    text(c, s.hold ? "HOLD" : "TURN  /  90\xB0", 972, 32, 24, accent7, "right", true);
    for (let j = 0; j < 28; j++) {
      const [x2, y2] = xy(j), r2 = s.tiles[j] ? 35 : -35;
      c.fillStyle = "#263ccc";
      c.fillRect(x2 - 49, y2 - 49, 98, 98);
      line2(c, x2 - 35, y2 - r2, x2 + 35, y2 + r2, ink9, 7);
    }
    e.players.forEach((p, i) => {
      const j = cell(p);
      if (j < 0)
        return;
      const [x2, y2] = xy(j);
      if (e.me === i) {
        c.strokeStyle = accent7;
        c.lineWidth = 4;
        c.strokeRect(x2 - 48, y2 - 48, 96, 96);
      } else
        text(c, i + 1, x2 - 33, y2 - 32, 19, ink9);
    });
    c.lineJoin = "round";
    path(c, route, null, "#101b86", 17);
    path(c, route, null, accent7, 9);
    const at = e.t * 4 % (route.length - 1), k = Math.floor(at), r = at - k;
    const [a, b] = route[k], [x, y] = route[k + 1];
    circle(c, a + (x - a) * r, b + (y - b) * r, 11, ink9, paper9, 3);
    circle(c, ...route[0], 18, accent7);
    circle(c, ...s.gate, 30, s.hold ? accent7 : null, accent7, 5);
    if (!s.hold)
      circle(c, ...s.gate, 21, null, accent7, 2);
    bar(c, 0, 619, 1e3, 6, s.hold * 2, accent7, paper9);
  },
  status(s, e) {
    return s.points + " routes \xB7 " + (s.hold ? "Connected" : "Turn a mirror");
  }
};

// packages/deck-games/dist/src/rules/atelier/index.mjs
var atelier_default = [mobile_default, nib_default, light_default, slip_default, crease_default, estate_default, unpick_default, elbow_default];

// packages/deck-games/dist/src/rules/signal/tools.mjs
var TAU2 = Math.PI * 2;
var clamp2 = (x, a, b) => Math.min(b, Math.max(a, x));
var vec = (n, value = 0) => Array(n).fill(value);
var roll = (env, n) => Math.floor(env.rand() * n);
var score = (env) => ({ tick: 0, points: vec(env.players.length) });
var seat = (env) => clamp2(env.me | 0, 0, env.players.length - 1);
var pair = (i) => String(i).padStart(2, "0");
var press2 = (p) => p.tap || p.action >= 0;
var act = (action = -1, x = 0.5, y = 0.5) => ({ x, y, action, tap: false, down: false });
var localScore = (s, e) => "You " + s.points[seat(e)] + "  \xB7  Best " + Math.max(...s.points);
var page = (s, ticks2) => [Math.floor(Math.max(0, s.tick - 1) / ticks2), Math.max(0, s.tick - 1) % ticks2];
var ms = (ticks2) => (ticks2 > 0 ? "+" : "") + Math.round(ticks2 * 50) + " ms";
function label2(c, color, text2, x, y, size2 = 20, align = "left", font = "sans-serif", weight = 600) {
  c.font = weight + " " + size2 + "px " + font;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(String(text2), x, y);
}
function rect2(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function line3(c, color, x1, y1, x2, y2, w = 1) {
  c.lineWidth = w;
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
function dot2(c, color, x, y, r, stroke = 0) {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU2);
  if (stroke) {
    c.strokeStyle = color;
    c.lineWidth = stroke;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function heading(c, color, call, side) {
  label2(c, color, call, 32, 43, 32);
  label2(c, color, side, 966, 43, 20, "right", "monospace");
}
var listeners = /* @__PURE__ */ new WeakMap();
function chime(c, e, key, event, hz, duration = 0.11, type = "sine") {
  const before = listeners.get(c);
  const id = key + "-" + e.seed + "-" + event;
  const time = e.t ?? 0;
  if (before?.id === id && before.time <= time)
    return;
  const last = before && before.time <= time ? before.last : -1;
  const play = hz > 0 && time - last >= 0.095;
  listeners.set(c, { id, time, last: play ? time : last });
  if (play)
    e.tone?.(hz, duration, type, 0.043);
}

// packages/deck-games/dist/src/rules/signal/clocks.mjs
var night = "#0b1420";
var bone = "#f8f2db";
var sun2 = "#ffc849";
function eclipse(s, e) {
  s.goal = 50 + 10 * roll(e, 6);
  s.stop = vec(s.points.length, null);
  s.plan = s.points.map(() => s.goal + roll(e, 27) - 13);
}
var deadAir = {
  id: "dead-air",
  title: "Dead Air",
  how: "Stop a hidden clock as close as possible to the announced time.",
  solo: "Race an unseen clock",
  rules: "When the sun disappears, count the requested seconds and tap once. Land within a quarter second for three points, half a second for two, or one second for one.",
  paper: night,
  ink: bone,
  accent: sun2,
  duration: 60,
  buttons: ["Stop clock"],
  init(e) {
    const s = score(e);
    eclipse(s, e);
    return s;
  },
  step(s, e) {
    s.tick++;
    const [, age] = page(s, 200);
    if (!age && s.tick > 1)
      eclipse(s, e);
    if (age >= 32 && age < 156)
      e.players.forEach((p, i) => {
        if (s.stop[i] === null && press2(p))
          s.stop[i] = age - 32;
      });
    if (age === 156)
      s.stop.forEach((mark, i) => {
        if (mark === null)
          return;
        const delta = Math.abs(mark - s.goal);
        s.points[i] += delta <= 5 ? 3 : delta <= 10 ? 2 : delta <= 20 ? 1 : 0;
      });
  },
  bot(s, e, i) {
    return act(s.tick % 200 === 32 + s.plan[i] ? 0 : -1);
  },
  draw(c, s, e) {
    const [round, age] = page(s, 200), mine = seat(e), result2 = age >= 156, wait = age < 32;
    const call = wait ? "Count when the sun goes out" : result2 ? "Drift from target" : s.stop[mine] === null ? "Count now \xB7 tap to stop" : "Time sealed";
    heading(c, bone, call, "ORBIT  " + pair(round + 1) + " / 06");
    const x = 340, y = 329;
    for (let i = 0; i < 90; i++) {
      const a = i * TAU2 / 90, l = 198 + (i % 5 ? 12 : 28);
      line3(c, i % 5 ? "#354757" : bone, x + 191 * Math.cos(a), y + 191 * Math.sin(a), x + l * Math.cos(a), y + l * Math.sin(a), 1.4);
    }
    dot2(c, sun2, x, y, 175, 2);
    if (wait || result2) {
      c.save();
      c.beginPath();
      c.arc(x, y, 169, 0, TAU2);
      c.clip();
      for (let i = -160; i < 165; i += 9)
        rect2(c, sun2, x - 175, y + i, 350, Math.max(1, 4.2 + i / 60));
      c.restore();
    }
    rect2(c, night, 166, 267, 350, 124);
    label2(c, wait || result2 ? bone : sun2, (s.goal / 20).toFixed(1) + "s", x, y + 5, 92, "center", "serif", 400);
    label2(c, bone, result2 ? "OFFSET" : "SCORE", 940, 108, 18, "right", "monospace");
    const n = s.points.length, dy = Math.min(56, 406 / n);
    s.points.forEach((points, i) => {
      const cy = 325 + dy * (i - (n - 1) / 2);
      const col = i === mine ? sun2 : bone;
      line3(c, "#526373", 622, cy + dy / 2, 940, cy + dy / 2);
      label2(c, col, i === mine ? "YOU" : "P " + (i + 1), 624, cy, 22, "left", "monospace");
      label2(c, col, result2 ? s.stop[i] === null ? "\u2014" : ms(s.stop[i] - s.goal) : points, 936, cy, 25, "right", "monospace");
    });
    label2(c, sun2, result2 ? round === 5 ? "Final eclipse" : "Next eclipse shortly" : "One stop per eclipse", 620, 559, 21);
    chime(c, e, "dead-air", round * 3 + (wait ? 0 : result2 ? 2 : 1), wait ? 0 : result2 ? 440 : 165, 0.19);
  },
  status(s, e) {
    const a = page(s, 200)[1], at = s.stop[seat(e)];
    const message = a < 32 ? "Wait for darkness" : a >= 156 ? at === null ? "Missed" : ms(at - s.goal) : at === null ? "Count now" : "Stopped";
    return s.goal / 20 + " s  \xB7  " + message + "  \xB7  " + localScore(s, e);
  }
};
var chalk2 = "#f4f1dd";
var blue = "#102694";
var pulse = "#ff562d";
var slot = 30;
function turn(s) {
  const n = s.points.length, [k, age] = page(s, slot), index2 = k % n;
  const dir = Math.floor(k / n) % 2 ? -1 : 1;
  return { k, age, dir, active: dir === 1 ? index2 : n - 1 - index2 };
}
var baton = {
  id: "turnstile",
  title: "Turnstile",
  how: "Catch a passing hand before it leaves your arc and keep the chain alive.",
  solo: "Pass with three partners",
  rules: "Tap when the hand enters the orange arc at your number. A miss breaks the shared streak. The hand reverses at the end of each lap.",
  paper: chalk2,
  ink: blue,
  accent: pulse,
  duration: 60,
  buttons: ["Catch"],
  bots: 3,
  init(e) {
    return { ...score(e), hit: false, chain: 0, best: 0, missed: false, aim: 16 };
  },
  step(s, e) {
    s.tick++;
    const { age, active } = turn(s);
    if (!age) {
      s.missed = s.tick > 1 && !s.hit;
      if (s.missed)
        s.chain = 0;
      s.hit = false;
      s.aim = roll(e, 9) === 0 ? 31 : 11 + roll(e, 13);
    }
    if (!s.hit && age >= 7 && press2(e.players[active])) {
      s.hit = true;
      s.points[active]++;
      s.best = Math.max(s.best, ++s.chain);
    }
    if (age === slot - 1 && !s.hit) {
      s.missed = true;
      s.chain = 0;
    }
  },
  bot(s, e, i) {
    return act(turn(s).active === i && page(s, slot)[1] + 1 === s.aim ? 0 : -1);
  },
  draw(c, s, e) {
    const { k, age, active, dir } = turn(s), mine = seat(e), n = s.points.length, da = TAU2 / n;
    const a = da * (active + (dir === 1 ? age / slot : 1 - age / slot)) - Math.PI / 2;
    const x = 338, y = 313;
    dot2(c, blue, x, y, 265, 2);
    for (let j = 0; j < 90; j++) {
      const b = j * TAU2 / 90;
      line3(c, blue, x + 251 * Math.cos(b), y + 251 * Math.sin(b), x + 261 * Math.cos(b), y + 261 * Math.sin(b));
    }
    for (let i = 0; i < n; i++) {
      const b = da * i - Math.PI / 2, m = b + da / 2;
      const selected = i === active;
      const l = b + (selected && dir === 1 ? da * 7 / slot : 0), r = b + da - (selected && dir < 0 ? da * 7 / slot : 0);
      c.beginPath();
      c.arc(x, y, 200, l + 0.017, r - 0.017);
      c.strokeStyle = selected && !s.hit ? pulse : blue;
      c.lineWidth = selected ? 82 : 64;
      c.stroke();
      const tx = x + 200 * Math.cos(m), ty = y + 200 * Math.sin(m);
      if (i === mine)
        dot2(c, chalk2, tx, ty, 28);
      label2(c, i === mine ? blue : chalk2, i + 1, tx, ty, 32, "center");
    }
    line3(c, blue, x, y, x + 148 * Math.cos(a), y + 148 * Math.sin(a), 3);
    dot2(c, blue, x, y, 71);
    label2(c, chalk2, s.chain, x, y + 1, 55, "center");
    dot2(c, chalk2, x + 247 * Math.cos(a), y + 247 * Math.sin(a), 16);
    dot2(c, pulse, x + 247 * Math.cos(a), y + 247 * Math.sin(a), 12);
    label2(c, blue, "YOU  " + (mine + 1), 667, 110, 27, "left", "monospace");
    const urgency = s.hit ? "Caught" : active === mine ? age < 7 ? "Ready" : "Tap now" : "Watch " + (active + 1);
    label2(c, blue, urgency, 660, 218, 62);
    label2(c, blue, dir === 1 ? "Clockwise" : "Reverse", 665, 286, 26);
    rect2(c, blue, 667, 333, 272, 2);
    label2(c, blue, "Best chain   " + s.best, 667, 385, 26);
    label2(c, blue, "Your hits    " + s.points[mine], 667, 435, 26);
    label2(c, blue, s.missed && !s.hit ? "Chain broken" : "Keep it moving", 667, 537, 23, "left", "serif", 400);
    chime(c, e, "turnstile", k * 2 + Number(s.hit), s.hit ? 220 * Math.pow(2, active % 7 / 7) : 0, 0.14, "triangle");
  },
  status(s, e) {
    return "You " + (seat(e) + 1) + "  \xB7  " + (s.hit ? "Caught" : "Turn " + (turn(s).active + 1)) + "  \xB7  Chain " + s.chain + "  \xB7  Best " + s.best;
  }
};
var sea3 = "#063d3d";
var foam2 = "#d7faed";
var lemon = "#d9fa40";
var times = [15, 30, 45];
function mail(s, e) {
  s.arrive = 60 + roll(e, 26);
  s.sent = s.points.map(() => null);
  s.plan = s.points.map(() => [roll(e, 3), roll(e, 25) - 12]);
}
var futurePost = {
  id: "future-post",
  title: "Future Post",
  how: "Choose a travel time and send a note to an opening in the future.",
  solo: "Deliver ten notes",
  rules: "Launch once per gate using a flight time close to the countdown. A note earns two points within 0.15 s and one within 0.4 s. Tapping the track launches a 1.5 s note.",
  paper: sea3,
  ink: foam2,
  accent: lemon,
  duration: 60,
  buttons: ["0.75 s", "1.5 s", "2.25 s"],
  init(e) {
    const s = score(e);
    mail(s, e);
    return s;
  },
  step(s, e) {
    s.tick++;
    const age = page(s, 120)[1];
    if (!age && s.tick > 1)
      mail(s, e);
    e.players.forEach((p, i) => {
      if (!s.sent[i] && age < s.arrive && press2(p)) {
        const travel = times[p.action] ?? 30;
        s.sent[i] = { from: age, to: age + travel };
      }
      const parcel = s.sent[i];
      if (parcel && age === parcel.to) {
        const err = Math.abs(parcel.to - s.arrive);
        s.points[i] += err <= 3 ? 2 : err <= 8 ? 1 : 0;
      }
    });
  },
  bot(s, e, i) {
    const [option, bias] = s.plan[i];
    return act(s.tick % 120 === s.arrive - times[option] + bias ? option : -1);
  },
  draw(c, s, e) {
    const [round, age] = page(s, 120), mine = seat(e), n = s.points.length, wait = s.arrive - age;
    const mineSent = s.sent[mine], late = wait < -8;
    heading(c, foam2, !mineSent ? wait > 0 ? "Choose a flight time" : "Gate closed" : age >= mineSent.to ? "Delivered" : late ? "Too late" : "In transit", "GATE  " + pair(round + 1) + " / 10");
    const open = Math.abs(wait) <= 8;
    label2(c, lemon, wait >= 0 ? (wait / 20).toFixed(2) + " s" : open ? "OPEN" : "CLOSED", 36, 139, 67, "left", "monospace");
    label2(c, foam2, "ARRIVE  \xB1 0.40 s", 957, 138, 27, "right", "monospace");
    const dy = 356 / n;
    rect2(c, open ? lemon : "#376666", 740, 211, 12, 356);
    for (let i = 0; i < n; i++) {
      const y = 211 + (i + 0.5) * dy, m = s.sent[i], col = i === mine ? lemon : foam2;
      line3(c, "#55807a", 111, y, 740, y, 1.5);
      for (let j = 0; j <= 25; j++)
        line3(c, foam2, 111 + j * 24, y - 3, 111 + j * 24, y + 3);
      label2(c, col, i === mine ? "YOU" : i + 1, 43, y, 22, "left", "monospace");
      if (m) {
        const travel = m.to - m.from;
        const x = 111 + 632 * clamp2((age - m.from) / travel, 0, 1);
        rect2(c, col, x - 21, y - 11, 42, 22);
        line3(c, sea3, x - 21, y - 11, x, y + 3, 1.5);
        line3(c, sea3, x + 21, y - 11, x, y + 3, 1.5);
        const err = m.to - s.arrive;
        const value = late && m.to > age ? "Too late" : age >= m.to ? (Math.abs(err) <= 8 ? "+" + (Math.abs(err) <= 3 ? 2 : 1) + "  " : "") + ms(err) : (travel / 20).toFixed(2) + " s";
        label2(c, col, value, 960, y, 20, "right", "monospace");
      } else
        label2(c, col, wait > 0 ? "\xB7" : "\u2014", 960, y, 21, "right");
    }
    const delivered = mineSent && age >= mineSent.to;
    chime(c, e, "post", round * 3 + (delivered ? 2 : mineSent ? 1 : 0), delivered ? Math.abs(mineSent.to - s.arrive) <= 8 ? 578 : 130 : mineSent ? 269 : 0, 0.12);
  },
  status(s, e) {
    const age = page(s, 120)[1], mine = s.sent[seat(e)];
    return (mine ? age >= mine.to ? ms(mine.to - s.arrive) : age > s.arrive + 8 ? "Too late" : "In flight" : age >= s.arrive ? "Missed" : "Ready to send") + "  \xB7  " + localScore(s, e);
  }
};

// packages/deck-games/dist/src/rules/signal/score.mjs
var plum = "#381637";
var cream2 = "#ffeada";
var rouge = "#c93536";
var pitch = [196, 294, 392];
var names = ["Low", "Mid", "High"];
function glyph(c, index2, x, y, r, col) {
  if (index2 === 0)
    dot2(c, col, x, y, r);
  else if (index2 === 1)
    rect2(c, col, x - r, y - r, 2 * r, 2 * r);
  else if (index2 === 2) {
    c.beginPath();
    c.moveTo(x, y - r * 1.2);
    c.lineTo(x + r * 1.1, y + r);
    c.lineTo(x - r * 1.1, y + r);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  } else
    dot2(c, col, x, y, r * 0.9, 2);
}
function blank(s, e) {
  s.author = (s.author + 1) % s.points.length;
  s.song = [];
  s.lines = s.points.map(() => []);
  s.plan = s.points.map(() => roll(e, 5) === 0 ? roll(e, 3) : -1);
  s.built = 0;
}
var isRight = (s, i) => s.lines[i].length === 3 && s.lines[i].every((v, k) => v === s.song[2 - k]);
var palinode = {
  id: "palinode",
  title: "Palinode",
  how: "One composer sends three notes and the others play them backward.",
  solo: "Trade phrases with a partner",
  rules: "The composer chooses three notes and the clock fills any blanks. Watch the replay, then enter all three backward. Score one for a correct answer and reward the composer if they supplied all three.",
  paper: cream2,
  ink: plum,
  accent: rouge,
  duration: 60,
  buttons: names,
  init(e) {
    const s = { ...score(e), author: 0 };
    blank(s, e);
    return s;
  },
  step(s, e) {
    s.tick++;
    const [, age] = page(s, 200);
    if (age === 0 && s.tick > 1)
      blank(s, e);
    if (age === 66)
      while (s.song.length < 3)
        s.song.push(roll(e, 3));
    e.players.forEach((p, i) => {
      if (!press2(p))
        return;
      const note = p.action >= 0 ? p.action : clamp2(Math.floor(p.x * 3), 0, 2);
      if (i === s.author && age < 66 && s.song.length < 3) {
        s.song.push(note);
        s.built++;
      }
      if (i !== s.author && age >= 102 && age < 174 && s.lines[i].length < 3)
        s.lines[i].push(note);
    });
    if (age === 174) {
      for (let i = 0; i < s.points.length; i++)
        if (i !== s.author && isRight(s, i)) {
          s.points[i]++;
          if (s.built === 3)
            s.points[s.author]++;
        }
    }
  },
  bot(s, e, i) {
    const [, a] = page(s, 200);
    if (i === s.author && [10, 28, 46].includes(a))
      return act(roll(e, 3));
    const k = [116, 134, 152].indexOf(a);
    if (i !== s.author && k >= 0)
      return act((s.song[2 - k] + (s.plan[i] === k ? 1 : 0)) % 3);
    return act();
  },
  draw(c, s, e) {
    const [round, age] = page(s, 200), mine = seat(e), author = s.author === mine;
    const stage = age < 66 ? 0 : age < 102 ? 1 : age < 174 ? 2 : 3;
    const beat = stage === 1 ? Math.floor((age - 66) / 12) : -1;
    const call = [author ? "Compose three notes" : "Watch composer " + (s.author + 1), "Hear the phrase", author ? "Listen for the return" : "Play it backward", "Read the return"][stage];
    heading(c, plum, call, "BAR  " + pair(round + 1) + " / 06");
    const end = [66, 102, 174, 200][stage], start = [0, 66, 102, 174][stage];
    rect2(c, rouge, 33, 80, 934 * (end - age) / (end - start), 5);
    const input = stage === 0 || stage === 1 ? s.song : stage === 2 && !author ? s.lines[mine] : [...s.song].reverse();
    for (let i = 0; i < 3; i++) {
      const x = 184 + i * 316, y = 199, col = i === beat ? rouge : plum;
      rect2(c, col, x - 149, y - 90, 298, 180);
      glyph(c, input[i], x, y, i === beat ? 61 : 46, cream2);
      label2(c, cream2, stage === 2 || stage === 3 ? "\u2190" : "\u2192", x + 108, y, 30, "center");
      glyph(c, i, x - 49, y + 121, 10, plum);
      label2(c, plum, names[i], x + 9, y + 121, 23, "center");
    }
    const n = s.points.length, dx = 924 / n;
    for (let i = 0; i < n; i++) {
      const x = 38 + dx * (i + 0.5), col = i === mine ? rouge : plum;
      const marks = i === s.author ? s.song : s.lines[i];
      line3(c, col, x - dx * 0.46, 374, x + dx * 0.46, 374, i === mine ? 5 : 1);
      label2(c, col, i === mine ? "YOU" : "P " + (i + 1), x, 410, 22, "center", "monospace");
      for (let k = 0; k < 3; k++) {
        const visible = stage === 3 || i === mine || i === s.author && stage < 2;
        if (visible)
          glyph(c, marks[k], x + (k - 1) * 32, 467, 11, col);
        else
          dot2(c, col, x + (k - 1) * 32, 467, marks[k] === void 0 ? 2 : 6);
      }
      const outcome = i === s.author ? stage === 3 && s.built < 3 ? "Auto" : "Lead" : stage === 3 ? isRight(s, i) ? "+1" : "Miss" : marks.length + " / 3";
      label2(c, col, outcome, x, 527, 22, "center");
      label2(c, col, s.points[i] + (s.points[i] === 1 ? " pt" : " pts"), x, 574, 18, "center", "monospace");
    }
    const event = stage === 1 ? beat : input.length;
    const hz = stage === 0 ? pitch[s.song.at(-1)] : stage === 1 ? pitch[s.song[beat]] : stage === 2 && !author ? pitch[input.at(-1)] : 0;
    chime(c, e, "palinode", [round, stage, event].join("."), hz, 0.17);
  },
  status(s, e) {
    const i = seat(e), age = page(s, 200)[1], a = i === s.author;
    const phase = age < 66 ? a ? "Write " + s.song.length + "/3" : "Listen" : age < 102 ? "Replay" : age < 174 ? a ? "Wait" : "Reverse " + s.lines[i].length + "/3" : a ? "Done" : isRight(s, i) ? "Correct" : "Missed";
    return phase + "  \xB7  " + localScore(s, e);
  }
};
var iron = "#20231f";
var card = "#e7e9d9";
var red3 = "#b42e16";
function graph(s, e) {
  const rotate = roll(e, 8);
  s.target = s.points.map((_, i) => (rotate + Math.floor(8 * i / s.points.length)) % 8);
  s.track = s.target.map((v) => (v + 1 + roll(e, 7)) % 8);
  s.held = 0;
  s.lock = false;
}
var ratchet = {
  id: "ratchet-choir",
  title: "Ratchet Choir",
  how: "Slide your punch card until every note lines up with its socket.",
  solo: "Tune a mechanical quartet",
  rules: "Shift your solid dot into its ring, using the arrows or a tap on either side. Each match earns one point when the bar closes. Lock every row for one second to double it.",
  paper: card,
  ink: iron,
  accent: red3,
  duration: 64,
  buttons: ["Shift left", "Shift right"],
  bots: 3,
  init(e) {
    const s = score(e);
    graph(s, e);
    return s;
  },
  step(s, e) {
    s.tick++;
    const [, age] = page(s, 160);
    if (age === 0 && s.tick > 1)
      graph(s, e);
    if (!s.lock && age < 137) {
      e.players.forEach((p, i) => {
        if (!press2(p))
          return;
        const left2 = p.action === 0 || p.action < 0 && p.x < 0.5;
        s.track[i] = (s.track[i] + (left2 ? 7 : 1)) % 8;
      });
      s.held = s.track.every((v, i) => v === s.target[i]) ? s.held + 1 : 0;
      if (s.held >= 20)
        s.lock = true;
    }
    if (age === 137)
      s.track.forEach((v, i) => {
        if (v === s.target[i])
          s.points[i] += s.lock ? 2 : 1;
      });
  },
  bot(s, e, i) {
    const go = (s.target[i] - s.track[i] + 8) % 8;
    return act(go && s.tick % 12 === i && page(s, 160)[1] > 12 ? go <= 4 ? 1 : 0 : -1);
  },
  draw(c, s, e) {
    const [round, age] = page(s, 160), mine = seat(e), n = s.points.length, dy = 414 / n;
    const cursor = Math.floor(age / 10) % 8;
    const x = (k) => 177 + 90 * k;
    heading(c, iron, s.lock ? "Octave locked \xD7 2" : age >= 137 ? "Bar closed" : "Put your dot in the ring", "SCORE  " + pair(round + 1) + " / 08");
    for (let k = 0; k < 8; k++)
      label2(c, iron, pair(k + 1), x(k), 96, 18, "center", "monospace");
    rect2(c, "#c5cbb7", x(cursor) - 43, 117, 86, 414);
    for (let i = 0; i < n; i++) {
      const y = 117 + (i + 0.5) * dy;
      if (i === mine)
        rect2(c, "#fffdf0", 32, y - dy * 0.46, 932, dy * 0.92);
      label2(c, i === mine ? red3 : iron, i === mine ? "YOU" : pair(i + 1), 60, y, 22, "left", "monospace");
      line3(c, iron, 34, y + dy / 2, 966, y + dy / 2);
      line3(c, iron, 148, y, 833, y);
      for (let k2 = 0; k2 < 8; k2++)
        dot2(c, iron, x(k2), y, k2 === cursor ? 6 : 2);
      const k = s.track[i], matched = k === s.target[i];
      dot2(c, iron, x(s.target[i]), y, 19, 2.7);
      dot2(c, matched ? iron : red3, x(k), y, k === cursor ? 16 : 13);
      label2(c, iron, matched ? "\u2713" : s.points[i], 921, y, 23, "center");
    }
    const count = s.track.filter((v, i) => s.target[i] === v).length;
    label2(c, iron, count + " / " + n + " matched", 40, 578, 21, "left", "monospace");
    rect2(c, iron, 267, 567, 675, 15);
    rect2(c, red3, 267, 567, 675 * (s.held ? s.held / 20 : clamp2((137 - age) / 137, 0, 1)), 15);
    const index2 = s.track.indexOf(cursor);
    chime(c, e, "ratchet", Math.floor(Math.max(0, s.tick - 1) / 10), index2 < 0 ? 0 : 165 * 2 ** (index2 / 7), 0.14, "triangle");
  },
  status(s, e) {
    const i = seat(e);
    return (s.lock ? "All locked" : s.track[i] === s.target[i] ? "Hold" : "From " + (s.track[i] + 1) + " to " + (s.target[i] + 1)) + "  \xB7  " + localScore(s, e);
  }
};
var mint = "#a8fbdb";
var deep = "#03243a";
var violet = "#d0a7ff";
function pipes(s, e) {
  const first = roll(e, 8);
  s.targets = s.points.map((_, i) => (first + 3 * i) % 8);
  s.levels = s.levels.map((v, i) => v === s.targets[i] ? (v + 3) % 8 : v);
  s.streak = 0;
  s.success = false;
  s.hitAt = -1;
}
var freqs = [130.81, 164.81, 196, 246.94, 261.63, 329.63, 392, 493.88];
var bellows = {
  id: "bellows",
  title: "Bellows",
  how: "Tune the pipes and hold a chord together until the sound takes root.",
  solo: "Tune with two partners",
  rules: "Drag up or down to place your violet reed on its white line, or use the buttons. Hold all reeds together for 1.5 seconds for a bonus. Only the first successful lock counts each round.",
  paper: deep,
  ink: mint,
  accent: violet,
  duration: 63,
  buttons: ["Lower", "Raise"],
  bots: 2,
  init(e) {
    const s = { ...score(e), levels: vec(e.players.length, 3), last: vec(e.players.length, null), hits: 0 };
    pipes(s, e);
    return s;
  },
  step(s, e) {
    s.tick++;
    const [, age] = page(s, 140);
    if (age === 0 && s.tick > 1)
      pipes(s, e);
    if (s.success)
      return;
    e.players.forEach((p, i) => {
      const y = clamp2(Math.floor((540 - p.y * 625) / 52), 0, 7);
      if (p.action >= 0)
        s.levels[i] = clamp2(s.levels[i] + (p.action === 1 ? 1 : -1), 0, 7);
      else if (p.down || p.tap || s.last[i] !== null && s.last[i] !== y)
        s.levels[i] = y;
      s.last[i] = y;
    });
    const all = s.targets.every((v, i) => v === s.levels[i]);
    s.streak = all ? s.streak + 1 : 0;
    if (s.streak >= 30) {
      s.success = true;
      s.hits++;
      s.hitAt = age;
    }
    if (s.success || age === 139)
      s.points.forEach((_, i) => {
        if (s.levels[i] === s.targets[i])
          s.points[i] += s.success ? 2 : 1;
      });
  },
  bot(s, e, i) {
    const n = s.levels[i], t = s.targets[i];
    return act(n !== t && page(s, 140)[1] > 6 && s.tick % 6 === i % 6 ? n < t ? 1 : 0 : -1);
  },
  draw(c, s, e) {
    const [round, age] = page(s, 140), n = s.points.length, mine = seat(e), dx = 884 / n;
    heading(c, mint, s.success ? "Chord held" : s.streak ? "Hold the chord" : "Tune to the white lines", "CHORD  " + (round + 1) + " / 9");
    const y = (k) => 514 - k * 52;
    for (let k = 0; k < 8; k++) {
      label2(c, mint, k + 1, 33, y(k), 18, "center", "monospace");
      line3(c, "#2b535a", 60, y(k), 940, y(k));
    }
    for (let i = 0; i < n; i++) {
      const x = 58 + (i + 0.5) * dx, w = dx * 0.4, level = s.levels[i], target = s.targets[i];
      const tone = y(level), locked = level === target, col = locked ? mint : violet;
      label2(c, i === mine ? violet : mint, i === mine ? "YOU" : i + 1, x, 99, 23, "center");
      line3(c, "#498491", x - w, 121, x - w, 541);
      line3(c, "#498491", x + w, 121, x + w, 541);
      c.beginPath();
      for (let k = 0; k <= 120; k++) {
        const r = k / 120;
        const xx = x + w * 0.68 * Math.sin(r * TAU2 * (level + 1)) * (locked ? 0.85 : 0.37 + 0.18 * Math.sin(s.tick / 2));
        if (k === 0)
          c.moveTo(xx, 540);
        else
          c.lineTo(xx, 540 - r * (540 - tone));
      }
      c.strokeStyle = col;
      c.lineWidth = 2;
      c.stroke();
      rect2(c, "#ffffff", x - w, y(target) - 2, w * 2, 4);
      dot2(c, col, x, tone, 15);
      if (locked)
        dot2(c, mint, x, tone, 23 + 4 * s.streak / 30, 2);
      label2(c, deep, level + 1, x, tone, 18, "center");
    }
    rect2(c, "#3a5a6a", 58, 570, 884, 12);
    rect2(c, s.success || s.streak ? mint : violet, 58, 570, 884 * (s.streak ? s.streak / 30 : (140 - age) / 140), 12);
    const phrase = Math.floor((age - s.hitAt) / 5);
    const note = s.success ? s.targets[(phrase + mine) % n] : s.levels[mine];
    const event = s.success ? "chord" + phrase : "reed" + note;
    chime(c, e, "bellows", round + "-" + event, s.success && phrase >= 4 ? 0 : freqs[note], 0.16);
  },
  status(s, e) {
    const i = seat(e);
    return "Reed " + (s.levels[i] + 1) + " \u2192 " + (s.targets[i] + 1) + "  \xB7  Chords " + s.hits + " / 9  \xB7  " + localScore(s, e);
  }
};

// packages/deck-games/dist/src/rules/signal/cuts.mjs
var film = "#1d151a";
var stock = "#f6edca";
var lamp = "#fe6d47";
function shoot(s, e) {
  const n = s.points.length;
  s.order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = roll(e, i + 1);
    [s.order[i], s.order[j]] = [s.order[j], s.order[i]];
  }
  s.first = roll(e, 2) === 0;
  s.picks = vec(n, -1);
  s.delay = s.points.map(() => roll(e, 20));
}
var right = (s) => s.first ? s.order[0] : s.order.at(-1);
var ends = (k, n) => 14 + Math.floor(60 * k / n);
var shutterOrder = {
  id: "afterimage",
  title: "Afterimage",
  how: "Watch the shutters, then identify which one opened first or last.",
  solo: "Read four exposures",
  rules: "Watch the numbered shutters open in sequence. When the question appears, tap a strip or use Previous and Next to mark your answer. Each correct pick earns one point.",
  paper: film,
  ink: stock,
  accent: lamp,
  duration: 60,
  buttons: ["Previous", "Next"],
  bots: 3,
  init(e) {
    const s = score(e);
    shoot(s, e);
    return s;
  },
  step(s, e) {
    s.tick++;
    const age = page(s, 150)[1], n = s.points.length;
    if (!age && s.tick > 1)
      shoot(s, e);
    if (age >= 80 && age < 128)
      e.players.forEach((p, i) => {
        if (!press2(p))
          return;
        if (p.action < 0)
          s.picks[i] = clamp2(Math.floor(p.x * n), 0, n - 1);
        else if (s.picks[i] < 0)
          s.picks[i] = p.action === 0 ? n - 1 : 0;
        else
          s.picks[i] = (s.picks[i] + (p.action === 0 ? -1 : 1) + n) % n;
      });
    if (age === 128)
      s.picks.forEach((k, i) => {
        if (k === right(s))
          s.points[i]++;
      });
  },
  bot(s, e, i) {
    const go = s.tick % 150 === 89 + s.delay[i], n = s.points.length;
    const target = (right(s) + (s.delay[i] % 5 === 0 ? 1 : 0)) % n;
    return { ...act(-1, (target + 0.5) / n), tap: go };
  },
  draw(c, s, e) {
    const [round, age] = page(s, 150), n = s.points.length, mine = seat(e), dx = 1e3 / n;
    const ask = age >= 80 && age < 128, answer = age >= 128;
    const prompt = ask ? s.first ? "Which opened first?" : "Which opened last?" : answer ? (s.first ? "First" : "Last") + " exposure  " + pair(right(s) + 1) : "Watch the order";
    heading(c, stock, prompt, "REEL  " + pair(round + 1) + " / 08");
    const key = answer ? right(s) : s.picks[mine];
    let opened = 0;
    for (let i = 0; i < n; i++) {
      const x = dx * i + 5, w = dx - 10, y = 132, h = 337, k = s.order.indexOf(i), at = age - ends(k, n);
      const on = at >= 0;
      if (on)
        opened++;
      const select = i === key, light = select ? lamp : stock;
      rect2(c, light, x, y - 43, w, h + 91);
      label2(c, film, pair(i + 1), x + w / 2, y - 20, 25, "center", "monospace");
      rect2(c, film, x, y, w, h);
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      if (on) {
        rect2(c, at < 4 ? "#ff8a66" : "#b49981", x, y, w, h);
        for (let j = 0; j < 20; j++)
          dot2(c, film, x + w * 0.5, y + 130 + i % 3 * 37, 8 + j * (w + 110) / 31, 2);
        e.video?.(i, x, y, w, h);
        rect2(c, stock, x, y, w, Math.max(0, 1 - at / 4) * h);
      } else {
        for (let j = -h; j < w; j += 11)
          line3(c, "#654545", x + j, y, x + j + h, y + h);
      }
      c.restore();
      if (answer)
        label2(c, film, "#" + (k + 1), x + w / 2, 493, 21, "center", "monospace");
      else
        for (let j = 0; j < 4; j++)
          rect2(c, film, x + w * (0.125 + j * 0.25) - 5, 487, 10, 13);
      if (ask && select)
        rect2(c, lamp, x, 525, w, 9);
    }
    const message = answer ? s.picks[mine] === right(s) ? "Correct  +1" : "Your pick  " + (s.picks[mine] < 0 ? "\u2014" : pair(s.picks[mine] + 1)) : ask ? "Select a strip" : "Hold your pick";
    label2(c, stock, message, 31, 575, 24);
    if (ask) {
      rect2(c, stock, 344, 572, 610, 3);
      rect2(c, lamp, 344, 565, 610 * (128 - age) / 48, 16);
    } else {
      const width = 580 / n;
      for (let i = 0; i < n; i++) {
        const x = 384 + width * (i + 0.5);
        label2(c, i === mine ? lamp : stock, i + 1 + "\xB7" + s.points[i], x, 576, 19, "center", "monospace");
      }
    }
    chime(c, e, "afterimage", round * 10 + opened, opened ? 233 + 18 * opened : 0, 0.052, "triangle");
  },
  status(s, e) {
    const age = page(s, 150)[1], pick = s.picks[seat(e)];
    const q = age < 80 ? "Watch" : (s.first ? "First" : "Last") + (age >= 128 ? " was " + (right(s) + 1) : " \xB7 Pick " + (pick < 0 ? "\u2014" : pick + 1));
    return q + "  \xB7  " + localScore(s, e);
  }
};
var rose = "#ffcee2";
var wine2 = "#42172e";
var jade = "#006250";
function bids(s, e) {
  s.claims = vec(s.points.length, false);
  s.plan = s.points.map(() => [8 + roll(e, 44), roll(e, 100)]);
  s.winner = -1;
  s.paid = 0;
}
var silentAuction = {
  id: "silence-auction",
  title: "Silence Auction",
  how: "Collect a growing prize by being the only voice at the deadline.",
  solo: "Outwait two bidders",
  rules: "Claim the pot or withdraw until the bar closes. If exactly one player claims, they win it all. Two or more claims add one point to the next pot and silence adds two.",
  paper: rose,
  ink: wine2,
  accent: jade,
  duration: 60,
  buttons: ["Claim", "Withdraw"],
  bots: 2,
  init(e) {
    const s = { ...score(e), pot: 2 };
    bids(s, e);
    return s;
  },
  step(s, e) {
    s.tick++;
    const age = page(s, 100)[1];
    if (!age && s.tick > 1)
      bids(s, e);
    if (age < 74)
      e.players.forEach((p, i) => {
        if (press2(p))
          s.claims[i] = p.action === 0 ? true : p.action === 1 ? false : !s.claims[i];
      });
    if (age === 74) {
      const n = s.claims.filter(Boolean).length;
      if (n === 1) {
        s.winner = s.claims.indexOf(true);
        s.paid = s.pot;
        s.points[s.winner] += s.pot;
        s.pot = 2;
      } else
        s.pot += n ? 1 : 2;
    }
  },
  bot(s, e, i) {
    const [when, risk] = s.plan[i], a = s.tick % 100, n = s.claims.filter(Boolean).length;
    if (a === when && risk < (n === 0 ? 68 : 16) + Math.min(17, s.pot * 2))
      return act(0);
    if (a === when + 17 && s.claims[i] && n > 1 && risk >= 25)
      return act(1);
    return act();
  },
  draw(c, s, e) {
    const [round, age] = page(s, 100), mine = seat(e), n = s.points.length, closed = age >= 74;
    const count = s.claims.filter(Boolean).length;
    const outcome = s.winner >= 0 ? s.winner === mine ? "You win" : "Player " + (s.winner + 1) + " wins" : count ? "Collision  +1" : "Silence  +2";
    const call = closed ? outcome : s.claims[mine] ? "You have claimed" : "Claim or wait";
    heading(c, wine2, call, "LOT  " + pair(round + 1) + " / 12");
    const tint = count === 1 ? jade : wine2;
    const left2 = closed ? 0 : 1 - age / 74;
    rect2(c, wine2, 33, 87, 934, 2);
    rect2(c, tint, 33, 79, 934 * left2, 18);
    const cx = 273, cy = 348;
    for (let p = 0; p < 2; p++) {
      c.beginPath();
      for (let j = 0; j <= 600; j++) {
        const a = j * TAU2 / 600, r = 180 + 35 * Math.sin(23 * a + (p ? 1 : -1) * (round + age * 0.019));
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        if (!j)
          c.moveTo(x, y);
        else
          c.lineTo(x, y);
      }
      c.strokeStyle = p ? tint : wine2;
      c.lineWidth = 1.5;
      c.stroke();
    }
    label2(c, wine2, s.paid || s.pot, cx, cy - 7, s.pot >= 10 || s.paid >= 10 ? 137 : 172, "center", "serif", 400);
    label2(c, wine2, s.paid ? "PAID" : closed ? "NEXT POT" : "POT", cx, cy + 94, 20, "center", "monospace");
    const dy = Math.min(53, 379 / n);
    for (let i = 0; i < n; i++) {
      const y = 348 + (i - (n - 1) / 2) * dy, col = s.claims[i] ? rose : wine2;
      if (s.claims[i])
        rect2(c, tint, 520, y - dy * 0.48, 437, dy * 0.96);
      line3(c, wine2, 520, y + dy * 0.5, 957, y + dy * 0.5);
      label2(c, col, i === mine ? "YOU" : "P " + (i + 1), 538, y, 22, "left", "monospace");
      label2(c, col, s.claims[i] ? "CLAIM" : "\u2014", 727, y, 23, "center", "monospace");
      label2(c, col, s.points[i], 936, y, 25, "right", "monospace");
    }
    label2(c, tint, count === 1 ? "One claim" : count + " claims", 520, 580, 25);
    chime(c, e, "auction", round * 2 + Number(closed), closed ? s.paid ? 392 : 130 : 0, 0.24);
  },
  status(s, e) {
    const count = s.claims.filter(Boolean).length;
    return (s.paid ? "P" + (s.winner + 1) + " wins " + s.paid : "Pot " + s.pot + " \xB7 " + count + " claims") + "  \xB7  " + localScore(s, e);
  }
};

// packages/deck-games/dist/src/rules/signal/index.mjs
var signal_default = [deadAir, baton, futurePost, palinode, ratchet, bellows, shutterOrder, silentAuction];

// packages/deck-games/dist/src/help.mjs
var guide = (goal, steps, controls, tips) => ({ goal, steps, controls, tips });
var guides = {
  "borrowed-eyes": guide("Recover wrecks by guiding a pilot who cannot see the dive chart.", ["Check whether you are the pilot or a crew member.", "The crew signals the wreck; the pilot follows the directional cue.", "Hold over the wreck to recover it. The pilot changes after each dive."], ["Pilot: move the pointer to steer.", "Crew: tap the chart for a direction, or press Signal wreck."], ["Only the crew sees the wreck coordinates. Describe your signals over session voice instead of showing the pilot your screen."]),
  "hotel-portage": guide("Relay a passenger along neighboring lifts without dropping them.", ["Move your lift vertically toward the next lift.", "The current carrier passes when both lifts line up.", "Reach an end lift to score a delivery and reverse the relay."], ["Move vertically on the canvas to steer your lift.", "Carrier: tap the canvas or press Pass."], ["A missed transfer costs one delivery. Only the carrier can pass; the next player should align before calling for it."]),
  "night-council": guide("Choose a shared route through the city and collect pink districts.", ["Check the adjacent blocks and discuss the next move.", "Vote for a direction before the three-second decision closes.", "The most popular route wins; the chair breaks ties. Avoid black districts."], ["Left, Right, Up and Down cast directional votes.", "You can also tap a neighboring block."], ["You steer one shared walker. Coordinate before the deadline instead of splitting votes between equally useful routes."]),
  "velvet-rope": guide("Earn points by choosing a club that will not exceed capacity.", ["Read each club's capacity and reward.", "Choose a door privately; change your choice until closing.", "When doors close, an overcrowded club pays nobody. Smaller clubs pay more."], ["Ruby, Iris and Sol select your club.", "Tapping a door selects it too."], ["Your choice is private until the reveal. A high reward is useful only if the other players leave room for you."]),
  "face-value": guide("Win valuable portraits without exhausting your auction budget.", ["Start with 18 coins for eight lots.", "Read the portrait's value and submit a sealed bid.", "The highest bidder pays and scores the portrait's printed value. A tie burns the lot."], ["Bid 1, Bid 3 and Bid 5 are quick bids.", "Tap the price scale to choose another available bid."], ["Bids cannot exceed your remaining wallet. Save enough for later lots; a high bid does not increase the portrait's score."]),
  "life-raft": guide("Catch fish while keeping the shared boat afloat.", ["Check the hull and incoming damage each tide.", "Privately choose Repair or Fish.", "Repairs restore planks; fishers receive two fish. A shipwreck wipes out everyone's catch."], ["Repair helps the hull; Fish earns personal points.", "Tap the left or right side for the same choices."], ["Discuss who will repair over session voice. Promises are not enforced, and choices remain private until resolution."]),
  "horse-trade": guide("Trade goods clockwise to fill orders for matching pairs.", ["Check the symbol your seat needs and your current stock.", "Choose a parcel to send right before the exchange.", "Everyone trades together. Two matching goods fill an order and earn a point."], ["Salt, Tea and Tin choose the parcel to send.", "You can also tap the corresponding goods area."], ["You can send only stock you own. If you do not choose, your largest pile ships automatically."]),
  "blot-test": guide("Compare private inkblots and identify the mismatch.", ["Describe your print to the other players without showing it.", "With two seats, decide whether your prints are the same or different.", "With three or more seats, pick the person with the odd print. Correct votes earn a point."], ["Two seats: use Same or Different.", "Three or more seats: tap the suspected seat on the canvas; Same and Different do not cast that vote."], ["Use session voice for descriptions. Bots supply written clues. Your print and vote are private until the game reveals the result."]),
  counterpoise: guide("Balance the suspended beam together.", ["Find your numbered weight.", "Slide sideways to counter the other weights.", "Keep the beam level for a second to score; the black load then shifts."], ["Move left or right on the canvas to slide your weight. There is no action button."], ["Make small corrections near balance. Moving together in opposite directions can overshoot the target."]),
  "split-nib": guide("Share control of a pen and collect gold rings.", ["Read the axis assignment at the top.", "One team steers horizontally while the other steers vertically.", "Touch the gold ring, then check your new axis before steering again."], ["Move along your assigned axis on the canvas. There is no action button."], ["Axes trade after each ring. With several players, coordinate with the others assigned to your axis."]),
  "light-leaks": guide("Mix the requested stage color by positioning the correct lamps.", ["Read the lamp numbers listed at the top.", "Listed lamps move into the white ring; all other lamps move well clear.", "Hold the correct arrangement until the exposure completes."], ["Move on the canvas to position your numbered lamp. There is no action button."], ["An extra lamp blocks the exposure even when every requested lamp is correctly placed."]),
  "slip-index": guide("Print exactly when your notch crosses the red stripe.", ["Find the lane marked YOU.", "Watch the moving white notch approach red.", "Time one print at the crossing and watch the feedback before trying again."], ["Press Print or tap anywhere on the canvas."], ["A bullseye earns three points; a miss costs one. Repeated rapid taps are limited by a cooldown."]),
  "soft-corner": guide("Fold the black dot onto the red seal as a team.", ["Wait for your turn and locate the dot and seal.", "Position the crease halfway between them.", "Fold; the dot moves the same distance past the crease. A miss passes the next attempt to your partner."], ["Tap a crease position to fold there.", "Move to the desired position, then press Fold to use it."], ["Aim for the midpoint, not the seal itself. Check the landing preview before committing."]),
  "minor-estates": guide("Claim dots by placing your flag before the borders freeze.", ["Move your numbered flag toward valuable territory.", "At the bell, each dot belongs to its nearest flag.", "Choose whether to keep adjusting or plant early for a bonus."], ["Move on the canvas to position your flag.", "Plant flag locks your position for the current claim."], ["Diamonds count triple. Planting early adds two points but stops you reacting to other flags."]),
  unpick: guide("Untangle the loom by matching the numbers at both ends.", ["Trace a crossing thread from left to right.", "Select two rows to exchange their right ends.", "Repeat until every thread has matching numbers and the crossings are cleared."], ["Tap a row, then tap another row to swap.", "Pick row selects the row at your current pointer height."], ["Several players can work at once. Agree on different rows so one swap does not undo another."]),
  "elbow-room": guide("Route the yellow ray from the filled dot to the empty ring.", ["Follow the ray to the mirror where it takes a wrong turn.", "Flip that diagonal and inspect the new path.", "Keep the completed route connected for half a second."], ["Tap a mirror to flip it.", "Turn mirror acts at your current pointer position."], ["Change one mirror at a time when learning a puzzle. Partners should coordinate changes to avoid undoing a working segment."]),
  "dead-air": guide("Stop an unseen clock as close as possible to the announced time.", ["Read the requested interval.", "When the sun disappears, count without an on-screen clock.", "Stop once, then wait for the timing result and next attempt."], ["Stop clock or a canvas tap records your stop."], ["Within 0.25 seconds earns three points, within 0.5 earns two, and within one earns one. The round clock is intentionally hidden during play."]),
  turnstile: guide("Catch a passing hand in your arc to build a shared streak.", ["Find the orange arc at your seat number.", "Wait until the hand enters your arc, then catch it.", "Follow the reversal at the end of each lap."], ["Press Catch or tap the canvas at the right moment."], ["A miss breaks the shared streak. Watch the direction change instead of relying on the previous lap's rhythm."]),
  "future-post": guide("Launch a note so it arrives when a future gate opens.", ["Read the gate countdown.", "Choose a flight time that matches the time remaining.", "Launch once for that gate and compare the arrival with the opening."], ["0.75 s, 1.5 s and 2.25 s choose and launch that flight.", "A canvas tap launches a 1.5-second note."], ["An arrival within 0.15 seconds earns two points; within 0.4 earns one. You cannot correct a note after launch."]),
  palinode: guide("Compose a three-note phrase, then answer it backward.", ["The current composer chooses three notes; the clock fills any blanks.", "Watch the phrase replay.", "The other players enter all three notes in reverse order."], ["Use the note buttons to compose or enter your reversed answer."], ["A correct answer earns a point. The composer is rewarded when they supplied all three notes. Tones are optional; the visual replay also carries the phrase."]),
  "ratchet-choir": guide("Align every punch-card dot with its socket.", ["Find your row and its target ring.", "Shift the solid dot until it sits in the ring.", "Hold every row aligned for a second to double the match reward."], ["Shift left and Shift right move your row.", "Tap either side of the canvas for the corresponding shift."], ["Each matching row earns a point when the bar closes. Once aligned, let partners finish before making another move."]),
  bellows: guide("Tune your reed and sustain the group chord.", ["Find your violet reed and its white target line.", "Adjust the reed until they align.", "Hold all reeds together for 1.5 seconds to earn the group bonus."], ["Drag vertically to tune, or press Lower and Raise."], ["Only the first successful group lock counts in each round. Tones are optional; alignment remains visible without sound."]),
  afterimage: guide("Remember which shutter opened first or last.", ["Watch the numbered shutters open in sequence.", "Read the question after the exposures.", "Select the requested shutter before the answer period closes."], ["Tap a strip to select it, or use Previous and Next to change your selection."], ["Each correct pick earns one point. The question can ask for either end of the sequence, so remember both."]),
  "silence-auction": guide("Win the growing pot by being its only claimant at the deadline.", ["Watch the pot and the closing bar.", "Claim or withdraw as the deadline approaches.", "Exactly one claimant wins. Competing claims or universal silence carry the pot onward."], ["Claim enters the auction; Withdraw removes your claim."], ["Two or more claims add one point to the next pot; no claims add two. Voice volume is not measured: the buttons determine claims."])
};
var DECK_HELP = Object.fromEntries(Object.entries(guides).map(([slug, help]) => [slug, {
  goal: help.goal,
  steps: ["Each player presses Join table. Share the platform session invite so everyone enters the same room.", "The host presses Start round after players have joined. With one human at the table, choose one to seven solo computer players.", ...help.steps],
  controls: [...help.controls, "On the focused canvas, arrow keys move your pointer; hold Shift for smaller moves. Space or Enter taps at that position.", "Only the host can press New round; it restarts play and resets that round's progress."],
  tips: [...help.tips, "Camera and microphone are optional. Use the session camera and microphone controls for LiveKit video and voice; camera movement does not steer these games.", "If you join after a round starts, you enter the next round. Observers cannot act; private boards are hidden from them.", ...["dead-air", "turnstile", "future-post", "palinode", "ratchet-choir", "bellows", "afterimage", "silence-auction"].includes(slug) ? ["Tones on enables local game sounds; Tones off silences them without muting session voices."] : []]
}]));

// packages/deck-games/dist/src/client.mjs
function createDeckClient(slug) {
  const game = [...social_default, ...atelier_default, ...signal_default].find((item) => item.id === slug);
  let context, root, canvas, painter, frame, status, notice, join, start, count, clock2, bots, tones;
  let active = false, pending = false, animation = 0, unsubscribe, offMedia, audio, sounded = -1;
  let sound = false, dirty = false, sending = false;
  let pointer = { x: 0.5, y: 0.5, tap: false, down: false, action: -1 };
  const videos = /* @__PURE__ */ new Map();
  const buttons = [];
  const clamp3 = (value) => Math.max(0, Math.min(1, value));
  function media() {
    const tracks = active ? context?.media?.tracks().filter((item) => item.track.kind === "video") ?? [] : [];
    for (const [id, tile] of videos) {
      if (!tracks.some((item) => item.participantId === id && item.track === tile.track)) {
        tile.video.pause();
        tile.video.srcObject = null;
        videos.delete(id);
      }
    }
    for (const item of tracks) {
      if (videos.has(item.participantId))
        continue;
      const video2 = document.createElement("video");
      video2.autoplay = video2.playsInline = video2.muted = true;
      video2.srcObject = new MediaStream([item.track]);
      void video2.play().catch(() => {
      });
      videos.set(item.participantId, { video: video2, track: item.track, local: item.local });
    }
    if (root)
      root.dataset.mediaTracks = String(tracks.length);
  }
  function video(index2, left2, top2, width, height) {
    const tile = videos.get(frame.players[index2]?.id);
    if (!tile || tile.video.readyState < 2)
      return false;
    painter.save();
    painter.translate(left2 + width / 2, top2 + height / 2);
    if (tile.local)
      painter.scale(-1, 1);
    const size2 = Math.min(tile.video.videoWidth, tile.video.videoHeight);
    painter.drawImage(tile.video, (tile.video.videoWidth - size2) / 2, (tile.video.videoHeight - size2) / 2, size2, size2, -width / 2, -height / 2, width, height);
    painter.restore();
    root.dataset.videoDraws = String(Number(root.dataset.videoDraws ?? 0) + 1);
    return true;
  }
  function tone(frequency, duration, type = "sine", volume = 0.06) {
    if (!sound || !audio || audio.state !== "running" || frame.phase !== "playing" || sounded === frame.tick)
      return;
    const oscillator = audio.createOscillator(), gain = audio.createGain(), time = audio.currentTime;
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    oscillator.connect(gain);
    gain.connect(audio.destination);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(Math.min(volume, 0.1), time + 0.012);
    gain.gain.exponentialRampToValueAtTime(1e-4, time + duration + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(time + duration + 0.03);
  }
  async function submit(type, payload) {
    if (!active || !context)
      return;
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload });
      if (notice)
        notice.textContent = receipt.status === "rejected" ? receipt.error?.message ?? "Action rejected" : "";
    } catch (error2) {
      if (notice)
        notice.textContent = String(error2);
    }
  }
  async function send() {
    if (!active || sending || !dirty || frame?.phase !== "playing" || frame.me < 0)
      return;
    sending = true;
    dirty = false;
    const input = { ...pointer, round: frame.round };
    pointer.tap = false;
    pointer.action = -1;
    try {
      await submit("input", input);
    } finally {
      sending = false;
    }
  }
  function refresh2() {
    if (!frame || !root)
      return;
    root.dataset.phase = frame.phase;
    root.dataset.tick = String(frame.tick);
    root.dataset.round = String(frame.round);
    root.dataset.seats = String(frame.members.length);
    const seated = frame.members.includes(context.participantId);
    join.hidden = seated || context.role === "observer";
    join.disabled = pending || !active;
    start.hidden = context.role !== "host";
    start.disabled = pending || !seated || !active;
    start.textContent = frame.phase === "ready" ? "Start Game" : "New Round";
    bots.hidden = frame.members.length !== 1 || context.role !== "host";
    count.textContent = `${frame.members.length} / 8 players`;
    clock2.hidden = game.id === "dead-air" && frame.phase === "playing";
    clock2.textContent = frame.phase === "playing" ? `${Math.max(0, Math.ceil(game.duration - frame.tick / 20))} s` : frame.phase === "finished" ? "Round complete" : "";
    for (const [index2, button] of buttons.entries()) {
      button.disabled = !active || frame.phase !== "playing" || frame.me < 0;
      if (game.selectedAction) {
        const selected = frame.state ? game.selectedAction(frame.state, { me: frame.me }) : -1;
        button.setAttribute("aria-pressed", String(selected === index2));
        button.style.background = selected === index2 ? game.accent : "transparent";
        button.style.color = selected === index2 ? game.paper : "inherit";
      }
    }
  }
  function receive(snapshot) {
    if (snapshot.gameInstanceId !== context?.gameInstanceId)
      return;
    const next2 = snapshot.state;
    if (next2.round !== frame?.round) {
      pointer = { x: 0.5, y: 0.5, tap: false, down: false, action: -1 };
      dirty = false;
      sounded = -1;
    }
    frame = next2;
    refresh2();
  }
  function draw() {
    if (!active)
      return;
    if (frame) {
      painter.save();
      painter.fillStyle = game.paper;
      painter.fillRect(0, 0, 1e3, 625);
      painter.beginPath();
      if (frame.state) {
        const env = {
          players: frame.players,
          dt: 1 / 20,
          t: frame.tick / 20,
          width: 1e3,
          height: 625,
          me: Math.max(0, frame.me),
          seed: frame.seed,
          video,
          tone
        };
        game.draw(painter, frame.state, env);
        status.textContent = game.status(frame.state, env);
        sounded = frame.tick;
      } else {
        painter.fillStyle = game.ink;
        painter.font = "600 42px Georgia";
        painter.textAlign = "center";
        painter.fillText(game.title, 500, 300);
        status.textContent = frame.phase === "ready" ? "Waiting for the host" : "Private round in progress";
      }
      painter.restore();
    }
    void send();
    animation = requestAnimationFrame(draw);
  }
  function stop() {
    active = false;
    cancelAnimationFrame(animation);
    media();
    void audio?.close().catch(() => {
    });
    audio = void 0;
    sound = false;
    if (tones) {
      tones.textContent = "Tones on";
      tones.setAttribute("aria-pressed", "false");
    }
  }
  return {
    async initialize(next2) {
      context = next2;
      root = document.createElement("section");
      root.dataset.game = slug;
      root.style.cssText = `width:100%;min-width:0;max-width:1100px;margin:auto;padding:12px;box-sizing:border-box;background:${game.paper};color:${game.ink}`;
      const shadow = root.attachShadow({ mode: "open" });
      shadow.innerHTML = `<style>:host{display:block}*{box-sizing:border-box}header,.controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}h2{font:600 24px Georgia;margin:0;flex:1}canvas{display:block;width:100%;aspect-ratio:8/5;touch-action:none}button,select{font:inherit;padding:8px 12px;border:1px solid currentColor;border-radius:4px;background:transparent;color:inherit;max-width:100%;white-space:normal}button{cursor:pointer}button:disabled{opacity:.5;cursor:default}p{margin:8px 0;line-height:1.4;font:14px Georgia}#status{min-height:20px}#notice{color:#b22222}[hidden]{display:none!important}</style><header><h2></h2><span id="count"></span><span id="clock"></span></header><canvas width="1000" height="625" tabindex="0"></canvas><p id="status" role="status"></p><div class="controls" id="actions"></div><div class="controls"><button id="join">Join table</button><button id="start">Start round</button><select id="bots" aria-label="Solo computer players"></select><button id="tones" aria-pressed="false">Tones on</button></div><p id="rules"></p><p id="notice" role="alert"></p>`;
      shadow.querySelector("h2").textContent = game.title;
      shadow.querySelector("#rules").textContent = game.rules;
      const setup = shadow.querySelector("#join").parentElement;
      setup.setAttribute("aria-label", "Game setup");
      setup.setAttribute("role", "group");
      shadow.querySelector("#join").textContent = "Take a Seat";
      shadow.querySelector("#start").textContent = "Start Game";
      shadow.querySelector("header").after(setup);
      shadow.querySelector("#actions").append(shadow.querySelector("#tones"));
      const help = DECK_HELP[slug];
      const disclosure = document.createElement("details");
      disclosure.dataset.gameHelp = slug;
      const summary = document.createElement("summary");
      summary.textContent = "How to play";
      summary.style.cssText = "cursor:pointer;padding:8px 0;font-weight:600";
      const goal = document.createElement("p");
      goal.textContent = help.goal;
      disclosure.append(summary, goal);
      for (const [title, lines, ordered] of [["Playing a round", help.steps, true], ["Controls", help.controls, false], ["Scoring and tips", help.tips, false]]) {
        const heading2 = document.createElement("h3");
        heading2.textContent = title;
        heading2.style.cssText = "font-size:16px;margin:12px 0 6px";
        const list = document.createElement(ordered ? "ol" : "ul");
        list.style.cssText = "margin:0;padding-left:24px;line-height:1.5;overflow-wrap:anywhere";
        for (const line4 of lines) {
          const item = document.createElement("li");
          item.textContent = line4;
          list.append(item);
        }
        disclosure.append(heading2, list);
      }
      shadow.querySelector("#rules").after(disclosure);
      const element = (id) => shadow.getElementById(id);
      [status, notice, join, start, count, clock2, bots, tones] = ["status", "notice", "join", "start", "count", "clock", "bots", "tones"].map(element);
      canvas = shadow.querySelector("canvas");
      canvas.setAttribute("aria-label", game.how);
      painter = canvas.getContext("2d");
      for (let number = 1; number <= 7; number++)
        bots.add(new Option(`${number} ${number === 1 ? "bot" : "bots"}`, String(number)));
      bots.value = String(game.bots ?? 1);
      async function command(type) {
        if (pending)
          return;
        pending = true;
        refresh2();
        try {
          await submit(type, type === "start" ? { bots: Number(bots.value), round: frame.round } : {});
        } finally {
          pending = false;
          refresh2();
        }
      }
      join.onclick = () => void command("ready");
      start.onclick = () => void command("start");
      tones.hidden = !signal_default.includes(game);
      tones.onclick = async () => {
        sound = !sound;
        if (sound) {
          audio ??= new AudioContext();
          await audio.resume();
        } else
          await audio?.suspend();
        if (!active) {
          stop();
          return;
        }
        tones.textContent = sound ? "Tones off" : "Tones on";
        tones.setAttribute("aria-pressed", String(sound));
      };
      game.buttons.forEach((label3, index2) => {
        const button = document.createElement("button");
        button.textContent = label3;
        button.onclick = () => {
          pointer.action = index2;
          dirty = true;
          void send();
        };
        buttons.push(button);
        element("actions").append(button);
      });
      function point(event) {
        const bounds = canvas.getBoundingClientRect();
        pointer.x = clamp3((event.clientX - bounds.left) / bounds.width);
        pointer.y = clamp3((event.clientY - bounds.top) / bounds.height);
        dirty = true;
      }
      canvas.onpointerdown = (event) => {
        if (!event.isPrimary)
          return;
        canvas.setPointerCapture(event.pointerId);
        point(event);
        pointer.down = pointer.tap = true;
        void send();
      };
      canvas.onpointermove = (event) => {
        if (event.isPrimary)
          point(event);
      };
      canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => {
        pointer.down = false;
        dirty = true;
        void send();
      };
      canvas.onkeydown = (event) => {
        if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Enter"].includes(event.key))
          return;
        event.preventDefault();
        const step = event.shiftKey ? 0.01 : 0.05;
        pointer.x = clamp3(pointer.x + step * (Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft")));
        pointer.y = clamp3(pointer.y + step * (Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp")));
        if ([" ", "Enter"].includes(event.key)) {
          pointer.tap = !event.repeat;
          pointer.down = true;
        }
        dirty = true;
        void send();
      };
      canvas.onkeyup = canvas.onblur = () => {
        pointer.down = false;
        dirty = true;
        void send();
      };
      next2.mountElement.append(root);
      unsubscribe = next2.onSnapshot(receive);
      receive(await next2.getSnapshot());
      offMedia = next2.media?.onChange(media);
    },
    async start() {
      active = true;
      media();
      refresh2();
      draw();
    },
    async pause() {
      stop();
      refresh2();
    },
    async resume() {
      active = true;
      media();
      refresh2();
      draw();
    },
    async stop() {
      stop();
    },
    async dispose() {
      stop();
      unsubscribe?.();
      offMedia?.();
      root?.remove();
      root = void 0;
      context = void 0;
    }
  };
}

// games/silence-auction/client/client.ts
function create() {
  return createDeckClient("silence-auction");
}
export {
  create
};
