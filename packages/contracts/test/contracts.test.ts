import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isEnvelope,
  MESSAGE_TYPES,
  MCP_TOOLS,
  OPERATOR_SCOPES,
  PROTOCOL_ID,
  PROTOCOL_VERSION,
  SCOPE_BY_ROLE,
} from '@play-platform/contracts';

test('isEnvelope accepts a frozen envelope shape', () => {
  const ok = {
    protocol: PROTOCOL_ID,
    protocolVersion: PROTOCOL_VERSION,
    type: 'game.action.submit',
    messageId: 'msg_1',
    sessionId: 'ses_1',
    payload: { actionId: 'act_1', type: 'move', gameInstanceId: 'gin_1' },
  };
  assert.equal(isEnvelope(ok), true);
});

test('isEnvelope rejects wrong protocol, unknown type, missing fields', () => {
  const base = {
    protocol: PROTOCOL_ID,
    protocolVersion: PROTOCOL_VERSION,
    type: 'session.join',
    messageId: 'msg_1',
    sessionId: 'ses_1',
    payload: {},
  };
  assert.equal(isEnvelope({ ...base, protocol: 'other' }), false);
  assert.equal(isEnvelope({ ...base, type: 'session.bogus' }), false);
  assert.equal(isEnvelope({ ...base, messageId: undefined }), false);
  assert.equal(isEnvelope({ ...base, payload: null }), false);
  assert.equal(isEnvelope(null), false);
});

test('every frozen message type is in MESSAGE_TYPES exactly once', () => {
  assert.equal(new Set(MESSAGE_TYPES).size, MESSAGE_TYPES.length);
  assert.ok(MESSAGE_TYPES.includes('game.switch.prepare'));
  assert.ok(MESSAGE_TYPES.includes('game.state.delta'));
});

// play.tools/0.1.0 froze these ten participant tools. Nothing may be removed,
// renamed or reordered: an agent written against 0.1.0 must keep working.
const FROZEN_V01_PARTICIPANT_TOOLS = [
  'play_session_get',
  'play_session_join',
  'play_session_leave',
  'play_game_list',
  'play_game_get_capabilities',
  'play_game_get_state',
  'play_game_submit_action',
  'play_agent_send_message',
  'play_orchestrator_propose_event',
  'play_orchestrator_request_switch',
];

/**
 * Participant tools added after 0.1.0. Listing them explicitly keeps the
 * freeze test meaningful: a new participant-scoped tool fails this suite
 * until someone writes it down here, so the catalog cannot grow by accident.
 */
const ADDITIVE_PARTICIPANT_TOOLS = [
  // ADR-012: read-only description tree and forward model.
  'play_game_describe',
  'play_game_legal_actions',
  'play_game_simulate_action',
];

test('the frozen 0.1.0 participant tools are unchanged', () => {
  const participantTools = MCP_TOOLS.filter((t) => !OPERATOR_SCOPES.has(t.scope)).map((t) => t.name);
  // Order and membership of the frozen ten must survive exactly.
  assert.deepEqual(
    participantTools.filter((name) => FROZEN_V01_PARTICIPANT_TOOLS.includes(name)),
    FROZEN_V01_PARTICIPANT_TOOLS,
  );
});

test('participant tools added after 0.1.0 are declared, not accidental', () => {
  const participantTools = MCP_TOOLS.filter((t) => !OPERATOR_SCOPES.has(t.scope)).map((t) => t.name);
  const unexpected = participantTools.filter(
    (name) => !FROZEN_V01_PARTICIPANT_TOOLS.includes(name) && !ADDITIVE_PARTICIPANT_TOOLS.includes(name),
  );
  assert.deepEqual(unexpected, [], `undeclared participant tools: ${unexpected.join(', ')}`);
});

test('tool names are unique and every tool carries a scope', () => {
  const names = MCP_TOOLS.map((t) => t.name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(MCP_TOOLS.every((t) => typeof t.scope === 'string' && t.scope.length > 0));
});

test('authoring, admin and dungeon-master tools are operator-scoped only', () => {
  // No participant role may reach them, so an added tool cannot quietly
  // become available to players.
  const operatorTools = MCP_TOOLS.filter((t) => OPERATOR_SCOPES.has(t.scope));
  assert.ok(operatorTools.some((t) => t.name === 'play_admin_create_game'));
  assert.ok(operatorTools.some((t) => t.name === 'play_dm_broadcast'));
  for (const tool of operatorTools) {
    for (const [role, scopes] of Object.entries(SCOPE_BY_ROLE)) {
      if (role === 'host' && tool.scope.startsWith('game.dm.')) continue; // hosts narrate their own session
      assert.equal(scopes.has(tool.scope), false, `${role} must not hold ${tool.scope}`);
    }
  }
});

test('observer role cannot mutate', () => {
  const observer = SCOPE_BY_ROLE['observer'];
  assert.equal(observer.has('game.action.submit'), false);
  assert.equal(observer.has('session.game.switch'), false);
  assert.equal(observer.has('game.state.read'), true);
});