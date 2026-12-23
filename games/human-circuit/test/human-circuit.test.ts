import test from 'node:test';
import assert from 'node:assert/strict';
import { type ActionContext, type GameAction, SCOPE_BY_ROLE } from '@play-platform/contracts';
import { AuthoritativeRuntime } from '@play-platform/game-runtime';
import {
  BUSES,
  createHumanCircuitRuntime,
  HUMAN_CIRCUIT_MODULE_ID,
  type HumanCircuitPlayerSnapshot,
  type HumanCircuitSnapshot,
  type HumanCircuitState,
} from '../src/index.js';

const host: ActionContext = {
  sessionId: 'session',
  gameInstanceId: 'machine',
  actorId: 'host',
  actorKind: 'human',
  grantedScopes: SCOPE_BY_ROLE.host,
};
const guest: ActionContext = { ...host, actorId: 'guest', grantedScopes: SCOPE_BY_ROLE.player };
const observer: ActionContext = { ...host, actorId: 'watcher', grantedScopes: SCOPE_BY_ROLE.observer };

function runtimeAt(clock: { now: number }) {
  return createHumanCircuitRuntime(() => clock.now);
}

async function staffedMachine(clock: { now: number }) {
  const runtime = new AuthoritativeRuntime(runtimeAt(clock));
  await runtime.createInstance({ sessionId: 'session', gameInstanceId: 'machine', seed: 'seed' });
  let sequence = 0;
  const submit = (actor: ActionContext, type: string, payload: unknown = {}) =>
    runtime.submit('machine', actor, { actionId: `action-${sequence++}`, type, payload });
  await submit(host, 'join');
  await submit(guest, 'join');
  return { runtime, submit };
}

/** Reads the wiring the machine currently demands from the private state. */
function requirementsOf(runtime: AuthoritativeRuntime<HumanCircuitState>): number[] {
  return (runtime.getInstance('machine')!.state as HumanCircuitState).requirements;
}

test('module id is stable and matches the published manifest', () => {
  assert.equal(HUMAN_CIRCUIT_MODULE_ID, 'org.play.human-circuit-runtime');
});

test('two operators staff the machine and the host powers it up', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await staffedMachine(clock);

  assert.equal((await submit(guest, 'join')).receipt.status, 'rejected', 'An operator cannot staff twice');
  assert.equal((await submit(guest, 'start', { round: 0 })).receipt.status, 'rejected', 'Only the host powers up');
  assert.equal((await submit(host, 'start', { round: 4 })).receipt.status, 'rejected', 'Stale round token is refused');
  assert.equal((await submit(host, 'start', { round: 0 })).receipt.status, 'accepted');

  const running = (await runtime.snapshotFor('machine'))!.state as HumanCircuitSnapshot;
  assert.equal(running.phase, 'running');
  assert.equal(running.level, 1);
  assert.equal(running.stations.length, 3, 'Level one is the three-component machine');
  assert.equal(running.faultLimit, 3);
  assert.equal(running.quota, 3);
  assert.ok(running.packet, 'A signal is already on the board');
  assert.equal(running.packet!.stage, 0);
  assert.deepEqual(
    running.stations.map((station) => station.owner),
    ['host', 'guest', 'host'],
    'Stations are dealt round-robin',
  );
});

test('a correctly wired stage routes the signal and a wrong one faults', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await staffedMachine(clock);
  await submit(host, 'start', { round: 0 });

  // Stage 0 belongs to the host. Set it to the bus the machine demands.
  const required = requirementsOf(runtime)[0]!;
  assert.equal((await submit(host, 'set', { round: 1, stage: 0, bus: required })).receipt.status, 'accepted');

  clock.now = 6000;
  const routed = (await runtime.advanceTime('machine'))!.state as HumanCircuitSnapshot;
  assert.equal(routed.faults, 0, 'A correct bus does not fault');
  assert.equal(routed.packet!.stage, 1, 'The signal advances to the next stage');
  assert.equal(routed.lastEvent, 'routed');

  // Stage 1 belongs to the guest; leave it deliberately wrong.
  const wanted = requirementsOf(runtime)[1]!;
  const wrong = (wanted + 1) % BUSES.length;
  assert.equal((await submit(guest, 'set', { round: 1, stage: 1, bus: wrong })).receipt.status, 'accepted');

  clock.now = 12000;
  const faulted = (await runtime.advanceTime('machine'))!.state as HumanCircuitSnapshot;
  assert.equal(faulted.faults, 1, 'A wrong bus costs a fault');
  assert.equal(faulted.lastEvent, 'faulted');
  assert.equal(faulted.packet!.stage, 0, 'The signal restarts from the source');
  assert.ok(faulted.log.length > 0, 'The fault is written to the log');
});

test('three faults trip the breaker', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await staffedMachine(clock);
  await submit(host, 'start', { round: 0 });

  // Nobody touches a selector; every dwell expires on the wrong bus unless
  // bus zero happens to be demanded, so drive each stage deliberately wrong.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const wanted = requirementsOf(runtime)[0]!;
    const wrong = (wanted + 1) % BUSES.length;
    await submit(host, 'set', { round: 1, stage: 0, bus: wrong });
    clock.now += 6000;
    await runtime.advanceTime('machine');
  }

  const tripped = (await runtime.snapshotFor('machine'))!.state as HumanCircuitSnapshot;
  assert.equal(tripped.phase, 'tripped');
  assert.equal(tripped.faults, 3);
  assert.equal(tripped.packet, null, 'No signal survives a trip');
});

test('required wiring is private and only reaches the operator behind it', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await staffedMachine(clock);
  await submit(host, 'start', { round: 0 });

  const published = (await runtime.snapshotFor('machine'))!.state as HumanCircuitSnapshot;
  const serialized = JSON.stringify(published);
  assert.ok(!serialized.includes('required'), 'The public snapshot carries no required wiring');
  assert.ok(!serialized.includes('relays'), 'The public snapshot carries no gauges');
  assert.ok(!('mine' in (published as object)), 'The public snapshot names no operator stations');

  const forHost = (await runtime.snapshotFor('machine', host))!.state as HumanCircuitPlayerSnapshot;
  assert.deepEqual(forHost.mine, [0, 2], 'The host operates the stations dealt to them');
  // Each operator reads the gauge for the stage downstream of their own.
  assert.deepEqual(
    forHost.relays.map((relay) => relay.stage),
    [1, 0],
  );
  const wiring = requirementsOf(runtime);
  assert.equal(forHost.relays[0]!.required, wiring[1], 'The host can read stage 2 for the guest');
  assert.equal(forHost.relays[0]!.requiredLabel, BUSES[wiring[1]!]);

  const forGuest = (await runtime.snapshotFor('machine', guest))!.state as HumanCircuitPlayerSnapshot;
  assert.deepEqual(forGuest.mine, [1]);
  assert.deepEqual(
    forGuest.relays.map((relay) => relay.stage),
    [2],
    'The guest can read only the stage after their own',
  );

  const forObserver = (await runtime.snapshotFor('machine', observer))!.state as HumanCircuitPlayerSnapshot;
  assert.deepEqual(forObserver.mine, [], 'An observer operates nothing');
  assert.deepEqual(forObserver.relays, [], 'An observer reads no gauge');
});

test('selectors are bounded and belong to their own operator', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await staffedMachine(clock);
  await submit(host, 'start', { round: 0 });

  assert.equal((await submit(host, 'set', { round: 1, stage: 1, bus: 0 })).receipt.status, 'rejected', 'Stage 2 is the guest station');
  assert.equal((await submit(host, 'set', { round: 1, stage: 9, bus: 0 })).receipt.status, 'rejected', 'Unknown stage');
  assert.equal((await submit(host, 'set', { round: 1, stage: 0, bus: 9 })).receipt.status, 'rejected', 'Unknown bus');
  assert.equal((await submit(host, 'set', { round: 0, stage: 0, bus: 1 })).receipt.status, 'rejected', 'Stale round');
  assert.equal((await submit(host, 'set', { round: 1, stage: 0, bus: 1, force: true })).receipt.status, 'rejected', 'Extra field');
  assert.equal((await submit(observer, 'join')).receipt.status, 'rejected', 'Observers cannot staff a station');
  void runtime;
});

test('duplicate action ids are idempotent and stale revisions are refused', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await staffedMachine(clock);
  await submit(host, 'start', { round: 0 });

  const set: GameAction = { actionId: 'set-1', type: 'set', payload: { round: 1, stage: 0, bus: 2 } };
  assert.equal((await runtime.submit('machine', host, set)).receipt.status, 'accepted');
  assert.equal((await runtime.submit('machine', host, set)).applied, false, 'Replaying an action id does not reapply it');

  const revision = runtime.getInstance('machine')!.revision;
  const stale = await runtime.submit('machine', host, {
    actionId: 'set-2',
    type: 'set',
    payload: { round: 1, stage: 0, bus: 3 },
    expectedRevision: revision - 1,
  });
  assert.equal(stale.receipt.status, 'rejected', 'A stale expectedRevision is refused');
});

test('leaving redeals the stations and emptying the room powers down', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await staffedMachine(clock);
  assert.equal((await submit(guest, 'leave')).receipt.status, 'accepted');

  const solo = (await runtime.snapshotFor('machine', host))!.state as HumanCircuitPlayerSnapshot;
  assert.deepEqual(solo.mine, [0, 1, 2], 'A lone operator holds every station');

  assert.equal((await submit(host, 'leave')).receipt.status, 'accepted');
  const empty = (await runtime.snapshotFor('machine'))!.state as HumanCircuitSnapshot;
  assert.equal(empty.operators, 0);
  assert.equal(empty.phase, 'idle');
  assert.equal((await submit(host, 'start', { round: 0 })).receipt.status, 'rejected', 'An unstaffed machine cannot start');
});

test('unknown actions are refused and restore requires the private checkpoint', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await staffedMachine(clock);
  assert.equal((await submit(host, 'overclock')).receipt.status, 'rejected');

  const runtimeOnly = runtimeAt(clock);
  await assert.rejects(() => runtimeOnly.restore!({ phase: 'running' } as unknown), /checkpoint/);

  const checkpoint = runtime.getInstance('machine')!.state as HumanCircuitState;
  const restored = await runtimeOnly.restore!(structuredClone(checkpoint));
  assert.equal(restored.members.length, 2);
  assert.deepEqual(restored.requirements, checkpoint.requirements, 'The wiring survives a restore');
});
