# Chaos Controller

Concept 25 from the WebRTC game concepts catalog: one player navigates a game
while another changes its rules, promoted to a native server-authoritative
game.

## Design brief

- **Premise:** one player runs an obstacle course while everyone else rewrites
  the physics underneath them.
- **Core loop:** the runner moves and jumps toward the goal pad; controllers
  spend rule cards that bend gravity, blow a crosswind or strip the grip off
  every platform.
- **Players:** 1 to 8. Exactly one runner per round; everyone else is a
  controller. The baton rotates every round so the seat is never permanent.
- **Round lifecycle:** `lobby` to `running` to either `runner-won` or
  `controllers-won`.
- **Shared state:** the course platforms, the goal, the runner's position,
  velocity, lives and furthest progress, which rules are live and for how long,
  the three derived physics scalars, and how many cards each controller holds.
- **Private state:** a controller's hand. Others see only a hand size, so the
  next distortion stays a surprise.
- **Actions:** `join`, `leave`, `start` (host, round-token guarded), `move`
  from the runner carrying `dir` and a `jump` flag, and `play` from a
  controller carrying a card it actually holds.
- **Authority:** the runtime owns the runner's physics, one-way platform
  landings, checkpoints, falls and lives, which rules are live and until when,
  the card economy and the verdict.
- **Timing:** `advanceTime` runs a 20 Hz tick with two physics substeps. Rule
  expiry, card dealing and the round clock are all server-owned deadlines.
- **Media use:** none. Session camera and microphone are untouched.
- **Agent use:** a controller agent plays cards through the same `play` action
  and sees only its own hand; a runner agent moves through `move`.
- **Failure behavior:** only the runner may `move` and only a controller may
  `play`; playing a card you do not hold is refused; a stale `round` token is
  refused; a run in progress cannot be restarted underneath the runner.
- **Acceptance scenario:** a host and a guest join, the host runs while the
  guest controls, the runner advances, and a card played from the private hand
  becomes a public live rule. Covered by
  `npm run test:gameplay -- chaos-controller`.

## Visual language

Risograph poster. Two spot inks print over a paper ground with a deliberate
misregistration offset, and overlaps multiply into a third colour. A coarse
halftone dot screen and a static paper-grain speckle sit on top. Every shape is
flat and hard-edged with no gradients anywhere; live rules print as a red
banner across the top plate, and the verdict lands as a full-width ink bar.

## Tests

```sh
docker run --rm -v "$PWD":/app -w /app test-utilities \
  node --test games/chaos-controller/dist/test/chaos-controller.test.js
docker run --rm --network host -v "$PWD":/app:ro -w /app \
  -e ARTIFACTS=/tmp/native-gameplay test-utilities \
  npm run test:gameplay -- chaos-controller
```
