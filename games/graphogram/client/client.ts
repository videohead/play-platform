import type { GameContext, GamePlugin, GameSnapshot } from '@play-platform/contracts';
import type { GraphogramState } from '../src/index.js';
import { circleLayout, drawFields, drawRoom, interior, mix, portrait, unit, type Seat } from './art.mjs';
import { mountConversation } from './conversation.js';

export function create(): GamePlugin {
  let context: GameContext | undefined, root: HTMLElement | undefined, stage: HTMLElement | undefined;
  let canvas: HTMLCanvasElement | undefined, cords: HTMLCanvasElement | undefined;
  let targets: HTMLSelectElement | undefined, status: HTMLOutputElement | undefined, notice: HTMLOutputElement | undefined;
  let unsubscribe: (() => void) | undefined, offMedia: (() => void) | undefined, resize: ResizeObserver | undefined;
  let state: GraphogramState | undefined, active = false, disposed = false, revision = 0;
  let mode = 'across', skin = 'wireframe', blend = 'balanced', scale = 1.5, grid = true;
  let drag: { id: number; x: number; y: number } | undefined;
  let conversation: ReturnType<typeof mountConversation> | undefined;
  let recipients: HTMLElement | undefined, routingStatus: HTMLOutputElement | undefined;
  let routeSignature = '';
  let cuts: { bind(id: string, video: HTMLVideoElement, canvas: HTMLCanvasElement): void; remove(id: string): void; close(): void } | undefined;
  let Cutouts: new (status: (id: string, state: string) => void, frame: (canvas: HTMLCanvasElement, state: string) => void) => NonNullable<typeof cuts>;
  const seats = new Map<string, { button: HTMLButtonElement; art: HTMLElement; video: HTMLVideoElement; cutout: HTMLCanvasElement; label: HTMLElement; key: string }>();
  const streams = new Map<string, { stream: MediaStream; track: MediaStreamTrack }>();
  const actions: HTMLButtonElement[] = [];

  function clearMedia() {
    cuts?.close(); cuts = undefined;
    for (const seat of seats.values()) { seat.video.pause(); seat.video.srcObject = null; }
    streams.clear();
    if (root) root.dataset.mediaTracks = '0';
  }
  function media() {
    if (!active || !context) { clearMedia(); return; }
    const tracks = context.media?.tracks().filter(item => item.track.kind === 'video') ?? [];
    for (const [id, item] of streams) if (!tracks.some(track => track.participantId === id && track.track === item.track)) streams.delete(id);
    for (const item of tracks) if (streams.get(item.participantId)?.track !== item.track) streams.set(item.participantId, { stream: new MediaStream([item.track]), track: item.track });
    for (const [id, seat] of seats) {
      const stream = streams.get(id)?.stream ?? null;
      if (seat.video.srcObject !== stream) {
        cuts?.remove(id); seat.cutout.hidden = true;
        seat.video.srcObject = stream;
        if (stream) {
          void seat.video.play().catch(() => {});
          cuts ??= new Cutouts((participantId, status) => {
            const target = seats.get(participantId); if (!target) return;
            target.button.dataset.matte = status;
            target.button.title = status === 'fallback' ? 'Fixed crop: person not detected' : status === 'loading' ? 'Masking camera' : '';
          }, (canvas, status) => {
            const target = [...seats.values()].find(item => item.cutout === canvas);
            if (!target || disposed || !active) return;
            target.cutout.hidden = false; target.art.hidden = true;
            target.button.dataset.frames = String(Number(target.button.dataset.frames ?? 0) + 1);
            target.button.dataset.matte = status;
          });
          cuts.bind(id, seat.video, seat.cutout);
        }
      }
      seat.video.hidden = true;
      seat.art.hidden = !!stream && !seat.cutout.hidden;
      seat.cutout.style.transform = id === context.participantId ? 'scaleX(-1)' : '';
    }
    if (root) root.dataset.mediaTracks = String(tracks.length);
  }
  function render() {
    if (!root || !stage || !canvas || !cords || !state || !context) return;
    const ids = Object.keys(state.players).sort();
    const players: Seat[] = ids.map((id, index) => ({ id, number: index + 1,
      angle: index * 360 / Math.max(ids.length, 1) + state!.players[id]!.dx * 15,
      near: 0, far: 75 + state!.players[id]!.dy * 4 }));
    const viewer = players.find(player => player.id === context!.participantId) ?? players[0]
      ?? { id: '', number: 1, angle: 0, near: 0, far: 75 };
    const width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height) return;
    root.dataset.view = mode; root.dataset.seats = String(players.length);
    const layout = circleLayout(Math.min(width, height), Math.max(players.length, 2), scale);
    const room = interior(viewer, width, height, layout);
    if (mode === 'circle') drawFields(canvas, players, layout, blend, 0);
    else drawRoom(canvas, room, players, { blend, light: 0, grid });
    const points = new Map<string, { x: number; y: number }>();
    for (const [id, seat] of seats) if (!ids.includes(id)) {
      cuts?.remove(id);
      seat.video.pause(); seat.video.srcObject = null; seat.button.remove(); seats.delete(id);
    }
    for (const player of players) {
      let seat = seats.get(player.id);
      if (!seat) {
        const button = document.createElement('button'); button.className = 'portrait'; button.type = 'button'; button.dataset.seat = player.id;
        const art = document.createElement('span'); art.className = 'art';
        const video = document.createElement('video'); video.muted = video.autoplay = video.playsInline = true; video.hidden = true;
        const cutout = document.createElement('canvas'); cutout.hidden = true; cutout.className = 'camera-cutout'; cutout.style.cssText = 'width:100%;aspect-ratio:1;display:block';
        const label = document.createElement('span'); label.className = 'label';
        button.append(art, video, cutout, label); stage.append(button);
        button.onclick = () => { if (targets) targets.value = player.id; };
        seat = { button, art, video, cutout, label, key: '' }; seats.set(player.id, seat);
      }
      const key = `${player.number}/${skin}`;
      if (seat.key !== key) { seat.art.innerHTML = portrait(player.number - 1, undefined, player.number, skin); seat.key = key; }
      const own = player.id === context.participantId;
      seat.label.textContent = `${player.number}${own ? ' YOU' : ''}`;
      seat.button.setAttribute('aria-label', `Voice ${player.number}${own ? ', you' : ''}`);
      seat.button.setAttribute('aria-pressed', String(targets?.value === player.id));
      seat.button.style.setProperty('--seat', mix(1 << (player.number - 1)).fill);
      const direction = unit(player.angle), projected = room.project(player, players), across = mode === 'across';
      const size = across ? projected.width : layout.width;
      const x = across ? projected.x : width / 2 + direction.x * layout.radius;
      const y = across ? projected.foot : height / 2 + direction.y * layout.radius + size * .55;
      Object.assign(seat.button.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, zIndex: String(Math.round(across ? 100 - projected.depth * 10 : 10)) });
      seat.button.hidden = across && (!projected.visible || (own && players.length > 1));
      if (!seat.button.hidden) points.set(player.id, { x, y: y - size * .5 });
    }
    cords.width = width; cords.height = height;
    const painter = cords.getContext('2d')!;
    painter.clearRect(0, 0, width, height); painter.strokeStyle = '#30363d'; painter.lineWidth = 2;
    for (const link of state.links) {
      const from = points.get(link.from) ?? (link.from === viewer.id ? { x: width / 2, y: height } : undefined);
      const to = points.get(link.to) ?? (link.to === viewer.id ? { x: width / 2, y: height } : undefined);
      if (!from || !to) continue;
      painter.beginPath(); painter.moveTo(from.x, from.y); painter.lineTo(to.x, to.y); painter.stroke();
    }
    if (targets && Array.from(targets.options).slice(1).map(option => option.value).join(',') !== ids.join(',')) {
      const selected = targets.value;
      targets.replaceChildren(new Option('Select voice', ''), ...ids.map((id, index) => new Option(`Voice ${index + 1}`, id)));
      targets.value = ids.includes(selected) ? selected : '';
    }
    if (status) status.value = `${ids.length} voices | ${state.links.length} links | revision ${revision}`;
    const outgoing = state.voiceRoutes?.[context.participantId ?? ''] ?? [];
    const signature = JSON.stringify([ids, outgoing, active, context.role]);
    if (recipients && signature !== routeSignature) {
      routeSignature = signature; recipients.replaceChildren();
      for (const [index, id] of ids.entries()) if (id !== context.participantId) {
        const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = outgoing.includes(id); checkbox.disabled = !active || context.role === 'observer';
        checkbox.onchange = () => void submit('set-voice-targets', { targets: checkbox.checked ? [...outgoing, id] : outgoing.filter(target => target !== id) });
        const label = document.createElement('label'); label.append(checkbox, ` Send mic to Voice ${index + 1}`); recipients.append(label);
      }
    }
    if (routingStatus) routingStatus.value = outgoing.length ? `Microphone shared with ${outgoing.length} selected ${outgoing.length === 1 ? 'voice' : 'voices'}` : 'Microphone private: no recipients';
    for (const button of actions) button.disabled = !active || context.role === 'observer';
    media();
  }
  function receive(snapshot: GameSnapshot) {
    if (disposed || snapshot.gameInstanceId !== context?.gameInstanceId) return;
    revision = snapshot.revision; state = snapshot.state as GraphogramState; render();
  }
  async function submit(type: string, payload: unknown) {
    if (!active || disposed || !context || context.role === 'observer') return;
    if (notice) notice.value = '';
    try {
      let receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload, expectedRevision: revision });
      if (receipt.status === 'rejected' && receipt.error?.retryable && active && !disposed) {
        receive(await context.getSnapshot());
        receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload, expectedRevision: revision });
      }
      if (receipt.status === 'rejected' && notice && !disposed) notice.value = receipt.error?.message ?? 'Action rejected';
    } catch (error) { if (notice && !disposed) notice.value = String(error); }
  }
  function onKey(event: KeyboardEvent) {
    if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return;
    const moves: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const move = moves[event.key];
    if (move && active) { event.preventDefault(); void submit('move', { dx: move[0], dy: move[1] }); }
  }
  return {
    async initialize(next) {
      context = next;
      const cutoutUrl = new URL('../../green-screen/graphogram/cutout.js', import.meta.url).href;
      ({ Cutouts } = await import(/* @vite-ignore */ cutoutUrl));
      root = document.createElement('section'); root.dataset.game = 'graphogram'; root.tabIndex = 0;
      const shadow = root.attachShadow({ mode: 'open' });
      shadow.innerHTML = `<style>
        :host{display:block;width:100%;min-width:0;color:#20252b;background:#fff;font:15px 'Helvetica Neue',sans-serif;letter-spacing:0}*{box-sizing:border-box}header,.controls{display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:12px 16px}header{border-bottom:1px solid #d9dde1}h2{font-size:27px;margin:0;flex:1}nav{display:flex;gap:4px}button,select{font:inherit;color:inherit;background:#fff;border:1px solid #c6cdd3;border-radius:4px;padding:8px 10px;cursor:pointer;max-width:100%}button[aria-pressed=true]{background:#20252b;color:white}button:disabled{opacity:.45;cursor:default}:focus-visible{outline:3px solid #1683bc;outline-offset:2px}.stage{position:relative;width:100%;height:520px;max-height:65vh;min-height:280px;overflow:hidden;touch-action:none}.stage>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.portrait{position:absolute;transform:translate(-50%,-100%);padding:0;border:0;background:none!important;color:#20252b!important;display:grid;justify-items:center;cursor:pointer;touch-action:none}.art{display:block;width:100%}.art svg{display:block;width:100%;height:auto}.portrait video{width:100%;aspect-ratio:210/232;object-fit:cover;border-radius:4px}.label{font:700 12px 'Helvetica Neue',sans-serif;white-space:nowrap;background:white;border:1px solid #d9dde1;border-radius:4px;padding:4px 8px;border-bottom:3px solid var(--seat)}.controls{border-top:1px solid #d9dde1}.moves{display:flex;gap:4px}.moves button{width:38px;height:38px;padding:0}.appearance{padding:8px 16px 12px;border-top:1px solid #e6e8eb}.appearance summary{cursor:pointer}.options{display:flex;flex-wrap:wrap;gap:12px;padding-top:12px;align-items:center}.options label{display:flex;align-items:center;gap:6px;max-width:100%}output{display:block;padding:4px 16px;font-size:13px;min-height:22px}.notice{color:#a21d26}input[type=range]{width:120px}[hidden]{display:none!important}@media(max-width:500px){header,.controls{padding:10px;gap:8px}h2{flex-basis:100%;font-size:24px}.stage{height:360px;min-height:280px}.controls select{flex:1;min-width:120px}}
        </style><header><h2>Graphogram</h2><nav aria-label="Viewpoint"><button data-view="circle" aria-pressed="false">Circle</button><button data-view="across" aria-pressed="true">Across</button></nav></header><div class="stage" aria-label="Graphogram room"><canvas aria-label="Graphogram voice-link graph"></canvas><canvas aria-hidden="true"></canvas></div><div class="controls"><button data-action="enter">Enter graph</button><select aria-label="Target voice"><option value="">Select voice</option></select><button data-action="link">Link voice</button><div class="moves"></div></div><output class="status"></output><output class="notice" role="status"></output><details class="appearance"><summary>Appearance</summary><div class="options"><label>Avatar skin<select aria-label="Avatar skin"><option value="wireframe">Wireframe</option><option value="bright">Bright</option></select></label><label>Blend mode<select aria-label="Blend mode"><option>balanced</option><option>additive</option><option>subtractive</option><option>multiply</option></select></label><label>Avatar size<input aria-label="Avatar size" type="range" min="70" max="180" step="5" value="150"></label><label><input aria-label="Show grid" type="checkbox" checked>Show grid</label></div></details>`;
      stage = shadow.querySelector<HTMLElement>('.stage')!; canvas = stage.querySelector('canvas')!; cords = stage.querySelectorAll('canvas')[1]!;
      targets = shadow.querySelector<HTMLSelectElement>('[aria-label="Target voice"]')!; status = shadow.querySelector<HTMLOutputElement>('.status')!; notice = shadow.querySelector<HTMLOutputElement>('.notice')!;
      const voicePanel = document.createElement('section'); voicePanel.setAttribute('aria-label', 'Private voice routing'); voicePanel.style.cssText = 'padding:12px 16px;border-top:1px solid #d9dde1';
      const voiceTitle = document.createElement('h3'); voiceTitle.textContent = 'Voice connections'; voiceTitle.style.cssText = 'font-size:18px;margin:0 0 10px';
      recipients = document.createElement('div'); recipients.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap';
      routingStatus = document.createElement('output');
      const disconnect = document.createElement('button'); disconnect.textContent = 'Disconnect all'; disconnect.onclick = () => void submit('set-voice-targets', { targets: [] }); actions.push(disconnect);
      voicePanel.append(voiceTitle, recipients, disconnect, routingStatus); shadow.append(voicePanel);
      conversation = mountConversation(next, shadow);
      const enter = shadow.querySelector<HTMLButtonElement>('[data-action="enter"]')!;
      const link = shadow.querySelector<HTMLButtonElement>('[data-action="link"]')!;
      enter.onclick = () => void submit('move', { dx: 0, dy: 0 });
      link.onclick = () => { if (targets?.value) void submit('link-voices', { toId: targets.value }); };
      actions.push(enter, link); targets.onchange = render;
      for (const [label, symbol, dx, dy] of [['Move left', '&#8592;', -1, 0], ['Move up', '&#8593;', 0, -1], ['Move down', '&#8595;', 0, 1], ['Move right', '&#8594;', 1, 0]] as const) {
        const button = document.createElement('button'); button.innerHTML = symbol; button.title = label; button.setAttribute('aria-label', label);
        button.onclick = () => void submit('move', { dx, dy }); actions.push(button); shadow.querySelector('.moves')!.append(button);
      }
      for (const button of Array.from(shadow.querySelectorAll<HTMLButtonElement>('nav button'))) button.onclick = () => {
        mode = button.dataset.view!;
        for (const item of Array.from(shadow.querySelectorAll('nav button'))) item.setAttribute('aria-pressed', String(item === button));
        render();
      };
      shadow.querySelector<HTMLSelectElement>('[aria-label="Avatar skin"]')!.onchange = event => { skin = (event.target as HTMLSelectElement).value; render(); };
      shadow.querySelector<HTMLSelectElement>('[aria-label="Blend mode"]')!.onchange = event => { blend = (event.target as HTMLSelectElement).value; render(); };
      shadow.querySelector<HTMLInputElement>('[aria-label="Avatar size"]')!.oninput = event => { scale = Number((event.target as HTMLInputElement).value) / 100; render(); };
      shadow.querySelector<HTMLInputElement>('[aria-label="Show grid"]')!.onchange = event => { grid = (event.target as HTMLInputElement).checked; render(); };
      stage.onpointerdown = event => {
        if (!active || event.button !== 0 || !event.isPrimary) return;
        const target = (event.target as Element).closest<HTMLElement>('[data-seat]');
        if (mode === 'circle' && target?.dataset.seat !== context?.participantId) return;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY }; stage!.setPointerCapture(event.pointerId);
      };
      stage.onpointerup = event => {
        if (!drag || drag.id !== event.pointerId) return;
        const dx = Math.max(-4, Math.min(4, Math.round((event.clientX - drag.x) / 30)));
        const dy = Math.max(-4, Math.min(4, Math.round((event.clientY - drag.y) / 30)));
        drag = undefined;
        if (dx || dy) void submit('move', { dx, dy });
      };
      stage.onpointercancel = stage.onlostpointercapture = () => { drag = undefined; };
      shadow.addEventListener('keydown', onKey as EventListener);
      next.mountElement.append(root); resize = new ResizeObserver(render); resize.observe(stage);
      unsubscribe = next.onSnapshot(receive); offMedia = next.media?.onChange(media); receive(await next.getSnapshot());
    },
    async start() { active = true; conversation?.start(); render(); },
    async pause() { active = false; conversation?.pause(); drag = undefined; render(); },
    async resume() { active = !disposed; conversation?.start(); render(); },
    async stop() { active = false; conversation?.pause(); drag = undefined; clearMedia(); },
    async dispose() {
      if (disposed) return;
      disposed = true; active = false; unsubscribe?.(); offMedia?.(); resize?.disconnect(); clearMedia();
      conversation?.dispose();
      root?.remove(); seats.clear(); root = undefined; context = undefined;
      status = undefined;
    },
  };
}