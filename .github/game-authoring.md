# Game Authoring Playbook

Use this playbook to turn a short game idea into a native Play Platform game.
It is written for an agent that must make a working, reviewable implementation,
not merely generate a concept or a standalone web page.

For restyling an existing native game without changing rules, follow
[`game-design-ui-refresh.md`](game-design-ui-refresh.md). Horse Trade is the
first completed pass; most Game Deck ports still need a distinct look.

## Start here

Read, in order:

1. [`../AGENTS.md`](../AGENTS.md)
2. [`../docs/architecture.md`](../docs/architecture.md)
3. [`../docs/contracts.md`](../docs/contracts.md)
4. [`../docs/game-registration.md`](../docs/game-registration.md)
5. [`../docs/gameplay-testing.md`](../docs/gameplay-testing.md)
6. [`../scripts/create-game.mjs`](../scripts/create-game.mjs)

Use the current code as the final authority if documentation and implementation
differ. Do not silently change the frozen protocol or invent a conflicting API;
escalate the mismatch.

## Important repository distinction

There are two different kinds of project under `games/`:

- **Native platform games** have `src/`, `client/`, `test/`, a package, a
  TypeScript project, and an authoritative `GameRuntime`. These are the models
  to use for a new platform game.
- **Imported standalone games** have `index.html`, `upstream.json`, and
  `UPSTREAM.md`. They are useful for product research and mechanics, but they
  are not authoritative platform ports and are not automatically
  redistributable.

Do not copy an imported game's private storage, invites, AI pairing, PeerJS
room, assets, or network authority into a native port without explicit
review. Preserve licensing and provenance requirements.

## 1. Imagine the game before creating files

Turn the request into a one-page design brief containing:

- **One-line premise:** what players do together.
- **Core loop:** the shortest complete action-to-outcome cycle.
- **Player count:** minimum, maximum, host role, player roles, and observer
  behavior.
- **Round lifecycle:** lobby, active phase, reveal or scoring, reset.
- **Shared state:** what every participant may see.
- **Private state:** what only one role or player may see.
- **Actions:** each action's type, payload, allowed actor, phase, and limits.
- **Authority:** state transitions and outcomes the server, never a browser,
  decides.
- **Timing:** server-owned deadlines and what happens on timeout.
- **Media use:** how persistent session camera/microphone supports the game, if
  at all.
- **Agent use:** what a player agent or observer agent can do through the
  normal action path.
- **Failure behavior:** disconnect, late join, departure, duplicate action,
  stale revision, and game switch.
- **Acceptance scenario:** a host and guest can complete the core loop in two
  browser pages.

Prefer a small, legible loop over a large set of partially implemented modes.
If the requested idea cannot be played at all without a missing platform
capability, stop and identify the capability gap rather than fabricating a
parallel transport.

## 2. Choose an existing model

Use the smallest native game that matches the proposed interaction:

| Need | Model |
| --- | --- |
| Minimal authoritative shared state and canvas rendering | `games/movement` |
| Shared positions, links, and bounded graph-like state | `games/graphogram` |
| Timed rounds, hidden answers, and server scoring | `games/dunno` |
| Per-player private state and role-specific controls | `games/charades` |
| Shared selection and user-authored content | `games/improv` |
| Private roles, delayed reveals, bots, and phase timing | `games/mafia` |
| Host-directed branching content and longer sessions | `games/cold-read` |

Use that model's unit tests and its Playwright case as well as its UI and
runtime. Copy the architecture and invariants, not names, prompts, artwork, or
unrelated mechanics.

## 3. Create the project

### Preferred: MCP tool

If the connected MCP server advertises a game-creation tool, use the tool's
actual advertised name and schema. Let it create and wire the project before
making manual changes. Do not guess a future tool name or arguments.

### Current repository fallback

From the repository root:

```sh
docker run --rm -v "$PWD":/app -w /app test-utilities \
  npm run game:init -- word-circle
docker run --rm -v "$PWD":/app -w /app test-utilities \
  npm install --ignore-scripts --no-audit --no-fund
```

`scripts/create-game.mjs`:

- accepts only a lowercase, hyphenated direct-child name;
- copies the local movement starter;
- creates independent runtime, client, and test files;
- does not overwrite an existing game; and
- leaves catalog publication explicit.

Do not run it against a standalone imported game directory. Do not recreate its
filesystem by hand unless the script or advertised MCP tool is unavailable and
the deviation is documented.

### Published browser assets

Published game clients and runtime assets are source-controlled under
`apps/browser-shell/public/`. The web image copies these release artifacts; it
does not import Gamebrain source or compile games. Hand tracking lives under
`public/tracking`, Green Screen assets under `public/green-screen`, original
interface assets under `public/original-games`, and each published client under
`public/games/<slug>/client.js`.

When a browser keeps running old code after a deploy, suspect caching before
re-reading the source. Game bundles under `/games/` and the tracking assets
carry no content hash in their filenames, so they are served `no-cache` and
revalidate by etag. Bump the worker/module `?v=` cache key when changing a
tracking asset: an already-cached entry does not revalidate on its
own, and a wrong cached content type will keep an ES module from executing.

## 4. Define authoritative game state and actions

Implement server logic in `games/<name>/src/index.ts` as a `GameRuntime`.

Required methods:

- `create`
- `validateAction`
- `applyAction`
- `snapshot`
- `restore`
- `shutdown`

Optional methods:

- `snapshotForPlayer` for private, actor-specific views
- `advanceTime` for server-owned deadlines

Rules:

- Validate types, sizes, phases, seats, roster membership, actor permissions,
  and stale turn or scene tokens.
- Derive actor identity from `ActionContext`; never accept an actor ID, points,
  role, or winner from a payload.
- Treat `validateAction` as side-effect free.
- Treat the state passed to `applyAction` as immutable and return a new state.
- Check `game.action.submit` for ordinary mutation.
- Check `session.game.switch` only for host-controlled actions.
- Use `RuntimeActionError` and the frozen error codes for expected rejection.
- Use small bounded payloads and finite deck/log/history lengths.
- Handle missing players and observer requests explicitly.
- Use `advanceTime` for deadlines. A browser timer may display time but cannot
  award or close a round authoritatively.
- Return only public state from `snapshot`. Add private fields only in
  `snapshotForPlayer`; test that they are absent from public and wire
  snapshots.
- Make `restore` accept the private server checkpoint, not a public snapshot
  that has intentionally hidden data.
- Make `shutdown` release runtime resources. The runtime shared by catalog
  entries should not depend on per-instance globals.

Use stable turn, scene, or round numbers in actions where a late client can
otherwise mutate a newly started phase. Prefer
`expectedRevision` for revision-sensitive actions, but still validate the
game-specific phase token.

## 5. Implement the browser plugin

Implement `games/<name>/client/client.ts` and export:

```ts
export function create(): GamePlugin
```

Follow the SDK lifecycle:

1. `initialize`
2. `start`
3. `pause` / `resume`
4. `stop`
5. `dispose`

The plugin receives the `GameContext`. Submit actions only through
`ctx.submitAction`, render only from snapshots, and subscribe with
`ctx.onSnapshot`.

Client UI rules:

- Put one game root in `ctx.mountElement`, with `data-game="<short-name>"`.
- Keep the root responsive at both desktop and mobile widths; avoid `100vw`
  sizing and unbounded fixed widths.
- Use semantic buttons, headings, labels, lists, and status regions.
- Prefer accessible names that are stable enough for Playwright.
- Hide host-only, player-only, and observer-inapplicable actions according to
  `ctx.role`; rely on the runtime to enforce the rule again.
- Disable duplicate submissions while awaiting a receipt and show rejected
  action messages.
- Handle the initial snapshot and reconnect-provided snapshot before rendering
  interaction controls.
- Ignore snapshots for an old `gameInstanceId`.
- Avoid optimistic score, winner, phase, or private-state changes.
- Keep styles scoped to the game root. Do not change shell-wide CSS for one
  game.
- Resolve bundled assets relative to `import.meta.url`; do not assume a root
  path or production URL.
- `dispose` must be idempotent and remove listeners, timers, animation frames,
  DOM, workers, object URLs, and game-specific media resources.

### Persistent session media

The browser shell owns session camera, microphone, and LiveKit connectivity.
`sessionId` and `mediaRoomId` persist through game switches while
`gameInstanceId` changes.

Do not stop, recreate, mute, publish, or dispose shell media from a game. A
game-specific WebRTC connection is allowed only when the design requires it,
must be separately scoped, and must be closed during `stop`/`dispose`. A
game-specific P2P channel is demo-only and never the durable authority in
v0.1.

## 6. Add the manifest and card

Create `games/<name>/client/manifest.json`. It must declare:

- manifest, game, server-module, and SDK versions;
- a dotted, lowercase game ID;
- the real player limits;
- accurate rendering, transport, and agent-role capabilities, drawn from the
  closed vocabularies: `rendering` is `dom`/`canvas2d`/`webgl`, `agentRoles` is
  `player`/`observer`/`dungeon-master`. A value the platform does not implement
  fails registration instead of being advertised;
- `authoritative-ws` transport;
- one-line title and description limits required by publication;
- a `tests` block naming this game's suites, which publication requires:
  `gameplay` is the Playwright selector you register in
  `scripts/native-gameplay.browser.mjs`, and `unit` is the compiled
  authoritative suite path, for example
  `{ "gameplay": "word-circle", "unit": "games/word-circle/dist/test/word-circle.test.js", "players": 2 }`;
- the browser entrypoint and integrity hash.

Check your manifest with
`validateManifest(manifest, { requirePublication: true })`, which applies the
card, test and capability gates together. `GET /api/games/conformance` reports
the same result for every catalog entry once deployed.

Client bundling is an explicit per-game development operation for refreshing
release artifacts. Copy the reviewed client output to
`apps/browser-shell/public/games/<slug>/client.js`; deployment does not run this
command. Do not manually invent a hash or leave a placeholder. The homepage
card is generated from `GET /api/games`; do not maintain a second card registry
or edit `HomeScreen` for one game.

Use a description of implemented play, not planned features:

- title: nonblank, single line, at most 80 characters;
- description: nonblank, single line, at most 240 characters.

## 7. Wire publication explicitly

If the advertised MCP creation tool completed registration, verify its output.
Otherwise current native registration requires all of the following:

1. workspace discovery through the root package workspaces;
2. the new package dependency in `services/session-service/package.json`;
3. a new TypeScript project reference in
   `services/session-service/tsconfig.json`;
4. an import and catalog manifest/runtime entry in
   `services/session-service/src/catalog.ts`;
5. matching `clientManifest('<name>')` hash and web asset path; and
6. `client/manifest.json` plus
  `apps/browser-shell/public/games/<name>/client.js`.

The static `mcp-gateway` catalog is only the standalone gateway's fallback
surface. Do not add an integrated game there as a substitute for session-service
registration. If file-based operator registration or an MCP operator tool is
used, still confirm the matching runtime and client assets are deployed; the
registration API does not upload or build request-supplied code.

## 8. Honor MCP and agent requirements

Humans and agents use the same authorized authoritative action path. An agent
must not receive a private bypass, direct state mutation, browser automation
shortcut, secret, or actor ID supplied by a tool argument.

For a new game:

- declare supported `agentRoles` accurately (`player` and/or `observer`);
- make actions understandable from the game's normal state and stable,
  documented action types/payloads;
- reject observer mutation;
- enforce host-only actions with scopes on the server;
- ensure `play_game_submit_action` can exercise the same actions as a human
  client;
- require the authenticated `gameInstanceId` and `sessionId` to match;
- use unique action IDs and test duplicate/idempotent behavior;
- keep private snapshots private for agent players as well as humans.

Do not create a custom MCP tool for each game action. Use the advertised generic
Play Platform tools unless a reviewed contract change explicitly adds a new
tool. The ten frozen participant tools, the MCP protocol revision and the
action catalog are not yours to change as part of ordinary game authoring;
express your game through runtime hooks (`describe`, `legalActions`,
`describeDirectives`) instead.

For MCP-based creation or registration, prefer the tool actually advertised by
the server. The tool schema is authoritative; never infer an access token,
filesystem path, runtime class, or operator scope from a tool name.

### Describe your game for agents (ADR-012)

Implement `describe` on your runtime. It returns the platform's shared
description tree, which is how an agent learns an unfamiliar game in one call
instead of probing it:

- `entities` — the nouns in your state, with `statePath` into the snapshot;
- `actions` — every action type, with a JSON Schema and a worked `example`;
- `rules` — consequences your runtime applies on its own;
- `phases` — which actions are legal when, and what moves between them;
- `termination` — how a round or session ends and who wins;
- `stateGuide` — the snapshot fields that actually drive decisions.

The tree is descriptive only; `validateAction` stays the sole authority. Keep
it in step with the rules — a test asserting that every described action type
is one `validateAction` admits is cheap and catches drift (see
`games/charades/test`).

`describe` is optional. Omit it and the platform derives a tree from your
snapshot's shape and labels it `completeness: 'derived'`, which is honest but
much weaker: field names instead of game nouns, and no payload schemas.

Also consider:

- `legalActions(state, actor)` — action types this seat may submit right now.
  It powers `play_game_legal_actions` and sharpens the derived tree.
- `describeDirectives` / `applyDirective` — let a director add content, retune
  parameters and control pacing mid-session (ADR-011). Give every directive
  target a description, a schema and an example, and keep your game's
  invariants in `applyDirective`: refuse a directive that would leave the game
  unplayable rather than accepting it and breaking later.

Agents also get `play_game_simulate_action`, which runs your `validateAction`
and `applyAction` against a clone. Both must be free of side effects outside
the state they return, or simulation will lie.

### Background: VGDL and GVGAI

The Video Game Description Language (VGDL) and the General Video Game AI
Competition ([GVGAI](https://gaigresearch.github.io/projects/GVGAI), running
since 2014 at QMUL's Game AI Research Group) are the research models the
description tree and forward model are drawn from.

- **VGDL** is a declarative grid-game description language: a small vocabulary
  of objects, actors, interactions, win/lose goals, and scoring terms. One
  compact description yields a playable level and a machine-readable statement
  of what winning means.
- **GVGAI** challenges agents to play hundreds of VGDL-derived games they have
  never seen, competing across controller, player-move, planning, and
  procedural-content-generation tracks. It is the standard benchmark for
  general (non-game-specific) game-playing AI.

Implications for authoring games here:

- Games with a small grid/state vocabulary, explicit goals, and clear scoring
  terms are the most AI-friendly designs. Prefer legible action vocabularies so
  an agent can reason about them from authoritative state alone.
- If a design's loop can be expressed declaratively (actors, interactions,
  goals), record that vocabulary in the design brief; it doubles as test
  documentation and as the substrate for future in-game AI.
- An agent that can play a VGDL-like game unseen is the bar for calling a game
  "agent-playable." A game that only humans can play should say so in its
  `agentRoles` and brief.
- Do not build a VGDL interpreter into the platform or invent a VGDL-flavored
  MCP tool. Adopt the design discipline: declarative, goal-explicit,
  generalist-playable. See the extended reference in
  [`game-concepts/game-concepts-12202026.md`](game-concepts/game-concepts-12202026.md).

## 9. Add focused unit tests

At minimum cover:

- create and restore;
- every allowed action;
- unknown action, malformed payload, bounds, phase, and role rejection;
- host-only versus player actions;
- duplicate action ID behavior through `AuthoritativeRuntime`;
- stale `expectedRevision` or stale game-specific turn token;
- observer/public/private snapshots;
- timeout behavior when applicable;
- player departure and game reset;
- no unbounded player list, text, deck, or history growth.

Test private state at the authoritative runtime boundary, because a client
rendering test alone cannot prove a hidden field was absent from the wire.

## 10. Add one independent Playwright case

Extend `scripts/native-gameplay.browser.mjs` with:

1. a new selector in the `cases` map;
2. an independent host/guest scenario;
3. an exact core-loop assertion;
4. role or private-state assertions;
5. a no-browser-error assertion, already supplied by the harness; and
6. desktop and mobile overflow checks where layout is meaningful.

Each selected case creates a fresh session from its homepage card, so it must
not depend on another game case having run. Use stable accessible labels and
game-scoped locators. Capture screenshots as evidence when useful, but do not
replace assertions with screenshots.

For a new game, run its own selector:

```sh
docker run --rm --network host -v "$PWD":/app:ro -w /app test-utilities \
  npm run test:gameplay -- <short-name>
```

If the game has a real timeout, include either a deterministic unit test and/or
a separately selectable real-time case so the normal suite remains practical.

`test:game-cards` must automatically confirm exactly one card and that clicking
it sends the game's ID to session creation. The gameplay case still has to
prove the implemented interaction beyond plugin mounting.

## 11. Verify the full change

From the repository root:

```sh
docker run --rm -v "$PWD":/app -w /app test-utilities npm run build
docker run --rm -v "$PWD":/app:ro -w /app test-utilities npm test
docker compose -f compose.integration.yaml up -d
docker run --rm --network host -v "$PWD":/app:ro -w /app test-utilities \
  npm run test:game-cards
docker run --rm --network host -v "$PWD":/app:ro -w /app test-utilities \
  npm run test:gameplay -- <short-name>
docker compose -f compose.integration.yaml down
```

For changes to shared runtime, lifecycle, switching, or media behavior, run the
full `npm run test:games` inventory. A game-specific change can use focused unit,
card, and gameplay commands first, then the release gate when requested.

## Acceptance checklist

- [ ] A concise game brief identifies the loop, roles, private state, and
      authority boundary.
- [ ] The project was created by the advertised MCP tool or
      `scripts/create-game.mjs`.
- [ ] Runtime mutations are server-validated; no client outcome is trusted.
- [ ] Private data is excluded from public and observer snapshots.
- [ ] Host, player, and observer controls match their enforced scopes.
- [ ] The client implements the complete idempotent SDK lifecycle.
- [ ] Switching disposes the old game without disturbing session media.
- [ ] The manifest has real card copy and a build-generated integrity hash.
- [ ] The catalog and session-service package/reference wiring are complete.
- [ ] Unit tests cover valid, invalid, stale, duplicate, and private cases.
- [ ] The Playwright case completes the core loop with host and guest.
- [ ] Homepage card launch, build, and relevant test commands pass.
- [ ] MCP agents can observe/play only through advertised scoped tools.
- [ ] No unrelated imported game, published URL, secret, or third-party asset
      was modified.

## Handoff format

Finish with:

- premise and chosen reference game;
- files and integration points changed;
- action/state summary, including private state;
- tests added and exact commands run;
- acceptance evidence and screenshots/artifacts;
- unresolved platform, licensing, media, or MCP capability gaps.
