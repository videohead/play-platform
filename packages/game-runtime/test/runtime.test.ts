import test from 'node:test';
import assert from 'node:assert/strict';
import {
  type ActionContext,
  type GameAction,
  RuntimeActionError,
  RUNTIME_ERROR_CODES as E,
} from '@play-platform/contracts';
import { AuthoritativeRuntime, type SubmitResult } from '../src/index.js';
import { movementRuntime } from '@play-platform/games-movement';

const SESSION = 'ses_test';
const INSTANCE = 'gin_test';

function ctx(overrides: Partial<ActionContext> = {}): ActionContext {
  return {
    sessionId: SESSION,
    gameInstanceId: INSTANCE,
    actorId: 'par_1',
    actorKind: 'human',
    grantedScopes: new Set(['game.action.submit']),
    ...overrides,
  };
}

function move(actionId: string, dx = 1, dy = 0, expectedRevision?: number): GameAction {
  return { actionId, type: 'move', payload: { dx, dy }, ...(expectedRevision !== undefined ? { expectedRevision } : {}) };
}

async function makeRuntime(): Promise<AuthoritativeRuntime<unknown>> {
  const rt = new AuthoritativeRuntime<unknown>(movementRuntime);
  await rt.createInstance({ sessionId: SESSION, gameInstanceId: INSTANCE, seed: 'seed-1' });
  return rt;
}

test('accepted action increments revision and mutates state', async () => {
  const rt = await makeRuntime();
  const res: SubmitResult = await rt.submit(INSTANCE, ctx(), move('act_1'));
  assert.equal(res.receipt.status, 'accepted');
  assert.equal(res.receipt.revision, 1);
  const snap = await rt.snapshotFor(INSTANCE);
  assert.deepEqual((snap?.state as { players: Record<string, { x: number; y: number }> }).players['par_1'], { x: 1, y: 0 });
});

test('duplicate actionId applied exactly once (replayed receipt, no state change)', async () => {
  const rt = await makeRuntime();
  const first = await rt.submit(INSTANCE, ctx(), move('act_dup'));
  assert.equal(first.receipt.status, 'accepted');
  const second = await rt.submit(INSTANCE, ctx(), move('act_dup', 5, 5));
  assert.equal(second.applied, false);
  assert.deepEqual(second.receipt, first.receipt);
  const snap = await rt.snapshotFor(INSTANCE);
  assert.deepEqual((snap?.state as { players: Record<string, { x: number }> }).players['par_1'], { x: 1, y: 0 });
});

test('stale expectedRevision is rejected as retryable', async () => {
  const rt = await makeRuntime();
  await rt.submit(INSTANCE, ctx(), move('act_1'));
  const res = await rt.submit(INSTANCE, ctx(), move('act_2', 0, 1, 0));
  assert.equal(res.receipt.status, 'rejected');
  assert.equal(res.receipt.error?.code, E.staleRevision);
  assert.equal(res.receipt.error?.retryable, true);
});

test('current expectedRevision is accepted', async () => {
  const rt = await makeRuntime();
  await rt.submit(INSTANCE, ctx(), move('act_1'));
  const res = await rt.submit(INSTANCE, ctx(), move('act_2', 0, 1, 1));
  assert.equal(res.receipt.status, 'accepted');
});

test('cross-session action is rejected', async () => {
  const rt = await makeRuntime();
  const res = await rt.submit(INSTANCE, ctx({ sessionId: 'ses_other' }), move('act_1'));
  assert.equal(res.receipt.status, 'rejected');
  assert.equal(res.receipt.error?.code, E.crossSession);
});

test('instance id mismatch is rejected as cross-session', async () => {
  const rt = await makeRuntime();
  const res = await rt.submit(INSTANCE, ctx({ gameInstanceId: 'gin_other' }), move('act_1'));
  assert.equal(res.receipt.status, 'rejected');
  assert.equal(res.receipt.error?.code, E.crossSession);
});

test('missing scope is rejected by the game validator', async () => {
  const rt = await makeRuntime();
  const res = await rt.submit(INSTANCE, ctx({ grantedScopes: new Set() }), move('act_1'));
  assert.equal(res.receipt.status, 'rejected');
  assert.equal(res.receipt.error?.code, E.missingScope);
});

test('unknown action type is rejected', async () => {
  const rt = await makeRuntime();
  const res = await rt.submit(INSTANCE, ctx(), { actionId: 'act_x', type: 'dance', payload: {} });
  assert.equal(res.receipt.status, 'rejected');
  assert.equal(res.receipt.error?.code, E.unknownActionType);
});

test('invalid payload is rejected', async () => {
  const rt = await makeRuntime();
  const res = await rt.submit(INSTANCE, ctx(), { actionId: 'act_x', type: 'move', payload: { dx: 'far', dy: 0 } });
  assert.equal(res.receipt.status, 'rejected');
  assert.equal(res.receipt.error?.code, E.invalidPayload);
});

test('actions on retired instance are rejected', async () => {
  const rt = await makeRuntime();
  await rt.retireInstance(INSTANCE);
  const res = await rt.submit(INSTANCE, ctx(), move('act_1'));
  assert.equal(res.receipt.status, 'rejected');
  assert.equal(res.receipt.error?.code, E.gameNotRunning);
});

test('agents and humans share the same validation path', async () => {
  const rt = await makeRuntime();
  const agent: ActionContext = { ...ctx(), actorId: 'par_agent', actorKind: 'agent', grantedScopes: new Set(['game.action.submit']) };
  const res = await rt.submit(INSTANCE, agent, move('act_agent_1', -1, 2));
  assert.equal(res.receipt.status, 'accepted');
  // Agent without scope denied, same as human without scope.
  const denied = await rt.submit(INSTANCE, { ...agent, actorId: 'par_agent2', grantedScopes: new Set() }, move('act_agent_2'));
  assert.equal(denied.receipt.error?.code, E.missingScope);
});

test('concurrent submits serialize: revisions are contiguous', async () => {
  const rt = await makeRuntime();
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, i) => rt.submit(INSTANCE, ctx({ actorId: `par_${i % 4}` }), move(`act_${i}`, 1, 0))),
  );
  const revisions = results.map((r) => r.receipt.revision).filter((r): r is number => r !== undefined).sort((a, b) => a - b);
  assert.deepEqual(revisions, Array.from({ length: 20 }, (_, i) => i + 1));
  const snap = await rt.snapshotFor(INSTANCE);
  const total = Object.values((snap?.state as { players: Record<string, { x: number }> }).players).reduce((acc, p) => acc + p.x, 0);
  assert.equal(total, 20);
});

test('RuntimeActionError shape is used by validators', () => {
  const err = new RuntimeActionError(E.invalidPayload, 'bad', false);
  assert.ok(err instanceof Error);
  assert.equal(err.code, E.invalidPayload);
});

// --- forward model (ADR-012) ------------------------------------------------

test('simulate reports a legal action without changing state or revision', async () => {
  const rt = await makeRuntime();
  await rt.submit(INSTANCE, ctx(), move('act_1'));
  const before = await rt.snapshotFor(INSTANCE);

  const sim = await rt.simulate(INSTANCE, ctx(), move('act_sim', 3, 4));
  assert.equal(sim.legal, true);
  assert.equal(sim.fromRevision, 1);
  assert.equal(sim.wouldBeRevision, 2);
  // The projection shows the move applied...
  assert.deepEqual((sim.projectedState as { players: Record<string, { x: number; y: number }> }).players['par_1'], { x: 4, y: 4 });

  // ...while the live instance is untouched.
  const after = await rt.snapshotFor(INSTANCE);
  assert.equal(after?.revision, 1);
  assert.deepEqual(after?.state, before?.state);
});

test('simulate reports an illegal action with its rejection reason', async () => {
  const rt = await makeRuntime();
  const sim = await rt.simulate(INSTANCE, ctx(), { actionId: 'act_bad', type: 'move', payload: { dx: 'far', dy: 0 } });
  assert.equal(sim.legal, false);
  assert.equal(sim.error?.code, E.invalidPayload);
  assert.equal((await rt.snapshotFor(INSTANCE))?.revision, 0);
});

test('simulation never consumes an actionId: the same id still applies afterwards', async () => {
  const rt = await makeRuntime();
  await rt.simulate(INSTANCE, ctx(), move('act_shared'));
  const res = await rt.submit(INSTANCE, ctx(), move('act_shared'));
  assert.equal(res.receipt.status, 'accepted');
  assert.equal(res.receipt.revision, 1);
});

test('simulate refuses a cross-session actor', async () => {
  const rt = await makeRuntime();
  const sim = await rt.simulate(INSTANCE, ctx({ sessionId: 'ses_other' }), move('act_x'));
  assert.equal(sim.legal, false);
  assert.equal(sim.error?.code, E.crossSession);
});

// --- live direction (ADR-011) -----------------------------------------------

test('a game without applyDirective reports directives as unsupported', async () => {
  const rt = await makeRuntime();
  const outcome = await rt.applyDirective(INSTANCE, { kind: 'content.add', target: 'anything', issuedBy: 'par_host' });
  assert.equal(outcome.applied, false);
  assert.equal(outcome.error?.code, E.directiveUnsupported);
  assert.deepEqual(await rt.describeDirectives(INSTANCE), []);
});

test('an applied directive advances the revision like an action', async () => {
  // A minimal directable runtime: enough to prove the queue and revision
  // behaviour without depending on a shipped game's rules.
  const rt = new AuthoritativeRuntime<{ pool: string[] }>({
    async create() { return { pool: [] }; },
    async validateAction() {},
    async applyAction(_a, _c, s) { return structuredClone(s) as { pool: string[] }; },
    async snapshot(s) { return { pool: [...s.pool] }; },
    async restore(s) { return s as { pool: string[] }; },
    async describeDirectives() { return [{ kind: 'content.add' as const, target: 'pool', description: 'Add items.' }]; },
    async applyDirective(d, s) {
      if (d.target !== 'pool') throw new RuntimeActionError(E.unknownDirectiveTarget, 'no such target', false);
      const next = { pool: [...s.pool, ...(d.value as string[])] };
      return { state: next, summary: `Added ${(d.value as string[]).length} item(s).` };
    },
    async shutdown() {},
  });
  await rt.createInstance({ sessionId: SESSION, gameInstanceId: INSTANCE, seed: 's' });

  const specs = await rt.describeDirectives(INSTANCE);
  assert.equal(specs[0]?.target, 'pool');

  const ok = await rt.applyDirective(INSTANCE, { kind: 'content.add', target: 'pool', value: ['a', 'b'], issuedBy: 'par_host' });
  assert.equal(ok.applied, true);
  assert.equal(ok.revision, 1);
  assert.equal(ok.summary, 'Added 2 item(s).');
  assert.deepEqual((await rt.snapshotFor(INSTANCE))?.state, { pool: ['a', 'b'] });

  const refused = await rt.applyDirective(INSTANCE, { kind: 'content.add', target: 'nope', issuedBy: 'par_host' });
  assert.equal(refused.applied, false);
  assert.equal(refused.error?.code, E.unknownDirectiveTarget);
  // A refused directive must not advance the revision.
  assert.equal((await rt.snapshotFor(INSTANCE))?.revision, 1);
});