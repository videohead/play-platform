// games/cold-read/client/stage.ts
async function createStage(context, root, submit) {
  const assets = new URL("../../cold-read/", import.meta.url);
  const moduleUrl = new URL("stage.mjs", assets).href;
  const cutoutUrl = new URL("../../green-screen/graphogram/cutout.js", import.meta.url).href;
  const [original, cutoutModule, css] = await Promise.all([
    import(
      /* @vite-ignore */
      moduleUrl
    ),
    import(
      /* @vite-ignore */
      cutoutUrl
    ),
    fetch(new URL("stage.css", assets)).then((response) => {
      if (!response.ok) throw new Error("Cold Read stage styles unavailable");
      return response.text();
    })
  ]);
  const host = document.createElement("div");
  host.className = "filmHome";
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = css.replaceAll(":root", ":host").replace(/url\(([^)]+)\)/g, (_match, value) => `url("${new URL(value.replace(/["']/g, ""), assets).href}")`) + "\n:host{display:block;width:100%;min-width:0}*{box-sizing:border-box;letter-spacing:0!important}#studio #tiles{width:100%;min-height:180px}#studio #tiles.movie{aspect-ratio:1000/640}.tile video{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}.mask svg{width:100%;height:100%;display:block}.caption{position:absolute;white-space:nowrap}.matteStatus{z-index:10}.stage-tools{display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:10px 0}.stage-tools button,.stage-tools select{font:inherit;padding:8px;border:1px solid #827970;background:#fff;color:#211f1c;max-width:100%;border-radius:4px}.stage-tools button[aria-pressed=true]{background:#211f1c;color:#fff}.stage-tools label{display:flex;gap:6px;align-items:center}.stage-tools output{font-size:13px}[hidden]{display:none!important}";
  const studio = document.createElement("div");
  studio.id = "studio";
  studio.dataset.format = "film";
  const grid = document.createElement("div");
  grid.id = "tiles";
  grid.className = "matted";
  grid.setAttribute("aria-label", "Cold Read film stage");
  const tools = document.createElement("div");
  tools.className = "stage-tools";
  studio.append(grid);
  shadow.append(style, studio, tools);
  root.append(host);
  const screens = /* @__PURE__ */ new Map();
  const film = new original.FilmStage(grid, screens, (type, payload) => void submit(type === "cut" ? "direct" : type, payload), context.role === "observer");
  let state, active = false, disposed = false, cuts;
  let choir, sound = false, voices = false, lastCue = "", speech;
  const soundButton = document.createElement("button");
  soundButton.textContent = "Sound on";
  soundButton.setAttribute("aria-pressed", "false");
  const voiceButton = document.createElement("button");
  voiceButton.textContent = "Read stand-ins aloud";
  voiceButton.setAttribute("aria-pressed", "false");
  const audioStatus = document.createElement("output");
  audioStatus.setAttribute("role", "status");
  tools.append(soundButton, voiceButton, audioStatus);
  function silence() {
    choir?.hush();
    if (speech) {
      speech.onend = speech.onerror = null;
      window.speechSynthesis?.cancel();
      speech = void 0;
    }
  }
  function perform(force = false) {
    if (!active || !state) return;
    if (!force && lastCue === state.current) return;
    lastCue = state.current ?? "";
    silence();
    if (state.phase !== "rolling" || !state.reading) return;
    if (sound && choir && state.reading.sound) {
      original.foley(choir, state.reading.sound);
      root.dataset.soundCue = state.reading.sound;
    }
    if (voices && state.reading.text && state.players.find((player) => player.id === state.reading.actor)?.bot) {
      speech = new SpeechSynthesisUtterance(state.reading.text);
      speech.onend = () => {
        speech = void 0;
        audioStatus.textContent = "";
      };
      speech.onerror = (event) => {
        speech = void 0;
        audioStatus.textContent = event.error === "canceled" ? "" : "Speech unavailable on this device";
      };
      root.dataset.spokenCue = state.current;
      audioStatus.textContent = state.reading.roles.find((role) => role.id === state.reading.actor)?.name ?? "Stand-in";
      window.speechSynthesis.speak(speech);
    }
  }
  soundButton.onclick = async () => {
    if (!active) return;
    if (sound) {
      sound = false;
      choir?.hush();
    } else {
      choir ??= new original.Choir();
      const unlocked = await choir.unlock();
      if (disposed || !active) {
        choir.close();
        choir = void 0;
        return;
      }
      sound = unlocked;
      if (!sound) audioStatus.textContent = "Audio unavailable on this device";
    }
    soundButton.textContent = sound ? "Sound off" : "Sound on";
    soundButton.setAttribute("aria-pressed", String(sound));
    perform(true);
  };
  voiceButton.onclick = () => {
    if (!active) return;
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") {
      audioStatus.textContent = "Speech unavailable on this device";
      return;
    }
    voices = !voices;
    voiceButton.setAttribute("aria-pressed", String(voices));
    perform(true);
  };
  function startCuts() {
    cuts ??= new cutoutModule.Cutouts((id, status) => {
      const screen = screens.get(id);
      if (!screen || disposed) return;
      screen.el.dataset.matte = status;
      screen.el.querySelector(".matteStatus").textContent = status === "active" ? "" : status === "fallback" ? "Fixed crop" : status === "loading" ? "Masking..." : "";
    }, (canvas, status) => {
      const screen = [...screens.values()].find((item) => item.canvas === canvas);
      if (!screen || disposed || !active) return;
      screen.canvas.hidden = false;
      screen.mask.hidden = true;
      screen.el.dataset.frames = String(Number(screen.el.dataset.frames ?? 0) + 1);
      if (status === "active") {
        const image = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height);
        const width = image.width;
        let top;
        for (let row = 3; row < width * 0.63; row += 3) {
          let left = width, right = 0;
          for (let col = 1; col < width; col += 3) if (image.data[4 * (row * width + col) + 3] > 144) {
            left = Math.min(left, col);
            right = col;
          }
          if (right - left < width * 0.085) continue;
          top ??= row;
          if (row - top < width * 0.15) continue;
          screen.head = { x: (right + left) / 2 / width, y: top / width, width: Math.max(0.2, Math.min(0.61, (right - left) / width)) };
          screen.adjust?.();
          break;
        }
      }
    });
  }
  function media() {
    if (!active || disposed) return;
    const tracks = context.media?.tracks() ?? [];
    for (const screen of screens.values()) {
      const track = tracks.find((item) => item.participantId === screen.id && item.track.kind === "video")?.track;
      if (screen.track === track) continue;
      cuts?.remove(screen.id);
      screen.track = track;
      screen.stream = track ? new MediaStream([track]) : null;
      screen.film.srcObject = screen.stream;
      screen.canvas.hidden = true;
      screen.mask.hidden = false;
      if (track) {
        void screen.film.play().catch(() => {
        });
        startCuts();
        cuts.bind(screen.id, screen.film, screen.canvas);
      }
    }
    root.dataset.mediaTracks = String([...screens.values()].filter((screen) => screen.track).length);
  }
  function update(next) {
    state = next;
    for (const [id, screen] of screens) if (!state.players.some((player) => player.id === id)) {
      cuts?.remove(id);
      screen.film.pause();
      screen.film.srcObject = null;
      screen.el.remove();
      screens.delete(id);
    }
    for (const [index, player] of state.players.entries()) if (!screens.has(player.id)) {
      const el = document.createElement("div");
      el.className = `tile${player.id === context.participantId ? " self" : ""}`;
      el.dataset.player = player.id;
      const mask = document.createElement("div");
      mask.className = "mask";
      mask.innerHTML = original.portrait(index);
      const video = document.createElement("video");
      video.autoplay = video.playsInline = video.muted = true;
      const canvas = document.createElement("canvas");
      canvas.className = "cutout";
      canvas.hidden = true;
      const caption = document.createElement("div");
      caption.className = "caption";
      const badge = document.createElement("small");
      badge.className = "matteStatus";
      el.append(mask, video, canvas, caption, badge);
      grid.append(el);
      screens.set(player.id, { id: player.id, el, film: video, mask, canvas, stream: null });
    }
    film.update({ show: state.reading, players: state.players.map((player, index) => ({ ...player, name: player.name ?? `Player ${index + 1}` })), me: context.participantId, phase: state.phase });
    media();
    perform();
  }
  function pause() {
    active = false;
    silence();
    cuts?.close();
    cuts = void 0;
    for (const screen of screens.values()) {
      screen.track = void 0;
      screen.film.pause();
      screen.film.srcObject = null;
      screen.canvas.hidden = true;
      screen.mask.hidden = false;
    }
  }
  const offMedia = context.media?.onChange(media);
  return {
    wigs: original.wigs,
    update,
    start() {
      active = true;
      lastCue = "";
      media();
      perform();
    },
    pause,
    dispose() {
      if (disposed) return;
      disposed = true;
      pause();
      offMedia?.();
      choir?.close();
      film.close();
      screens.clear();
      host.remove();
    }
  };
}

// games/cold-read/client/client.ts
function create() {
  let context, root;
  let state, unsubscribe;
  let active = false, pending = false;
  let message = "";
  let controls, stage;
  async function submit(type, payload = {}) {
    if (!context || !state || !active || pending) return;
    pending = true;
    message = "";
    render();
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload: { turn: state.current, ...payload } });
      if (receipt.status === "rejected") message = receipt.error?.message ?? "Action rejected";
    } catch (error) {
      message = String(error);
    } finally {
      pending = false;
      render();
    }
  }
  function button(label, handler, disabled = false) {
    const element = document.createElement("button");
    element.textContent = label;
    element.disabled = !active || pending || disabled;
    element.onclick = handler;
    return element;
  }
  function paragraph(text) {
    const element = document.createElement("p");
    element.textContent = text;
    return element;
  }
  function render() {
    if (!root || !controls || !context || !state) return;
    controls.replaceChildren();
    root.dataset.phase = state.phase;
    root.dataset.cue = state.current ?? "";
    root.dataset.pending = String(pending);
    stage?.update(state);
    const panel = controls;
    const header = document.createElement("header");
    header.style.cssText = "display:flex;align-items:center;gap:16px";
    const image = document.createElement("img");
    image.src = new URL("cold-read.svg", import.meta.url).href;
    image.alt = "";
    image.width = image.height = 80;
    const title = document.createElement("h2");
    title.textContent = "Cold Read";
    header.append(image, title);
    panel.append(header);
    const seated = state.players.some((player) => player.id === context.participantId);
    const host = context.role === "host";
    const castControls = document.createElement("div");
    castControls.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
    if (context.role !== "observer") castControls.append(button(seated ? "Leave cast" : "Join cast", () => void submit(seated ? "leave" : "ready"), !seated && state.phase === "rolling"));
    if (host && seated) {
      castControls.append(button("Add stand-in", () => void submit("standin"), state.phase === "rolling" || state.players.length >= 8));
      for (const player of state.players.filter((player2) => player2.bot)) castControls.append(button(`Remove ${player.name}`, () => void submit("standin", { remove: player.id }), state.phase === "rolling"));
    }
    panel.append(castControls);
    if (!state.reading) {
      panel.append(paragraph(`${state.players.length} players in cast`));
      if (host) panel.append(button("Choose scene", () => void submit("start"), !seated));
    } else {
      const reading = state.reading;
      const name = document.createElement("h3");
      name.dataset.scene = "";
      name.textContent = reading.title;
      panel.append(name);
      panel.append(paragraph(reading.note), paragraph(reading.credit));
      if (reading.source?.startsWith("https://")) {
        const source = document.createElement("a");
        source.href = reading.source;
        source.textContent = "Script source";
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        panel.append(source);
      }
      const cast = document.createElement("ul");
      cast.setAttribute("aria-label", "Reading cast");
      for (const role of reading.roles) {
        const row = document.createElement("li");
        row.textContent = `${role.name}: ${role.id === context.participantId ? "You" : `Player ${state.players.findIndex((player) => player.id === role.id) + 1}`}`;
        cast.append(row);
      }
      panel.append(cast);
      if (seated && !reading.finished) {
        const hair = document.createElement("select");
        hair.setAttribute("aria-label", "Hair");
        hair.add(new Option(reading.set === "news" ? "My hair" : "Scene costume", ""));
        hair.add(new Option("My own hair", "own"));
        for (const wig of stage?.wigs ?? []) hair.add(new Option(wig.label, wig.id));
        hair.value = reading.hair?.[context.participantId ?? ""] ?? "";
        hair.disabled = !active || pending;
        hair.onchange = () => void submit("hair", { style: hair.value });
        const label = document.createElement("label");
        label.textContent = "Hair ";
        label.append(hair);
        panel.append(label);
      }
      if (host && reading.set === "news" && !reading.finished) {
        const shot = document.createElement("select");
        shot.setAttribute("aria-label", "Shot");
        shot.add(new Option("Two anchors", ""));
        for (const role of reading.roles) shot.add(new Option(`Inset: ${role.name}`, role.id));
        shot.value = reading.window ?? "";
        shot.disabled = !active || pending;
        shot.onchange = () => void submit("direct", { action: "shot", window: shot.value });
        const label = document.createElement("label");
        label.textContent = "Shot ";
        label.append(shot);
        panel.append(label);
      }
      if (state.phase === "casting" && host) {
        const select = document.createElement("select");
        select.setAttribute("aria-label", "Script");
        select.style.maxWidth = "100%";
        for (const script of state.scripts) select.add(new Option(`${script.title} (${script.section})`, String(script.index)));
        select.value = String(reading.script);
        select.onchange = () => void submit("direct", { action: "select", scene: Number(select.value) });
        panel.append(select, button("Recast", () => void submit("direct", { action: "rotate" })), button("Action", () => void submit("direct", { action: "next" })));
      }
      if (state.phase === "rolling") {
        const current = paragraph(`Line ${reading.index + 1} / ${reading.count} | ${reading.roles.find((role) => role.id === reading.actor)?.name ?? "Cast"}`);
        panel.append(current);
        const line = document.createElement("blockquote");
        line.textContent = reading.text ?? "";
        line.dataset.line = "";
        line.style.cssText = "font-size:24px;line-height:1.4;margin:12px 0;overflow-wrap:anywhere";
        panel.append(line);
        const direction = paragraph(reading.direction ?? "");
        direction.style.fontStyle = "italic";
        panel.append(direction);
        if (reading.sound) panel.append(paragraph(`Sound cue: ${reading.sound}`));
        if (host) panel.append(button("Back", () => void submit("direct", { action: "back" })));
        if (host || reading.actor === context.participantId) {
          const advance = (pick) => void submit(host ? "direct" : "line", { ...host ? { action: "next" } : {}, ...pick !== void 0 ? { pick } : {} });
          if (reading.choices?.length) reading.choices.forEach((choice, index) => panel.append(button(choice, () => advance(index))));
          else panel.append(button("Next line", () => advance()));
        }
        if (host) panel.append(button("Reset take", () => void submit("direct", { action: "reset" })));
      }
      if (reading.finished) {
        panel.append(paragraph("Take complete"));
        if (host) panel.append(button("Another take", () => void submit("direct", { action: "reset" })));
      }
    }
    const status = paragraph(message);
    status.setAttribute("role", "status");
    panel.append(status);
  }
  function receive(snapshot) {
    if (snapshot.gameInstanceId !== context?.gameInstanceId || !snapshot.state) return;
    state = snapshot.state;
    render();
  }
  return {
    async initialize(next) {
      context = next;
      root = document.createElement("section");
      root.dataset.game = "cold-read";
      root.style.cssText = "width:100%;max-width:900px;min-width:0;display:grid;gap:10px;padding:12px;overflow-wrap:anywhere";
      next.mountElement.append(root);
      stage = await createStage(next, root, submit);
      controls = document.createElement("div");
      root.append(controls);
      unsubscribe = next.onSnapshot(receive);
      receive(await next.getSnapshot());
    },
    async start() {
      active = true;
      stage?.start();
      render();
    },
    async pause() {
      active = false;
      stage?.pause();
      render();
    },
    async resume() {
      active = true;
      stage?.start();
      render();
    },
    async stop() {
      active = false;
      stage?.pause();
    },
    async dispose() {
      active = false;
      unsubscribe?.();
      stage?.dispose();
      root?.remove();
      root = void 0;
      context = void 0;
    }
  };
}
export {
  create
};
