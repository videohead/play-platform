import test from 'node:test';
import assert from 'node:assert/strict';
import { AuthoritativeRuntime } from '@play-platform/game-runtime';
import { type ActionContext, RUNTIME_ERROR_CODES as E } from '@play-platform/contracts';
import { graphogramRuntime } from '../src/index.js';

const context: ActionContext = {
  sessionId: 'ses_graph', gameInstanceId: 'gin_graph', actorId: 'alice',
  actorKind: 'human', grantedScopes: new Set(['game.action.submit']),
};

test('trial actions use real authority, dedupe, revision fencing and snapshot restore', async () => {
  const runtime = new AuthoritativeRuntime(graphogramRuntime);
  await runtime.createInstance({ sessionId: context.sessionId, gameInstanceId: context.gameInstanceId, seed: 'trial' });
  const move = { actionId: 'first', type: 'move', payload: { dx: 1, dy: 0, actorId: 'forged' } };
  const first = await runtime.submit(context.gameInstanceId, context, move);
  assert.equal(first.receipt.revision, 1);
  assert.equal((await runtime.submit(context.gameInstanceId, context, move)).applied, false);
  const stale = await runtime.submit(context.gameInstanceId, context, { ...move, actionId: 'stale', expectedRevision: 0 });
  assert.equal(stale.receipt.error?.code, E.staleRevision);
  const cross = await runtime.submit(context.gameInstanceId, { ...context, sessionId: 'other' }, { ...move, actionId: 'cross' });
  assert.equal(cross.receipt.error?.code, E.crossSession);
  const observer = await runtime.submit(context.gameInstanceId, { ...context, grantedScopes: new Set() }, { ...move, actionId: 'observer' });
  assert.equal(observer.receipt.error?.code, E.missingScope);
  await runtime.submit(context.gameInstanceId, { ...context, actorId: 'bob', actorKind: 'agent' }, move);
  const link = { actionId: 'link', type: 'link-voices', payload: { fromId: 'alice', toId: 'bob' } };
  assert.equal((await runtime.submit(context.gameInstanceId, context, link)).receipt.status, 'accepted');
  await runtime.submit(context.gameInstanceId, { ...context, actorId: 'bob' }, { ...link, payload: { fromId: 'bob', toId: 'alice' } });
  const forged = await runtime.submit(context.gameInstanceId, context, { ...link, actionId: 'forged', payload: { fromId: 'bob', toId: 'alice' } });
  assert.equal(forged.receipt.status, 'rejected');
  const snapshot = await runtime.snapshotFor(context.gameInstanceId);
  assert.equal(snapshot?.revision, 4);
  const restored = await graphogramRuntime.restore(snapshot?.state);
  assert.deepEqual(restored.players, { alice: { dx: 1, dy: 0 }, bob: { dx: 1, dy: 0 } });
  assert.deepEqual(restored.links, [{ from: 'alice', to: 'bob' }]);
  assert.deepEqual(restored.voiceRoutes, { alice: ['bob'], bob: ['alice'] });
  assert.deepEqual(await graphogramRuntime.snapshot(restored), snapshot?.state);
});

test('voice routes are owned by the publisher and can be revoked independently', async () => {
  let state = await graphogramRuntime.create({ sessionId: context.sessionId, gameInstanceId: context.gameInstanceId, seed: 'privacy' });
  for (const actorId of ['alice', 'bob', 'eve']) state = await graphogramRuntime.applyAction({ actionId: actorId, type: 'move', payload: { dx: 0, dy: 0 } }, { ...context, actorId }, state);
  const route = { actionId: 'route', type: 'set-voice-targets', payload: { targets: ['bob'], fromId: 'eve' } };
  await graphogramRuntime.validateAction(route, context, state);
  state = await graphogramRuntime.applyAction(route, context, state);
  assert.deepEqual(state.voiceRoutes, { alice: ['bob'] });
  const spy = { ...route, payload: { targets: ['alice'], fromId: 'alice' } };
  state = await graphogramRuntime.applyAction(spy, { ...context, actorId: 'eve' }, state);
  assert.deepEqual(state.voiceRoutes?.alice, ['bob']);
  assert.deepEqual(state.voiceRoutes?.eve, ['alice']);
  state = await graphogramRuntime.applyAction({ ...route, payload: { targets: [] } }, context, state);
  assert.deepEqual(state.voiceRoutes?.alice, []);
  for (const targets of [['missing'], ['alice'], ['bob', 'bob']]) await assert.rejects(graphogramRuntime.validateAction({ ...route, payload: { targets } }, context, state));
  await assert.rejects(graphogramRuntime.restore({ ...state, voiceRoutes: { alice: ['missing'] } }));
});

test('invalid payloads and snapshots fail cleanly; applying actions is pure', async () => {
  const state = await graphogramRuntime.create({ sessionId: context.sessionId, gameInstanceId: context.gameInstanceId, seed: 'trial' });
  for (const payload of [null, [], { dx: NaN, dy: 0 }, { dx: 5, dy: 0 }, { dx: 0.5, dy: 0 }]) {
    await assert.rejects(graphogramRuntime.validateAction({ actionId: 'bad', type: 'move', payload }, context, state));
  }
  await graphogramRuntime.applyAction({ actionId: 'move', type: 'move', payload: { dx: 1, dy: 0 } }, context, state);
  assert.deepEqual(state.players, {});
  await assert.rejects(graphogramRuntime.restore({ seed: 'bad', players: {}, links: [{ from: 'missing', to: 'other' }] }));
});