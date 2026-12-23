import type { GameContext, GamePlugin, GameSnapshot } from '@play-platform/contracts';
import { DECK_HELP } from '@play-platform/deck-games/help';
import { PHOTO } from './photos.js';

interface HorseBoard {
  pts: number[];
  age: number;
  stock: number[][];
  send: number[];
  last: number[];
  order: number[];
}

interface HorseFrame {
  phase: string;
  round: number;
  tick: number;
  seed: number;
  players: Array<{ id: string; bot?: boolean }>;
  members: string[];
  me: number;
  state: HorseBoard | null;
}

const GOODS = [
  { name: 'Salt', sku: 'NaCl desk', photo: PHOTO.salt, ink: '#5c5346' },
  { name: 'Tea', sku: 'Camellia lot', photo: PHOTO.tea, ink: '#1f4d3a' },
  { name: 'Tin', sku: 'Sn ingot', photo: PHOTO.tin, ink: '#3d4c5c' },
] as const;

const HELP = DECK_HELP['horse-trade']!;
const STYLE = `
:host{display:block;width:100%;min-width:0}
*{box-sizing:border-box}
.firm{
  --ink:#152033;
  --muted:#5b6573;
  --paper:#f3efe6;
  --panel:#fffdf8;
  --line:#d5cfc3;
  --navy:#16324f;
  --brass:#9a7b3c;
  --alert:#8f2d2d;
  position:relative;
  width:100%;
  min-width:0;
  max-width:1080px;
  margin:0 auto;
  color:var(--ink);
  background:
    linear-gradient(180deg, rgba(22,50,79,.08), transparent 180px),
    repeating-linear-gradient(90deg, transparent, transparent 47px, rgba(21,32,51,.03) 48px),
    var(--paper);
  font:15px/1.45 "Helvetica Neue", Helvetica, Arial, sans-serif;
}
#ledger{
  position:absolute;
  left:0;
  top:0;
  width:1px;
  height:1px;
  opacity:0;
  pointer-events:none;
}
.masthead{
  position:relative;
  min-height:168px;
  overflow:hidden;
  color:#f6f1e6;
  background:#102033;
}
.masthead img{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  object-fit:cover;
  object-position:center 62%;
}
.masthead::after{
  content:"";
  position:absolute;
  inset:0;
  background:linear-gradient(90deg, rgba(10,18,28,.88) 0 46%, rgba(10,18,28,.28) 100%);
}
.mast-copy, .mast-meta{position:relative;z-index:1}
.mast-copy{padding:22px 22px 18px;max-width:34rem}
.kicker{
  margin:0 0 6px;
  font-size:12px;
  font-weight:600;
  text-transform:uppercase;
  color:#d7c394;
}
h2{
  margin:0;
  font:650 34px/1.05 Palatino, "Palatino Linotype", "Times New Roman", serif;
  letter-spacing:0;
}
.lede{margin:8px 0 0;max-width:28rem;color:#efe6d4}
.mast-meta{
  display:flex;
  flex-wrap:wrap;
  gap:8px 18px;
  padding:0 22px 16px;
  font-size:13px;
  font-weight:600;
}
.progress{height:4px;background:#d9d1c3}
.progress i{display:block;height:100%;width:0;background:var(--brass)}
.floor{
  display:grid;
  grid-template-columns:repeat(auto-fit, minmax(168px, 1fr));
  gap:10px;
  padding:14px 16px 6px;
}
.seat{
  min-width:0;
  background:var(--panel);
  border:1px solid var(--line);
  border-radius:6px;
  overflow:hidden;
}
.seat.you{border-color:var(--navy);box-shadow:inset 0 0 0 1px var(--navy)}
.seat header{
  display:flex;
  align-items:center;
  gap:8px;
  padding:8px 10px;
  background:var(--navy);
  color:#f4efe4;
}
.avatar{
  width:36px;
  height:36px;
  border-radius:4px;
  overflow:hidden;
  background:#0d1b2a;
  flex:0 0 36px;
}
.avatar video, .avatar img{width:100%;height:100%;object-fit:cover;display:block}
.avatar video.local{transform:scaleX(-1)}
.seat header b{display:block;font-size:13px}
.seat header span{display:block;font-size:11px;color:#c9d3df}
.order{position:relative;height:92px;color:#fff}
.order img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.order .caption{
  position:absolute;
  inset:auto 0 0;
  padding:8px 10px 9px;
  background:linear-gradient(transparent, rgba(12,18,26,.86));
  font-size:12px;
  font-weight:600;
}
.stock{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px 10px}
.chip{
  display:flex;
  align-items:center;
  gap:6px;
  min-height:28px;
  padding:3px 7px 3px 3px;
  border:1px solid var(--line);
  border-radius:4px;
  background:#f7f4ee;
  font-size:12px;
  font-weight:600;
}
.chip img{width:22px;height:22px;object-fit:cover;border-radius:3px}
.ship{padding:0 10px 10px;font-size:12px;color:var(--muted)}
.book{padding:4px 16px 8px}
.book h3{margin:8px 0 8px;font:650 16px/1.2 Palatino, "Times New Roman", serif}
#actions{display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:8px}
.parcel{
  position:relative;
  min-height:118px;
  overflow:hidden;
  border:1px solid var(--line);
  border-radius:6px;
  color:#f7f3ea;
  cursor:pointer;
  text-align:left;
  background:#1b2838;
  font:inherit;
}
.parcel img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.parcel .veil{
  position:absolute;
  inset:0;
  background:linear-gradient(180deg, rgba(12,20,30,.15), rgba(12,20,30,.78));
}
.parcel b, .parcel small{position:relative;display:block;padding:0 10px;z-index:1}
.parcel b{margin-top:58px;font-size:16px}
.parcel small{margin:2px 0 10px;font-size:12px;color:#e4dcc8}
.parcel[aria-pressed="true"]{outline:2px solid var(--brass);outline-offset:1px}
.parcel:disabled{opacity:.45;cursor:default}
.parcel.empty::after{
  content:"";
  position:absolute;
  inset:0;
  background:repeating-linear-gradient(-32deg, transparent, transparent 8px, rgba(247,243,234,.28) 8px 10px);
}
.session{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:4px 16px 10px}
button, select{
  font:600 13px/1.2 "Helvetica Neue", Helvetica, Arial, sans-serif;
  padding:9px 12px;
  border:1px solid var(--navy);
  border-radius:4px;
  background:var(--panel);
  color:var(--navy);
  max-width:100%;
  white-space:normal;
}
button{cursor:pointer}
button:hover:enabled{background:var(--navy);color:#f4efe4}
button:disabled{opacity:.45;cursor:default}
button.primary{background:var(--navy);color:#f4efe4}
p{margin:8px 16px;line-height:1.45;overflow-wrap:anywhere}
#status{min-height:20px;font-weight:600}
#notice{color:var(--alert)}
details{margin:4px 16px 16px;padding:8px 0 0;border-top:1px solid var(--line)}
summary{cursor:pointer;padding:8px 0;font-weight:650}
h3{font-size:15px;margin:12px 0 6px}
ol, ul{margin:0;padding-left:22px;line-height:1.5;overflow-wrap:anywhere}
[hidden]{display:none!important}
@media (max-width:520px){
  h2{font-size:26px}
  .mast-copy{padding:16px 14px 10px}
  .mast-meta, .book, .session, p, details{padding-left:14px;padding-right:14px}
  #actions{grid-template-columns:1fr}
  .parcel{min-height:92px}
  .parcel b{margin-top:36px}
}
`;

function photo(src: string, alt: string): HTMLImageElement {
  const image = document.createElement('img');
  image.src = src;
  image.alt = alt;
  image.decoding = 'async';
  return image;
}

export function create(): GamePlugin {
  let context: GameContext | undefined;
  let root: HTMLElement | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let painter: CanvasRenderingContext2D | null = null;
  let status: HTMLElement | undefined;
  let notice: HTMLElement | undefined;
  let join: HTMLButtonElement | undefined;
  let start: HTMLButtonElement | undefined;
  let count: HTMLElement | undefined;
  let clock: HTMLElement | undefined;
  let bots: HTMLSelectElement | undefined;
  let bar: HTMLElement | undefined;
  let floor: HTMLElement | undefined;
  let frame: HorseFrame | undefined;
  let unsubscribe: (() => void) | undefined;
  let offMedia: (() => void) | undefined;
  let animation = 0;
  let active = false;
  let pending = false;
  let dirty = false;
  let sending = false;
  let pointer = { x: 0.5, y: 0.5, tap: false, down: false, action: -1 };
  const videos = new Map<string, { video: HTMLVideoElement; track: MediaStreamTrack; local: boolean }>();
  const buttons: HTMLButtonElement[] = [];
  const images = new Map<string, HTMLImageElement>();
  const clamp = (value: number) => Math.max(0, Math.min(1, value));

  function loadPhoto(src: string): HTMLImageElement {
    let image = images.get(src);
    if (image) return image;
    image = new Image();
    image.src = src;
    images.set(src, image);
    return image;
  }

  function media(): void {
    const tracks = active ? context?.media?.tracks().filter(item => item.track.kind === 'video') ?? [] : [];
    for (const [id, tile] of videos) {
      if (!tracks.some(item => item.participantId === id && item.track === tile.track)) {
        tile.video.pause();
        tile.video.srcObject = null;
        videos.delete(id);
      }
    }
    for (const item of tracks) {
      if (videos.has(item.participantId)) continue;
      const video = document.createElement('video');
      video.autoplay = video.playsInline = video.muted = true;
      video.srcObject = new MediaStream([item.track]);
      void video.play().catch(() => {});
      videos.set(item.participantId, { video, track: item.track, local: item.local });
    }
    if (root) root.dataset.mediaTracks = String(tracks.length);
  }

  async function submit(type: string, payload: Record<string, unknown>): Promise<void> {
    if (!active || !context) return;
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload });
      if (notice) notice.textContent = receipt.status === 'rejected' ? receipt.error?.message ?? 'Action rejected' : '';
    } catch (error) {
      if (notice) notice.textContent = String(error);
    }
  }

  async function send(): Promise<void> {
    if (!active || sending || !dirty || frame?.phase !== 'playing' || (frame.me ?? -1) < 0) return;
    sending = true;
    dirty = false;
    const input = { ...pointer, round: frame.round };
    pointer.tap = false;
    pointer.action = -1;
    try { await submit('input', input); } finally { sending = false; }
  }

  function paint(): void {
    if (!painter || !canvas) return;
    const board = frame?.state;
    painter.fillStyle = '#16324f';
    painter.fillRect(0, 0, 1000, 625);
    const mast = loadPhoto(PHOTO.masthead);
    if (mast.complete && mast.naturalWidth) painter.drawImage(mast, 0, 0, 1000, 180);
    painter.fillStyle = 'rgba(10,18,28,0.72)';
    painter.fillRect(0, 0, 520, 180);
    painter.fillStyle = '#f4efe4';
    painter.font = '600 42px serif';
    painter.textAlign = 'left';
    painter.fillText('Horse Trade', 36, 86);
    painter.font = '16px sans-serif';
    painter.fillStyle = '#d7c394';
    painter.fillText('Commodity desk  ·  clockwise parcels', 36, 118);
    painter.fillStyle = '#9a7b3c';
    painter.fillRect(0, 176, 1000, 6);
    if (!board) {
      painter.fillStyle = '#f3efe6';
      painter.fillRect(0, 182, 1000, 443);
      painter.fillStyle = '#215c45';
      painter.fillRect(80, 250, 250, 280);
      painter.fillStyle = '#8f2d2d';
      painter.fillRect(375, 250, 250, 280);
      painter.fillStyle = '#3d4c5c';
      painter.fillRect(670, 250, 250, 280);
      painter.fillStyle = '#152033';
      painter.font = '28px serif';
      painter.textAlign = 'center';
      painter.fillText(frame?.phase === 'ready' ? 'Waiting for the host' : 'Private round in progress', 500, 390);
      return;
    }
    const width = 958 / board.order.length;
    board.order.forEach((good, index) => {
      const x = 20 + width * index;
      painter!.fillStyle = index === frame!.me ? '#fffdf8' : '#e8e2d6';
      painter!.fillRect(x, 200, width - 8, 230);
      const shot = loadPhoto(GOODS[good]!.photo);
      if (shot.complete && shot.naturalWidth) painter!.drawImage(shot, x + 12, 230, width - 32, 110);
      painter!.fillStyle = '#152033';
      painter!.font = '16px sans-serif';
      painter!.textAlign = 'center';
      painter!.fillText(index === frame!.me ? 'YOU' : `Desk ${index + 1}`, x + (width - 8) / 2, 220);
    });
    GOODS.forEach((good, index) => {
      const x = 24 + 324 * index;
      const shot = loadPhoto(good.photo);
      if (shot.complete && shot.naturalWidth) painter!.drawImage(shot, x, 450, 308, 150);
      painter!.fillStyle = 'rgba(12,20,30,0.55)';
      painter!.fillRect(x, 450, 308, 150);
      painter!.fillStyle = '#f7f3ea';
      painter!.font = '24px serif';
      painter!.textAlign = 'left';
      painter!.fillText(`${good.name}  x${board.stock[frame!.me]?.[index] ?? 0}`, x + 16, 560);
    });
  }

  function renderFloor(): void {
    if (!floor || !frame) return;
    const board = frame.state;
    const seats = board ? board.order.length : 0;
    while (floor.childElementCount > seats) floor.lastElementChild?.remove();
    for (let index = 0; index < seats; index++) {
      let seat = floor.children[index] as HTMLElement | undefined;
      if (!seat) {
        seat = document.createElement('article');
        seat.className = 'seat';
        seat.innerHTML = `<header><div class="avatar"></div><div><b></b><span></span></div></header>
          <div class="order"><img alt=""><div class="caption"></div></div>
          <div class="stock"></div>
          <div class="ship"></div>`;
        floor.append(seat);
      }
      const you = index === frame.me;
      seat.classList.toggle('you', you);
      seat.querySelector('b')!.textContent = you ? 'Your desk' : `Desk ${index + 1}`;
      seat.querySelector('header span')!.textContent = `${board!.pts[index] ?? 0} closed`;
      const avatar = seat.querySelector('.avatar')!;
      const tile = videos.get(frame.players[index]?.id ?? '');
      if (tile && tile.video.readyState >= 2) {
        if (tile.local) tile.video.classList.add('local');
        if (avatar.firstElementChild !== tile.video) avatar.replaceChildren(tile.video);
        if (root) root.dataset.videoDraws = String(Number(root.dataset.videoDraws ?? 0) + 1);
      } else if (!avatar.querySelector('img[data-fallback]')) {
        const fallback = photo(PHOTO.contract, '');
        fallback.dataset.fallback = '';
        avatar.replaceChildren(fallback);
      }
      const wanted = board!.order[index] ?? 0;
      const orderShot = seat.querySelector('.order img') as HTMLImageElement;
      orderShot.src = GOODS[wanted]!.photo;
      orderShot.alt = `${GOODS[wanted]!.name} pair`;
      seat.querySelector('.caption')!.textContent = `Open order  ·  two ${GOODS[wanted]!.name}`;
      const stock = seat.querySelector('.stock')!;
      stock.replaceChildren();
      board!.stock[index]?.forEach((countValue, good) => {
        if (!countValue) return;
        const chip = document.createElement('span');
        chip.className = 'chip';
        chip.append(photo(GOODS[good]!.photo, ''), document.createTextNode(`${GOODS[good]!.name} ${countValue}`));
        stock.append(chip);
      });
      const last = board!.last[index];
      seat.querySelector('.ship')!.textContent = last === undefined
        ? 'Awaiting the next exchange'
        : `Last parcel right  ·  ${GOODS[last]!.name}`;
    }
  }

  function refresh(): void {
    if (!frame || !root || !context) return;
    root.dataset.phase = frame.phase;
    root.dataset.tick = String(frame.tick);
    root.dataset.round = String(frame.round);
    root.dataset.seats = String(frame.members.length);
    const seated = frame.members.includes(context.participantId ?? '');
    if (join) {
      join.hidden = seated || context.role === 'observer';
      join.disabled = pending || !active;
    }
    if (start) {
      start.hidden = context.role !== 'host';
      start.disabled = pending || !seated || !active;
      start.textContent = frame.phase === 'ready' ? 'Start Game' : 'New Round';
      start.classList.toggle('primary', !start.disabled);
    }
    if (bots) bots.hidden = frame.members.length !== 1 || context.role !== 'host';
    if (count) count.textContent = `${frame.members.length} / 8 seated`;
    if (clock) {
      clock.textContent = frame.phase === 'playing'
        ? `${Math.max(0, Math.ceil(56 - frame.tick / 20))} s remaining`
        : frame.phase === 'finished' ? 'Round complete' : 'Session open';
    }
    const board = frame.state;
    if (bar) bar.style.width = board ? `${Math.max(0, 100 - (board.age / 80) * 100)}%` : '0%';
    const mine = board && frame.me >= 0 ? board.send[frame.me] : -1;
    buttons.forEach((button, index) => {
      button.disabled = !active || frame!.phase !== 'playing' || frame!.me < 0 || !(board?.stock[frame!.me]?.[index]);
      button.setAttribute('aria-pressed', String(mine === index));
      button.classList.toggle('empty', !board?.stock[frame!.me]?.[index]);
      const qty = board?.stock[frame!.me]?.[index] ?? 0;
      button.querySelector('small')!.textContent = qty ? `${qty} on the book  ·  ${GOODS[index]!.sku}` : 'Out of stock';
    });
    if (status) {
      if (!board) status.textContent = frame.phase === 'ready' ? 'Waiting for the host' : 'Private round in progress';
      else if (frame.me < 0) status.textContent = 'Observing the desk';
      else {
        const need = GOODS[board.order[frame.me] ?? 0]!;
        const lead = Math.max(...board.pts);
        status.textContent = `Need two ${need.name}  ·  You ${board.pts[frame.me]}  ·  Lead ${lead}`;
      }
    }
    renderFloor();
  }

  function receive(snapshot: GameSnapshot): void {
    if (snapshot.gameInstanceId !== context?.gameInstanceId) return;
    const next = snapshot.state as HorseFrame;
    if (next.round !== frame?.round) {
      pointer = { x: 0.5, y: 0.5, tap: false, down: false, action: -1 };
      dirty = false;
    }
    frame = next;
    refresh();
  }

  function draw(): void {
    if (!active) return;
    paint();
    void send();
    animation = requestAnimationFrame(draw);
  }

  function stop(): void {
    active = false;
    cancelAnimationFrame(animation);
    media();
  }

  return {
    async initialize(next) {
      context = next;
      root = document.createElement('section');
      root.dataset.game = 'horse-trade';
      root.style.cssText = 'width:100%;min-width:0;max-width:1080px;margin:auto';
      const shadow = root.attachShadow({ mode: 'open' });
      shadow.innerHTML = `<style>${STYLE}</style>
        <div class="firm">
          <canvas id="ledger" width="1000" height="625" tabindex="0"></canvas>
          <header class="masthead">
            <img alt="" src="${PHOTO.boardroom}">
            <div class="mast-copy">
              <p class="kicker">Commodity desk</p>
              <h2>Horse Trade</h2>
              <p class="lede">Send one parcel clockwise. Close the order with a matching pair.</p>
            </div>
            <div class="mast-meta"><span id="count"></span><span id="clock"></span></div>
          </header>
          <div class="progress"><i id="bar"></i></div>
          <p id="status" role="status"></p>
          <section class="floor" id="floor" aria-label="Trading floor"></section>
          <section class="book">
            <h3>Your book</h3>
            <div id="actions"></div>
          </section>
          <div class="controls session">
            <button id="join">Take a Seat</button>
            <button id="start">Start Game</button>
            <select id="bots" aria-label="Solo computer players"></select>
          </div>
          <p id="rules"></p>
          <p id="notice" role="alert"></p>
        </div>`;
      const setup = shadow.querySelector<HTMLElement>('.controls.session')!;
      setup.setAttribute('role', 'group');
      setup.setAttribute('aria-label', 'Game setup');
      shadow.querySelector('.masthead')!.after(setup);
      shadow.querySelector('#rules')!.textContent = 'Pick a parcel to send right. Everyone trades at once. Collect two of the symbol by your seat to fill an order. If you wait, your largest pile ships.';
      const disclosure = document.createElement('details');
      disclosure.dataset.gameHelp = 'horse-trade';
      const summary = document.createElement('summary');
      summary.textContent = 'How to play';
      const goal = document.createElement('p');
      goal.textContent = HELP.goal;
      disclosure.append(summary, goal);
      for (const [title, lines, ordered] of [
        ['Playing a round', HELP.steps, true],
        ['Controls', HELP.controls, false],
        ['Scoring and tips', HELP.tips, false],
      ] as const) {
        const heading = document.createElement('h3');
        heading.textContent = title;
        const list = document.createElement(ordered ? 'ol' : 'ul');
        for (const line of lines) {
          const item = document.createElement('li');
          item.textContent = line;
          list.append(item);
        }
        disclosure.append(heading, list);
      }
      shadow.querySelector('#rules')!.after(disclosure);
      const element = (id: string) => shadow.getElementById(id);
      status = element('status')!;
      notice = element('notice')!;
      join = element('join') as HTMLButtonElement;
      start = element('start') as HTMLButtonElement;
      count = element('count')!;
      clock = element('clock')!;
      bots = element('bots') as HTMLSelectElement;
      bar = element('bar')!;
      floor = element('floor')!;
      canvas = shadow.querySelector('canvas')!;
      canvas.setAttribute('aria-label', 'Send one good clockwise and collect pairs to fill orders.');
      painter = canvas.getContext('2d');
      for (let number = 1; number <= 7; number++) bots.add(new Option(`${number} ${number === 1 ? 'bot' : 'bots'}`, String(number)));
      bots.value = '2';
      async function command(type: string): Promise<void> {
        if (pending) return;
        pending = true;
        refresh();
        try { await submit(type, type === 'start' ? { bots: Number(bots!.value), round: frame?.round ?? 0 } : {}); }
        finally { pending = false; refresh(); }
      }
      join.onclick = () => void command('ready');
      start.onclick = () => void command('start');
      GOODS.forEach((good, index) => {
        const button = document.createElement('button');
        button.className = 'parcel';
        button.type = 'button';
        button.setAttribute('aria-label', good.name);
        button.innerHTML = `<img alt=""><span class="veil"></span><b aria-hidden="true"></b><small aria-hidden="true"></small>`;
        (button.querySelector('img') as HTMLImageElement).src = good.photo;
        button.querySelector('b')!.textContent = good.name;
        button.querySelector('small')!.textContent = good.sku;
        button.onclick = () => { pointer.action = index; pointer.x = (index + 0.5) / 3; dirty = true; void send(); };
        buttons.push(button);
        element('actions')!.append(button);
      });
      canvas.onkeydown = event => {
        if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(event.key)) return;
        event.preventDefault();
        const step = event.shiftKey ? 0.01 : 0.05;
        pointer.x = clamp(pointer.x + step * (Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')));
        pointer.y = clamp(pointer.y + step * (Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')));
        if ([' ', 'Enter'].includes(event.key)) { pointer.tap = !event.repeat; pointer.down = true; }
        dirty = true;
        void send();
      };
      canvas.onkeyup = canvas.onblur = () => { pointer.down = false; dirty = true; void send(); };
      next.mountElement.append(root);
      unsubscribe = next.onSnapshot(receive);
      receive(await next.getSnapshot());
      offMedia = next.media?.onChange(media);
      for (const src of [PHOTO.boardroom, PHOTO.masthead, PHOTO.salt, PHOTO.tea, PHOTO.tin, PHOTO.contract]) loadPhoto(src);
    },
    async start() { active = true; media(); refresh(); draw(); },
    async pause() { stop(); refresh(); },
    async resume() { active = true; media(); refresh(); draw(); },
    async stop() { stop(); },
    async dispose() { stop(); unsubscribe?.(); offMedia?.(); root?.remove(); root = undefined; context = undefined; },
  };
}
