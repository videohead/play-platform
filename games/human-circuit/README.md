# Human Circuit

Concept 15 from the WebRTC game concepts catalog: each player operates part of
a shared virtual machine, promoted to a native server-authoritative game.

## Design brief

- **Premise:** one machine, divided between its operators, that only runs if
  people read their gauges out loud.
- **Core loop:** a signal packet walks a chain of stages; each stage must be on
  the bus the machine demands before its dwell deadline expires.
- **Players:** 1 to 6. Stages are dealt round-robin, so an operator may hold
  more than one. The host alone powers the machine up.
- **Round lifecycle:** `idle` to `running` to either `tripped` or `complete`,
  through a three-rung level ladder.
- **Shared state:** every station's current bus, the packet's stage and
  remaining dwell, fault count, delivered count, level and the event log.
- **Private state:** the wiring the machine demands. Each operator reads the
  required bus for the stage *downstream* of each stage they own, and never
  their own. Nobody holds the whole diagram.
- **Actions:** `join`, `leave`, `start` (host, round-token guarded) and `set`
  carrying a `stage` the actor owns and a `bus` position.
- **Authority:** the runtime owns the packet, the dwell deadline, every fault,
  the card of required wiring, the level ladder and the verdict. A browser
  moves one selector.
- **Timing:** `advanceTime` runs a 10 Hz machine tick. The dwell deadline is
  server-owned; a browser timer may display it but never resolves it.
- **Media use:** none directly, though the game is built on the assumption that
  the session's voice channel is how relaying happens.
- **Agent use:** a player agent sets selectors through the same `set` action
  and reads only its own gauges.
- **Failure behavior:** setting a stage you do not own is refused; a stale
  `round` token is refused; a duplicated `set` is dropped by action id; leaving
  redeals the stations and emptying the room powers down.
- **Acceptance scenario:** a host and a guest staff the machine, the host
  powers up, and the guest's single selector panel moves only its own stage.
  Covered by `npm run test:gameplay -- human-circuit`.

## Visual language

A populated circuit board. A dark solder-mask field carries copper traces
between square pads, each pad a machine stage with a coloured bus chip at its
centre. The live signal is a bright bead on the copper and the dwell deadline
burns down as a shrinking arc around the destination pad, turning red when it
is nearly out. Labels are set in white silkscreen stencil type, and the stages
you own are ringed with a dashed marker.

## Tests

```sh
docker run --rm -v "$PWD":/app -w /app test-utilities \
  node --test games/human-circuit/dist/test/human-circuit.test.js
docker run --rm --network host -v "$PWD":/app:ro -w /app \
  -e ARTIFACTS=/tmp/native-gameplay test-utilities \
  npm run test:gameplay -- human-circuit
```
