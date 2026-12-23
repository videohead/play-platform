import type { GameContext, GamePlugin, GameSnapshot } from '@play-platform/contracts';
import type { ColdReadView } from '../src/index.js';
import { createStage } from './stage.js';

export function create(): GamePlugin {
  let context: GameContext | undefined, root: HTMLElement | undefined;
  let state: ColdReadView | undefined, unsubscribe: (() => void) | undefined;
  let active = false, pending = false;
  let message = '';
  let controls: HTMLElement | undefined, stage: Awaited<ReturnType<typeof createStage>> | undefined;
  async function submit(type: string, payload: Record<string, unknown> = {}): Promise<void> {
    if (!context || !state || !active || pending) return;
    pending = true; message = ''; render();
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload: { turn: state.current, ...payload } });
      if (receipt.status === 'rejected') message = receipt.error?.message ?? 'Action rejected';
    } catch (error) { message = String(error); }
    finally { pending = false; render(); }
  }
  function button(label: string, handler: () => void, disabled = false): HTMLButtonElement {
    const element = document.createElement('button'); element.textContent = label;
    element.disabled = !active || pending || disabled; element.onclick = handler; return element;
  }
  function paragraph(text: string) { const element = document.createElement('p'); element.textContent = text; return element; }
  function render(): void {
    if (!root || !controls || !context || !state) return;
    controls.replaceChildren(); root.dataset.phase = state.phase;
    root.dataset.cue = state.current ?? '';
    root.dataset.pending = String(pending);
    stage?.update(state);
    const panel = controls;
    const header = document.createElement('header'); header.style.cssText = 'display:flex;align-items:center;gap:16px';
    const image = document.createElement('img'); image.src = new URL('cold-read.svg', import.meta.url).href; image.alt = ''; image.width = image.height = 80;
    const title = document.createElement('h2'); title.textContent = 'Cold Read'; header.append(image, title); panel.append(header);
    const seated = state.players.some(player => player.id === context!.participantId);
    const host = context.role === 'host';
    const castControls = document.createElement('div'); castControls.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    if (context.role !== 'observer') castControls.append(button(seated ? 'Leave cast' : 'Join cast', () => void submit(seated ? 'leave' : 'ready'), !seated && state.phase === 'rolling'));
    if (host && seated) {
      castControls.append(button('Add stand-in', () => void submit('standin'), state.phase === 'rolling' || state.players.length >= 8));
      for (const player of state.players.filter(player => player.bot)) castControls.append(button(`Remove ${player.name}`, () => void submit('standin', { remove: player.id }), state.phase === 'rolling'));
    }
    panel.append(castControls);
    if (!state.reading) {
      panel.append(paragraph(`${state.players.length} players in cast`));
      if (host) panel.append(button('Choose scene', () => void submit('start'), !seated));
    } else {
      const reading = state.reading;
      const name = document.createElement('h3'); name.dataset.scene = ''; name.textContent = reading.title; panel.append(name);
      panel.append(paragraph(reading.note), paragraph(reading.credit));
      if (reading.source?.startsWith('https://')) {
        const source = document.createElement('a'); source.href = reading.source; source.textContent = 'Script source'; source.target = '_blank'; source.rel = 'noopener noreferrer'; panel.append(source);
      }
      const cast = document.createElement('ul'); cast.setAttribute('aria-label', 'Reading cast');
      for (const role of reading.roles) {
        const row = document.createElement('li'); row.textContent = `${role.name}: ${role.id === context.participantId ? 'You' : `Player ${state.players.findIndex(player => player.id === role.id) + 1}`}`; cast.append(row);
      }
      panel.append(cast);
      if (seated && !reading.finished) {
        const hair = document.createElement('select'); hair.setAttribute('aria-label', 'Hair');
        hair.add(new Option(reading.set === 'news' ? 'My hair' : 'Scene costume', ''));
        hair.add(new Option('My own hair', 'own'));
        for (const wig of stage?.wigs ?? []) hair.add(new Option(wig.label, wig.id));
        hair.value = reading.hair?.[context.participantId ?? ''] ?? '';
        hair.disabled = !active || pending;
        hair.onchange = () => void submit('hair', { style: hair.value });
        const label = document.createElement('label'); label.textContent = 'Hair '; label.append(hair); panel.append(label);
      }
      if (host && reading.set === 'news' && !reading.finished) {
        const shot = document.createElement('select'); shot.setAttribute('aria-label', 'Shot'); shot.add(new Option('Two anchors', ''));
        for (const role of reading.roles) shot.add(new Option(`Inset: ${role.name}`, role.id));
        shot.value = reading.window ?? ''; shot.disabled = !active || pending;
        shot.onchange = () => void submit('direct', { action: 'shot', window: shot.value });
        const label = document.createElement('label'); label.textContent = 'Shot '; label.append(shot); panel.append(label);
      }
      if (state.phase === 'casting' && host) {
        const select = document.createElement('select'); select.setAttribute('aria-label', 'Script'); select.style.maxWidth = '100%';
        for (const script of state.scripts) select.add(new Option(`${script.title} (${script.section})`, String(script.index)));
        select.value = String(reading.script);
        select.onchange = () => void submit('direct', { action: 'select', scene: Number(select.value) });
        panel.append(select, button('Recast', () => void submit('direct', { action: 'rotate' })), button('Action', () => void submit('direct', { action: 'next' })));
      }
      if (state.phase === 'rolling') {
        const current = paragraph(`Line ${reading.index + 1} / ${reading.count} | ${reading.roles.find(role => role.id === reading.actor)?.name ?? 'Cast'}`); panel.append(current);
        const line = document.createElement('blockquote'); line.textContent = reading.text ?? ''; line.dataset.line = '';
        line.style.cssText = 'font-size:24px;line-height:1.4;margin:12px 0;overflow-wrap:anywhere'; panel.append(line);
        const direction = paragraph(reading.direction ?? ''); direction.style.fontStyle = 'italic'; panel.append(direction);
        if (reading.sound) panel.append(paragraph(`Sound cue: ${reading.sound}`));
        if (host) panel.append(button('Back', () => void submit('direct', { action: 'back' })));
        if (host || reading.actor === context.participantId) {
          const advance = (pick?: number) => void submit(host ? 'direct' : 'line', { ...(host ? { action: 'next' } : {}), ...(pick !== undefined ? { pick } : {}) });
          if (reading.choices?.length) reading.choices.forEach((choice, index) => panel.append(button(choice, () => advance(index))));
          else panel.append(button('Next line', () => advance()));
        }
        if (host) panel.append(button('Reset take', () => void submit('direct', { action: 'reset' })));
      }
      if (reading.finished) {
        panel.append(paragraph('Take complete'));
        if (host) panel.append(button('Another take', () => void submit('direct', { action: 'reset' })));
      }
    }
    const status = paragraph(message); status.setAttribute('role', 'status'); panel.append(status);
  }
  function receive(snapshot: GameSnapshot) {
    if (snapshot.gameInstanceId !== context?.gameInstanceId || !snapshot.state) return;
    state = snapshot.state as ColdReadView; render();
  }
  return {
    async initialize(next) {
      context = next; root = document.createElement('section'); root.dataset.game = 'cold-read';
      root.style.cssText = 'width:100%;max-width:900px;min-width:0;display:grid;gap:10px;padding:12px;overflow-wrap:anywhere';
      next.mountElement.append(root);
      stage = await createStage(next, root, submit);
      controls = document.createElement('div'); root.append(controls);
      unsubscribe = next.onSnapshot(receive); receive(await next.getSnapshot());
    },
    async start() { active = true; stage?.start(); render(); }, async pause() { active = false; stage?.pause(); render(); }, async resume() { active = true; stage?.start(); render(); },
    async stop() { active = false; stage?.pause(); }, async dispose() { active = false; unsubscribe?.(); stage?.dispose(); root?.remove(); root = undefined; context = undefined; },
  };
}