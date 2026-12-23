/**
 * Shared description tree assembly (ADR-012).
 *
 * Most shipped games declare no tree, so the derived path is the one an agent
 * will usually meet. These tests pin the two properties that matter there:
 * a derived tree must still be useful, and it must never claim to be
 * authored.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DESCRIPTION_VERSION, MANIFEST_VERSION, SDK_RANGE_V01, type PluginManifest } from '@play-platform/contracts';
import { buildDescription } from '../src/describe.js';

const manifest: PluginManifest = {
  manifestVersion: MANIFEST_VERSION,
  id: 'org.play.example',
  version: '0.1.0',
  sdkRange: SDK_RANGE_V01,
  title: 'Example',
  description: 'An example game.',
  client: { entrypoint: './client.js', integrity: `sha256-${'0'.repeat(64)}` },
  server: { moduleId: 'org.play.example-runtime', version: '0.1.0' },
  players: { min: 1, max: 4 },
  capabilities: { rendering: ['dom'], transports: ['authoritative-ws'], agentRoles: ['player', 'observer'] },
};

test('a game that declares nothing still yields a usable tree, marked derived', () => {
  const tree = buildDescription({
    manifest,
    snapshotState: {
      revision: 7,
      phase: 'playing',
      players: [{ id: 'par_1', points: 3 }],
      scores: { par_1: 3 },
    },
  });

  assert.equal(tree.descriptionVersion, DESCRIPTION_VERSION);
  assert.equal(tree.gameId, 'org.play.example');
  assert.equal(tree.completeness, 'derived');
  assert.equal(tree.title, 'Example');
  assert.deepEqual(tree.players, { min: 1, max: 4 });

  // Platform plumbing is not a game noun.
  const names = tree.entities.map((entity) => entity.name);
  assert.equal(names.includes('revision'), false);
  assert.deepEqual(names.sort(), ['phase', 'players', 'scores']);

  // Array entities expose their item attributes, which is what makes a
  // derived tree worth reading at all.
  const players = tree.entities.find((entity) => entity.name === 'players');
  assert.equal(players?.statePath, 'players[]');
  assert.deepEqual(players?.attributes?.map((a) => a.name), ['id', 'points']);

  // A derived tree must say plainly what it could not determine.
  assert.ok(tree.notes?.some((note) => note.includes('derived from the snapshot shape')));
  assert.ok(tree.notes?.some((note) => note.includes('no action vocabulary')));
});

test('legal actions seed the vocabulary when the game declares none', () => {
  const tree = buildDescription({ manifest, legalActions: ['move', 'pass'] });
  assert.deepEqual(tree.actions.map((a) => a.type), ['move', 'pass']);
  assert.equal(tree.completeness, 'derived');
  assert.ok(tree.notes?.some((note) => note.includes('legal-action list')));
});

test('a fully authored tree is reported as declared and never overwritten', () => {
  const tree = buildDescription({
    manifest,
    snapshotState: { players: [] },
    declared: {
      title: 'Authored Title',
      objective: 'Win by scoring.',
      players: { min: 2, max: 2 },
      agentRoles: ['player'],
      entities: [{ name: 'board', description: 'The play area.' }],
      actions: [{ type: 'move', description: 'Move a piece.' }],
      rules: [{ when: 'a piece reaches the end', then: 'it is promoted' }],
      phases: [{ name: 'playing', description: 'Turns alternate.' }],
      termination: [{ when: 'no moves remain', outcome: 'highest score wins' }],
    },
  });

  assert.equal(tree.completeness, 'declared');
  assert.equal(tree.title, 'Authored Title');
  assert.equal(tree.objective, 'Win by scoring.');
  // Declared sections win over both the manifest and derivation.
  assert.deepEqual(tree.players, { min: 2, max: 2 });
  assert.deepEqual(tree.entities.map((e) => e.name), ['board']);
  assert.equal(tree.notes, undefined);
});

test('a half-authored tree is reported as partial, not declared', () => {
  const tree = buildDescription({
    manifest,
    declared: {
      title: 'Partial',
      objective: 'Something.',
      players: { min: 1, max: 2 },
      agentRoles: ['player'],
      entities: [],
      // Actions documented, but consequences and endings are not.
      actions: [{ type: 'move', description: 'Move.' }],
      rules: [],
      phases: [],
      termination: [],
    },
  });
  assert.equal(tree.completeness, 'partial');
  assert.ok(tree.notes?.some((note) => note.includes('no rules declared')));
  assert.ok(tree.notes?.some((note) => note.includes('no termination conditions')));
});

test('directive targets ride along so a director reads one tree, not two', () => {
  const tree = buildDescription({
    manifest,
    directives: [{ kind: 'content.add', target: 'questions', description: 'Add questions.' }],
  });
  assert.deepEqual(tree.directives?.map((d) => d.target), ['questions']);
});
