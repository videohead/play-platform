# TagVerse

Multiplayer tag in a portal-filled arena for 2–10 players. Chase, evade,
teleport, and pass the tag — don't be "it" when the timer runs out.

## Concept (from the game-concepts catalog, #4)

- **Core loop:** chase, evade, teleport through portals, pass the tag.
- **Networking:** authoritative tag collision and player positions (the only
  transport the platform ships is `authoritative-ws`).
- **MVP:** one arena, portals, timed rounds.

## How it plays

- One randomly chosen runner is **it** when the round starts.
- **Move:** send a `move` action with a direction vector `{x, y}` (normalized
  server-side). The *it* player is slightly faster than everyone else, so the
  chase always converges.
- **Tag:** if *it* touches another runner, the tag transfers. The new *it*
  scores +1 for forcing the transfer, and both players are briefly
  **tag-locked** so the tag can't bounce straight back.
- **Portals** sit around the arena in linked pairs. Running into one teleports
  you to its partner, then the pair cools down — the escape hatch for a
  cornered runner.
- **Win:** when the 90-second round ends, every runner except the player
  holding the tag wins. The loser is whoever is *it* at the buzzer.

## Privacy model

Positions, scores, the current tag holder, and portal states are all public.
Each runner's movement intent and portal/tag lockouts are private and stripped
from the public snapshot — rivals see where you are, never where you're about
to steer or whether your portal cooldown has elapsed.

## Actions

| Action | Payload | When | Effect |
| --- | --- | --- | --- |
| `join` | — | lobby | take a seat (max 10) |
| `start` | — | lobby, ≥2 players | begin the round; one runner becomes *it* |
| `move` | `{x, y}` | running | set movement intent |

## Lifecycle

`create` → `join` (lobby) → `start` (starting → running) → `advanceTime` each
tick (`1/20s`) → `finished` (loserId set). State restores via `restore`;
snapshots via `snapshot`/`snapshotForPlayer`.

## Files

- `client/manifest.json` — plugin manifest (id `org.play.tagverse`)
- `src/index.ts` — the server-authoritative `GameRuntime`
- `test/game.test.ts` — contract/gameplay tests
