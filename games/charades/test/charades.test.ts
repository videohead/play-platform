import test from 'node:test';
import assert from 'node:assert/strict';
import { type ActionContext, SCOPE_BY_ROLE } from '@play-platform/contracts';
import { AuthoritativeRuntime } from '@play-platform/game-runtime';
import { createCharadesRuntime, type CharadesView } from '../src/index.js';
const host: ActionContext = { sessionId: 'session', gameInstanceId: 'game', actorId: 'host', actorKind: 'human', grantedScopes: SCOPE_BY_ROLE.host };
const guest: ActionContext = { ...host, actorId: 'guest', grantedScopes: SCOPE_BY_ROLE.player };
test('actor-only prompt, guesses, awards, rotation, dedupe and observer isolation', async () => {
  const runtime = new AuthoritativeRuntime(createCharadesRuntime(() => 0, () => 0));
  await runtime.createInstance({ sessionId: 'session', gameInstanceId: 'game', seed: 'seed' });
  let sequence = 0;
  const submit = (actor: ActionContext, type: string, payload: unknown = {}) => runtime.submit('game', actor, { actionId: String(sequence++), type, payload });
  await submit(host, 'ready'); await submit(guest, 'ready');
  assert.equal((await submit(guest, 'next', { turn: 0 })).receipt.status, 'rejected');
  await submit(host, 'deck', { turn: 0, prompts: ['Fold a fitted sheet'] });
  await submit(host, 'next', { turn: 0 });
  const actorView = (await runtime.snapshotFor('game', host))!.state as CharadesView;
  assert.equal(actorView.prompt, 'Fold a fitted sheet');
  for (const actor of [undefined, guest, { ...host, grantedScopes: SCOPE_BY_ROLE.observer }]) {
    const state = (await runtime.snapshotFor('game', actor))!.state as CharadesView;
    assert.equal('prompt' in state, false);
    assert.equal('deck' in state, false);
  }
  await assert.rejects(runtime.snapshotFor('game', { ...host, sessionId: 'other' }));
  assert.equal((await submit(host, 'guess', { turn: 1, text: actorView.prompt })).receipt.status, 'rejected');
  const answer = { actionId: 'correct', type: 'guess', payload: { turn: 1, text: actorView.prompt } };
  assert.equal((await runtime.submit('game', guest, answer)).receipt.status, 'accepted');
  assert.equal((await runtime.submit('game', guest, answer)).applied, false);
  const revealed = (await runtime.snapshotFor('game'))!.state as CharadesView;
  assert.equal(revealed.phase, 'reveal');
  assert.deepEqual(revealed.players.map(player => player.points), [1, 1]);
  await submit(host, 'next', { turn: 1 });
  assert.equal(((await runtime.snapshotFor('game', host))!.state as CharadesView).prompt, undefined);
  assert.equal(((await runtime.snapshotFor('game', guest))!.state as CharadesView).prompt, 'Fold a fitted sheet');
  await submit(guest, 'award', { turn: 2, playerId: 'host' });
  assert.deepEqual(((await runtime.snapshotFor('game'))!.state as CharadesView).players.map(player => player.points), [2, 2]);
});
test('timer and actor departure finish rounds without scoring; malformed decks fail', async () => {
  let clock = 0;
  const runtime = createCharadesRuntime(() => clock, () => 0);
  let state = await runtime.create({ sessionId: 'session', gameInstanceId: 'game', seed: 'seed' });
  state = await runtime.applyAction({ actionId: 'ready', type: 'ready', payload: {} }, host, state);
  state = await runtime.applyAction({ actionId: 'next', type: 'next', payload: {} }, host, state);
  clock = 60_000;
  const ended = (await runtime.advanceTime!(state))!;
  assert.equal(ended.phase, 'reveal');
  assert.equal(ended.players[0]!.points, 0);
  assert.equal(await runtime.advanceTime!(ended), undefined);
  assert.equal((await runtime.applyAction({ actionId: 'leave', type: 'leave', payload: {} }, host, state)).reason, 'Actor left');
  await assert.rejects(runtime.validateAction({ actionId: 'deck', type: 'deck', payload: { turn: 1, prompts: [] } }, host, ended));
});
test('directives add, prune and retune the live game; the deck never empties', async () => {
  const runtime = new AuthoritativeRuntime(createCharadesRuntime(() => 0, () => 0));
  await runtime.createInstance({ sessionId: 'session', gameInstanceId: 'game', seed: 'seed' });
  const issuedBy = 'host';

  const specs = await runtime.describeDirectives('game');
  assert.deepEqual(
    specs.map(spec => `${spec.kind}:${spec.target}`).sort(),
    ['content.add:prompts', 'content.remove:prompts', 'control:endRound', 'parameter.set:roundSeconds'],
  );
  // Every spec must carry enough for a model to act without guessing.
  for (const spec of specs) assert.ok(spec.description.length > 0, `${spec.target} needs a description`);

  const added = await runtime.applyDirective('game', { kind: 'content.add', target: 'prompts', value: ['Juggle flaming torches'], issuedBy });
  assert.equal(added.applied, true);
  assert.equal(added.revision, 1);
  assert.match(added.summary!, /Added 1 charade prompt/);

  // Duplicates are dropped rather than refused.
  const again = await runtime.applyDirective('game', { kind: 'content.add', target: 'prompts', value: ['Juggle flaming torches'], issuedBy });
  assert.match(again.summary!, /Added 0 charade prompt/);

  const seconds = await runtime.applyDirective('game', { kind: 'parameter.set', target: 'roundSeconds', value: 90, issuedBy });
  assert.equal(seconds.applied, true);
  const tooLong = await runtime.applyDirective('game', { kind: 'parameter.set', target: 'roundSeconds', value: 9000, issuedBy });
  assert.equal(tooLong.applied, false);

  const unknown = await runtime.applyDirective('game', { kind: 'control', target: 'selfDestruct', issuedBy });
  assert.equal(unknown.applied, false);
  assert.equal(unknown.error?.code, 'unknown_directive_target');
});

test('a retuned round length governs the next round', async () => {
  const runtime = createCharadesRuntime(() => 0, () => 0);
  let state = await runtime.create({ sessionId: 'session', gameInstanceId: 'game', seed: 'seed' });
  state = (await runtime.applyDirective!({ kind: 'parameter.set', target: 'roundSeconds', value: 25, issuedBy: 'host' }, state)).state;
  state = await runtime.applyAction({ actionId: 'ready', type: 'ready', payload: {} }, host, state);
  state = await runtime.applyAction({ actionId: 'next', type: 'next', payload: {} }, host, state);
  assert.equal(state.deadline, 25_000);
});

test('removing every prompt is refused so a round can always start', async () => {
  const runtime = createCharadesRuntime(() => 0, () => 0);
  const state = await runtime.create({ sessionId: 'session', gameInstanceId: 'game', seed: 'seed' });
  await assert.rejects(
    runtime.applyDirective!({ kind: 'content.remove', target: 'prompts', value: [...state.deck], issuedBy: 'host' }, state),
    /empty the deck/,
  );
});

test('the description tree documents every action the runtime accepts', async () => {
  const runtime = createCharadesRuntime(() => 0, () => 0);
  const state = await runtime.create({ sessionId: 'session', gameInstanceId: 'game', seed: 'seed' });
  const described = await runtime.describe!(state);

  // The tree is the contract a model reads, so it must not drift from the
  // action types validateAction actually admits.
  assert.deepEqual(
    described.actions.map(a => a.type).sort(),
    ['award', 'deck', 'guess', 'leave', 'next', 'pass', 'ready'],
  );
  assert.ok(described.rules.length > 0);
  assert.ok(described.termination.length > 0);
  // Phases may only name actions that exist in the vocabulary.
  const known = new Set(described.actions.map(a => a.type));
  for (const phase of described.phases) {
    for (const type of phase.actions ?? []) assert.ok(known.has(type), `phase ${phase.name} names unknown action ${type}`);
  }
});

test('legal actions follow the seat and the phase', async () => {
  let clock = 0;
  const runtime = createCharadesRuntime(() => clock, () => 0);
  let state = await runtime.create({ sessionId: 'session', gameInstanceId: 'game', seed: 'seed' });

  // Unseated player between rounds: may only take a seat.
  assert.deepEqual(await runtime.legalActions!(state, guest), ['ready']);

  state = await runtime.applyAction({ actionId: 'r1', type: 'ready', payload: {} }, host, state);
  state = await runtime.applyAction({ actionId: 'r2', type: 'ready', payload: {} }, guest, state);
  assert.deepEqual((await runtime.legalActions!(state, host)).sort(), ['deck', 'leave', 'next']);

  state = await runtime.applyAction({ actionId: 'n1', type: 'next', payload: {} }, host, state);
  // Mid-round the actor and the guesser get different vocabularies.
  assert.deepEqual((await runtime.legalActions!(state, host)).sort(), ['award', 'leave', 'pass']);
  assert.deepEqual((await runtime.legalActions!(state, guest)).sort(), ['guess', 'leave']);

  // Observers never get an action vocabulary.
  assert.deepEqual(await runtime.legalActions!(state, { ...guest, grantedScopes: SCOPE_BY_ROLE.observer }), []);

  // Once the clock expires nothing is legal until the round is settled.
  clock = 999_999;
  assert.deepEqual(await runtime.legalActions!(state, guest), []);
});
