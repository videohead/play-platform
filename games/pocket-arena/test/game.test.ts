import test from 'node:test';
import assert from 'node:assert/strict';
import { type ActionContext, type GameAction, SCOPE_BY_ROLE } from '@play-platform/contracts';
import {
  PocketArenaRuntime,
  POCKET_ARENA_MODULE_ID,
  WORLD,
  type ArenaState,
} from '../src/index.js';

const host: ActionContext = {
  sessionId: 'session',
  gameInstanceId: 'arena',
  actorId: 'host',
  actorKind: 'human',
  grantedScopes: SCOPE_BY_ROLE.host,
};
const guest: ActionContext = { ...host, actorId: 'guest', grantedScopes: SCOPE_BY_ROLE.player };

let seq = 0;
const action = (type: string, payload: unknown = {}): GameAction => ({
  actionId: `a-${seq++}`,
  type,
  payload,
});

async function lobbyOfTwo(runtime: PocketArenaRuntime): Promise<ArenaState> {
  let s = await runtime.create({ sessionId: 'session', gameInstanceId: 'arena', seed: 'seed-1' });
  s = await runtime.applyAction(action('join'), host, s);
  s = await runtime.applyAction(action('join'), guest, s);
  return s;
}

test('module id is stable and matches the manifest', () => {
  assert.equal(POCKET_ARENA_MODULE_ID, 'org.play.pocket-arena-runtime');
});

test('players join in the lobby and the host starts the round', async () => {
  const runtime = new PocketArenaRuntime();
  let s = await lobbyOfTwo(runtime);
  assert.equal(s.seats.length, 2);
  assert.equal(s.phase, 'lobby');
  s = await runtime.applyAction(action('start'), host, s);
  assert.equal(s.phase, 'starting');
  // Advance past the start delay into running.
  let cur: ArenaState | undefined = s;
  for (let i = 0; i < 60 && cur && cur.phase === 'starting'; i++) {
    cur = await runtime.advanceTime(cur);
  }
  assert.equal(cur?.phase, 'running');
});

test('a second join by the same player is rejected', async () => {
  const runtime = new PocketArenaRuntime();
  const s = await lobbyOfTwo(runtime);
  await assert.rejects(
    runtime.applyAction(action('join'), guest, s),
    /already seated/,
  );
});

test('start is rejected until two players are seated', async () => {
  const runtime = new PocketArenaRuntime();
  let s = await runtime.create({ sessionId: 'session', gameInstanceId: 'arena', seed: 'seed-2' });
  s = await runtime.applyAction(action('join'), host, s);
  await assert.rejects(
    runtime.applyAction(action('start'), host, s),
    /at least 2 players/,
  );
});

test('move requires a numeric vector and a running round', async () => {
  const runtime = new PocketArenaRuntime();
  const s = await lobbyOfTwo(runtime);
  await assert.rejects(
    runtime.applyAction(action('move', { x: 1 }), host, s),
    /round is not running|numeric x and y/,
  );
});

test('a dashing player eliminates a colliding rival and scores', async () => {
  const runtime = new PocketArenaRuntime();
  let s = await lobbyOfTwo(runtime);
  s = await runtime.applyAction(action('start'), host, s);
  let cur: ArenaState = s;
  for (let i = 0; i < 60 && cur.phase === 'starting'; i++) {
    cur = (await runtime.advanceTime(cur)) as ArenaState;
  }
  // Place the two players on top of each other and dash one into the other.
  const dasher = cur.seats[0];
  const rival = cur.seats[1];
  assert.ok(dasher && rival, 'two players are seated');
  dasher.x = 100;
  dasher.y = 100;
  rival.x = 102;
  rival.y = 100;
  dasher.intent = { x: 1, y: 0 };
  cur = await runtime.applyAction(action('dash'), host, cur);
  const after = (await runtime.advanceTime(cur)) as ArenaState;
  assert.equal(after.seats[1]?.alive, false, 'collided rival is eliminated');
  assert.equal(after.seats[0]?.score, 1, 'dasher scores the elimination');
  assert.equal(after.phase, 'finished', 'last-player-alive ends the round');
  assert.equal(after.winnerId, 'host');
});

test('dash state is private and stripped from the public snapshot', async () => {
  const runtime = new PocketArenaRuntime();
  let s = await lobbyOfTwo(runtime);
  s = await runtime.applyAction(action('start'), host, s);
  const snap = (await runtime.snapshot(s)) as { players: Array<Record<string, unknown>> };
  const first = snap.players[0];
  assert.ok(first, 'snapshot has a player');
  assert.ok(!('dashCooldown' in first), 'no dashCooldown in public snapshot');
  assert.ok(!('dashTicks' in first), 'no dashTicks in public snapshot');
  assert.ok('score' in first && 'x' in first, 'public fields present');
});

test('the world dimensions are exported for the client', () => {
  assert.equal(WORLD.width, 400);
  assert.equal(WORLD.height, 300);
});
