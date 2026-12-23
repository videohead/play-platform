/**
 * Chaos Controller browser plugin (SDK-001 lifecycle, canvas2d rendering).
 *
 * Visual language: risograph poster. Two spot inks are printed over a paper
 * ground with a deliberate misregistration offset, overlaps multiply into a
 * third colour, and a halftone dot screen plus paper grain sit on top. Shapes
 * are flat and hard-edged; there are no gradients anywhere.
 *
 * Rendering is driven entirely by authoritative snapshots. This client sends a
 * movement intent (runner) or a card from its own private hand (controller).
 */
import type { GameContext, GamePlugin, GameSnapshot } from '@play-platform/contracts';
import type { Card, ChaosControllerPlayerSnapshot } from '../src/index.js';

type Frame = ChaosControllerPlayerSnapshot;

const PAPER = '#e9e8e0';
const INK_RED = '#e8453c';
const INK_BLUE = '#2b4ef0';
const INK_DARK = '#16161a';
const MISREGISTER = 3;
const SEND_INTERVAL = 60;

const CARD_BLURB: Record<Card, string> = {
  HEAVY: 'Gravity doubles for six seconds.',
  FLOAT: 'Gravity drops to a drift for six seconds.',
  GUST: 'A crosswind shoves the runner for five seconds.',
  SLICK: 'Every platform loses its grip for six seconds.',
};

const STYLE = `
:host{display:block}
*{box-sizing:border-box}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;margin:0 0 10px}
h2{margin:0;flex:1 1 240px;font:800 24px/1 "Arial Black",Impact,system-ui,sans-serif;color:#16161a;text-transform:uppercase;letter-spacing:0}
#phase{font:800 11px/1 system-ui,sans-serif;color:#e8453c;text-transform:uppercase;letter-spacing:1px}
canvas{display:block;width:100%;aspect-ratio:16/9;background:#e9e8e0;border:2px solid #16161a;touch-action:none}
canvas:focus-visible{outline:3px solid #2b4ef0;outline-offset:2px}
.controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
button{font:800 12px/1 system-ui,sans-serif;padding:10px 14px;border:2px solid #16161a;background:#e9e8e0;color:#16161a;cursor:pointer;text-transform:uppercase;letter-spacing:1px}
button:hover:enabled{background:#16161a;color:#e9e8e0}
button:disabled{opacity:.38;cursor:default}
ol,ul{margin:0;padding-left:22px;line-height:1.5}
p{margin:8px 0;font:13px/1.5 system-ui,sans-serif;color:#3a3a40}
#status{min-height:20px;color:#16161a;font-weight:600}
#notice{color:#e8453c;min-height:18px;font-weight:700}
#role{display:inline-block;font:800 11px system-ui,sans-serif;text-transform:uppercase;letter-spacing:1px;padding:5px 9px;border:2px solid #16161a;background:#2b4ef0;color:#e9e8e0;margin:4px 0}
#hand{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;padding:0;list-style:none}
#hand li{flex:1 1 160px;max-width:220px}
#hand button{width:100%;display:block;text-align:left;border:2px solid #16161a;background:#e9e8e0;padding:9px}
#hand b{display:block;font:800 14px system-ui,sans-serif;letter-spacing:1px}
#hand span{display:block;font:11px/1.35 system-ui,sans-serif;color:#3a3a40;margin-top:3px;text-transform:none;letter-spacing:0}
#rules{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;padding:0;list-style:none}
#rules li{font:800 11px system-ui,sans-serif;text-transform:uppercase;letter-spacing:1px;padding:5px 8px;border:2px solid #e8453c;color:#e8453c}
#ledger{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0;font:800 11px system-ui,sans-serif;color:#3a3a40;text-transform:uppercase;letter-spacing:1px}
#ledger b{color:#16161a}
#log{list-style:none;margin:8px 0 0;padding:0;font:12px/1.6 system-ui,sans-serif;color:#55555c}
h3{margin:12px 0 6px;font:800 13px system-ui,sans-serif;color:#16161a;letter-spacing:1px}
summary{cursor:pointer;padding:8px 0;font:800 12px system-ui,sans-serif;color:#2b4ef0;letter-spacing:1px}
[hidden]{display:none!important}
`;

const MARKUP = `<header><h2>Chaos Controller</h2><span id="phase"></span></header>
<canvas width="1280" height="720" tabindex="0"></canvas>
<p><span id="role"></span></p>
<p id="ledger"></p>
<ul id="rules"></ul>
<ul id="hand"></ul>
<p id="status" role="status"></p>
<div class="controls"><button id="join">Join run</button><button id="leave">Leave run</button><button id="start">Start run</button></div>
<p id="notice" role="alert"></p>
<ul id="log"></ul>
<details><summary>How to play</summary>
<p>One player runs the course. Everybody else rewrites the rules underneath them.</p>
<h3>If you are the runner</h3>
<ol><li>Move with the arrow keys or A and D; jump with Space, W or the up arrow.</li><li>Land on a platform to bank it as your checkpoint.</li><li>Reach the far-right goal pad before the clock runs out. Three falls and the controllers win.</li></ol>
<h3>If you are a controller</h3>
<ol><li>You hold up to three rule cards, and only you can see them.</li><li>Play one to bend gravity, blow a crosswind, or strip the grip off every platform.</li><li>A spent card is replaced a few seconds later, so time your interference.</li></ol>
<h3>Notes</h3>
<ul><li>The runner seat rotates every round.</li><li>The runner sees how many cards you hold, never which ones.</li></ul>
</details>`;

export function create(): GamePlugin {
  let context: GameContext | undefined;
  let root: HTMLElement | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let painter: CanvasRenderingContext2D | null = null;
  let status: HTMLElement | undefined;
  let notice: HTMLElement | undefined;
  let phaseLabel: HTMLElement | undefined;
  let roleTag: HTMLElement | undefined;
  let ledger: HTMLElement | undefined;
  let rulesList: HTMLElement | undefined;
  let handList: HTMLElement | undefined;
  let logList: HTMLElement | undefined;
  let joinButton: HTMLButtonElement | undefined;
  let leaveButton: HTMLButtonElement | undefined;
  let startButton: HTMLButtonElement | undefined;

  let frame: Frame | undefined;
  let unsubscribe: (() => void) | undefined;
  let animation = 0;
  let active = false;
  let disposed = false;
  let pending = false;
  let sending = false;
  let lastSent = 0;
  let sentDir = 9;
  let grain: HTMLCanvasElement | undefined;

  const held = new Set<string>();

  async function submit(type: string, payload: unknown): Promise<void> {
    if (!active || disposed || !context) return;
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload });
      if (notice && !disposed) notice.textContent = receipt.status === 'rejected' ? receipt.error?.message ?? 'Action rejected' : '';
    } catch (error) {
      if (notice && !disposed) notice.textContent = String(error);
    }
  }

  async function command(type: string, payload: unknown): Promise<void> {
    if (pending) return;
    pending = true;
    refresh();
    try {
      await submit(type, payload);
    } finally {
      pending = false;
      refresh();
    }
  }

  /** Rate-limited movement stream; the runtime remains the only authority. */
  async function sendMove(jump = false): Promise<void> {
    if (sending || !active || disposed || !context || !frame) return;
    if (frame.seat !== 'runner' || frame.phase !== 'running') return;
    let dir = 0;
    if (held.has('ArrowLeft') || held.has('a')) dir -= 1;
    if (held.has('ArrowRight') || held.has('d')) dir += 1;
    const now = performance.now();
    if (!jump && (now - lastSent < SEND_INTERVAL || dir === sentDir)) return;
    sending = true;
    lastSent = now;
    try {
      const receipt = await context.submitAction({
        actionId: crypto.randomUUID(),
        type: 'move',
        payload: { round: frame.round, dir, jump },
      });
      if (receipt.status === 'accepted') sentDir = dir;
    } catch {
      // A dropped movement frame is harmless: the next input resends.
    } finally {
      sending = false;
    }
  }

  function refresh(): void {
    if (!frame || !root || disposed) return;
    root.dataset['phase'] = frame.phase;
    root.dataset['round'] = String(frame.round);
    root.dataset['tick'] = String(frame.tick);
    root.dataset['seat'] = frame.seat;
    root.dataset['hand'] = String(frame.hand.length);
    root.dataset['controllers'] = String(frame.controllers.length);
    root.dataset['rules'] = String(frame.rules.length);
    root.dataset['lives'] = String(frame.runner?.lives ?? 0);
    root.dataset['furthest'] = String(frame.runner?.furthest ?? 0);
    root.dataset['gravity'] = String(frame.gravityScale);

    const isHost = context?.role === 'host';
    const canAct = context?.role !== 'observer';
    const inRun = frame.seat === 'runner' || frame.seat === 'controller';
    if (joinButton) {
      joinButton.hidden = !canAct || inRun;
      joinButton.disabled = pending || frame.phase === 'running';
    }
    if (leaveButton) {
      leaveButton.hidden = !canAct || !inRun;
      leaveButton.disabled = pending;
    }
    if (startButton) {
      startButton.hidden = !isHost;
      startButton.disabled = pending || frame.phase === 'running';
    }

    if (roleTag) {
      roleTag.textContent =
        frame.seat === 'runner' ? 'You are the runner' : frame.seat === 'controller' ? 'You are a controller' : 'Watching';
      roleTag.style.background = frame.seat === 'runner' ? INK_RED : frame.seat === 'controller' ? INK_BLUE : INK_DARK;
    }

    if (phaseLabel) {
      phaseLabel.textContent =
        frame.phase === 'running'
          ? `${Math.ceil(frame.remaining / 20)}s left`
          : frame.phase === 'runner-won'
            ? 'Runner wins'
            : frame.phase === 'controllers-won'
              ? 'Controllers win'
              : 'Lobby';
    }

    if (ledger) {
      ledger.innerHTML = '';
      const entries: Array<[string, string]> = [
        ['Lives', `${frame.runner?.lives ?? frame.lives}/${frame.lives}`],
        ['Progress', `${Math.round(((frame.runner?.furthest ?? 0) / Math.max(1, frame.goalX)) * 100)}%`],
        ['Gravity', `x${frame.gravityScale}`],
        ['Wind', String(frame.wind)],
        ['Grip', `x${frame.friction}`],
      ];
      for (const [label, value] of entries) {
        const span = document.createElement('span');
        span.textContent = `${label} `;
        const strong = document.createElement('b');
        strong.textContent = value;
        span.appendChild(strong);
        ledger.appendChild(span);
      }
    }

    if (rulesList) {
      rulesList.replaceChildren(
        ...frame.rules.map((rule) => {
          const item = document.createElement('li');
          item.textContent = `${rule.card} ${Math.ceil(rule.remaining / 20)}s`;
          return item;
        }),
      );
    }

    if (handList) {
      handList.replaceChildren(
        ...frame.hand.map((card, slot) => {
          const item = document.createElement('li');
          const button = document.createElement('button');
          button.type = 'button';
          // A hand can hold two copies of a card, so each slot is addressable.
          button.dataset['slot'] = String(slot);
          button.dataset['card'] = card;
          button.disabled = pending || frame!.phase !== 'running';
          const title = document.createElement('b');
          title.textContent = card;
          const blurb = document.createElement('span');
          blurb.textContent = CARD_BLURB[card];
          button.append(title, blurb);
          button.onclick = () => void command('play', { round: frame!.round, card });
          item.appendChild(button);
          return item;
        }),
      );
    }

    if (logList) {
      logList.replaceChildren(
        ...frame.log.map((line) => {
          const item = document.createElement('li');
          item.textContent = line;
          return item;
        }),
      );
    }

    if (status) {
      if (frame.phase === 'lobby') {
        status.textContent = inRun
          ? 'Waiting for the host to start the run.'
          : 'Join the run to take a seat. The runner seat rotates each round.';
      } else if (frame.phase === 'running') {
        status.textContent =
          frame.seat === 'runner'
            ? `Get to the goal. ${frame.runner?.lives ?? 0} lives left.`
            : frame.seat === 'controller'
              ? frame.hand.length
                ? `You hold ${frame.hand.length} card(s). Nobody else can see them.`
                : `No cards in hand. Next deal in ${Math.ceil(frame.dealIn / 20)}s.`
              : 'Run in progress.';
      } else if (frame.phase === 'runner-won') {
        status.textContent = 'The runner made the goal pad.';
      } else {
        status.textContent = 'The controllers stopped the runner.';
      }
    }
  }

  function onSnapshot(snapshot: GameSnapshot | undefined): void {
    if (!snapshot || disposed) return;
    if (context && snapshot.gameInstanceId && snapshot.gameInstanceId !== context.gameInstanceId) return;
    frame = snapshot.state as Frame;
    refresh();
  }

  /** A static speckle layer reused every frame, so the paper looks printed. */
  function paperGrain(width: number, height: number): HTMLCanvasElement {
    const layer = document.createElement('canvas');
    layer.width = width;
    layer.height = height;
    const ink = layer.getContext('2d');
    if (!ink) return layer;
    ink.fillStyle = 'rgba(22,22,26,0.10)';
    let value = 1234567;
    for (let index = 0; index < width * height * 0.012; index += 1) {
      value = (value * 1103515245 + 12345) & 0x7fffffff;
      const x = value % width;
      value = (value * 1103515245 + 12345) & 0x7fffffff;
      const y = value % height;
      ink.fillRect(x, y, 1, 1);
    }
    return layer;
  }

  /** Draws one ink pass; the caller offsets the second pass to misregister. */
  function inkPass(
    target: CanvasRenderingContext2D,
    colour: string,
    offsetX: number,
    offsetY: number,
    body: () => void,
  ): void {
    target.save();
    target.globalCompositeOperation = 'multiply';
    target.translate(offsetX, offsetY);
    target.fillStyle = colour;
    target.strokeStyle = colour;
    body();
    target.restore();
  }

  function draw(): void {
    animation = active && !disposed ? requestAnimationFrame(draw) : 0;
    void sendMove();
    if (!painter || !canvas || !frame) return;
    const { width, height } = canvas;

    painter.globalCompositeOperation = 'source-over';
    painter.fillStyle = PAPER;
    painter.fillRect(0, 0, width, height);

    const runner = frame.runner;
    const scale = height / (frame.course.height + 90);
    const viewWidth = width / scale;
    const focus = runner ? runner.x : 0;
    const camera = Math.max(0, Math.min(frame.course.width - viewWidth, focus - viewWidth * 0.38));
    const toScreenX = (x: number): number => (x - camera) * scale;
    const toScreenY = (y: number): number => y * scale;

    const drawPlatforms = (): void => {
      for (const pad of frame!.platforms) {
        const x = toScreenX(pad.x);
        if (x > width + 40 || x + pad.width * scale < -40) continue;
        painter!.fillRect(x, toScreenY(pad.y), pad.width * scale, 12 * scale);
      }
    };

    const drawFurniture = (): void => {
      // Goal pad marker: a stack of hard bars rather than a gradient flag.
      const goal = toScreenX(frame!.goalX);
      for (let bar = 0; bar < 6; bar += 1) {
        painter!.fillRect(goal, toScreenY(frame!.course.height - 20) - bar * 22 * scale, 46 * scale, 13 * scale);
      }
      painter!.fillRect(0, toScreenY(frame!.course.floor), width, 6 * scale);
    };

    const drawRunner = (): void => {
      if (!runner) return;
      const x = toScreenX(runner.x);
      const y = toScreenY(runner.y);
      const size = 20 * scale;
      painter!.fillRect(x - size / 2, y - size, size, size);
      // Direction wedge so the flat block still reads as facing somewhere.
      const facing = runner.vx >= 0 ? 1 : -1;
      painter!.beginPath();
      painter!.moveTo(x + (facing * size) / 2, y - size * 0.75);
      painter!.lineTo(x + facing * size, y - size * 0.5);
      painter!.lineTo(x + (facing * size) / 2, y - size * 0.25);
      painter!.closePath();
      painter!.fill();
    };

    // Two spot inks, offset against each other. Overlaps multiply to a third.
    inkPass(painter, INK_BLUE, -MISREGISTER, -MISREGISTER, () => {
      drawPlatforms();
      drawFurniture();
    });
    inkPass(painter, INK_RED, MISREGISTER, MISREGISTER, () => {
      drawPlatforms();
      drawRunner();
    });
    inkPass(painter, INK_DARK, 0, 0, () => {
      drawRunner();
    });

    // Halftone screen: a coarse dot grid that reads as print, not as pixels.
    painter.globalCompositeOperation = 'multiply';
    painter.fillStyle = 'rgba(22,22,26,0.07)';
    for (let y = 0; y < height; y += 6) {
      for (let x = (y / 6) % 2 === 0 ? 0 : 3; x < width; x += 6) {
        painter.fillRect(x, y, 2, 2);
      }
    }

    // Live rules print as a red banner across the top plate.
    if (frame.rules.length > 0) {
      painter.globalCompositeOperation = 'multiply';
      painter.fillStyle = INK_RED;
      painter.fillRect(0, 0, width, 38);
      painter.globalCompositeOperation = 'source-over';
      painter.fillStyle = PAPER;
      painter.font = '800 20px "Arial Black", Impact, system-ui, sans-serif';
      painter.fillText(frame.rules.map((rule) => rule.card).join('   '), 14, 26);
    }

    painter.globalCompositeOperation = 'source-over';
    if (grain) painter.drawImage(grain, 0, 0, width, height);

    if (frame.phase !== 'running') {
      painter.globalCompositeOperation = 'multiply';
      painter.fillStyle = frame.phase === 'runner-won' ? INK_BLUE : frame.phase === 'controllers-won' ? INK_RED : INK_DARK;
      painter.fillRect(0, height / 2 - 40, width, 80);
      painter.globalCompositeOperation = 'source-over';
      painter.fillStyle = PAPER;
      painter.font = '800 36px "Arial Black", Impact, system-ui, sans-serif';
      painter.textAlign = 'center';
      const caption =
        frame.phase === 'runner-won' ? 'RUNNER WINS' : frame.phase === 'controllers-won' ? 'CONTROLLERS WIN' : 'READY';
      painter.fillText(caption, width / 2, height / 2 + 13);
      painter.textAlign = 'left';
    }
  }

  function onKeyDown(event: KeyboardEvent): void {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', ' ', 'a', 'd', 'w'].includes(key)) return;
    event.preventDefault();
    held.add(key);
    if (key === ' ' || key === 'w' || key === 'ArrowUp') void sendMove(true);
  }

  function onKeyUp(event: KeyboardEvent): void {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    held.delete(key);
  }

  return {
    async initialize(next: GameContext): Promise<void> {
      context = next;
      const host = document.createElement('section');
      host.dataset['game'] = 'chaos-controller';
      host.style.cssText =
        'width:100%;min-width:0;max-width:1100px;margin:auto;padding:14px;box-sizing:border-box;background:#e9e8e0;color:#16161a;border:2px solid #16161a';
      const shadow = host.attachShadow({ mode: 'open' });
      const sheet = document.createElement('style');
      sheet.textContent = STYLE;
      const body = document.createElement('div');
      body.innerHTML = MARKUP;
      shadow.append(sheet, ...Array.from(body.childNodes));
      root = host;

      canvas = shadow.querySelector('canvas') ?? undefined;
      if (canvas) {
        canvas.setAttribute('aria-label', 'Chaos Controller course');
        painter = canvas.getContext('2d');
        canvas.onkeydown = onKeyDown;
        canvas.onkeyup = onKeyUp;
        canvas.onblur = () => held.clear();
        grain = paperGrain(canvas.width, canvas.height);
      }
      status = shadow.getElementById('status') ?? undefined;
      notice = shadow.getElementById('notice') ?? undefined;
      phaseLabel = shadow.getElementById('phase') ?? undefined;
      roleTag = shadow.getElementById('role') ?? undefined;
      ledger = shadow.getElementById('ledger') ?? undefined;
      rulesList = shadow.getElementById('rules') ?? undefined;
      handList = shadow.getElementById('hand') ?? undefined;
      logList = shadow.getElementById('log') ?? undefined;
      joinButton = (shadow.getElementById('join') as HTMLButtonElement | null) ?? undefined;
      leaveButton = (shadow.getElementById('leave') as HTMLButtonElement | null) ?? undefined;
      startButton = (shadow.getElementById('start') as HTMLButtonElement | null) ?? undefined;

      if (joinButton) joinButton.onclick = () => void command('join', {});
      if (leaveButton) leaveButton.onclick = () => void command('leave', {});
      if (startButton) startButton.onclick = () => void command('start', { round: frame?.round ?? 0 });

      next.mountElement.appendChild(host);
      unsubscribe = next.onSnapshot(onSnapshot);
      onSnapshot(await next.getSnapshot());
    },

    async start(): Promise<void> {
      active = true;
      if (!animation) animation = requestAnimationFrame(draw);
      refresh();
    },

    async pause(): Promise<void> {
      active = false;
      held.clear();
      cancelAnimationFrame(animation);
      animation = 0;
    },

    async resume(): Promise<void> {
      active = true;
      if (!animation) animation = requestAnimationFrame(draw);
    },

    async stop(): Promise<void> {
      active = false;
      held.clear();
      cancelAnimationFrame(animation);
      animation = 0;
    },

    async dispose(): Promise<void> {
      if (disposed) return;
      disposed = true;
      active = false;
      held.clear();
      cancelAnimationFrame(animation);
      animation = 0;
      unsubscribe?.();
      unsubscribe = undefined;
      if (canvas) {
        canvas.onkeydown = null;
        canvas.onkeyup = null;
        canvas.onblur = null;
      }
      root?.remove();
      root = undefined;
      canvas = undefined;
      painter = null;
      grain = undefined;
      frame = undefined;
      context = undefined;
    },
  };
}
