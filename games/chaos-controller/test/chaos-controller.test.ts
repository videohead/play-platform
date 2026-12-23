import test from 'node:test';
import assert from 'node:assert/strict';
import { type ActionContext, type GameAction, SCOPE_BY_ROLE } from '@play-platform/contracts';
import { AuthoritativeRuntime } from '@play-platform/game-runtime';
import {
  CARDS,
  CHAOS_CONTROLLER_MODULE_ID,
  COURSE,
  createChaosControllerRuntime,
  type ChaosControllerPlayerSnapshot,
  type ChaosControllerSnapshot,
  type ChaosControllerState,
} from '../src/index.js';

const host: ActionContext = {
  sessionId: 'session',
  gameInstanceId: 'course',
  actorId: 'host',
  actorKind: 'human',
  grantedScopes: SCOPE_BY_ROLE.host,
};
const guest: ActionContext = { ...host, actorId: 'guest', grantedScopes: SCOPE_BY_ROLE.player };
const observer: ActionContext = { ...host, actorId: 'watcher', grantedScopes: SCOPE_BY_ROLE.observer };

function runtimeAt(clock: { now: number }) {
  return createChaosControllerRuntime(() => clock.now);
}

async function startedRun(clock: { now: number }) {
  const runtime = new AuthoritativeRuntime(runtimeAt(clock));
  await runtime.createInstance({ sessionId: 'session', gameInstanceId: 'course', seed: 'seed' });
  let sequence = 0;
  const submit = (actor: ActionContext, type: string, payload: unknown = {}) =>
    runtime.submit('course', actor, { actionId: `action-${sequence++}`, type, payload });
  await submit(host, 'join');
  await submit(guest, 'join');
  return { runtime, submit };
}

function handOf(runtime: AuthoritativeRuntime<ChaosControllerState>, actorId: string) {
  const state = runtime.getInstance('course')!.state as ChaosControllerState;
  return state.controllers.find((entry) => entry.id === actorId)!.hand;
}

test('module id is stable and matches the published manifest', () => {
  assert.equal(CHAOS_CONTROLLER_MODULE_ID, 'org.play.chaos-controller-runtime');
});

test('the host starts a run, the baton is dealt and controllers get hands', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedRun(clock);

  assert.equal((await submit(guest, 'join')).receipt.status, 'rejected', 'A player cannot join twice');
  assert.equal((await submit(guest, 'start', { round: 0 })).receipt.status, 'rejected', 'Only the host starts');
  assert.equal((await submit(host, 'start', { round: 3 })).receipt.status, 'rejected', 'Stale round token is refused');
  assert.equal((await submit(host, 'start', { round: 0 })).receipt.status, 'accepted');

  const running = (await runtime.snapshotFor('course'))!.state as ChaosControllerSnapshot;
  assert.equal(running.phase, 'running');
  assert.equal(running.runner!.id, 'host', 'Round one gives the baton to the first member');
  assert.equal(running.controllers.length, 1);
  assert.equal(running.controllers[0]!.id, 'guest');
  assert.equal(running.controllers[0]!.handSize, 3, 'A controller is dealt a full hand');
  assert.ok(running.platforms.length > 4, 'The course is a run of platforms');
  assert.equal(running.course.width, COURSE.width);
  assert.ok(running.goalX > 0);
  assert.equal(running.gravityScale, 1, 'No rule is live at the start');
});

test('the runner moves and the server integrates the physics', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedRun(clock);
  await submit(host, 'start', { round: 0 });

  assert.equal((await submit(guest, 'move', { round: 1, dir: 1 })).receipt.status, 'rejected', 'Only the runner moves');
  assert.equal((await submit(host, 'move', { round: 1, dir: 1 })).receipt.status, 'accepted');

  clock.now = 1000;
  const moved = (await runtime.advanceTime('course'))!.state as ChaosControllerSnapshot;
  assert.equal(moved.tick, 20, 'One second of wall time is twenty simulation ticks');
  assert.ok(moved.runner!.x > 0, 'The runner advances along the course');
  assert.ok(moved.runner!.furthest > 0, 'Progress is banked');
});

test('a played card becomes a live rule that changes the physics scalars', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedRun(clock);
  await submit(host, 'start', { round: 0 });

  // The guest is the controller; play whichever gravity card they were dealt.
  const hand = handOf(runtime, 'guest');
  const gravityCard = hand.find((card) => card === 'HEAVY' || card === 'FLOAT');
  const card = gravityCard ?? hand[0]!;
  assert.equal((await submit(guest, 'play', { round: 1, card })).receipt.status, 'accepted');

  const live = (await runtime.snapshotFor('course'))!.state as ChaosControllerSnapshot;
  assert.equal(live.rules.length, 1, 'The card is now a live rule');
  assert.equal(live.rules[0]!.card, card);
  assert.equal(live.rules[0]!.by, 'guest');
  assert.ok(live.rules[0]!.remaining > 0, 'The rule carries a server-owned deadline');
  assert.equal(live.controllers[0]!.handSize, 2, 'The card left the hand');
  assert.equal(live.controllers[0]!.played, 1);
  if (card === 'HEAVY') assert.ok(live.gravityScale > 1, 'HEAVY raises gravity');
  if (card === 'FLOAT') assert.ok(live.gravityScale < 1, 'FLOAT lowers gravity');
  if (card === 'SLICK') assert.ok(live.friction < 1, 'SLICK strips grip');
  if (card === 'GUST') assert.notEqual(live.wind, 0, 'GUST pushes the runner');

  // A dealt hand may hold two copies of a card, so decide what the replay
  // should do from the hand as it stands *before* submitting again.
  const stillHeld = handOf(runtime, 'guest').includes(card);
  const replay = await submit(guest, 'play', { round: 1, card });
  assert.equal(
    replay.receipt.status,
    stillHeld ? 'accepted' : 'rejected',
    'A card can only be played while it is still held',
  );
});

test('a controller hand is private to its own controller', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedRun(clock);
  await submit(host, 'start', { round: 0 });

  const published = (await runtime.snapshotFor('course'))!.state as ChaosControllerSnapshot;
  const serialized = JSON.stringify(published);
  assert.ok(!serialized.includes('"hand"'), 'The public snapshot carries no hand');
  assert.ok(
    published.controllers.every((entry) => !Object.prototype.hasOwnProperty.call(entry, 'hand')),
    'A published controller exposes only a hand size',
  );
  assert.equal(published.controllers[0]!.handSize, 3);

  const forGuest = (await runtime.snapshotFor('course', guest))!.state as ChaosControllerPlayerSnapshot;
  assert.equal(forGuest.seat, 'controller');
  assert.equal(forGuest.hand.length, 3, 'A controller reads its own hand');
  assert.ok(forGuest.hand.every((card) => (CARDS as readonly string[]).includes(card)));
  assert.equal(forGuest.handLimit, 3);

  const forHost = (await runtime.snapshotFor('course', host))!.state as ChaosControllerPlayerSnapshot;
  assert.equal(forHost.seat, 'runner');
  assert.deepEqual(forHost.hand, [], 'The runner never sees a controller hand');

  const forObserver = (await runtime.snapshotFor('course', observer))!.state as ChaosControllerPlayerSnapshot;
  assert.equal(forObserver.seat, 'observer');
  assert.deepEqual(forObserver.hand, [], 'An observer never sees a hand');
});

test('card and move payloads are bounded', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedRun(clock);
  await submit(host, 'start', { round: 0 });

  assert.equal((await submit(host, 'move', { round: 1, dir: 5 })).receipt.status, 'rejected', 'Direction is clamped');
  assert.equal((await submit(host, 'move', { round: 0, dir: 1 })).receipt.status, 'rejected', 'Stale round');
  assert.equal((await submit(host, 'move', { round: 1, dir: 1, fly: true })).receipt.status, 'rejected', 'Extra field');
  assert.equal((await submit(guest, 'play', { round: 1, card: 'METEOR' })).receipt.status, 'rejected', 'Unknown card');
  assert.equal((await submit(host, 'play', { round: 1, card: 'HEAVY' })).receipt.status, 'rejected', 'The runner holds no cards');
  assert.equal((await submit(observer, 'join')).receipt.status, 'rejected', 'Observers cannot join a run');
  void runtime;
});

test('duplicate action ids are idempotent and stale revisions are refused', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedRun(clock);
  await submit(host, 'start', { round: 0 });

  const move: GameAction = { actionId: 'move-1', type: 'move', payload: { round: 1, dir: 1 } };
  assert.equal((await runtime.submit('course', host, move)).receipt.status, 'accepted');
  assert.equal((await runtime.submit('course', host, move)).applied, false, 'Replaying an action id does not reapply it');

  const revision = runtime.getInstance('course')!.revision;
  const stale = await runtime.submit('course', host, {
    actionId: 'move-2',
    type: 'move',
    payload: { round: 1, dir: -1 },
    expectedRevision: revision - 1,
  });
  assert.equal(stale.receipt.status, 'rejected', 'A stale expectedRevision is refused');
});

test('the baton rotates between rounds', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedRun(clock);
  await submit(host, 'start', { round: 0 });
  const first = (await runtime.snapshotFor('course'))!.state as ChaosControllerSnapshot;
  assert.equal(first.runner!.id, 'host');
  assert.equal(
    (await submit(host, 'start', { round: 1 })).receipt.status,
    'rejected',
    'A run in progress cannot be restarted underneath the runner',
  );

  // Let the clock run past the limit so the controllers take the round.
  clock.now = 160_000;
  const expired = (await runtime.advanceTime('course'))!.state as ChaosControllerSnapshot;
  assert.equal(expired.phase, 'controllers-won', 'Time expiring hands the round to the controllers');

  assert.equal((await submit(host, 'start', { round: 1 })).receipt.status, 'accepted');
  const second = (await runtime.snapshotFor('course'))!.state as ChaosControllerSnapshot;
  assert.equal(second.runner!.id, 'guest', 'Round two hands the baton on');
  assert.equal(second.controllers[0]!.id, 'host');
});

test('unknown actions are refused and restore requires the private checkpoint', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedRun(clock);
  assert.equal((await submit(host, 'teleport')).receipt.status, 'rejected');

  const runtimeOnly = runtimeAt(clock);
  await assert.rejects(() => runtimeOnly.restore!({ phase: 'running' } as unknown), /checkpoint/);

  const checkpoint = runtime.getInstance('course')!.state as ChaosControllerState;
  const restored = await runtimeOnly.restore!(structuredClone(checkpoint));
  assert.equal(restored.members.length, 2);
  assert.equal(restored.platforms.length, checkpoint.platforms.length, 'The course survives a restore');
});
