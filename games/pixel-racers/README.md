# Pixel Racers

Concept 3 from the WebRTC game concepts catalog: short miniature races with
obstacles and pickups, promoted to a native server-authoritative game.

## Design brief

- **Premise:** three laps of a seeded circuit against up to five rivals.
- **Core loop:** take a car, wait for lights out, steer and throttle through
  eight ordered checkpoints, grab boost pads, take the flag.
- **Players:** 1 to 6. The host alone starts a race; every other seat is a
  racer. Observers may watch and never hold a car.
- **Round lifecycle:** `staging` to `countdown` to `racing` to `finished`.
- **Shared state:** the circuit polyline, every car's position, heading, speed,
  lap, checkpoint and finishing place, and which boost pads are live.
- **Private state:** your own boost reserve. Rivals can see that you are
  boosting but never how much fuel is left, so the last corner is a bluff.
- **Actions:** `join`, `leave`, `start` (host, round-token guarded), and a
  rate-limited `drive` carrying `steer`, `throttle` and a `boost` flag.
- **Authority:** the runtime owns car physics, barrier collisions, off-track
  grip, pad pickup and respawn, checkpoint order, lap counting and the
  finishing order. A browser sends intent only.
- **Timing:** `advanceTime` runs a fixed 20 Hz tick with three physics
  substeps, catching up to wall time so collisions stay deterministic under
  clock jitter. Lights out is a server-owned deadline.
- **Media use:** none. Session camera and microphone are untouched.
- **Agent use:** a player agent drives through the same `drive` action as a
  human, and reads only its own boost reserve.
- **Failure behavior:** a duplicated `drive` is dropped by action id; a stale
  `round` token is refused; an unseated actor cannot drive; leaving releases
  the car and an empty grid resets to `staging`.
- **Acceptance scenario:** a host and a guest take cars, the host starts, the
  server counts the lights down, and the guest's throttle moves only its own
  car. Covered by `npm run test:gameplay -- pixel-racers`.

## Visual language

Eight-bit arcade. The scene is painted into a 320x240 offscreen buffer with a
tight palette and a 4x4 Bayer dither on the grass, then blitted to the visible
canvas with image smoothing disabled so every edge stays a hard pixel. The
scanline wash is applied after the upscale so each line stays one device pixel
wide. Kerbs alternate red and bone along the outer edge, and the start line is
a hand-laid chequer.

## Tests

```sh
docker run --rm -v "$PWD":/app -w /app test-utilities \
  node --test games/pixel-racers/dist/test/pixel-racers.test.js
docker run --rm --network host -v "$PWD":/app:ro -w /app \
  -e ARTIFACTS=/tmp/native-gameplay test-utilities \
  npm run test:gameplay -- pixel-racers
```
