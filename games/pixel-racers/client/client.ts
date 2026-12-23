/**
 * Pixel Racers browser plugin (SDK-001 lifecycle, canvas2d rendering).
 *
 * Visual language: 8-bit arcade. The whole scene is painted into a 320x240
 * offscreen buffer with a tight palette and ordered dithering, then blitted to
 * the visible canvas with image smoothing disabled so every edge stays a hard
 * pixel. A scanline wash and corner vignette finish the CRT impression.
 *
 * Rendering is driven entirely by authoritative snapshots. The only thing this
 * client sends is a steering/throttle intent.
 */
import type { GameContext, GamePlugin, GameSnapshot } from '@play-platform/contracts';
import type { PixelRacersPlayerSnapshot } from '../src/index.js';

type Frame = PixelRacersPlayerSnapshot;

const CAR_COLORS = ['#f8d84a', '#39a7f0', '#e8503a', '#7fe05a', '#f09ad0', '#f4f4ec'];
const CAR_SHADES = ['#b89a1c', '#1b6ba8', '#a32d1c', '#4e9c33', '#b06a94', '#a8a8a0'];
const CAR_NAMES = ['Amber', 'Cobalt', 'Ember', 'Fern', 'Blossom', 'Chalk'];

const ASPHALT = '#4a4e58';
const ASPHALT_DARK = '#3b3f47';
const GRASS = '#2f7d3f';
const GRASS_DARK = '#246334';
const VOID = '#10131a';

const SEND_INTERVAL = 60;
const BUFFER = { width: 320, height: 240 } as const;

/** 4x4 Bayer matrix; ordered dithering keeps the grass reading as pixels. */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const STYLE = `
:host{display:block}
*{box-sizing:border-box}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;margin:0 0 10px}
h2{margin:0;flex:1 1 220px;font:700 20px/1.1 ui-monospace,"Courier New",monospace;letter-spacing:1px;color:#f8d84a;text-transform:uppercase}
#phase{font:700 11px/1 ui-monospace,monospace;color:#8f9bb0;text-transform:uppercase;letter-spacing:1px}
canvas{display:block;width:100%;aspect-ratio:4/3;background:#10131a;border:3px solid #2a2f3a;border-radius:2px;image-rendering:pixelated;touch-action:none}
canvas:focus-visible{outline:3px solid #f8d84a;outline-offset:2px}
.controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
button{font:700 12px/1 ui-monospace,monospace;padding:9px 13px;border:2px solid #f8d84a;border-radius:2px;background:#1b1f28;color:#f8d84a;cursor:pointer;text-transform:uppercase;letter-spacing:1px}
button:hover:enabled{background:#2a2f3a}
button:disabled{opacity:.4;cursor:default}
button[aria-pressed="true"]{background:#f8d84a;color:#10131a}
ol,ul{margin:0;padding-left:22px;line-height:1.5}
p{margin:8px 0;font:12px/1.5 ui-monospace,monospace;color:#b6c0d0}
#status{min-height:20px;color:#e4ebf5}
#notice{color:#e8503a;min-height:18px}
#grid{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;padding:0;list-style:none}
#grid li{font:700 11px/1 ui-monospace,monospace;padding:6px 8px;border:2px solid currentColor;border-radius:2px;letter-spacing:1px}
#fuel{display:flex;align-items:center;gap:8px;margin:8px 0;font:700 11px ui-monospace,monospace;color:#8f9bb0;text-transform:uppercase;letter-spacing:1px}
#fuelbar{flex:0 0 140px;height:12px;border:2px solid #2a2f3a;background:#10131a;padding:1px}
#fuelfill{height:100%;background:#f8d84a;width:0%}
h3{margin:12px 0 6px;font:700 13px ui-monospace,monospace;color:#8f9bb0;letter-spacing:1px}
summary{cursor:pointer;padding:8px 0;font:700 12px ui-monospace,monospace;color:#f8d84a;letter-spacing:1px}
[hidden]{display:none!important}
`;

const MARKUP = `<header><h2>Pixel Racers</h2><span id="phase"></span></header>
<canvas width="1280" height="960" tabindex="0"></canvas>
<ul id="grid"></ul>
<div id="fuel" hidden><span>Boost</span><span id="fuelbar"><span id="fuelfill"></span></span><span id="fueltext">0</span></div>
<p id="status" role="status"></p>
<div class="controls"><button id="join">Take a car</button><button id="leave">Leave car</button><button id="start">Start race</button></div>
<p id="notice" role="alert"></p>
<details><summary>How to play</summary>
<p>Three laps of a seeded circuit. The server drives the physics; you send steering and throttle.</p>
<h3>Racing</h3>
<ol><li>Take a car, then the host starts the race and the lights count down.</li><li>Hold accelerate and steer through all eight checkpoints in order; cutting backwards does not count.</li><li>Drive over a glowing pad to fill your boost reserve.</li><li>Only you can see how much boost you have left, so rivals cannot tell when you are empty.</li></ol>
<h3>Controls</h3>
<ul><li>Arrow keys or WASD to steer and accelerate; down arrow or S brakes.</li><li>Hold Space or Shift to burn boost.</li><li>On a touch screen, drag the left half of the field to steer and the right half to accelerate.</li></ul>
</details>`;

export function create(): GamePlugin {
  let context: GameContext | undefined;
  let root: HTMLElement | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let painter: CanvasRenderingContext2D | null = null;
  let buffer: HTMLCanvasElement | undefined;
  let pixels: CanvasRenderingContext2D | null = null;
  let status: HTMLElement | undefined;
  let notice: HTMLElement | undefined;
  let phaseLabel: HTMLElement | undefined;
  let gridList: HTMLElement | undefined;
  let fuelRow: HTMLElement | undefined;
  let fuelFill: HTMLElement | undefined;
  let fuelText: HTMLElement | undefined;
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

  const held = new Set<string>();
  let touchSteer = 0;
  let touchThrottle = 0;
  let sent = { steer: 2, throttle: 2, boost: false };

  const mine = (): Frame['racers'][number] | undefined =>
    frame && frame.me >= 0 ? frame.racers[frame.me] : undefined;

  function intent(): { steer: number; throttle: number; boost: boolean } {
    let steer = touchSteer;
    if (held.has('ArrowLeft') || held.has('a')) steer -= 1;
    if (held.has('ArrowRight') || held.has('d')) steer += 1;
    let throttle = touchThrottle;
    if (held.has('ArrowUp') || held.has('w')) throttle = 1;
    if (held.has('ArrowDown') || held.has('s')) throttle = 0;
    const boost = held.has(' ') || held.has('Shift');
    return { steer: Math.max(-1, Math.min(1, steer)), throttle: Math.max(0, Math.min(1, throttle)), boost };
  }

  async function submit(type: string, payload: unknown): Promise<void> {
    if (!active || disposed || !context) return;
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload });
      if (notice && !disposed) notice.textContent = receipt.status === 'rejected' ? receipt.error?.message ?? 'Action rejected' : '';
    } catch (error) {
      if (notice && !disposed) notice.textContent = String(error);
    }
  }

  /** Rate-limited drive stream; the runtime remains the only authority. */
  async function sendDrive(): Promise<void> {
    if (sending || !active || disposed || !context || !frame) return;
    if (frame.me < 0 || (frame.phase !== 'racing' && frame.phase !== 'countdown')) return;
    const now = performance.now();
    if (now - lastSent < SEND_INTERVAL) return;
    const next = intent();
    const unchanged =
      Math.abs(next.steer - sent.steer) < 0.02 &&
      Math.abs(next.throttle - sent.throttle) < 0.02 &&
      next.boost === sent.boost;
    if (unchanged) return;
    sending = true;
    lastSent = now;
    try {
      const receipt = await context.submitAction({
        actionId: crypto.randomUUID(),
        type: 'drive',
        payload: { round: frame.round, steer: next.steer, throttle: next.throttle, boost: next.boost },
      });
      if (receipt.status === 'accepted') sent = next;
    } catch {
      // A dropped drive frame is harmless: the next input resends.
    } finally {
      sending = false;
    }
  }

  function refresh(): void {
    if (!frame || !root || disposed) return;
    const me = mine();
    root.dataset['phase'] = frame.phase;
    root.dataset['round'] = String(frame.round);
    root.dataset['tick'] = String(frame.tick);
    root.dataset['racers'] = String(frame.racers.length);
    root.dataset['me'] = String(frame.me);
    root.dataset['lap'] = String(me?.lap ?? 0);
    root.dataset['place'] = String(me?.place ?? 0);
    root.dataset['boost'] = String(frame.myBoost);

    const seated = frame.me >= 0;
    const isHost = context?.role === 'host';
    const canAct = context?.role !== 'observer';
    const running = frame.phase === 'racing' || frame.phase === 'countdown';
    if (joinButton) {
      joinButton.hidden = !canAct || seated;
      joinButton.disabled = pending || running || frame.racers.length >= 6;
    }
    if (leaveButton) {
      leaveButton.hidden = !canAct || !seated;
      leaveButton.disabled = pending;
    }
    if (startButton) {
      startButton.hidden = !isHost;
      startButton.disabled = pending || running || frame.racers.length < 1;
    }
    if (fuelRow) fuelRow.hidden = !seated;
    if (fuelFill) fuelFill.style.width = `${Math.round((frame.myBoost / Math.max(1, frame.boostMax)) * 100)}%`;
    if (fuelText) fuelText.textContent = String(frame.myBoost);

    if (phaseLabel) {
      phaseLabel.textContent =
        frame.phase === 'countdown'
          ? `Lights ${frame.countdown}`
          : frame.phase === 'racing'
            ? `Lap ${Math.min(frame.laps, (me?.lap ?? 0) + 1)} of ${frame.laps}`
            : frame.phase === 'finished'
              ? 'Race over'
              : 'On the grid';
    }

    if (gridList) {
      const myId = me?.id;
      const ordered = [...frame.racers].sort((a, b) => {
        if (a.place && b.place) return a.place - b.place;
        if (a.place) return -1;
        if (b.place) return 1;
        return b.lap * 100 + b.checkpoint - (a.lap * 100 + a.checkpoint);
      });
      gridList.replaceChildren(
        ...ordered.map((racer, index) => {
          const item = document.createElement('li');
          item.style.color = CAR_COLORS[racer.car % CAR_COLORS.length]!;
          const place = racer.place ? `P${racer.place}` : `${index + 1}.`;
          const name = CAR_NAMES[racer.car % CAR_NAMES.length];
          item.textContent = `${place} ${name} L${racer.lap}/${frame!.laps}`;
          if (racer.id === myId) item.textContent += ' (you)';
          return item;
        }),
      );
    }

    if (status) {
      if (frame.phase === 'staging') {
        status.textContent = frame.racers.length
          ? `${frame.racers.length} car(s) on the grid. Waiting for the host to start.`
          : 'Take a car to join the grid.';
      } else if (frame.phase === 'countdown') {
        status.textContent = `Lights out in ${frame.countdown}...`;
      } else if (frame.phase === 'racing') {
        status.textContent = me
          ? me.offTrack
            ? 'Off the asphalt: grip and top speed are cut.'
            : `Lap ${Math.min(frame.laps, me.lap + 1)} of ${frame.laps}.`
          : 'Race in progress.';
      } else {
        const winner = frame.finishers[0];
        const racer = frame.racers.find((entry) => entry.id === winner);
        status.textContent = racer
          ? `${CAR_NAMES[racer.car % CAR_NAMES.length]} takes the flag.`
          : 'Race over.';
      }
    }
  }

  function onSnapshot(snapshot: GameSnapshot | undefined): void {
    if (!snapshot || disposed) return;
    if (context && snapshot.gameInstanceId && snapshot.gameInstanceId !== context.gameInstanceId) return;
    frame = snapshot.state as Frame;
    refresh();
  }

  /** Fills a closed ribbon around the centerline at the given half width. */
  function ribbon(target: CanvasRenderingContext2D, samples: Frame['track']['samples'], half: number): void {
    const center = { x: BUFFER.width / 2, y: BUFFER.height / 2 };
    target.beginPath();
    samples.forEach((point, index) => {
      const length = Math.hypot(point.x - center.x, point.y - center.y) || 1;
      const x = center.x + ((point.x - center.x) / length) * (length + half);
      const y = center.y + ((point.y - center.y) / length) * (length + half);
      if (index === 0) target.moveTo(x, y);
      else target.lineTo(x, y);
    });
    target.closePath();
    for (let index = samples.length - 1; index >= 0; index -= 1) {
      const point = samples[index]!;
      const length = Math.hypot(point.x - center.x, point.y - center.y) || 1;
      const x = center.x + ((point.x - center.x) / length) * (length - half);
      const y = center.y + ((point.y - center.y) / length) * (length - half);
      if (index === samples.length - 1) target.moveTo(x, y);
      else target.lineTo(x, y);
    }
    target.closePath();
    target.fill('evenodd');
  }

  /** Ordered-dither speckle so the verge reads as two-tone pixel grass. */
  function ditherGrass(target: CanvasRenderingContext2D): void {
    target.fillStyle = GRASS_DARK;
    for (let y = 0; y < BUFFER.height; y += 2) {
      for (let x = 0; x < BUFFER.width; x += 2) {
        if (BAYER[(y >> 1) & 3]![(x >> 1) & 3]! > 7) continue;
        target.fillRect(x, y, 2, 2);
      }
    }
  }

  function drawCar(target: CanvasRenderingContext2D, racer: Frame['racers'][number], radius: number): void {
    const body = CAR_COLORS[racer.car % CAR_COLORS.length]!;
    const shade = CAR_SHADES[racer.car % CAR_SHADES.length]!;
    target.save();
    target.translate(Math.round(racer.x), Math.round(racer.y));
    target.rotate(racer.heading);
    if (racer.boosting) {
      target.fillStyle = '#ffe14d';
      target.fillRect(-radius - 4, -1, 4, 2);
      target.fillStyle = '#e8503a';
      target.fillRect(-radius - 6, -1, 2, 2);
    }
    target.fillStyle = shade;
    target.fillRect(-radius - 1, -radius, radius * 2 + 2, radius * 2);
    target.fillStyle = body;
    target.fillRect(-radius, -radius + 1, radius * 2, radius * 2 - 2);
    target.fillStyle = '#10131a';
    target.fillRect(radius - 2, -radius + 1, 2, radius * 2 - 2);
    target.restore();
  }

  function draw(): void {
    animation = active && !disposed ? requestAnimationFrame(draw) : 0;
    void sendDrive();
    if (!painter || !canvas || !pixels || !buffer || !frame) return;

    const target = pixels;
    target.fillStyle = VOID;
    target.fillRect(0, 0, BUFFER.width, BUFFER.height);
    target.fillStyle = GRASS;
    target.fillRect(0, 0, BUFFER.width, BUFFER.height);
    ditherGrass(target);

    const samples = frame.track.samples;
    const half = frame.track.halfWidth;

    target.fillStyle = ASPHALT_DARK;
    ribbon(target, samples, half + 3);
    target.fillStyle = ASPHALT;
    ribbon(target, samples, half);

    // Kerb dashes alternate colour along the outer edge.
    samples.forEach((point, index) => {
      if (index % 4 >= 2) return;
      const length = Math.hypot(point.x - BUFFER.width / 2, point.y - BUFFER.height / 2) || 1;
      const ox = BUFFER.width / 2 + ((point.x - BUFFER.width / 2) / length) * (length + half + 1);
      const oy = BUFFER.height / 2 + ((point.y - BUFFER.height / 2) / length) * (length + half + 1);
      target.fillStyle = index % 8 < 4 ? '#e8503a' : '#f4f4ec';
      target.fillRect(Math.round(ox) - 1, Math.round(oy) - 1, 2, 2);
    });

    // Start/finish chequer at the zero-angle sample.
    const line = samples[0];
    if (line) {
      for (let offset = -half; offset <= half; offset += 2) {
        target.fillStyle = ((offset + half) >> 1) % 2 === 0 ? '#f4f4ec' : '#10131a';
        target.fillRect(Math.round(line.x) - 1, Math.round(line.y) + offset, 3, 2);
      }
    }

    for (const pad of frame.pads) {
      if (!pad.active) {
        target.fillStyle = '#5a6070';
        target.fillRect(Math.round(pad.x) - 2, Math.round(pad.y) - 2, 4, 4);
        continue;
      }
      const pulse = (frame.tick + Math.round(pad.x)) % 8 < 4;
      target.fillStyle = pulse ? '#ffe14d' : '#f8d84a';
      target.fillRect(Math.round(pad.x) - 3, Math.round(pad.y) - 3, 6, 6);
      target.fillStyle = '#fffbe0';
      target.fillRect(Math.round(pad.x) - 1, Math.round(pad.y) - 1, 2, 2);
    }

    for (const racer of frame.racers) drawCar(target, racer, frame.carRadius);

    if (frame.phase === 'countdown') {
      target.fillStyle = 'rgba(16,19,26,0.72)';
      target.fillRect(0, BUFFER.height / 2 - 18, BUFFER.width, 36);
      target.fillStyle = '#f8d84a';
      target.font = '700 26px ui-monospace, monospace';
      target.textAlign = 'center';
      target.fillText(String(frame.countdown || 'GO'), BUFFER.width / 2, BUFFER.height / 2 + 9);
      target.textAlign = 'left';
    } else if (frame.phase !== 'racing') {
      target.fillStyle = 'rgba(16,19,26,0.72)';
      target.fillRect(0, BUFFER.height / 2 - 14, BUFFER.width, 28);
      target.fillStyle = '#f8d84a';
      target.font = '700 15px ui-monospace, monospace';
      target.textAlign = 'center';
      target.fillText(frame.phase === 'finished' ? 'RACE OVER' : 'ON THE GRID', BUFFER.width / 2, BUFFER.height / 2 + 6);
      target.textAlign = 'left';
    }

    painter.imageSmoothingEnabled = false;
    painter.clearRect(0, 0, canvas.width, canvas.height);
    painter.drawImage(buffer, 0, 0, canvas.width, canvas.height);

    // CRT wash, applied after the upscale so the lines stay one device pixel.
    painter.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0; y < canvas.height; y += 4) painter.fillRect(0, y, canvas.width, 2);
  }

  function onKeyDown(event: KeyboardEvent): void {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'w', 'a', 's', 'd', 'Shift'].includes(key)) {
      event.preventDefault();
      held.add(key);
    }
  }

  function onKeyUp(event: KeyboardEvent): void {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    held.delete(key);
  }

  function onPointer(event: PointerEvent): void {
    if (!canvas || !event.isPrimary) return;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / Math.max(1, bounds.width);
    const y = (event.clientY - bounds.top) / Math.max(1, bounds.height);
    touchSteer = x < 0.5 ? (x / 0.5) * 2 - 1 : 0;
    touchThrottle = x >= 0.5 ? 1 : y < 0.5 ? 1 : 0;
  }

  function releasePointer(): void {
    touchSteer = 0;
    touchThrottle = 0;
  }

  return {
    async initialize(next: GameContext): Promise<void> {
      context = next;
      const host = document.createElement('section');
      host.dataset['game'] = 'pixel-racers';
      host.style.cssText =
        'width:100%;min-width:0;max-width:1100px;margin:auto;padding:12px;box-sizing:border-box;background:#161a22;color:#e4ebf5;border-radius:4px';
      const shadow = host.attachShadow({ mode: 'open' });
      const sheet = document.createElement('style');
      sheet.textContent = STYLE;
      const body = document.createElement('div');
      body.innerHTML = MARKUP;
      shadow.append(sheet, ...Array.from(body.childNodes));
      root = host;

      buffer = document.createElement('canvas');
      buffer.width = BUFFER.width;
      buffer.height = BUFFER.height;
      pixels = buffer.getContext('2d');
      if (pixels) pixels.imageSmoothingEnabled = false;

      canvas = shadow.querySelector('canvas') ?? undefined;
      if (canvas) {
        canvas.setAttribute('aria-label', 'Pixel Racers circuit');
        painter = canvas.getContext('2d');
        canvas.onkeydown = onKeyDown;
        canvas.onkeyup = onKeyUp;
        canvas.onblur = () => held.clear();
        canvas.onpointerdown = (event) => {
          if (!event.isPrimary) return;
          canvas!.setPointerCapture(event.pointerId);
          onPointer(event);
        };
        canvas.onpointermove = (event) => {
          if (event.isPrimary && event.buttons > 0) onPointer(event);
        };
        canvas.onpointerup = releasePointer;
        canvas.onpointercancel = releasePointer;
      }
      status = shadow.getElementById('status') ?? undefined;
      notice = shadow.getElementById('notice') ?? undefined;
      phaseLabel = shadow.getElementById('phase') ?? undefined;
      gridList = shadow.getElementById('grid') ?? undefined;
      fuelRow = shadow.getElementById('fuel') ?? undefined;
      fuelFill = shadow.getElementById('fuelfill') ?? undefined;
      fuelText = shadow.getElementById('fueltext') ?? undefined;
      joinButton = (shadow.getElementById('join') as HTMLButtonElement | null) ?? undefined;
      leaveButton = (shadow.getElementById('leave') as HTMLButtonElement | null) ?? undefined;
      startButton = (shadow.getElementById('start') as HTMLButtonElement | null) ?? undefined;

      const command = async (type: string, payload: unknown): Promise<void> => {
        if (pending) return;
        pending = true;
        refresh();
        try {
          await submit(type, payload);
        } finally {
          pending = false;
          refresh();
        }
      };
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
        canvas.onpointerdown = null;
        canvas.onpointermove = null;
        canvas.onpointerup = null;
        canvas.onpointercancel = null;
      }
      root?.remove();
      root = undefined;
      canvas = undefined;
      painter = null;
      buffer = undefined;
      pixels = null;
      frame = undefined;
      context = undefined;
    },
  };
}
