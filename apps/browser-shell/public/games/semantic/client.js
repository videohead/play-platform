// games/semantic/src/scene.mjs
var tones = {
  neutral: { hex: "#5762f4", ink: "#101343", line: "#d9ff84", hz: 110, notes: [0, 7, 14], mark: "\u25CC" },
  calm: { hex: "#069b93", ink: "#003942", line: "#a7fff0", hz: 98, notes: [0, 7, 12], mark: "\u2248" },
  joy: { hex: "#e78411", ink: "#683800", line: "#ffff80", hz: 146.83, notes: [0, 4, 7, 14], mark: "\u2733" },
  tension: { hex: "#f24722", ink: "#46122c", line: "#fed499", hz: 92.5, notes: [0, 1, 7, 13], mark: "\u224B" },
  wonder: { hex: "#af37ec", ink: "#371157", line: "#ffe8b5", hz: 130.81, notes: [0, 7, 11, 18], mark: "\u2727" },
  sorrow: { hex: "#1678ef", ink: "#031d4e", line: "#bdeaff", hz: 82.41, notes: [0, 3, 7, 14], mark: "\u263D" },
  anger: { hex: "#ee1147", ink: "#510428", line: "#ffefee", hz: 87.31, notes: [0, 6, 7], mark: "\u2573" },
  longing: { hex: "#c22f88", ink: "#47163f", line: "#ffd3ef", hz: 103.83, notes: [0, 3, 10, 17], mark: "\u223F" },
  doubt: { hex: "#695dba", ink: "#241e48", line: "#f1e5ff", hz: 116.54, notes: [0, 5, 6, 14], mark: "\u2234" },
  relief: { hex: "#00a17e", ink: "#063837", line: "#d3ffbf", hz: 123.47, notes: [0, 4, 9, 16], mark: "\u222A" },
  dread: { hex: "#75325e", ink: "#230f24", line: "#ffc09c", hz: 65.41, notes: [0, 1, 6, 11], mark: "\u25D0" },
  playful: { hex: "#bd499e", ink: "#481241", line: "#ffec6a", hz: 164.81, notes: [0, 4, 9, 14], mark: "\u2042" },
  tender: { hex: "#c45765", ink: "#531d30", line: "#ffe0b4", hz: 138.59, notes: [0, 5, 9, 12], mark: "\u25E1" },
  defiant: { hex: "#ab4b14", ink: "#3c1a0e", line: "#ffeb96", hz: 77.78, notes: [0, 7, 10, 19], mark: "\u21AF" },
  irony: { hex: "#60820c", ink: "#213008", line: "#eeffae", hz: 155.56, notes: [0, 4, 6, 11], mark: "\u2213" },
  resolve: { hex: "#1371a4", ink: "#082638", line: "#b5faff", hz: 73.42, notes: [0, 5, 7, 12], mark: "\u2191" },
  remorse: { hex: "#657492", ink: "#1a2338", line: "#ffddc3", hz: 69.3, notes: [0, 3, 8, 10], mark: "\u21B6" }
};
var intents = ["tell", "ask", "invite", "refuse", "promise", "warn", "confess", "bargain", "plead", "challenge", "comfort", "tease", "accuse", "apologize", "deflect", "command", "recall", "reassure"];
var stories = ["pause", "arrival", "conflict", "discovery", "loss", "reunion", "departure", "reversal", "choice", "pursuit", "memory", "reveal", "repair", "deal", "deadline", "escape", "waiting", "victory"];

// games/semantic/client/instruments.mjs
var tones2 = {
  neutral: { hex: "#5762f4", ink: "#101343", line: "#d9ff84", hz: 110, notes: [0, 7, 14], mark: "\u25CC" },
  calm: { hex: "#069b93", ink: "#003942", line: "#a7fff0", hz: 98, notes: [0, 7, 12], mark: "\u2248" },
  joy: { hex: "#e78411", ink: "#683800", line: "#ffff80", hz: 146.83, notes: [0, 4, 7, 14], mark: "\u2733" },
  tension: { hex: "#f24722", ink: "#46122c", line: "#fed499", hz: 92.5, notes: [0, 1, 7, 13], mark: "\u224B" },
  wonder: { hex: "#af37ec", ink: "#371157", line: "#ffe8b5", hz: 130.81, notes: [0, 7, 11, 18], mark: "\u2727" },
  sorrow: { hex: "#1678ef", ink: "#031d4e", line: "#bdeaff", hz: 82.41, notes: [0, 3, 7, 14], mark: "\u263D" },
  anger: { hex: "#ee1147", ink: "#510428", line: "#ffefee", hz: 87.31, notes: [0, 6, 7], mark: "\u2573" },
  longing: { hex: "#c22f88", ink: "#47163f", line: "#ffd3ef", hz: 103.83, notes: [0, 3, 10, 17], mark: "\u223F" },
  doubt: { hex: "#695dba", ink: "#241e48", line: "#f1e5ff", hz: 116.54, notes: [0, 5, 6, 14], mark: "\u2234" },
  relief: { hex: "#00a17e", ink: "#063837", line: "#d3ffbf", hz: 123.47, notes: [0, 4, 9, 16], mark: "\u222A" },
  dread: { hex: "#75325e", ink: "#230f24", line: "#ffc09c", hz: 65.41, notes: [0, 1, 6, 11], mark: "\u25D0" },
  playful: { hex: "#bd499e", ink: "#481241", line: "#ffec6a", hz: 164.81, notes: [0, 4, 9, 14], mark: "\u2042" },
  tender: { hex: "#c45765", ink: "#531d30", line: "#ffe0b4", hz: 138.59, notes: [0, 5, 9, 12], mark: "\u25E1" },
  defiant: { hex: "#ab4b14", ink: "#3c1a0e", line: "#ffeb96", hz: 77.78, notes: [0, 7, 10, 19], mark: "\u21AF" },
  irony: { hex: "#60820c", ink: "#213008", line: "#eeffae", hz: 155.56, notes: [0, 4, 6, 11], mark: "\u2213" },
  resolve: { hex: "#1371a4", ink: "#082638", line: "#b5faff", hz: 73.42, notes: [0, 5, 7, 12], mark: "\u2191" },
  remorse: { hex: "#657492", ink: "#1a2338", line: "#ffddc3", hz: 69.3, notes: [0, 3, 8, 10], mark: "\u21B6" }
};
var intents2 = ["tell", "ask", "invite", "refuse", "promise", "warn", "confess", "bargain", "plead", "challenge", "comfort", "tease", "accuse", "apologize", "deflect", "command", "recall", "reassure"];
var stories2 = ["pause", "arrival", "conflict", "discovery", "loss", "reunion", "departure", "reversal", "choice", "pursuit", "memory", "reveal", "repair", "deal", "deadline", "escape", "waiting", "victory"];
function rosette(canvas, index, cue) {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  if (!w || !h) return;
  const scale = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext("2d");
  c.scale(scale, scale);
  c.translate(w / 2, h / 2);
  c.rotate(-0.32 + intents2.indexOf(cue.intent) * 0.38 + index * 0.24);
  c.lineWidth = Math.min(w, h) < 220 ? 0.7 : 1.05;
  c.strokeStyle = tones2[cue.tone].line;
  const radius = Math.min(w, h) * 0.395;
  const petals = 3 + (stories2.indexOf(cue.story) + index) % 6;
  const rings = Math.min(110, Math.max(42, Math.round(radius * 0.64)));
  for (let i = 0; i < rings; i++) {
    const t = i / rings * Math.PI * 2;
    const bend = 0.07 * Math.sin(t * petals);
    const center = 0.33 * radius;
    c.beginPath();
    c.ellipse(
      center * Math.cos(t),
      center * Math.sin(t),
      radius * (0.67 + bend),
      radius * (0.33 + bend * 0.7),
      t * (1 - petals / 2) + 0.29,
      0,
      Math.PI * 2
    );
    c.stroke();
  }
}
var Atmosphere = class {
  enabled = false;
  make() {
    const ctx = this.ctx = new AudioContext();
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.voices = Array.from({ length: 4 }, (_, i) => {
      const oscillator = ctx.createOscillator(), gain = ctx.createGain();
      oscillator.type = i === 3 ? "triangle" : "sine";
      gain.gain.value = 0;
      oscillator.connect(gain).connect(this.master);
      const breath = ctx.createOscillator(), depth = ctx.createGain();
      breath.frequency.value = 0.056 + i * 0.024;
      depth.gain.value = 3.2;
      breath.connect(depth).connect(oscillator.detune);
      oscillator.start();
      breath.start();
      return { oscillator, gain };
    });
  }
  async toggle() {
    if (!this.ctx) this.make();
    if (!this.enabled) await this.ctx.resume();
    this.enabled = this.ctx?.state === "running" && !this.enabled;
    return this.enabled;
  }
  play(frame) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const { hz, notes } = tones2[frame.cue.tone];
    const transpose = stories2.indexOf(frame.cue.story) % 3;
    const sounding = this.enabled && frame.mode !== "blackout";
    this.master.gain.setTargetAtTime(sounding ? 0.084 : 0, now, sounding ? 0.18 : 0.015);
    this.voices.forEach(({ oscillator, gain }, i) => {
      const interval = notes[i];
      if (interval !== void 0) {
        const root = hz * 2 ** ((interval + (i ? transpose : 0)) / 12);
        oscillator.frequency.setTargetAtTime(root, now, 0.15 + i * 0.06);
      }
      gain.gain.setTargetAtTime(interval === void 0 ? 0 : 1 / (1.4 + i), now, 0.19);
    });
  }
  close() {
    this.enabled = false;
    this.ctx?.close();
    this.ctx = null;
  }
};

// games/semantic/client/client.ts
function create() {
  let context, root;
  let state, unsubscribe;
  let active = false, pending = false, soundBusy = false;
  let text = "", message = "";
  const music = new Atmosphere();
  let resize;
  async function submit(type, payload = {}) {
    if (!context || !active || pending) return;
    pending = true;
    message = "";
    try {
      const result = await context.submitAction({ actionId: crypto.randomUUID(), type, payload });
      if (result.status === "rejected") message = result.error?.message ?? "Action rejected";
      else if (type === "line") text = "";
    } catch (error) {
      message = String(error);
    } finally {
      pending = false;
      render();
    }
  }
  function button(label, handler, disabled = false) {
    const element = document.createElement("button");
    element.textContent = label;
    element.disabled = !active || pending || disabled;
    element.onclick = handler;
    return element;
  }
  function draw() {
    const canvas = root?.querySelector("canvas");
    if (!canvas || !state) return;
    canvas.style.background = state.score.mode === "blackout" ? "#000" : tones[state.score.cue.tone].ink;
    if (state.score.mode === "blackout") canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    else rosette(canvas, 0, state.score.cue);
  }
  function render() {
    if (!root || !context || !state) return;
    const focused = root.querySelector("textarea") === document.activeElement;
    root.replaceChildren();
    root.dataset.mode = state.score.mode;
    const heading = document.createElement("h2");
    heading.textContent = "Semantic Systems";
    root.append(heading);
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", "Shared semantic light pattern");
    canvas.style.cssText = "width:100%;height:260px;display:block";
    root.append(canvas);
    draw();
    const cue = document.createElement("p");
    cue.dataset.cue = "";
    cue.textContent = `${state.score.mode} | ${state.score.cue.tone} | ${state.score.cue.intent} | ${state.score.cue.story}`;
    root.append(cue);
    const sound = button(music.enabled ? "Tones off" : "Tones on", () => {
      if (soundBusy) return;
      soundBusy = true;
      void music.toggle().then(() => {
        if (!active) music.close();
        else if (state) music.play(state.score);
      }).catch(() => {
        message = "Could not start sound";
      }).finally(() => {
        soundBusy = false;
        render();
      });
    }, soundBusy);
    sound.setAttribute("aria-pressed", String(music.enabled));
    root.append(sound);
    if (context.role !== "observer") {
      const form = document.createElement("form");
      form.style.cssText = "display:grid;gap:8px";
      const input = document.createElement("textarea");
      input.setAttribute("aria-label", "Your line");
      input.maxLength = 360;
      input.rows = 3;
      input.value = text;
      input.style.cssText = "width:100%;box-sizing:border-box";
      input.oninput = () => {
        text = input.value;
      };
      const send = button("Send line", () => {
      });
      send.type = "submit";
      form.onsubmit = (event) => {
        event.preventDefault();
        void submit("line", { text, turn: crypto.randomUUID() });
      };
      form.append(input, send);
      root.append(form);
    }
    if (context.role === "host") {
      const modes = document.createElement("div");
      modes.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
      for (const mode of ["live", "hold", "blackout"]) {
        const control = button(mode[0].toUpperCase() + mode.slice(1), () => void submit("conduct", { mode }));
        control.setAttribute("aria-pressed", String(state.score.mode === mode));
        modes.append(control);
      }
      modes.append(button("Clear lines", () => void submit("clear")));
      root.append(modes);
    }
    if (state.score.last && state.score.last.who === context.participantId && state.score.last.canRefine) {
      const form = document.createElement("form");
      form.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
      const selectors = {};
      for (const [key, values] of [["tone", Object.keys(tones)], ["intent", intents], ["story", stories]]) {
        const select = document.createElement("select");
        select.setAttribute("aria-label", key);
        for (const value of values) select.add(new Option(value, value));
        select.value = state.score.next[key];
        selectors[key] = select;
        form.append(select);
      }
      const refine = button("Refine cue", () => {
      });
      refine.type = "submit";
      form.append(refine);
      form.onsubmit = (event) => {
        event.preventDefault();
        void submit("refine", {
          turn: state.score.last.turn,
          cue: { tone: selectors.tone.value, intent: selectors.intent.value, story: selectors.story.value }
        });
      };
      root.append(form);
    }
    const history = document.createElement("ul");
    history.setAttribute("aria-label", "Shared lines");
    for (const line of state.lines) {
      const item = document.createElement("li");
      item.textContent = `${line.actorId === context.participantId ? "You" : "Player"}: ${line.text}`;
      history.append(item);
    }
    root.append(history);
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = message;
    root.append(status);
    if (focused) root.querySelector("textarea")?.focus();
  }
  function receive(snapshot) {
    if (snapshot.gameInstanceId !== context?.gameInstanceId || !snapshot.state) return;
    state = snapshot.state;
    if (active) music.play(state.score);
    render();
  }
  return {
    async initialize(next) {
      context = next;
      root = document.createElement("section");
      root.dataset.game = "semantic";
      root.style.cssText = "display:grid;gap:10px;width:100%;max-width:800px;min-width:0;padding:12px;overflow-wrap:anywhere";
      next.mountElement.append(root);
      resize = new ResizeObserver(draw);
      resize.observe(root);
      unsubscribe = next.onSnapshot(receive);
      receive(await next.getSnapshot());
    },
    async start() {
      active = true;
      render();
    },
    async pause() {
      active = false;
      music.close();
      render();
    },
    async resume() {
      active = true;
      render();
    },
    async stop() {
      active = false;
      music.close();
    },
    async dispose() {
      active = false;
      music.close();
      resize?.disconnect();
      unsubscribe?.();
      root?.remove();
      root = void 0;
      context = void 0;
    }
  };
}
export {
  create
};
