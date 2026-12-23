// games/movement/client/client.ts
var CELL = 48;
var COLORS = ["#2dd4a7", "#f59e0b", "#60a5fa", "#f472b6", "#a3e635", "#e879f9", "#fb923c", "#34d399"];
var MovementClient = class {
  ctx;
  canvas;
  unsubscribe;
  disposed = false;
  localColorIndex = 0;
  async initialize(ctx) {
    this.ctx = ctx;
    const canvas = document.createElement("canvas");
    canvas.width = 10 * CELL;
    canvas.height = 10 * CELL;
    canvas.style.display = "block";
    canvas.style.background = "#101418";
    canvas.style.borderRadius = "6px";
    ctx.mountElement.appendChild(canvas);
    this.canvas = canvas;
    this.unsubscribe = ctx.onSnapshot((s) => this.render(s));
    const snap = await ctx.getSnapshot();
    this.render(snap);
    window.addEventListener("keydown", this.onKey);
  }
  onKey = (e) => {
    if (this.disposed || !this.ctx) return;
    const map = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      w: [0, -1],
      s: [0, 1],
      a: [-1, 0],
      d: [1, 0]
    };
    const step = map[e.key];
    if (!step) return;
    e.preventDefault();
    void this.ctx.submitAction({
      actionId: `act_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
      type: "move",
      payload: { dx: step[0], dy: step[1] }
    });
  };
  async start() {
  }
  async pause() {
  }
  async resume() {
  }
  async stop() {
    window.removeEventListener("keydown", this.onKey);
  }
  /** Idempotent: releases canvas, listeners and the snapshot subscription. */
  async dispose() {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener("keydown", this.onKey);
    this.unsubscribe?.();
    this.unsubscribe = void 0;
    this.canvas?.remove();
    this.canvas = void 0;
    this.ctx = void 0;
  }
  render(s) {
    if (!this.canvas || this.disposed) return;
    const g = this.canvas.getContext("2d");
    if (!g) return;
    const snap = s.state;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.strokeStyle = "#1f2937";
    for (let i = 0; i <= 10; i++) {
      g.beginPath();
      g.moveTo(i * CELL, 0);
      g.lineTo(i * CELL, this.canvas.height);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * CELL);
      g.lineTo(this.canvas.width, i * CELL);
      g.stroke();
    }
    const ids = Object.keys(snap.players);
    ids.forEach((id, i) => {
      const p = snap.players[id];
      g.fillStyle = COLORS[(i + this.localColorIndex) % COLORS.length];
      g.beginPath();
      g.arc(p.x * CELL + CELL / 2, p.y * CELL + CELL / 2, CELL / 3, 0, Math.PI * 2);
      g.fill();
    });
  }
};
function create() {
  return new MovementClient();
}
export {
  MovementClient,
  create
};
