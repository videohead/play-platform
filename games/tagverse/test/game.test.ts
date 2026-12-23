import test from 'node:test';
import assert from 'node:assert/strict';
import { type ActionContext, type GameAction, SCOPE_BY_ROLE } from '@play-platform/contracts';
import {
  TagVerseRuntime,
  TAGVERSE_MODULE_ID,
  WORLD,
  type TagVerseState,
} from '../src/index.js';

const host: ActionContext = {
  sessionId: 'session',
  gameInstanceId: 'tag',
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

async function lobbyOfTwo(runtime: TagVerseRuntime): Promise<TagVerseState> {
  let s = await runtime.create({ sessionId: 'session', gameInstanceId: 'tag', seed: 'seed-1' });
  s = await runtime.applyAction(action('join'), host, s);
  s = await runtime.applyAction(action('join'), guest, s);
  return s;
}

async function running(runtime: TagVerseRuntime): Promise<TagVerseState> {
  let cur = await lobbyOfTwo(runtime);
  cur = await runtime.applyAction(action('start'), host, cur);
  for (let i = 0; i < 60 && cur.phase === 'starting'; i++) {
    cur = (await runtime.advanceTime(cur)) as TagVerseState;
  }
  return cur;
}

test('module id is stable and matches the manifest', () => {
  assert.equal(TAGVERSE_MODULE_ID, 'org.play.tagverse-runtime');
});

test('players join in the lobby and the host starts the round', async () => {
  const runtime = new TagVerseRuntime();
  let s = await lobbyOfTwo(runtime);
  assert.equal(s.seats.length, 2);
  assert.equal(s.phase, 'lobby');
  s = await runtime.applyAction(action('start'), host, s);
  assert.equal(s.phase, 'starting');
  // Exactly one runner is it after start.
  assert.equal(s.seats.filter((seat) => seat.it).length, 1);
  const cur = await running(new TagVerseRuntime());
  assert.equal(cur.phase, 'running');
});

test('a second join by the same player is rejected', async () => {
  const runtime = new TagVerseRuntime();
  const s = await lobbyOfTwo(runtime);
  await assert.rejects(
    runtime.applyAction(action('join'), guest, s),
    /already seated/,
  );
});

test('start is rejected until two players are seated', async () => {
  const runtime = new TagVerseRuntime();
  let s = await runtime.create({ sessionId: 'session', gameInstanceId: 'tag', seed: 'seed-2' });
  s = await runtime.applyAction(action('join'), host, s);
  await assert.rejects(
    runtime.applyAction(action('start'), host, s),
    /at least 2 players/,
  );
});

test('move requires a numeric vector and a running round', async () => {
  const runtime = new TagVerseRuntime();
  const s = await lobbyOfTwo(runtime);
  await assert.rejects(
    runtime.applyAction(action('move', { x: 1 }), host, s),
    /round is not running|numeric x and y/,
  );
});

test('it touching a rival passes the tag and scores the transfer', async () => {
  const runtime = new TagVerseRuntime();
  const cur = await running(runtime);
  assert.equal(cur.phase, 'running');
  const itIdx = cur.seats.findIndex((seat) => seat.it);
  const otherIdx = itIdx === 0 ? 1 : 0;
  const chaser = cur.seats[itIdx];
  const prey = cur.seats[otherIdx];
  assert.ok(chaser && prey, 'two runners are seated');
  // Place them on top of each other so the tag resolves this tick.
  chaser.x = 100;
  chaser.y = 100;
  prey.x = 102;
  prey.y = 100;
  const after = (await runtime.advanceTime(cur)) as TagVerseState;
  assert.equal(after.seats[itIdx]?.it, false, 'the tag leaves the old holder');
  assert.equal(after.seats[otherIdx]?.it, true, 'the rival becomes it');
  assert.equal(after.seats[otherIdx]?.score, 1, 'forcing the transfer scores');
  // Both are tag-locked so it can't bounce straight back.
  assert.ok((after.seats[itIdx]?.tagLock ?? 0) > 0, 'old holder is tag-locked');
});

test('the tag cannot bounce back during the lock window', async () => {
  const runtime = new TagVerseRuntime();
  const cur = await running(runtime);
  const itIdx = cur.seats.findIndex((seat) => seat.it);
  const otherIdx = itIdx === 0 ? 1 : 0;
  const chaser = cur.seats[itIdx];
  const prey = cur.seats[otherIdx];
  chaser.x = 100;
  chaser.y = 100;
  prey.x = 102;
  prey.y = 100;
  let after = (await runtime.advanceTime(cur)) as TagVerseState;
  // Keep them overlapping; the lock must stop an immediate re-transfer.
  after = (await runtime.advanceTime(after)) as TagVerseState;
  assert.equal(after.seats[otherIdx]?.it, true, 'tag stays with the new holder while locked');
});

test('a runner entering a portal teleports to its linked partner', async () => {
  const runtime = new TagVerseRuntime();
  const cur = await running(runtime);
  const seat = cur.seats[0];
  assert.ok(seat, 'a runner is seated');
  const portal = cur.portals[0];
  const exit = cur.portals[1];
  assert.ok(portal && exit && portal.link === exit.id, 'portal pair 0<->1 exists');
  seat.x = portal.x;
  seat.y = portal.y;
  const after = (await runtime.advanceTime(cur)) as TagVerseState;
  assert.equal(after.seats[0]?.x, exit.x, 'runner exits at the linked portal');
  assert.equal(after.seats[0]?.y, exit.y);
  assert.ok((after.portals[0]?.cooldownUntil ?? 0) > after.tick, 'portal pair rests after firing');
});

test('intent and lockouts are private and stripped from the public snapshot', async () => {
  const runtime = new TagVerseRuntime();
  let s = await lobbyOfTwo(runtime);
  s = await runtime.applyAction(action('start'), host, s);
  const snap = (await runtime.snapshot(s)) as {
    players: Array<Record<string, unknown>>;
    portals: Array<Record<string, unknown>>;
    itId: string | null;
  };
  const first = snap.players[0];
  assert.ok(first, 'snapshot has a player');
  assert.ok(!('intent' in first), 'no intent in public snapshot');
  assert.ok(!('tagLock' in first), 'no tagLock in public snapshot');
  assert.ok(!('portalLock' in first), 'no portalLock in public snapshot');
  assert.ok('score' in first && 'x' in first && 'it' in first, 'public fields present');
  assert.ok(snap.portals.length === 4, 'portals are public');
  assert.ok(!('cooldownUntil' in snap.portals[0]), 'portal timing is private');
  assert.ok(typeof snap.itId === 'string', 'current tag holder is public');
});

test('the world dimensions are exported for the client', () => {
  assert.equal(WORLD.width, 480);
  assert.equal(WORLD.height, 320);
});
