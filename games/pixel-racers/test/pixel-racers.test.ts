import test from 'node:test';
import assert from 'node:assert/strict';
import { type ActionContext, type GameAction, SCOPE_BY_ROLE } from '@play-platform/contracts';
import { AuthoritativeRuntime } from '@play-platform/game-runtime';
import {
  createPixelRacersRuntime,
  PIXEL_RACERS_MODULE_ID,
  type PixelRacersPlayerSnapshot,
  type PixelRacersSnapshot,
  type PixelRacersState,
  WORLD,
} from '../src/index.js';

const host: ActionContext = {
  sessionId: 'session',
  gameInstanceId: 'circuit',
  actorId: 'host',
  actorKind: 'human',
  grantedScopes: SCOPE_BY_ROLE.host,
};
const guest: ActionContext = { ...host, actorId: 'guest', grantedScopes: SCOPE_BY_ROLE.player };
const observer: ActionContext = { ...host, actorId: 'watcher', grantedScopes: SCOPE_BY_ROLE.observer };

function runtimeAt(clock: { now: number }) {
  return createPixelRacersRuntime(() => clock.now);
}

async function gridOfTwo(clock: { now: number }) {
  const runtime = new AuthoritativeRuntime(runtimeAt(clock));
  await runtime.createInstance({ sessionId: 'session', gameInstanceId: 'circuit', seed: 'seed' });
  let sequence = 0;
  const submit = (actor: ActionContext, type: string, payload: unknown = {}) =>
    runtime.submit('circuit', actor, { actionId: `action-${sequence++}`, type, payload });
  await submit(host, 'join');
  await submit(guest, 'join');
  return { runtime, submit };
}

test('module id is stable and matches the published manifest', () => {
  assert.equal(PIXEL_RACERS_MODULE_ID, 'org.play.pixel-racers-runtime');
});

test('two racers take the grid, the host starts and the server drives the cars', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await gridOfTwo(clock);

  assert.equal((await submit(guest, 'join')).receipt.status, 'rejected', 'A player cannot hold two cars');
  assert.equal((await submit(guest, 'start', { round: 0 })).receipt.status, 'rejected', 'Only the host starts');
  assert.equal((await submit(host, 'start', { round: 7 })).receipt.status, 'rejected', 'Stale round token is refused');
  assert.equal((await submit(host, 'start', { round: 0 })).receipt.status, 'accepted');

  const staged = (await runtime.snapshotFor('circuit'))!.state as PixelRacersSnapshot;
  assert.equal(staged.phase, 'countdown');
  assert.equal(staged.racers.length, 2);
  assert.equal(staged.laps, 3);
  assert.equal(staged.checkpoints, 8);
  assert.equal(staged.pads.length, 5);
  assert.equal(staged.track.samples.length, 120, 'The circuit is published as a closed polyline');
  assert.equal(staged.world.width, WORLD.width);
  assert.ok(staged.racers.every((racer) => racer.speed === 0), 'Nobody moves before lights out');

  // Lights out, then hold the throttle for a second of wall time.
  clock.now = 3000;
  const lights = await runtime.advanceTime('circuit');
  assert.equal((lights!.state as PixelRacersSnapshot).phase, 'racing');

  assert.equal((await submit(host, 'drive', { round: 1, steer: 0, throttle: 1 })).receipt.status, 'accepted');
  clock.now = 4000;
  const rolling = (await runtime.advanceTime('circuit'))!.state as PixelRacersSnapshot;
  assert.equal(rolling.tick, 20, 'One second of wall time is twenty simulation ticks');
  assert.ok(rolling.racers[0]!.speed > 0, 'The throttled car accelerates');
  assert.equal(rolling.racers[1]!.speed, 0, 'A car with no throttle stays put');
});

test('drive payloads are bounded and only seated racers may drive', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await gridOfTwo(clock);
  await submit(host, 'start', { round: 0 });

  assert.equal((await submit(host, 'drive', { round: 1, steer: 4, throttle: 1 })).receipt.status, 'rejected');
  assert.equal((await submit(host, 'drive', { round: 1, steer: 0, throttle: 3 })).receipt.status, 'rejected');
  assert.equal((await submit(host, 'drive', { round: 1, steer: 0, throttle: 1, nitro: true })).receipt.status, 'rejected');
  assert.equal((await submit(host, 'drive', { round: 0, steer: 0, throttle: 1 })).receipt.status, 'rejected');
  assert.equal((await submit(host, 'drive', { round: 1, steer: 0, throttle: 1, boost: true })).receipt.status, 'accepted');

  const stranger: ActionContext = { ...guest, actorId: 'stranger' };
  assert.equal(
    (await submit(stranger, 'drive', { round: 1, steer: 0, throttle: 1 })).receipt.status,
    'rejected',
    'An unseated actor cannot drive',
  );
  assert.equal((await submit(observer, 'join')).receipt.status, 'rejected', 'Observers cannot take a car');
  void runtime;
});

test('boost reserve is private to its own racer', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await gridOfTwo(clock);
  await submit(host, 'start', { round: 0 });

  const published = (await runtime.snapshotFor('circuit'))!.state as PixelRacersSnapshot;
  const serialized = JSON.stringify(published);
  assert.ok(!serialized.includes('myBoost'), 'The public snapshot carries no boost reserve');
  assert.ok(
    published.racers.every((racer) => !Object.prototype.hasOwnProperty.call(racer, 'boost')),
    'A published racer never exposes a boost reserve',
  );

  const forHost = (await runtime.snapshotFor('circuit', host))!.state as PixelRacersPlayerSnapshot;
  assert.equal(forHost.me, 0);
  assert.equal(forHost.boostMax, 100);
  assert.equal(typeof forHost.myBoost, 'number');

  const forGuest = (await runtime.snapshotFor('circuit', guest))!.state as PixelRacersPlayerSnapshot;
  assert.equal(forGuest.me, 1);

  const forObserver = (await runtime.snapshotFor('circuit', observer))!.state as PixelRacersPlayerSnapshot;
  assert.equal(forObserver.me, -1, 'An observer holds no seat');
  assert.equal(forObserver.myBoost, 0, 'An observer reads no reserve');
});

test('duplicate action ids are idempotent and stale revisions are refused', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await gridOfTwo(clock);
  await submit(host, 'start', { round: 0 });

  const drive: GameAction = { actionId: 'drive-1', type: 'drive', payload: { round: 1, steer: 0.5, throttle: 1 } };
  assert.equal((await runtime.submit('circuit', host, drive)).receipt.status, 'accepted');
  assert.equal((await runtime.submit('circuit', host, drive)).applied, false, 'Replaying an action id does not reapply it');

  const revision = runtime.getInstance('circuit')!.revision;
  const stale = await runtime.submit('circuit', host, {
    actionId: 'drive-2',
    type: 'drive',
    payload: { round: 1, steer: -0.5, throttle: 1 },
    expectedRevision: revision - 1,
  });
  assert.equal(stale.receipt.status, 'rejected', 'A stale expectedRevision is refused');
});

test('leaving the grid releases the car and resets an empty race', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await gridOfTwo(clock);
  assert.equal((await submit(guest, 'leave')).receipt.status, 'accepted');
  assert.equal((await submit(guest, 'leave')).receipt.status, 'rejected', 'Leaving twice is refused');

  assert.equal((await submit(host, 'leave')).receipt.status, 'accepted');
  const empty = (await runtime.snapshotFor('circuit'))!.state as PixelRacersSnapshot;
  assert.equal(empty.racers.length, 0);
  assert.equal(empty.phase, 'staging');
  assert.equal((await submit(host, 'start', { round: 0 })).receipt.status, 'rejected', 'An empty grid cannot start');
});

test('unknown actions are refused and restore requires the private checkpoint', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await gridOfTwo(clock);
  assert.equal((await submit(host, 'handbrake')).receipt.status, 'rejected');

  const runtimeOnly = runtimeAt(clock);
  await assert.rejects(() => runtimeOnly.restore!({ phase: 'racing' } as unknown), /checkpoint/);

  const checkpoint = runtime.getInstance('circuit')!.state as PixelRacersState;
  const restored = await runtimeOnly.restore!(structuredClone(checkpoint));
  assert.equal(restored.seats.length, 2);
  assert.equal(restored.track.r0, checkpoint.track.r0, 'The circuit survives a restore');
});
