import type { GameContext } from '@play-platform/contracts';
import type { ColdReadView } from '../src/index.js';

interface Screen {
  id: string; el: HTMLElement; film: HTMLVideoElement; mask: HTMLElement; canvas: HTMLCanvasElement;
  stream: MediaStream | null; track?: MediaStreamTrack; adjust?: (() => void) | null;
  head?: { x: number; y: number; width: number };
}
interface Cutouts {
  bind(id: string, video: HTMLVideoElement, canvas: HTMLCanvasElement): void;
  remove(id: string): void; close(): void;
}
interface Choir {
  unlock(): Promise<boolean>; hush(): void; close(): void;
}
interface Original {
  FilmStage: new (grid: HTMLElement, screens: Map<string, Screen>, command: (type: string, payload: object) => void, observer: boolean) => { update(state: object): void; close(): void };
  Choir: new () => Choir;
  foley(choir: Choir, kind: string): void;
  portrait(index: number): string;
  wigs: Array<{ id: string; label: string }>;
}

export async function createStage(context: GameContext, root: HTMLElement, submit: (type: string, payload?: Record<string, unknown>) => Promise<void>) {
  const assets = new URL('../../cold-read/', import.meta.url);
  const moduleUrl = new URL('stage.mjs', assets).href;
  const cutoutUrl = new URL('../../green-screen/graphogram/cutout.js', import.meta.url).href;
  const [original, cutoutModule, css] = await Promise.all([
    import(/* @vite-ignore */ moduleUrl) as Promise<Original>,
    import(/* @vite-ignore */ cutoutUrl) as Promise<{ Cutouts: new (status: (id: string, state: string) => void, frame: (canvas: HTMLCanvasElement, state: string) => void) => Cutouts }>,
    fetch(new URL('stage.css', assets)).then(response => { if (!response.ok) throw new Error('Cold Read stage styles unavailable'); return response.text(); }),
  ]);
  const host = document.createElement('div'); host.className = 'filmHome';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = css.replaceAll(':root', ':host').replace(/url\(([^)]+)\)/g, (_match, value: string) => `url("${new URL(value.replace(/["']/g, ''), assets).href}")`)
    + '\n:host{display:block;width:100%;min-width:0}*{box-sizing:border-box;letter-spacing:0!important}#studio #tiles{width:100%;min-height:180px}#studio #tiles.movie{aspect-ratio:1000/640}.tile video{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}.mask svg{width:100%;height:100%;display:block}.caption{position:absolute;white-space:nowrap}.matteStatus{z-index:10}.stage-tools{display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:10px 0}.stage-tools button,.stage-tools select{font:inherit;padding:8px;border:1px solid #827970;background:#fff;color:#211f1c;max-width:100%;border-radius:4px}.stage-tools button[aria-pressed=true]{background:#211f1c;color:#fff}.stage-tools label{display:flex;gap:6px;align-items:center}.stage-tools output{font-size:13px}[hidden]{display:none!important}';
  const studio = document.createElement('div'); studio.id = 'studio'; studio.dataset.format = 'film';
  const grid = document.createElement('div'); grid.id = 'tiles'; grid.className = 'matted'; grid.setAttribute('aria-label', 'Cold Read film stage');
  const tools = document.createElement('div'); tools.className = 'stage-tools';
  studio.append(grid); shadow.append(style, studio, tools); root.append(host);
  const screens = new Map<string, Screen>();
  const film = new original.FilmStage(grid, screens, (type, payload) => void submit(type === 'cut' ? 'direct' : type, payload as Record<string, unknown>), context.role === 'observer');
  let state: ColdReadView | undefined, active = false, disposed = false, cuts: Cutouts | undefined;
  let choir: Choir | undefined, sound = false, voices = false, lastCue = '', speech: SpeechSynthesisUtterance | undefined;
  const soundButton = document.createElement('button'); soundButton.textContent = 'Sound on'; soundButton.setAttribute('aria-pressed', 'false');
  const voiceButton = document.createElement('button'); voiceButton.textContent = 'Read stand-ins aloud'; voiceButton.setAttribute('aria-pressed', 'false');
  const audioStatus = document.createElement('output'); audioStatus.setAttribute('role', 'status');
  tools.append(soundButton, voiceButton, audioStatus);
  function silence() {
    choir?.hush();
    if (speech) { speech.onend = speech.onerror = null; window.speechSynthesis?.cancel(); speech = undefined; }
  }
  function perform(force = false) {
    if (!active || !state) return;
    if (!force && lastCue === state.current) return;
    lastCue = state.current ?? ''; silence();
    if (state.phase !== 'rolling' || !state.reading) return;
    if (sound && choir && state.reading.sound) {
      original.foley(choir, state.reading.sound); root.dataset.soundCue = state.reading.sound;
    }
    if (voices && state.reading.text && state.players.find(player => player.id === state!.reading!.actor)?.bot) {
      speech = new SpeechSynthesisUtterance(state.reading.text);
      speech.onend = () => { speech = undefined; audioStatus.textContent = ''; };
      speech.onerror = event => { speech = undefined; audioStatus.textContent = event.error === 'canceled' ? '' : 'Speech unavailable on this device'; };
      root.dataset.spokenCue = state.current;
      audioStatus.textContent = state.reading.roles.find(role => role.id === state!.reading!.actor)?.name ?? 'Stand-in';
      window.speechSynthesis.speak(speech);
    }
  }
  soundButton.onclick = async () => {
    if (!active) return;
    if (sound) { sound = false; choir?.hush(); }
    else {
      choir ??= new original.Choir();
      const unlocked = await choir.unlock();
      if (disposed || !active) { choir.close(); choir = undefined; return; }
      sound = unlocked;
      if (!sound) audioStatus.textContent = 'Audio unavailable on this device';
    }
    soundButton.textContent = sound ? 'Sound off' : 'Sound on'; soundButton.setAttribute('aria-pressed', String(sound)); perform(true);
  };
  voiceButton.onclick = () => {
    if (!active) return;
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { audioStatus.textContent = 'Speech unavailable on this device'; return; }
    voices = !voices; voiceButton.setAttribute('aria-pressed', String(voices)); perform(true);
  };
  function startCuts() {
    cuts ??= new cutoutModule.Cutouts((id, status) => {
      const screen = screens.get(id); if (!screen || disposed) return;
      screen.el.dataset.matte = status;
      screen.el.querySelector('.matteStatus')!.textContent = status === 'active' ? '' : status === 'fallback' ? 'Fixed crop' : status === 'loading' ? 'Masking...' : '';
    }, (canvas, status) => {
      const screen = [...screens.values()].find(item => item.canvas === canvas);
      if (!screen || disposed || !active) return;
      screen.canvas.hidden = false; screen.mask.hidden = true;
      screen.el.dataset.frames = String(Number(screen.el.dataset.frames ?? 0) + 1);
      if (status === 'active') {
        const image = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height);
        const width = image.width;
        let top: number | undefined;
        for (let row = 3; row < width * .63; row += 3) {
          let left = width, right = 0;
          for (let col = 1; col < width; col += 3) if (image.data[4 * (row * width + col) + 3]! > 144) { left = Math.min(left, col); right = col; }
          if (right - left < width * .085) continue;
          top ??= row;
          if (row - top < width * .15) continue;
          screen.head = { x: (right + left) / 2 / width, y: top / width, width: Math.max(.2, Math.min(.61, (right - left) / width)) };
          screen.adjust?.(); break;
        }
      }
    });
  }
  function media() {
    if (!active || disposed) return;
    const tracks = context.media?.tracks() ?? [];
    for (const screen of screens.values()) {
      const track = tracks.find(item => item.participantId === screen.id && item.track.kind === 'video')?.track;
      if (screen.track === track) continue;
      cuts?.remove(screen.id); screen.track = track;
      screen.stream = track ? new MediaStream([track]) : null;
      screen.film.srcObject = screen.stream;
      screen.canvas.hidden = true; screen.mask.hidden = false;
      if (track) { void screen.film.play().catch(() => {}); startCuts(); cuts!.bind(screen.id, screen.film, screen.canvas); }
    }
    root.dataset.mediaTracks = String([...screens.values()].filter(screen => screen.track).length);
  }
  function update(next: ColdReadView) {
    state = next;
    for (const [id, screen] of screens) if (!state.players.some(player => player.id === id)) {
      cuts?.remove(id); screen.film.pause(); screen.film.srcObject = null; screen.el.remove(); screens.delete(id);
    }
    for (const [index, player] of state.players.entries()) if (!screens.has(player.id)) {
      const el = document.createElement('div'); el.className = `tile${player.id === context.participantId ? ' self' : ''}`; el.dataset.player = player.id;
      const mask = document.createElement('div'); mask.className = 'mask'; mask.innerHTML = original.portrait(index);
      const video = document.createElement('video'); video.autoplay = video.playsInline = video.muted = true;
      const canvas = document.createElement('canvas'); canvas.className = 'cutout'; canvas.hidden = true;
      const caption = document.createElement('div'); caption.className = 'caption';
      const badge = document.createElement('small'); badge.className = 'matteStatus';
      el.append(mask, video, canvas, caption, badge); grid.append(el);
      screens.set(player.id, { id: player.id, el, film: video, mask, canvas, stream: null });
    }
    film.update({ show: state.reading, players: state.players.map((player, index) => ({ ...player, name: player.name ?? `Player ${index + 1}` })), me: context.participantId, phase: state.phase });
    media(); perform();
  }
  function pause() {
    active = false; silence(); cuts?.close(); cuts = undefined;
    for (const screen of screens.values()) { screen.track = undefined; screen.film.pause(); screen.film.srcObject = null; screen.canvas.hidden = true; screen.mask.hidden = false; }
  }
  const offMedia = context.media?.onChange(media);
  return {
    wigs: original.wigs,
    update,
    start() { active = true; lastCue = ''; media(); perform(); },
    pause,
    dispose() { if (disposed) return; disposed = true; pause(); offMedia?.(); choir?.close(); film.close(); screens.clear(); host.remove(); },
  };
}