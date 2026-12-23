# Selective Gameplay Tests

Run native Playwright gameplay tests using the shared `test-utilities` image.
Each selected test gets its own browser, independent host/guest contexts and
a fresh platform session launched from that game's homepage card. Tests do
not depend on another game having run first. Media-dependent game cases opt
into synthetic devices; the separate `media` test checks cross-game continuity.

Every published game must declare its case. The selector below is the
`tests.gameplay` value in the game's manifest, and registration rejects a game
whose manifest does not name one; see
[required tests](game-registration.md#required-tests) for what the case must
cover. Adding a game means adding its selector to
`scripts/native-gameplay.browser.mjs`, not only staging files.

From the play-platform root, prepare the isolated stack once:

```sh
docker run --rm -v "$PWD":/app -w /app test-utilities npm run build
docker compose -f compose.integration.yaml up -d
```

Run only the affected game, several selected cases, or the full inventory:

```sh
docker run --rm --network host -v "$PWD":/app:ro -w /app test-utilities npm run test:gameplay -- dunno
docker run --rm --network host -v "$PWD":/app:ro -w /app test-utilities npm run test:gameplay -- charades improv
docker run --rm --network host -v "$PWD":/app:ro -w /app test-utilities npm run test:games
docker run --rm -v "$PWD":/app:ro -w /app test-utilities npm run test:gameplay -- --list
```

| Selector | Coverage |
| --- | --- |
| `movement` | Two-player movement, authoritative fanout and canvas pixels |
| `graphogram` | Native trial's shared links and positions, not private audio |
| `dunno` | Five rounds, synchronized questions, locked answers, scoring and snapshot privacy |
| `charades` | Private wire prompts, guesses, awards, rotation, pass, custom prompts and mobile layout |
| `charades-timeout` | Separate real 60-second server timeout with no unearned points |
| `improv` | 48 exercises, shared selection, offers, custom exercises, resets and mobile layout |
| `marionettes` | Shared drag, two-hand puppets, costumes, local tracker, manual fallback and switch disposal |
| `sticky-fingers` | Shared strings, instrument and pluck fanout, opt-in audio, tracker and resource cleanup |
| `life-raft`, `blot-test` | One accessible set of choice buttons, private selected state, keyboard activation and top-of-board setup |
| `horse-trade` | Custom layout with the same top setup controls, authoritative trading and desktop/mobile rendering |
| `hotel-portage` | Top setup, two-player gameplay, camera rendering, identical live microphone tracks through an ordinary switch, device cleanup and Graphogram privacy teardown |
| `media` | Synthetic two-way video, microphone publication, track continuity and plugin disposal through game switches, device shutdown |

`npm run test:games`, `npm run test:gameplay -- --all`, and the existing
argument-free `npm run test:gameplay` run the same complete inventory, including
the slow timer and media cases. Every test reports separately in TAP. A failure
does not prevent remaining selected tests from reporting; any failure yields
a nonzero exit. Unknown selectors fail before browser startup.

The table highlights selected cases, not the complete inventory. Use `--list`
for the available native cases, including all 24 Deck games and the newer
concept games. Standalone legacy pages and unfinished game directories are not
automatically covered or published.
The movement variant shares the movement runtime; its individual homepage
entry is covered by `test:game-cards`.

Set `PLAY_PLATFORM_URL` to override `http://127.0.0.1:18941`. `ARTIFACTS` controls
screenshots (default `/tmp/native-gameplay` inside the container); bind-mount a
directory to retain them. `PLAYWRIGHT_MODULE` can override the shared image's
bundled Playwright module. Unavailable servers or media fail rather than skip.
Synthetic media does not certify real devices or connectivity across networks.

To check the deployed site's microphone lifecycle without changing routing:

```sh
docker run --rm --network host -v "$PWD":/app:ro -w /app \
	-e PLAY_PLATFORM_URL=https://play-platform.videohead.duckdns.org \
	-e PLAY_PLATFORM_LOCAL_NETWORK=1 \
	test-utilities node scripts/native-gameplay.browser.mjs hotel-portage media
```

`PLAY_PLATFORM_LOCAL_NETWORK=1` grants Chromium local-network permission for
this host's media endpoints. It does not change TURN or firewall settings.
These tests create real temporary sessions and use synthetic capture devices.
Run after the web deployment is ready: a startup failure before the display-name
form appears is not evidence of a gameplay or microphone regression.

After server/runtime changes, rebuild and restart the integration `session`
service. Rebuild game bundles after client changes. When finished:

```sh
docker compose -f compose.integration.yaml down
```

## Rebuilding A Deck Client

Deck clients import the compiled shared package, not its source directory.
Compile it before bundling; otherwise tests can serve stale controls despite
source changes. For example, from the repository root:

```sh
docker run --rm -v "$PWD":/app -w /app test-utilities \
	node_modules/.bin/tsc -b packages/deck-games
docker run --rm -v "$PWD":/app -w /app test-utilities \
	node scripts/bundle-one-game.mjs life-raft
cp games/life-raft/dist/client.js apps/browser-shell/public/games/life-raft/client.js
```

The bundler stamps the source manifest; the copy updates the bytes served by
Vite and included in the production web image. Rebundle every consumer when
changing the shared client. Horse Trade uses its own client and needs a separate
bundle. `npm run build:games` builds recognized native projects in bulk but
rejects unfinished directories without supported project metadata; do not
delete those directories or treat a targeted build as a full-build pass.

For a game-bundle release, build matching web and session-service images so
catalog hashes match served bytes. A shell-only change needs only a web build.
See the [release workflow](../.github/game-design-ui-refresh.md#build-hash-deploy).

## Control Convention

Unit tests (`npm test`) and homepage checks (`npm run test:game-cards`) remain
separate from gameplay. Use focused cases during development and the full run
for shared-runtime/media changes or release validation.

Named game actions have one visible control: the accessible HTML button row.
Deck games place their setup group above the board: `Take a Seat`, `Start Game`,
then `New Round` once started. Only the host starts rounds, and Start Game stays
disabled until the host is seated. Gameplay inputs remain disabled until an
active round includes the player. Horse Trade follows the same setup convention
in its custom layout.
Do not also paint copies of those buttons into the canvas. Board targets and
direct manipulation remain part of the game surface. Choice highlights belong
on the real buttons using `aria-pressed`; the deck renderer supports the optional
`selectedAction(state, environment)` hook for this. Life Raft and two-player
Blot Test cover this convention with canvas-label and host/guest browser checks.