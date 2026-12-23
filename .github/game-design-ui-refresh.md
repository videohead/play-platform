# Game Design UI Refresh

Playbook for restyling native Play Platform games without changing rules,
authority, or the publication gate. Horse Trade (2026-12-21) is the first
completed pass. Most catalog games still ship the original Game Deck look:
flat canvas tokens, one shared Georgia stylesheet, no photographs.

Use this file when an agent is asked to "make it look better", "use real
images", or "refresh the UI". Do not invent a new game. Do not touch
`GameRuntime` unless a visual change is impossible without it.

Companion docs:

1. [`game-authoring.md`](game-authoring.md) — creating a native game
2. [`../docs/gameplay-testing.md`](../docs/gameplay-testing.md) — host/guest gate
3. [`../docs/game-registration.md`](../docs/game-registration.md) — catalog + integrity

## Why this exists

Deck ports share `packages/deck-games/src/client.mjs`. That client:

- paints a 1000x625 canvas from `game.draw`
- wraps the canvas in a one-line Georgia header
- uses `game.paper` / `game.ink` as the whole visual system

The original `draw` functions are print-shop geometry (discs, triangles,
rectangles). That is fine as a rules sketch. It is not a product surface.
A UI refresh replaces the *presentation* of an existing loop: seats, stock,
orders, timers, action buttons. The loop itself stays server-authoritative.

Concept games (`org.play.*`) already have distinct visual languages
(neon vector, blueprint, risograph, dungeon). Deck ports (`org.little-games.*`)
are the backlog. Do not restyle every game toward the same navy boardroom.
Each title needs its own look, as Horse Trade now has a commodity-desk look
that other social games should not copy.

## Non-negotiables

A refresh is a client change. Keep all of these identical unless the user
explicitly asks otherwise:

- Runtime: `createDeckRuntime('<slug>')` or the game's own `GameRuntime`
- Action types and payloads (`ready`, `start`, `{bots, round}`, `input`)
- Private views (`game.view` / `snapshotForPlayer`)
- Help copy in `packages/deck-games/src/help.mjs` (`DECK_HELP[slug]`)
- Visible control names that the Playwright case clicks by exact role name
- `data-game="<slug>"` on the mount root
- `Take a Seat` / `Start Game` / `New Round` for deck games, in one setup group above the board
- `details[data-game-help="<slug>"]` with summary `How to play`
- `aria-label` on the canvas equal to `game.how`
- LiveKit tracks: consume, never own or dispose

The gameplay harness (`scripts/native-gameplay.browser.mjs` `deckGame`) still
does this after the restyle:

- checks that setup precedes the board and Start Game is disabled until the host takes a seat
- clicks Take a Seat / Start Game
- focuses a `canvas`, presses ArrowRight then Space
- clicks `game.buttons[0]` by exact accessible name
- waits for `dataset.tick >= 10`
- samples canvas pixels and requires more than three distinct colors
- asserts no horizontal overflow on 1280x900 and 390x844

Named actions belong to real HTML controls, not duplicate painted canvas
buttons. Direct board targets remain valid interactions. Life Raft and
two-player Blot Test use the shared `selectedAction(state, environment)` hook
to put selection feedback on the buttons via `aria-pressed`. Do not reintroduce
their painted choice rows. Enrollment labels and placement are standardized
across the Deck family, including Horse Trade, not yet all game families.

If the new UI is CSS/DOM, keep a real 1000x625 canvas in the shadow tree and
paint the same scene onto it. Hide it visually (`1x1`, `opacity:0`) so players
see the CSS desk. Do not remove it. Do not replace the first action button's
accessible name with extra caption text; put captions in `aria-hidden` nodes
and set `aria-label` to the original button label (`Salt`, `Tea`, `Tin`).

## Design brief (write this first)

Before editing, write six lines and stick to them:

1. **Premise in the room.** One sentence of what the table *looks like*
   (commodity desk, nightclub door, darkroom, loom, auction house).
2. **Visual system.** Two fonts, five CSS variables, one accent. No purple
   default, no Inter, no gradient orbs.
3. **Real images.** Named photographs for the nouns players already know
   (goods, rooms, tools). Not stock-blur, not SVG stand-ins for those nouns.
4. **Information density.** Seats, private order, stock, last shipment,
   timer, and the three actions must be readable at 390px wide.
5. **What does not change.** Rules quote, button labels, scoring line.
6. **Acceptance.** `npm run test:gameplay -- <slug>` plus a desktop and
   mobile screenshot that a human can tell from the old yellow tokens.

Horse Trade's brief was: *a quiet corporate trading floor, navy and brass on
warm paper, Wikimedia photographs of salt crystals / tea leaves / tin /
a boardroom, CSS grid seats, parcel cards as the actions.*

## Client shape

Preferred layout for a deck refresh:

```
games/<slug>/
  client/client.ts     custom GamePlugin (not createDeckClient)
  client/photos.ts     inlined data:image/webp photographs
  client/manifest.json integrity restamped by the bundle step
  ATTRIBUTION.md       source URL + license per photograph
  src/index.ts         unchanged runtime wrapper
```

Do not edit `packages/deck-games/src/client.mjs` to special-case one game.
A custom client per title keeps visual languages from collapsing into one
shared stylesheet. Leave the shared runtime and help module in place.

Shadow DOM + CSS variables. Reconcile seats in place; do not
`replaceChildren()` on every snapshot (that tears video nodes off the
avatar). Fonts: ship a stack that already exists in the browser
(`Helvetica Neue` / Palatino, or the game's existing family). Do not
`@import` Google Fonts from the plugin CSS; the gameplay container may
not fetch them, and the shell should not take a network dependency for
a catalog game.

Photographs: crop and compress to WebP, then inline as `data:image/webp`
in `photos.ts` so `esbuild` of `client.ts` produces one file. The web
image currently emits `/games/<slug>/client.js` only; extra asset URLs
404 unless `vite.config.ts` is also taught to copy them. Inlining avoids
that wiring for a single-game refresh.

License every photograph in `ATTRIBUTION.md`. Prefer Wikimedia Commons
files with a documented license (CC BY, CC BY-SA, public domain). Do not
hotlink. Do not use watermarked stock.

## Build, hash, deploy

Host Node is not on PATH. Use the repo Docker image.

```sh
docker run --rm -v "$PWD":/app -w /app node:22-bookworm \
  node_modules/.bin/tsc -b games/<slug>
```

`scripts/build-games.mjs` typechecks every native folder. An unrecognized
directory under `games/` (no `tsconfig.json`, no `upstream.json`) throws
and aborts the whole build. If that happens, bundle the one game:

```js
import { build } from 'esbuild';
await build({
  entryPoints: ['games/<slug>/client/client.ts'],
  outfile: 'games/<slug>/dist/client.js',
  bundle: true, format: 'esm', platform: 'browser', target: 'es2022',
});
```

Use `node scripts/bundle-one-game.mjs <slug>` through the shared test image
to bundle and stamp `client/manifest.json`. Compile shared dependencies first:
Deck wrappers resolve `packages/deck-games/dist/src/client.mjs`, so editing
the source alone does not update a bundle. See the
[targeted build example](../docs/gameplay-testing.md#rebuilding-a-deck-client).

Copy the resulting bundle to `apps/browser-shell/public/games/<slug>/client.js`.
Session catalog `clientManifest()` hashes those served bytes. Its integrity value
also keys the browser's `?v=` URL; hash-format validation is not downloaded-byte
verification. Keep the manifest, served bundle and service catalog in sync.

Build and test before changing live services. Record the current image IDs and
service health for rollback, then use the repository's Compose definition:

```sh
docker compose build web session-service
docker compose up -d --no-deps web session-service
docker compose ps
```

Restarting session-service clears in-memory rooms and progress; coordinate a
game-bundle rollout with players. For shell-only changes, build and update only
`web`, leaving sessions and LiveKit running. Do not copy files into running
containers as a release mechanism or change Traefik/media routing as part of a
UI update.

Verify served bytes and gameplay at
`https://play-platform.videohead.duckdns.org/games/<slug>/client.js`.
The web Dockerfile consumes the prepared assets, not a bulk game build.
`npm run build:games` rejects unfinished game directories without recognized
metadata; a targeted build does not certify that the whole tree builds.

## Verify

```sh
docker run --rm --network host \
  -v "$PWD":/app:ro -v /tmp/<slug>-art:/tmp/art -w /app \
  -e ARTIFACTS=/tmp/art \
  -e PLAY_PLATFORM_URL=https://play-platform.videohead.duckdns.org \
  -e PLAY_PLATFORM_LOCAL_NETWORK=1 \
  test-utilities npm run test:gameplay -- <slug>
```

Pass criteria:

- TAP `ok 1 - gameplay: <slug>`
- desktop 1280x900 and mobile 390x844 screenshots written to `ARTIFACTS`
- no `documentElement.scrollWidth > innerWidth`
- canvas still has more than three sampled colors (the hidden painter
  must draw the photographs or a multi-color stand-in, not a flat fill)

Also open `scripts/deck-help.browser.mjs` copy: homepage card and in-game
`details[data-game-help]` must still contain every `DECK_HELP` line.

## Horse Trade (done, 2026-12-21)

Replaced `createDeckClient('horse-trade')` with a custom plugin:

- Boardroom masthead photograph, navy overlay, brass progress bar
- CSS grid of desks: order photograph, stock chips, last parcel
- Salt / Tea / Tin parcel cards using real commodity photos
- Hidden 1000x625 canvas still painted for the gameplay pixel check
- Runtime, help, and button labels unchanged

Evidence:

- `games/horse-trade/client/client.ts`
- `games/horse-trade/client/photos.ts`
- `games/horse-trade/ATTRIBUTION.md`
- Live integrity `sha256-a43712958ce465e11282ec973d4035f88992b8bd840918c763bc3eefbfc38754`
- `npm run test:gameplay -- horse-trade` pass on the play-platform vhost

Do not reuse this navy/brass desk for the next title.

## Queue

Refresh one game at a time. Pick the next title from the group whose
current `draw` is still primitive geometry. Suggested order, with a
distinct visual language for each:

| Slug | Keep the loop | New look (do not copy Horse Trade) |
| --- | --- | --- |
| `blot-test` | private inkblots, same/different vote | clinical psychology folder, Rorschach plates as photographs |
| `velvet-rope` | pick a club, capacity vs reward | nightclub door, velvet, brass stanchions, real facade photos |
| `face-value` | sealed portrait bids | auction house catalog, gilt frames, photographed portraits |
| `life-raft` | repair vs fish | wet operations desk, visor orange, photographed hull and catch |
| `borrowed-eyes` | hidden wreck, crew signals | dive slate / sonar overlay, real wreck photography |
| `hotel-portage` | vertical lifts, pass the passenger | hotel service corridor, brass indicators, shaft photographs |
| `night-council` | shared walker, district votes | city-planning table, printed map photography |
| `counterpoise` | balance the beam | sculpture studio, photographed mobile and weights |
| `split-nib` | shared pen axes | drafting table, ink, photographed nibs and gold rings |
| `light-leaks` | mix stage color | black-box theatre, gel photographs, practical lamps |
| `slip-index` | print on the red stripe | print shop, photographed press and registration marks |
| `soft-corner` | fold to the seal | paper conservation bench, photographed folds and seals |
| `minor-estates` | claim dots with flags | cadastral map table, survey photographs |
| `unpick` | swap thread ends | loom close-ups, photographed warp and weft |
| `elbow-room` | flip mirrors, route the ray | optics bench, photographed mirrors and ray table |
| `dead-air` | stop a hidden clock | radio continuity booth, photographed VU and clock faces |
| `turnstile` | catch the passing hand | station barrier, photographed gates |
| `future-post` | launch a timed note | pneumatic-mail / sorting office photography |
| `afterimage` | which shutter opened | camera-test lab, shutter photographs |
| `silence-auction` | only voice at the deadline | quiet auction room, paddle photographs |
| `palinode` | three notes, then reverse | rehearsal studio, photographed score and keys |
| `ratchet-choir` | align punch cards | organ workshop, photographed pipes and cards |
| `bellows` | hold a chord | pipe chest, photographed bellows |

Concept games already authored with a stated visual language
(gravity-pong, quantum-maze, tiny-planet, pixel-racers, human-circuit,
chaos-controller, swords-and-wizards) are out of this queue unless a
human says the current look failed.

## Agent checklist

1. Read this file and the current `client.ts` / `draw` for the slug.
2. Write the six-line brief. If the look would match Horse Trade, stop
   and pick a different system.
3. Keep the runtime. Replace only the plugin.
4. Preserve exact button names, help disclosure, canvas, and data-game.
5. Inline licensed photographs. Add `ATTRIBUTION.md`.
6. Bundle, stamp integrity, deploy web + session-service to matching
   hashes.
7. Run `npm run test:gameplay -- <slug>` on the play-platform vhost with
   `PLAY_PLATFORM_LOCAL_NETWORK=1`.
8. Attach desktop and mobile screenshots to the change notes.
9. Update the Queue table in this file: move the slug to a Done section
   with the integrity prefix and the test command that passed.
