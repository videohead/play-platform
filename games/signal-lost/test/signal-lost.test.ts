import test from 'node:test';
import assert from 'node:assert/strict';
import { type ActionContext, type GameAction, SCOPE_BY_ROLE } from '@play-platform/contracts';
import { AuthoritativeRuntime } from '@play-platform/game-runtime';
import {
  createSignalLostRuntime,
  codeLength,
  SIGNAL_LOST_MODULE_ID,
  signalBudget,
  slotDelivered,
  VOCAB,
  type SignalLostPlayerSnapshot,
  type SignalLostState,
} from '../src/index.js';

const host: ActionContext = {
  sessionId: 'session',
  gameInstanceId: 'channel',
  actorId: 'host',
  actorKind: 'human',
  grantedScopes: SCOPE_BY_ROLE.host,
};
const guest: ActionContext = { ...host, actorId: 'guest', grantedScopes: SCOPE_BY_ROLE.player };
const observer: ActionContext = { ...host, actorId: 'watcher', grantedScopes: SCOPE_BY_ROLE.observer };

function runtimeAt(clock: { now: number }) {
  return createSignalLostRuntime(() => clock.now);
}

let sequence = 0;
function makeSubmit(runtime: AuthoritativeRuntime) {
  return (actor: ActionContext, type: string, payload: unknown = {}) =>
    runtime.submit('channel', actor, { actionId: `action-${sequence++}`, type, payload });
}

async function startedTeam(clock = { now: 0 }) {
  const runtime = new AuthoritativeRuntime(runtimeAt(clock));
  await runtime.createInstance({ sessionId: 'session', gameInstanceId: 'channel', seed: 'seed' });
  const submit = makeSubmit(runtime);
  assert.equal((await submit(host, 'join')).receipt.status, 'accepted');
  assert.equal((await submit(guest, 'join')).receipt.status, 'accepted');
  return { runtime, submit, clock };
}

async function playerView(runtime: AuthoritativeRuntime, actor: ActionContext): Promise<SignalLostPlayerSnapshot> {
  return (await runtime.snapshotFor('channel', actor))!.state as SignalLostPlayerSnapshot;
}

test('module id is stable and matches the published manifest', () => {
  assert.equal(SIGNAL_LOST_MODULE_ID, 'org.play.signal-lost-runtime');
});

test('the lobby gates the match: two players and a host start, observers cannot act', async () => {
  const { runtime, submit } = await startedTeam();
  assert.equal((await submit({ ...guest, actorId: 'host' }, 'join')).receipt.status, 'rejected', 'No duplicate seats');
  assert.equal((await submit({ ...observer, actorId: 'third' }, 'join')).receipt.status, 'rejected', 'Observers cannot join');

  const solo = new AuthoritativeRuntime(runtimeAt({ now: 0 }));
  await solo.createInstance({ sessionId: 'session', gameInstanceId: 'channel', seed: 'seed' });
  const soloSubmit = makeSubmit(solo);
  assert.equal((await soloSubmit(host, 'join')).receipt.status, 'accepted');
  assert.equal((await soloSubmit(host, 'start')).receipt.status, 'rejected', 'One player is not a team');
  assert.equal((await soloSubmit(guest, 'start')).receipt.status, 'rejected', 'Only the host starts');
});

test('roles split knowledge: only the encoder view carries the secret', async () => {
  const { runtime, submit } = await startedTeam();
  assert.equal((await submit(host, 'start')).receipt.status, 'accepted');

  const encoderView = await playerView(runtime, host);
  const decoderView = await playerView(runtime, guest);
  const publicView = (await runtime.snapshotFor('channel'))!.state as Record<string, unknown>;

  assert.equal(encoderView.players[encoderView.me]?.role, 'encoder');
  assert.ok(Array.isArray(encoderView.secret) && encoderView.secret.length === codeLength(0), 'The encoder sees the secret');
  assert.equal(decoderView.secret, null, 'The decoder never sees the secret');
  assert.equal(publicView['secret'], null, 'The public snapshot carries no secret');
  for (const hidden of ['code', 'tape', 'seedHash', 'startedAt', 'encoderIdx', 'decoderIdx']) {
    assert.ok(!(hidden in publicView), `${hidden} must stay off the public wire`);
  }
});

test('the channel is deterministically lossy and the budget caps transmissions', async () => {
  const { runtime, submit, clock } = await startedTeam();
  await submit(host, 'start');
  const state = runtime.getInstance('channel')!.state as SignalLostState;
  const budget = signalBudget(0);

  for (let slot = 0; slot < budget; slot++) {
    assert.equal((await submit(host, 'signal', { round: 0, icon: slot % VOCAB })).receipt.status, 'accepted');
  }
  assert.equal((await submit(host, 'signal', { round: 0, icon: 0 })).receipt.status, 'rejected', 'The budget is spent');

  const after = runtime.getInstance('channel')!.state as SignalLostState;
  assert.equal(after.tape.length, budget);
  for (let slot = 0; slot < budget; slot++) {
    assert.equal(after.tape[slot]!.delivered, slotDelivered(after.seedHash, 0, slot), 'Drop rule is the pure seed function');
  }
  const deliveredCount = after.tape.filter((entry) => entry.delivered).length;
  assert.ok(deliveredCount < budget, 'At least one transmission was lost on a full-budget round');

  const decoderView = await playerView(runtime, guest);
  assert.deepEqual(decoderView.delivered, after.tape.filter((entry) => entry.delivered).map((entry) => entry.icon), 'The receiver shows exactly what survived');
  assert.ok(!('sent' in decoderView), 'The raw sent tape never reaches the decoder');
  const encoderView = await playerView(runtime, host);
  assert.deepEqual(encoderView.sent, after.tape.map((entry) => entry.icon), 'The encoder sees their own transmissions, lost or not');

  clock.now += 1; // keep the clock moving for later rounds
});

test('only the encoder signals and only the decoder guesses; payloads are validated', async () => {
  const { runtime, submit } = await startedTeam();
  await submit(host, 'start');
  assert.equal((await submit(guest, 'signal', { round: 0, icon: 1 })).receipt.status, 'rejected', 'Decoders may not transmit');
  assert.equal((await submit(host, 'guess', { round: 0, code: [0, 0, 0] })).receipt.status, 'rejected', 'Encoders may not guess');

  const bad: Array<Partial<GameAction> & { payload: unknown }> = [
    { type: 'signal', payload: { round: 0, icon: -1 } },
    { type: 'signal', payload: { round: 0, icon: VOCAB } },
    { type: 'signal', payload: { round: 0, icon: 1.5 } },
    { type: 'signal', payload: { round: 7, icon: 1 } },
    { type: 'signal', payload: { round: 0, icon: 1, boost: true } },
    { type: 'signal', payload: null },
    { type: 'guess', payload: { round: 0, code: [0] } },
    { type: 'guess', payload: { round: 0, code: [0, 0, VOCAB] } },
    { type: 'guess', payload: { round: 0, code: '000' } },
  ];
  for (const action of bad) {
    const result = await submit(host, action.type!, action.payload);
    assert.equal(result.receipt.status, 'rejected', `payload ${JSON.stringify(action.payload)} must be refused`);
  }
});

test('a perfect reconstruction scores clean contact and the host advances rounds', async () => {
  const { runtime, submit } = await startedTeam();
  await submit(host, 'start');
  const secret = (await playerView(runtime, host)).secret!;

  assert.equal((await submit(host, 'next')).receipt.status, 'rejected', 'The round is still running');
  assert.equal((await submit(guest, 'guess', { round: 0, code: secret })).receipt.status, 'accepted');

  const scored = (await runtime.snapshotFor('channel'))!.state as Record<string, unknown>;
  assert.equal(scored['phase'], 'scored');
  assert.equal(scored['teamScore'], secret.length);
  assert.equal(scored['perfectRounds'], 1);

  assert.equal((await submit(guest, 'next')).receipt.status, 'rejected', 'Only the host advances');
  assert.equal((await submit(host, 'next')).receipt.status, 'accepted');
  const round2 = await playerView(runtime, host);
  assert.equal(round2.round, 1);
  assert.equal(round2.players[1]?.role, 'encoder', 'Roles rotate: the guest encodes round two');
  assert.equal(round2.secret, null, 'The old encoder is now the decoder: no secret');
  assert.equal(codeLength(1), 4, 'The code grows a glyph');
});

test('three rounds complete the match and the team verdict is computed', async () => {
  const { runtime, submit } = await startedTeam();
  await submit(host, 'start');
  // Round 0: perfect.
  let secret = (await playerView(runtime, host)).secret!;
  await submit(guest, 'guess', { round: 0, code: secret });
  await submit(host, 'next');
  // Round 1: perfect (guest encodes, host decodes).
  secret = (await playerView(runtime, guest)).secret!;
  await submit(host, 'guess', { round: 1, code: secret });
  await submit(host, 'next');
  // Round 2: wrong guess.
  secret = (await playerView(runtime, host)).secret!;
  const wrong = secret.map((glyph) => (glyph + 1) % VOCAB);
  assert.equal((await submit(guest, 'guess', { round: 2, code: wrong })).receipt.status, 'accepted');
  // The last round only closes the match once the host advances past it.
  await submit(host, 'next');

  const finalised = (await runtime.snapshotFor('channel'))!.state as Record<string, unknown>;
  assert.equal(finalised['phase'], 'finished');
  assert.equal((finalised['roundResults'] as unknown[]).length, 3);
  assert.equal(finalised['perfectRounds'], 2);
  assert.equal(finalised['teamWon'], true, 'Two clean rounds meet the team target');
  assert.equal(await runtime.advanceTime('channel'), undefined, 'A finished match stops the clock');
});

test('the carrier tone expires and the round counts as lost', async () => {
  const clock = { now: 0 };
  const { runtime, submit } = await startedTeam(clock);
  await submit(host, 'start');
  clock.now = 44_000;
  assert.notEqual(await runtime.advanceTime('channel'), undefined, 'The clock keeps ticking before the deadline');
  clock.now = 46_000;
  const expired = (await runtime.advanceTime('channel'))!.state as SignalLostState;
  assert.equal(expired.phase, 'scored');
  assert.equal(expired.roundResults[0]!.lost, true);
  assert.equal(expired.roundResults[0]!.decode, 0, 'No guess before the fade scores nothing');
  assert.equal(expired.teamScore, 0);
});

test('checkpoints restore and malformed ones are refused', async () => {
  const { runtime, submit } = await startedTeam();
  await submit(host, 'start');
  await submit(host, 'signal', { round: 0, icon: 2 });
  const state = runtime.getInstance('channel')!.state as SignalLostState;

  const raw = runtimeAt({ now: 0 });
  const restored = await raw.restore(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored.code, state.code, 'A restored match keeps the secret');
  assert.deepEqual(restored.tape, state.tape, 'A restored match keeps the tape');
  await assert.rejects(raw.restore({ seats: [] }), /checkpoint is required/);
  await assert.rejects(raw.restore(null), /checkpoint is required/);
});
