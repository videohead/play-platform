# Pocket Arena

Fast top-down arena battles for 2–8 players. Dodge, grab power-ups, dash into
rivals to score eliminations, and rematch.

## Concept (from the game-concepts catalog, #1)

- **Core loop:** move, dodge, collect power-ups, score eliminations, rematch.
- **Networking:** server-authoritative positions, hits, and scores (the only
  transport the platform ships is `authoritative-ws`).
- **MVP:** one map, one ability (dash), round timer, scoreboard.

## How it plays

- **Move:** send a `move` action with a direction vector `{x, y}` (normalized
  server-side). Players drift at a constant speed.
- **Dash:** send a `dash` action to surge forward briefly. A dashing player
  eliminates anyone they collide with (+1 score). Dash has a cooldown.
- **Power-ups** spawn around the arena; picking one up resets your dash
  cooldown, rewarding map movement.
- **Win:** last player alive, or highest score when the 2-minute round ends.

## Privacy model

Positions and scores are public. A player's dash state (cooldown/remaining dash)
is private and stripped from the public snapshot — rivals see where you are, not
whether your dash is ready.

## Actions

| Action | Payload | When | Effect |
| --- | --- | --- | --- |
| `join` | — | lobby | take a seat (max 8) |
| `start` | — | lobby, ≥2 players | begin the round |
| `move` | `{x, y}` | running | set movement intent |
| `dash` | — | running, off cooldown | brief speed surge that eliminates on contact |

## Lifecycle

`create` → `join` (lobby) → `start` (starting → running) → `advanceTime` each
tick (`1/20s`) → `finished` (winnerId set). State restores via `restore`;
snapshots via `snapshot`/`snapshotForPlayer`.

## Files

- `client/manifest.json` — plugin manifest (id `org.play.pocket-arena`)
- `src/index.ts` — the server-authoritative `GameRuntime`
- `test/game.test.ts` — contract/gameplay tests
