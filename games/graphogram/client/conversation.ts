import type { GameContext } from '@play-platform/contracts';

export function mountConversation(context: GameContext, shadow: ShadowRoot) {
  const panel = document.createElement('section'); panel.setAttribute('aria-label', 'Character conversation'); panel.style.cssText = 'padding:12px 16px;border-top:1px solid #d9dde1';
  const title = document.createElement('h3'); title.textContent = 'Characters'; title.style.cssText = 'font-size:18px;margin:0 0 10px';
  const character = document.createElement('select'); character.setAttribute('aria-label', 'Character');
  ['Dry wit', 'Quietly curious', 'Observant', 'Warm and candid', 'Playful', 'Practical', 'Attentive', 'Wry'].forEach((name, index) => character.add(new Option(`${index + 1}: ${name}`, String(index))));
  const remember = document.createElement('input'); remember.type = 'checkbox';
  const memoryLabel = document.createElement('label'); memoryLabel.append(remember, ' Remember this exchange');
  const spoken = document.createElement('input'); spoken.type = 'checkbox';
  const spokenLabel = document.createElement('label'); spokenLabel.append(spoken, ' Speak replies');
  const forget = document.createElement('button'); forget.textContent = 'Forget';
  const log = document.createElement('div'); log.setAttribute('role', 'log'); log.setAttribute('aria-label', 'Private character conversation'); log.style.cssText = 'max-height:240px;overflow:auto;overflow-wrap:anywhere';
  const form = document.createElement('form'); form.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px';
  const input = document.createElement('input'); input.setAttribute('aria-label', 'Message to character'); input.maxLength = 1200; input.placeholder = 'Message'; input.style.cssText = 'flex:1;min-width:140px;padding:8px;font:inherit';
  const send = document.createElement('button'); send.textContent = 'Send'; send.type = 'submit';
  const opening = document.createElement('button'); opening.textContent = 'Start conversation'; opening.type = 'button';
  const status = document.createElement('output'); status.setAttribute('role', 'status');
  form.append(input, send, opening); panel.append(title, character, memoryLabel, spokenLabel, forget, log, form, status); shadow.append(panel);
  const histories = new Map<number, Array<{ user: string; assistant: string }>>();
  const previous = new Map<number, string>();
  let active = false, request: AbortController | undefined, speech: SpeechSynthesisUtterance | undefined;
  function cancel() { request?.abort(); request = undefined; if (speech) { window.speechSynthesis?.cancel(); speech = undefined; } send.disabled = opening.disabled = !active; }
  async function ask(text: string) {
    if (!active || !context.conversation) { status.textContent = 'Character service unavailable'; return; }
    cancel(); const controller = new AbortController(); request = controller;
    const seat = Number(character.value); send.disabled = opening.disabled = true; status.textContent = 'Thinking...';
    try {
      const answer = await context.conversation({ character: seat, text, previous: previous.get(seat), ...(remember.checked ? { memory: histories.get(seat) ?? [] } : {}) }, controller.signal);
      if (!active || controller.signal.aborted || request !== controller) return;
      previous.set(seat, answer);
      if (remember.checked) histories.set(seat, [...(histories.get(seat) ?? []), { user: text, assistant: answer }].slice(-6));
      for (const [who, line] of [['You', text], [character.selectedOptions[0]?.text ?? 'Character', answer]]) if (line) {
        const row = document.createElement('p'); const name = document.createElement('strong'); name.textContent = `${who}: `; row.append(name, line); log.append(row);
      }
      while (log.childElementCount > 24) log.firstElementChild?.remove();
      log.scrollTop = log.scrollHeight; input.value = ''; status.textContent = '';
      if (spoken.checked && window.speechSynthesis) { speech = new SpeechSynthesisUtterance(answer); speech.onerror = () => { status.textContent = 'Speech unavailable on this device'; }; window.speechSynthesis.speak(speech); }
    } catch (error) { if (!controller.signal.aborted) status.textContent = error instanceof Error ? error.message : 'Character unavailable'; }
    finally { if (request === controller) { request = undefined; send.disabled = opening.disabled = !active; } }
  }
  form.onsubmit = event => { event.preventDefault(); if (input.value.trim()) void ask(input.value.trim()); };
  opening.onclick = () => void ask('');
  character.onchange = () => { cancel(); log.replaceChildren(); status.textContent = ''; };
  forget.onclick = () => { cancel(); histories.clear(); previous.clear(); log.replaceChildren(); status.textContent = 'Forgotten'; };
  remember.onchange = () => { if (!remember.checked) histories.clear(); };
  spoken.onchange = () => { if (!spoken.checked && speech) { window.speechSynthesis.cancel(); speech = undefined; } };
  return { start() { active = true; send.disabled = opening.disabled = false; }, pause() { active = false; cancel(); }, dispose() { active = false; cancel(); histories.clear(); previous.clear(); panel.remove(); } };
}