/**
 * Human Circuit browser plugin (SDK-001 lifecycle, canvas2d rendering).
 *
 * Visual language: populated circuit board. A dark solder-mask field carries
 * copper traces between square pads, each pad a machine stage. The live signal
 * packet is a bright bead travelling the copper, and the dwell deadline burns
 * down as a shrinking arc around the destination pad. Silkscreen labels sit in
 * white stencil type.
 *
 * Rendering is driven entirely by authoritative snapshots. The only thing this
 * client sends is one bus selector value for a stage it owns.
 */
import type { GameContext, GamePlugin, GameSnapshot } from '@play-platform/contracts';
import type { HumanCircuitPlayerSnapshot } from '../src/index.js';

type Frame = HumanCircuitPlayerSnapshot;

const MASK = '#0b2219';
const COPPER = '#b87333';
const COPPER_BRIGHT = '#e9a85c';
const SILK = '#e8efe9';
const SIGNAL = '#7dfca8';
const FAULT = '#ff6b5a';

const BUS_COLORS = ['#e9a85c', '#7dc8fc', '#c6f06a', '#f4a3d8'];

const STYLE = `
:host{display:block}
*{box-sizing:border-box}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;margin:0 0 10px}
h2{margin:0;flex:1 1 240px;font:600 21px/1.1 ui-monospace,"Courier New",monospace;color:#7dfca8;text-transform:uppercase;letter-spacing:1px}
#phase{font:600 11px/1 ui-monospace,monospace;color:#6f8c7e;text-transform:uppercase;letter-spacing:1px}
canvas{display:block;width:100%;aspect-ratio:16/9;background:#071711;border:1px solid #1d4433;border-radius:3px}
.controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
button{font:600 12px/1 ui-monospace,monospace;padding:9px 13px;border:1px solid #7dfca8;border-radius:3px;background:#0b2219;color:#7dfca8;cursor:pointer;text-transform:uppercase;letter-spacing:1px}
button:hover:enabled{background:#123528}
button:disabled{opacity:.4;cursor:default}
button[aria-pressed="true"]{background:#7dfca8;color:#071711}
ol,ul{margin:0;padding-left:22px;line-height:1.5}
p{margin:8px 0;font:12px/1.5 ui-monospace,monospace;color:#a8c3b6}
#status{min-height:20px;color:#dceee4}
#notice{color:#ff6b5a;min-height:18px}
#panels{display:flex;flex-direction:column;gap:10px;margin:10px 0}
.panel{border:1px solid #1d4433;border-radius:3px;padding:9px;background:#0b2219}
.panel h4{margin:0 0 7px;font:600 12px ui-monospace,monospace;color:#7dfca8;text-transform:uppercase;letter-spacing:1px}
.buses{display:flex;flex-wrap:wrap;gap:6px}
#gauges{margin:10px 0;padding:9px;border:1px dashed #b87333;border-radius:3px;background:#140f07}
#gauges h4{margin:0 0 6px;font:600 12px ui-monospace,monospace;color:#e9a85c;text-transform:uppercase;letter-spacing:1px}
#gauges ul{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px}
#gauges li{font:600 12px ui-monospace,monospace;color:#f3d9b0;border:1px solid #6b4a22;border-radius:3px;padding:6px 9px}
#ledger{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0;font:600 11px ui-monospace,monospace;color:#6f8c7e;text-transform:uppercase;letter-spacing:1px}
#ledger b{color:#dceee4}
#log{list-style:none;margin:8px 0 0;padding:0;font:11px/1.6 ui-monospace,monospace;color:#8fae9f}
h3{margin:12px 0 6px;font:600 13px ui-monospace,monospace;color:#6f8c7e;letter-spacing:1px}
summary{cursor:pointer;padding:8px 0;font:600 12px ui-monospace,monospace;color:#7dfca8;letter-spacing:1px}
[hidden]{display:none!important}
`;

const MARKUP = `<header><h2>Human Circuit</h2><span id="phase"></span></header>
<canvas width="1280" height="720"></canvas>
<p id="ledger"></p>
<div id="gauges" hidden><h4>Your gauges (read these out)</h4><ul id="gaugelist"></ul></div>
<div id="panels"></div>
<p id="status" role="status"></p>
<div class="controls"><button id="join">Take a station</button><button id="leave">Leave station</button><button id="start">Power up</button></div>
<p id="notice" role="alert"></p>
<ul id="log"></ul>
<details><summary>How to play</summary>
<p>One machine, split between its operators. A signal walks the board and every stage must be on the right bus before the dwell runs out.</p>
<h3>Running the machine</h3>
<ol><li>Take a station; stages are dealt round-robin, so you may hold more than one.</li><li>Your gauges show the bus required by the stage <em>after</em> yours, never your own. Read them aloud.</li><li>Set your stage to the bus your neighbour reads out before the dwell arc empties.</li><li>Deliver three signals to clear a circuit. Three faults trip the breaker.</li></ol>
<h3>Notes</h3>
<ul><li>The required wiring is redrawn for every signal, so relaying never stops.</li><li>Each cleared circuit adds a stage and shortens the dwell.</li></ul>
</details>`;

export function create(): GamePlugin {
  let context: GameContext | undefined;
  let root: HTMLElement | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let painter: CanvasRenderingContext2D | null = null;
  let status: HTMLElement | undefined;
  let notice: HTMLElement | undefined;
  let phaseLabel: HTMLElement | undefined;
  let ledger: HTMLElement | undefined;
  let panels: HTMLElement | undefined;
  let gauges: HTMLElement | undefined;
  let gaugeList: HTMLElement | undefined;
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

  /** Pad centres are laid out as a serpentine board run. */
  function padPositions(count: number, width: number, height: number): Array<{ x: number; y: number }> {
    const positions: Array<{ x: number; y: number }> = [];
    const perRow = Math.min(count, 3);
    const rows = Math.ceil(count / perRow);
    const marginX = width * 0.14;
    const marginY = height * 0.26;
    const spanX = width - marginX * 2;
    const spanY = height - marginY * 2;
    for (let index = 0; index < count; index += 1) {
      const row = Math.floor(index / perRow);
      const slot = index % perRow;
      const reversed = row % 2 === 1;
      const column = reversed ? perRow - 1 - slot : slot;
      const x = perRow === 1 ? width / 2 : marginX + (column / (perRow - 1)) * spanX;
      const y = rows === 1 ? height / 2 : marginY + (row / (rows - 1)) * spanY;
      positions.push({ x, y });
    }
    return positions;
  }

  function refresh(): void {
    if (!frame || !root || disposed) return;
    root.dataset['phase'] = frame.phase;
    root.dataset['round'] = String(frame.round);
    root.dataset['tick'] = String(frame.tick);
    root.dataset['level'] = String(frame.level);
    root.dataset['faults'] = String(frame.faults);
    root.dataset['delivered'] = String(frame.delivered);
    root.dataset['stations'] = String(frame.stations.length);
    root.dataset['mine'] = frame.mine.join(',');
    root.dataset['relays'] = String(frame.relays.length);
    root.dataset['operators'] = String(frame.operators);

    const seated = frame.mine.length > 0;
    const isHost = context?.role === 'host';
    const canAct = context?.role !== 'observer';
    if (joinButton) {
      joinButton.hidden = !canAct || seated;
      joinButton.disabled = pending || frame.phase === 'running' || frame.operators >= 6;
    }
    if (leaveButton) {
      leaveButton.hidden = !canAct || !seated;
      leaveButton.disabled = pending;
    }
    if (startButton) {
      startButton.hidden = !isHost;
      startButton.disabled = pending || frame.phase === 'running' || frame.operators < 1;
    }

    if (phaseLabel) {
      phaseLabel.textContent =
        frame.phase === 'running'
          ? `Circuit ${frame.level} of ${frame.levels}`
          : frame.phase === 'tripped'
            ? 'Breaker tripped'
            : frame.phase === 'complete'
              ? 'All circuits cleared'
              : 'Powered down';
    }

    if (ledger) {
      ledger.innerHTML = '';
      const entries: Array<[string, string]> = [
        ['Circuit', `${frame.level}/${frame.levels}`],
        ['Delivered', `${frame.delivered}/${frame.quota}`],
        ['Faults', `${frame.faults}/${frame.faultLimit}`],
        ['Operators', String(frame.operators)],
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

    if (gauges && gaugeList) {
      gauges.hidden = frame.relays.length === 0 || frame.phase !== 'running';
      gaugeList.replaceChildren(
        ...frame.relays.map((relay) => {
          const item = document.createElement('li');
          item.textContent = `Stage ${relay.stage + 1} needs ${relay.requiredLabel}`;
          return item;
        }),
      );
    }

    if (panels) {
      const owned = frame.stations.filter((station) => frame!.mine.includes(station.stage));
      panels.replaceChildren(
        ...owned.map((station) => {
          const panel = document.createElement('div');
          panel.className = 'panel';
          const heading = document.createElement('h4');
          heading.textContent = `Stage ${station.stage + 1} selector - now on ${station.busLabel}`;
          const row = document.createElement('div');
          row.className = 'buses';
          frame!.buses.forEach((bus, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = bus;
            button.setAttribute('aria-pressed', String(station.bus === index));
            button.disabled = pending || frame!.phase !== 'running';
            button.onclick = () =>
              void command('set', { round: frame!.round, stage: station.stage, bus: index });
            row.appendChild(button);
          });
          panel.append(heading, row);
          return panel;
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
      if (frame.phase === 'idle') {
        status.textContent = frame.operators
          ? `${frame.operators} operator(s) staffed. Waiting for the host to power up.`
          : 'Take a station to staff the machine.';
      } else if (frame.phase === 'running') {
        status.textContent = frame.packet
          ? `Signal ${frame.packet.serial} is at stage ${frame.packet.stage + 1}. ${frame.packet.remaining} ticks of dwell left.`
          : 'Machine running.';
      } else if (frame.phase === 'tripped') {
        status.textContent = `Breaker tripped after ${frame.faultLimit} faults. Power up to try again.`;
      } else {
        status.textContent = 'Every circuit cleared. The machine is yours.';
      }
    }
  }

  function onSnapshot(snapshot: GameSnapshot | undefined): void {
    if (!snapshot || disposed) return;
    if (context && snapshot.gameInstanceId && snapshot.gameInstanceId !== context.gameInstanceId) return;
    frame = snapshot.state as Frame;
    refresh();
  }

  function draw(): void {
    animation = active && !disposed ? requestAnimationFrame(draw) : 0;
    if (!painter || !canvas || !frame) return;
    const { width, height } = canvas;

    painter.fillStyle = '#071711';
    painter.fillRect(0, 0, width, height);

    // Solder mask with a faint ground-fill hatch.
    painter.fillStyle = MASK;
    painter.fillRect(width * 0.04, height * 0.06, width * 0.92, height * 0.88);
    painter.strokeStyle = 'rgba(125,252,168,0.05)';
    painter.lineWidth = 1;
    for (let x = width * 0.04; x < width * 0.96; x += 14) {
      painter.beginPath();
      painter.moveTo(x, height * 0.06);
      painter.lineTo(x, height * 0.94);
      painter.stroke();
    }

    const pads = padPositions(frame.stations.length, width, height);
    const padSize = Math.max(26, Math.min(54, width / 22));

    // Copper traces between consecutive pads, with a via dot at each corner.
    painter.lineCap = 'round';
    painter.lineJoin = 'round';
    for (let index = 0; index < pads.length - 1; index += 1) {
      const from = pads[index]!;
      const to = pads[index + 1]!;
      const midY = (from.y + to.y) / 2;
      painter.strokeStyle = COPPER;
      painter.lineWidth = 7;
      painter.beginPath();
      painter.moveTo(from.x, from.y);
      painter.lineTo(from.x, midY);
      painter.lineTo(to.x, midY);
      painter.lineTo(to.x, to.y);
      painter.stroke();
      painter.strokeStyle = 'rgba(255,214,150,0.28)';
      painter.lineWidth = 2;
      painter.stroke();
    }

    // Entry and exit tails so the board reads as part of a larger machine.
    const first = pads[0];
    const last = pads[pads.length - 1];
    if (first && last) {
      painter.strokeStyle = COPPER;
      painter.lineWidth = 7;
      painter.beginPath();
      painter.moveTo(width * 0.04, first.y);
      painter.lineTo(first.x, first.y);
      painter.moveTo(last.x, last.y);
      painter.lineTo(width * 0.96, last.y);
      painter.stroke();
    }

    pads.forEach((pad, stage) => {
      const station = frame!.stations[stage];
      if (!station) return;
      const owned = frame!.mine.includes(stage);
      const live = frame!.packet?.stage === stage;

      painter!.fillStyle = '#1a1208';
      painter!.fillRect(pad.x - padSize / 2 - 3, pad.y - padSize / 2 - 3, padSize + 6, padSize + 6);
      painter!.fillStyle = live ? COPPER_BRIGHT : COPPER;
      painter!.fillRect(pad.x - padSize / 2, pad.y - padSize / 2, padSize, padSize);
      painter!.fillStyle = MASK;
      painter!.fillRect(pad.x - padSize / 2 + 5, pad.y - padSize / 2 + 5, padSize - 10, padSize - 10);

      // Bus indicator: a coloured chip in the middle of the pad.
      painter!.fillStyle = BUS_COLORS[station.bus % BUS_COLORS.length]!;
      painter!.fillRect(pad.x - padSize / 4, pad.y - padSize / 4, padSize / 2, padSize / 2);

      if (owned) {
        painter!.strokeStyle = SIGNAL;
        painter!.lineWidth = 2;
        painter!.setLineDash([5, 4]);
        painter!.strokeRect(pad.x - padSize / 2 - 7, pad.y - padSize / 2 - 7, padSize + 14, padSize + 14);
        painter!.setLineDash([]);
      }

      painter!.fillStyle = SILK;
      painter!.font = '600 12px ui-monospace, monospace';
      painter!.textAlign = 'center';
      painter!.fillText(`STAGE ${stage + 1}`, pad.x, pad.y - padSize / 2 - 12);
      painter!.fillStyle = '#9fb8ab';
      painter!.font = '11px ui-monospace, monospace';
      painter!.fillText(station.busLabel, pad.x, pad.y + padSize / 2 + 16);
      painter!.textAlign = 'left';
    });

    // Live signal bead plus the burning-down dwell arc.
    const packet = frame.packet;
    if (packet) {
      const pad = pads[packet.stage];
      if (pad) {
        const fraction = frame.dwell > 0 ? packet.remaining / frame.dwell : 0;
        const urgent = fraction < 0.34;
        painter.strokeStyle = urgent ? FAULT : SIGNAL;
        painter.lineWidth = 4;
        painter.beginPath();
        painter.arc(pad.x, pad.y, padSize * 0.92, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
        painter.stroke();

        const pulse = 0.55 + 0.45 * Math.sin(frame.tick * 0.6);
        painter.fillStyle = urgent ? FAULT : SIGNAL;
        painter.globalAlpha = pulse;
        painter.beginPath();
        painter.arc(pad.x, pad.y, 7, 0, Math.PI * 2);
        painter.fill();
        painter.globalAlpha = 1;
      }
    }

    if (frame.phase !== 'running') {
      painter.fillStyle = 'rgba(7,23,17,0.74)';
      painter.fillRect(0, height / 2 - 34, width, 68);
      painter.fillStyle = frame.phase === 'tripped' ? FAULT : SIGNAL;
      painter.font = '600 26px ui-monospace, monospace';
      painter.textAlign = 'center';
      const caption =
        frame.phase === 'tripped' ? 'BREAKER TRIPPED' : frame.phase === 'complete' ? 'CIRCUITS CLEARED' : 'POWERED DOWN';
      painter.fillText(caption, width / 2, height / 2 + 9);
      painter.textAlign = 'left';
    }
  }

  return {
    async initialize(next: GameContext): Promise<void> {
      context = next;
      const host = document.createElement('section');
      host.dataset['game'] = 'human-circuit';
      host.style.cssText =
        'width:100%;min-width:0;max-width:1100px;margin:auto;padding:12px;box-sizing:border-box;background:#071711;color:#dceee4;border-radius:5px';
      const shadow = host.attachShadow({ mode: 'open' });
      const sheet = document.createElement('style');
      sheet.textContent = STYLE;
      const body = document.createElement('div');
      body.innerHTML = MARKUP;
      shadow.append(sheet, ...Array.from(body.childNodes));
      root = host;

      canvas = shadow.querySelector('canvas') ?? undefined;
      if (canvas) {
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', 'Human Circuit board');
        painter = canvas.getContext('2d');
      }
      status = shadow.getElementById('status') ?? undefined;
      notice = shadow.getElementById('notice') ?? undefined;
      phaseLabel = shadow.getElementById('phase') ?? undefined;
      ledger = shadow.getElementById('ledger') ?? undefined;
      panels = shadow.getElementById('panels') ?? undefined;
      gauges = shadow.getElementById('gauges') ?? undefined;
      gaugeList = shadow.getElementById('gaugelist') ?? undefined;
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
      cancelAnimationFrame(animation);
      animation = 0;
    },

    async resume(): Promise<void> {
      active = true;
      if (!animation) animation = requestAnimationFrame(draw);
    },

    async stop(): Promise<void> {
      active = false;
      cancelAnimationFrame(animation);
      animation = 0;
    },

    async dispose(): Promise<void> {
      if (disposed) return;
      disposed = true;
      active = false;
      cancelAnimationFrame(animation);
      animation = 0;
      unsubscribe?.();
      unsubscribe = undefined;
      root?.remove();
      root = undefined;
      canvas = undefined;
      painter = null;
      frame = undefined;
      context = undefined;
    },
  };
}
