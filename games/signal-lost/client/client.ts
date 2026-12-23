/**
 * Signal Lost browser plugin (SDK-001 lifecycle, canvas2d rendering).
 *
 * Visual language: an amber oscilloscope. A dim phosphor grid, a live carrier
 * trace, and the round's glyphs drawn as distinct vector sigils. What each seat
 * is allowed to draw is decided entirely by its authoritative snapshot, so a
 * decoder's screen can never show the secret even if the browser is inspected.
 * The only things this client sends are glyph transmissions and a guess.
 */
import type { GameContext, GamePlugin, GameSnapshot } from '@play-platform/contracts';
import type { SignalLostPlayerSnapshot } from '../src/index.js';

type Frame = SignalLostPlayerSnapshot;

const GLYPH_COLORS = ['#ffcf6b', '#ff9d5c', '#ffe9a8', '#ff7a6b', '#ffd27a', '#ffb46b'];
const VOW = ['circle', 'diamond', 'triangle', 'square', 'star', 'cross'] as const;

const STYLE = `
:host{display:block}
*{box-sizing:border-box}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;margin:0 0 10px}
h2{margin:0;flex:1 1 220px;font:600 22px/1.1 "Courier New",ui-monospace,monospace;letter-spacing:0;color:#ffcf6b;text-transform:uppercase}
#phase{font:600 12px/1 ui-monospace,monospace;color:#c8a86a;text-transform:uppercase}
#role{font:600 12px/1 ui-monospace,monospace;color:#05060c;background:#ffcf6b;padding:4px 8px;border-radius:3px;text-transform:uppercase}
canvas{display:block;width:100%;aspect-ratio:3/2;background:#0a0803;border:1px solid #3a2c10;border-radius:4px;touch-action:none}
canvas:focus-visible{outline:2px solid #ffcf6b;outline-offset:2px}
.panel{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
button{font:600 13px/1 ui-monospace,monospace;padding:9px 12px;border:1px solid #6a5320;border-radius:3px;background:#181005;color:#ffcf6b;cursor:pointer;text-transform:uppercase}
button:hover:enabled{background:#261906;border-color:#ffcf6b}
button:disabled{opacity:.4;cursor:default}
button[aria-pressed="true"]{background:#ffcf6b;color:#0a0803}
.glyph{width:44px;height:44px;padding:0;font-size:18px}
.chip{display:inline-block;min-width:26px;padding:6px 8px;margin:2px;border:1px solid #6a5320;border-radius:3px;color:#ffe9a8;font:600 14px/1 ui-monospace,monospace;text-align:center}
.chip.lost{opacity:.28;text-decoration:line-through}
.chip.pick{border-color:#ffcf6b;background:#241704}
#secret .chip{border-color:#ff9d5c;color:#fff}
.label{font:600 11px/1 ui-monospace,monospace;color:#c8a86a;text-transform:uppercase;margin:6px 0 2px}
p{margin:8px 0;font:13px/1.5 ui-monospace,monospace;color:#d8c39a}
#status{min-height:20px;color:#f2e6c8}
#notice{color:#ff6b6b;min-height:18px}
#budget{font:600 12px/1 ui-monospace,monospace;color:#ffe9a8}
ol,ul{margin:0;padding-left:22px;line-height:1.5}
h3{margin:12px 0 6px;font:600 14px ui-monospace,monospace;color:#c8a86a}
summary{cursor:pointer;padding:8px 0;font:600 13px ui-monospace,monospace;color:#ffcf6b}
[hidden]{display:none!important}
`;

const MARKUP = `<header><h2>Signal Lost</h2><span id="role" hidden></span><span id="phase"></span></header>
<canvas width="900" height="600" tabindex="0" aria-label="Signal scope"></canvas>
<div class="panel lobby"><button id="join">Join the team</button><button id="leave" hidden>Leave the team</button><button id="start" hidden>Start the match</button></div>
<div class="panel encoder" hidden>
  <span class="label">Your code</span><span id="secret"></span>
  <div class="label">Transmit</div><span id="send"></span>
  <span id="budget"></span>
</div>
<div class="panel decoder" hidden>
  <span class="label">Received (some are lost)</span><div id="received"></div>
  <div class="label">Reconstruction</div><div id="picks"></div>
  <span id="sendrow"></span><span id="budget2"></span>
</div>
<div class="panel scored" hidden><button id="next">Next round</button></div>
<p id="status" role="status"></p>
<p id="notice" role="alert"></p>
<details><summary>How to play</summary>
<p>One player sees a secret glyph code; another must rebuild it. The only channel is a handful of icon transmissions, and the line drops some of them.</p>
<h3>Playing a round</h3>
<ol><li>The host starts the match and the server picks an encoder and a decoder.</li><li>The encoder taps glyphs to send them. Some transmissions are lost, so repeat what matters.</li><li>The decoder watches what arrives and submits a full reconstruction, in order, before time runs out.</li><li>A perfect reconstruction is clean contact. Three rounds make a match.</li></ol>
</details>`;

function sigil(painter: CanvasRenderingContext2D, icon: number, x: number, y: number, r: number, color: string): void {
  painter.strokeStyle = color;
  painter.fillStyle = color;
  painter.lineWidth = 3;
  painter.beginPath();
  switch (VOW[icon % VOW.length]) {
    case 'diamond':
      painter.moveTo(x, y - r); painter.lineTo(x + r, y); painter.lineTo(x, y + r); painter.lineTo(x - r, y); painter.closePath(); painter.stroke(); break;
    case 'triangle':
      painter.moveTo(x, y - r); painter.lineTo(x + r, y + r); painter.lineTo(x - r, y + r); painter.closePath(); painter.stroke(); break;
    case 'square':
      painter.strokeRect(x - r, y - r, r * 2, r * 2); break;
    case 'star': {
      for (let i = 0; i < 5; i++) {
        const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const px = x + Math.cos(a) * r; const py = y + Math.sin(a) * r;
        if (i === 0) painter.moveTo(px, py); else painter.lineTo(px, py);
      }
      painter.closePath(); painter.stroke(); break;
    }
    case 'cross':
      painter.moveTo(x - r, y - r); painter.lineTo(x + r, y + r);
      painter.moveTo(x + r, y - r); painter.lineTo(x - r, y + r); painter.stroke(); break;
    default:
      painter.arc(x, y, r, 0, Math.PI * 2); painter.stroke();
  }
}

export function create(): GamePlugin {
  let context: GameContext | undefined;
  let root: HTMLElement | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let painter: CanvasRenderingContext2D | null = null;
  let shadow: ShadowRoot | undefined;
  let animation = 0;
  let active = false;
  let disposed = false;
  let pending = false;

  let frame: Frame | undefined;
  let unsubscribe: (() => void) | undefined;
  let picks: number[] = [];
  let lastRound = -1;

  const q = <T extends HTMLElement>(id: string): T | undefined => shadow?.getElementById(id) as T | null ?? undefined;
  const qs = (selector: string): HTMLElement | undefined => shadow?.querySelector(selector) ?? undefined;

  async function submit(type: string, payload: unknown): Promise<void> {
    if (!active || disposed || !context) return;
    const notice = q<HTMLElement>('notice');
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload });
      if (notice && !disposed) notice.textContent = receipt.status === 'rejected' ? receipt.error?.message ?? 'Rejected' : '';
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

  function myRole(): 'encoder' | 'decoder' | 'observer' {
    if (!frame || frame.me < 0) return 'observer';
    return frame.players[frame.me]?.role ?? 'observer';
  }

  function renderGlyphButtons(container: HTMLElement, onClick: (icon: number) => void, prefix: string): void {
    container.replaceChildren();
    for (let icon = 0; icon < (frame?.vocab ?? 6); icon++) {
      const b = document.createElement('button');
      b.className = 'glyph';
      b.textContent = String(icon);
      b.setAttribute('aria-label', `${prefix} glyph ${icon}`);
      b.dataset[prefix === 'Send' ? 'sendIcon' : 'pickIcon'] = String(icon);
      b.onclick = () => onClick(icon);
      container.appendChild(b);
    }
  }

  function refresh(): void {
    if (!frame || !root || disposed || !shadow) return;
    const role = myRole();
    root.dataset['phase'] = frame.phase;
    root.dataset['round'] = String(frame.round);
    root.dataset['seats'] = String(frame.players.length);
    root.dataset['me'] = String(frame.me);
    root.dataset['role'] = role;

    const roleEl = q<HTMLElement>('role');
    if (roleEl) { roleEl.hidden = role === 'observer' || frame.phase === 'lobby'; roleEl.textContent = role; }
    const phaseEl = q<HTMLElement>('phase');
    if (phaseEl) {
      const remaining = Math.max(0, Math.ceil((frame.deadline - frame.tick) / 20));
      phaseEl.textContent = frame.phase === 'running' ? `round ${frame.round + 1} · ${remaining}s`
        : frame.phase === 'scored' ? 'round complete' : frame.phase === 'finished' ? 'match over' : 'assembling the team';
    }

    const isHost = context?.role === 'host';
    const canAct = context?.role !== 'observer';
    const seated = frame.players.some((p) => p.id === context?.participantId);
    qs('.lobby')?.toggleAttribute('hidden', frame.phase !== 'lobby');
    qs('.encoder')?.toggleAttribute('hidden', !(frame.phase === 'running' && role === 'encoder'));
    qs('.decoder')?.toggleAttribute('hidden', !(frame.phase === 'running' && role === 'decoder'));
    qs('.scored')?.toggleAttribute('hidden', frame.phase !== 'scored' || !isHost);

    const join = q<HTMLButtonElement>('join');
    if (join) { join.hidden = !canAct || seated; join.disabled = pending; }
    const leave = q<HTMLButtonElement>('leave');
    if (leave) { leave.hidden = !canAct || !seated; leave.disabled = pending; }
    const start = q<HTMLButtonElement>('start');
    if (start) { start.hidden = !isHost; start.disabled = pending || frame.players.length < 2; }
    const next = q<HTMLButtonElement>('next');
    if (next) next.disabled = pending;

    if (frame.phase === 'running' && role === 'encoder') {
      root.dataset['sent'] = String(frame.sentCount);
      if (picks.length) picks = [];
      const secret = q<HTMLElement>('secret');
      if (secret) {
        secret.replaceChildren(...(frame.secret ?? []).map((icon) => {
          const s = document.createElement('span'); s.className = 'chip'; s.dataset['secretIcon'] = String(icon); s.textContent = String(icon); return s;
        }));
      }
      const send = q<HTMLElement>('send');
      if (send && !send.childElementCount) renderGlyphButtons(send, (icon) => void command('signal', { round: frame?.round, icon }), 'Send');
      const budget = q<HTMLElement>('budget');
      if (budget) budget.textContent = `transmissions left: ${Math.max(0, frame.budget - frame.sentCount)}`;
    }

    if (frame.phase === 'running' && role === 'decoder') {
      root.dataset['delivered'] = String(frame.delivered.length);
      const received = q<HTMLElement>('received');
      if (received) {
        const want = frame.delivered;
        if (received.childElementCount !== want.length) {
          received.replaceChildren(...want.map((icon) => { const s = document.createElement('span'); s.className = 'chip'; s.dataset['receivedIcon'] = String(icon); s.textContent = String(icon); return s; }));
        }
      }
      const picksEl = q<HTMLElement>('picks');
      if (picksEl) {
        const want = picks;
        if (picksEl.childElementCount !== want.length + 1) {
          picksEl.replaceChildren(
            ...want.map((icon, index) => { const s = document.createElement('span'); s.className = 'chip pick'; s.dataset['pickedGlyph'] = String(icon); s.dataset['pickIndex'] = String(index); s.textContent = String(icon); return s; }),
            (() => { const undo = document.createElement('button'); undo.textContent = '⌫'; undo.setAttribute('aria-label', 'Undo last glyph'); undo.dataset['undo'] = 'true'; undo.onclick = () => { picks.pop(); refresh(); }; return undo; })(),
          );
        }
      }
      const sendrow = q<HTMLElement>('sendrow');
      if (sendrow && !sendrow.childElementCount) renderGlyphButtons(sendrow, (icon) => { if (picks.length < (frame?.codeLength ?? 0)) { picks.push(icon); refresh(); } }, 'Pick');
      const submitEl = document.createElement('button');
      const budget2 = q<HTMLElement>('budget2');
      if (budget2) {
        if (!budget2.childElementCount) {
          submitEl.textContent = 'Send reconstruction';
          submitEl.dataset['submitGuess'] = 'true';
          submitEl.disabled = pending || picks.length !== (frame.codeLength ?? 0);
          submitEl.onclick = () => void command('guess', { round: frame?.round, code: picks.slice() });
          budget2.replaceChildren(submitEl);
        } else {
          const existing = budget2.querySelector('[data-submit-guess]') as HTMLButtonElement | null;
          if (existing) existing.disabled = pending || picks.length !== (frame.codeLength ?? 0);
        }
      }
    }

    const status = q<HTMLElement>('status');
    if (status) {
      const perfect = frame.roundResults.filter((r) => r.perfect).length;
      status.textContent = frame.phase === 'finished'
        ? (frame.teamWon ? `Contact restored — ${frame.teamScore} glyphs recovered, ${perfect} clean rounds.` : `Signal lost — ${frame.teamScore} glyphs recovered. The team needed ${frame.target} clean rounds.`)
        : frame.phase === 'scored'
          ? `Last round: ${frame.roundResults.at(-1)?.lost ? 'signal lost' : `${frame.roundResults.at(-1)?.decode}/${frame.roundResults.at(-1)?.length} glyphs`} · ${perfect}/${frame.target} clean rounds`
          : frame.phase === 'running'
            ? role === 'encoder' ? 'You are the encoder: send your code before the tone fades.'
              : role === 'decoder' ? 'You are the decoder: rebuild the code from what survives.'
                : 'Watching the channel.'
            : `${frame.players.length} on the team. Two players start a match.`;
    }
  }

  function onSnapshot(snapshot: GameSnapshot): void {
    if (disposed || snapshot.gameInstanceId !== context?.gameInstanceId) return;
    const next = snapshot.state as Frame | null;
    if (!next || !Array.isArray(next.players)) return;
    if (next.round !== lastRound) { picks = []; lastRound = next.round; const send = shadow?.getElementById('send'); if (send) send.replaceChildren(); }
    frame = next;
    refresh();
  }

  function draw(): void {
    animation = requestAnimationFrame(draw);
    if (!painter || !canvas || !frame || disposed) return;
    const ctx = painter;
    const w = canvas.width; const h = canvas.height;
    const t = performance.now() / 1000;
    painter.setTransform(1, 0, 0, 1, 0, 0);
    painter.fillStyle = '#0a0803'; painter.fillRect(0, 0, w, h);

    painter.strokeStyle = 'rgba(255,207,107,0.08)'; painter.lineWidth = 1;
    painter.beginPath();
    for (let x = 0; x <= w; x += 45) { painter.moveTo(x, 0); painter.lineTo(x, h); }
    for (let y = 0; y <= h; y += 45) { painter.moveTo(0, y); painter.lineTo(w, y); }
    painter.stroke();

    // Live carrier trace: an animated phosphor line so the scope always varies.
    painter.strokeStyle = '#ffcf6b'; painter.lineWidth = 2; painter.shadowColor = '#ffcf6b'; painter.shadowBlur = 12;
    painter.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const y = h / 2 + Math.sin(x / 42 + t * 2.2) * (24 + 10 * Math.sin(t)) + Math.sin(x / 11 + t * 5) * 6;
      if (x === 0) painter.moveTo(x, y); else painter.lineTo(x, y);
    }
    painter.stroke(); painter.shadowBlur = 0;

    const role = myRole();
    const glyphs: number[] = role === 'encoder' ? (frame.secret ?? []) : role === 'decoder' ? frame.delivered : [];
    const step = Math.min(120, (w - 80) / Math.max(1, glyphs.length + 1));
    glyphs.forEach((icon, index) => {
      const x = 60 + step * index;
      sigil(ctx, icon, x, 90, 26, GLYPH_COLORS[icon % GLYPH_COLORS.length]!);
    });

    if (role === 'decoder') {
      const received = frame.delivered;
      const remaining = Math.max(0, frame.deadline - frame.tick);
      painter.fillStyle = 'rgba(255,207,107,0.25)';
      painter.fillRect(40, h - 40, (w - 80) * (remaining / frame.deadline), 10);
      received.forEach((icon, index) => sigil(ctx, icon, 60 + step * index, h - 90, 18, '#ffe9a8'));
    }
    if (role === 'encoder') {
      painter.fillStyle = '#c8a86a'; painter.font = '600 22px "Courier New",ui-monospace,monospace'; painter.textAlign = 'center';
      painter.fillText(`${frame.budget - frame.sentCount} transmissions left`, w / 2, h - 40);
    }

    if (frame.phase !== 'running') {
      painter.fillStyle = 'rgba(10,8,3,0.72)'; painter.fillRect(0, h / 2 - 46, w, 92);
      painter.fillStyle = '#ffcf6b'; painter.font = '600 40px "Courier New",ui-monospace,monospace'; painter.textAlign = 'center';
      painter.fillText(frame.phase === 'finished' ? (frame.teamWon ? 'CONTACT RESTORED' : 'SIGNAL LOST') : frame.phase === 'scored' ? 'ROUND COMPLETE' : 'AWAITING TEAM', w / 2, h / 2 + 14);
    }
  }

  return {
    async initialize(next: GameContext): Promise<void> {
      context = next;
      const host = document.createElement('section');
      host.dataset['game'] = 'signal-lost';
      host.style.cssText = 'width:100%;min-width:0;max-width:1000px;margin:auto;padding:12px;box-sizing:border-box;background:#0a0803;color:#f2e6c8;border-radius:6px';
      shadow = host.attachShadow({ mode: 'open' });
      const sheet = document.createElement('style');
      sheet.textContent = STYLE;
      const body = document.createElement('div');
      body.innerHTML = MARKUP;
      shadow.append(sheet, ...Array.from(body.childNodes));
      root = host;

      canvas = shadow.querySelector('canvas') ?? undefined;
      if (canvas) painter = canvas.getContext('2d');
      q<HTMLButtonElement>('join')?.addEventListener('click', () => void command('join', {}));
      q<HTMLButtonElement>('leave')?.addEventListener('click', () => void command('leave', {}));
      q<HTMLButtonElement>('start')?.addEventListener('click', () => void command('start', {}));
      q<HTMLButtonElement>('next')?.addEventListener('click', () => void command('next', {}));

      next.mountElement.appendChild(host);
      unsubscribe = next.onSnapshot(onSnapshot);
      onSnapshot(await next.getSnapshot());
    },
    async start(): Promise<void> { active = true; if (!animation) animation = requestAnimationFrame(draw); refresh(); },
    async pause(): Promise<void> { active = false; cancelAnimationFrame(animation); animation = 0; },
    async resume(): Promise<void> { active = true; if (!animation) animation = requestAnimationFrame(draw); },
    async stop(): Promise<void> { active = false; cancelAnimationFrame(animation); animation = 0; },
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
