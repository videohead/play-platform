/**
 * MCP tool catalog play.tools/0.1.0 (MCP-001) with scoped roles (MCP-002).
 *
 * The gateway holds NO session state of its own: every tool call resolves to
 * a PlatformBridge supplied by the host (session service in production,
 * in-memory fakes in tests). Actions go through the same authoritative
 * validator as human clients; the actor identity comes from the authenticated
 * MCP token, never from tool arguments.
 */
import { z } from 'zod';
import {
  DIRECTIVE_KINDS,
  DIRECTIVE_TARGET_MAX,
  GAME_CARD_DESCRIPTION_MAX,
  GAME_CARD_TITLE_MAX,
  MCP_TOOLS,
  PERSONA_MAX_NAME,
  type DirectiveSpec,
  type GameDescription,
  type GameDirective,
  type McpToolName,
} from '@play-platform/contracts';

// ---------------------------------------------------------------------------
// Bridge interface the gateway depends on (implemented by session service)
// ---------------------------------------------------------------------------
export interface BridgeParticipant {
  participantId: string;
  sessionId: string;
  role: 'host' | 'player' | 'observer';
  kind: 'human' | 'agent';
  scopes: ReadonlySet<string>;
}

export interface PlatformBridge {
  getSession(sessionId: string): Promise<{ sessionId: string; mediaRoomId: string; currentGameId: string; gameInstanceId: string } | undefined>;
  joinAsAgent(sessionId: string, inviteToken: string): Promise<BridgeParticipant>;
  leave(sessionId: string, participantId: string): Promise<void>;
  listGames(sessionId?: string): Promise<{ id: string; version: string; agentRoles: string[] }[]>;
  getCapabilities(sessionId: string): Promise<unknown>;
  getState(sessionId: string, sinceRevision?: number): Promise<unknown>;
  submitAction(input: {
    sessionId: string;
    participant: BridgeParticipant;
    gameInstanceId: string;
    actionId: string;
    actionType: string;
    payload: unknown;
    expectedRevision?: number;
  }): Promise<{ status: 'accepted' | 'rejected'; revision?: number; error?: { code: string; message: string; retryable: boolean } }>;
  sendMessage(sessionId: string, participant: BridgeParticipant, message: string, visibility: 'session' | 'orchestrator'): Promise<{ delivered: boolean }>;
  proposeEvent(sessionId: string, participant: BridgeParticipant, eventType: string, payload: unknown, reason: string): Promise<{ proposed: boolean; error?: string }>;
  requestSwitch(sessionId: string, participant: BridgeParticipant, targetGameId: string, reason: string): Promise<{ requested: boolean; error?: string }>;
  // --- Operator/admin surface (ADR-010); only operator-scoped tokens reach it.
  getRequirements?(): Promise<unknown>;
  createGame?(input: { directory: string; title: string; description: string }): Promise<{ created?: unknown; error?: string }>;
  registerGame?(directory: string): Promise<{ game?: unknown; error?: string }>;
  reloadCatalog?(): Promise<{ games?: string[]; problems?: { directory: string; reason: string }[] }>;
  listSessions?(): Promise<{ sessionId: string; currentGameId: string; participants: number; createdAt: string }[]>;
  sessionStatus?(sessionId: string): Promise<unknown>;
  kickParticipant?(sessionId: string, participantId: string): Promise<{ kicked: boolean; error?: string }>;
  // --- Dungeon-master surface: host-gated narrative control.
  dmBroadcast?(sessionId: string, participant: BridgeParticipant, message: string): Promise<{ delivered: boolean; error?: string }>;
  dmSetPhase?(sessionId: string, participant: BridgeParticipant, phase: string, note?: string): Promise<{ set: boolean; error?: string }>;
  // --- Shared description tree and forward model (ADR-012).
  describeGame?(sessionId: string, participant: BridgeParticipant): Promise<GameDescription>;
  legalActions?(sessionId: string, participantId: string): Promise<{ reported: boolean; actions?: string[]; note?: string }>;
  simulateAction?(input: { sessionId: string; participantId: string; actionType: string; payload: unknown }): Promise<unknown>;
  // --- Live direction (ADR-011): mid-game content, parameters and pacing.
  describeDirectives?(sessionId: string): Promise<{ gameId: string; gameInstanceId: string; directives: DirectiveSpec[] }>;
  applyDirective?(sessionId: string, participant: BridgeParticipant, directive: Omit<GameDirective, 'issuedBy'>): Promise<{ applied: boolean; revision?: number; summary?: string; error?: { code: string; message: string } }>;
  // --- Agentic seating: model-driven players added to a running session.
  addAgentPlayer?(sessionId: string, input: { role: 'player' | 'observer'; persona?: { displayName: string; icon: string } }): Promise<{ participantId: string; role: string; error?: string }>;
  listAgents?(sessionId: string): Promise<{ participantId: string; role: string; persona?: unknown }[]>;
  /** Submits an action from a seated agent's own seat, not the caller's. */
  submitAgentAction?(input: {
    sessionId: string;
    agentId: string;
    actionId: string;
    actionType: string;
    payload: unknown;
    expectedRevision?: number;
  }): Promise<{ status: 'accepted' | 'rejected'; revision?: number; error?: { code: string; message: string; retryable: boolean } }>;
}

// ---------------------------------------------------------------------------
// Tool schemas (JSON Schema via zod)
// ---------------------------------------------------------------------------
export const toolSchemas = {
  play_session_get: z.object({ sessionId: z.string() }),
  play_session_join: z.object({ sessionId: z.string(), requestedRole: z.enum(['player', 'observer']).optional(), inviteToken: z.string().optional() }),
  play_session_leave: z.object({ sessionId: z.string() }),
  play_game_list: z.object({ sessionId: z.string().optional() }),
  play_game_get_capabilities: z.object({ sessionId: z.string() }),
  play_game_get_state: z.object({ sessionId: z.string(), sinceRevision: z.number().int().optional() }),
  play_game_describe: z.object({ sessionId: z.string() }),
  play_game_legal_actions: z.object({ sessionId: z.string(), agentId: z.string().optional() }),
  play_game_simulate_action: z.object({
    sessionId: z.string(),
    actionType: z.string(),
    payload: z.unknown(),
    agentId: z.string().optional(),
  }),
  play_game_submit_action: z.object({
    sessionId: z.string(),
    gameInstanceId: z.string(),
    actionId: z.string(),
    actionType: z.string(),
    payload: z.unknown(),
    expectedRevision: z.number().int().optional(),
  }),
  play_agent_send_message: z.object({ sessionId: z.string(), message: z.string().max(4000), visibility: z.enum(['session', 'orchestrator']).default('session') }),
  play_orchestrator_propose_event: z.object({ sessionId: z.string(), eventType: z.string(), payload: z.unknown(), reason: z.string() }),
  play_orchestrator_request_switch: z.object({ sessionId: z.string(), targetGameId: z.string(), reason: z.string() }),
  // Operator/admin tools (game.admin scope; operator credential only).
  play_admin_get_requirements: z.object({}),
  play_admin_create_game: z.object({
    directory: z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/),
    title: z.string().min(1).max(GAME_CARD_TITLE_MAX),
    description: z.string().min(1).max(GAME_CARD_DESCRIPTION_MAX),
  }),
  play_admin_register_game: z.object({ directory: z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/) }),
  play_admin_reload_catalog: z.object({}),
  play_admin_list_sessions: z.object({}),
  play_admin_session_status: z.object({ sessionId: z.string() }),
  play_admin_kick_participant: z.object({ sessionId: z.string(), participantId: z.string() }),
  // Dungeon-master tools (host-gated narrative control).
  play_dm_broadcast: z.object({ sessionId: z.string(), message: z.string().max(2000) }),
  play_dm_set_phase: z.object({ sessionId: z.string(), phase: z.string().min(1).max(64), note: z.string().max(500).optional() }),
  // Live direction (ADR-011).
  play_director_describe: z.object({ sessionId: z.string() }),
  play_director_apply: z.object({
    sessionId: z.string(),
    kind: z.enum(DIRECTIVE_KINDS),
    target: z.string().min(1).max(DIRECTIVE_TARGET_MAX),
    value: z.unknown().optional(),
    reason: z.string().max(500).optional(),
  }),
  // Agentic seating.
  play_agent_add_player: z.object({
    sessionId: z.string(),
    role: z.enum(['player', 'observer']).default('player'),
    displayName: z.string().min(1).max(PERSONA_MAX_NAME).optional(),
    icon: z.string().max(64).optional(),
  }),
  play_agent_list: z.object({ sessionId: z.string() }),
  play_agent_act: z.object({
    sessionId: z.string(),
    agentId: z.string(),
    actionId: z.string(),
    actionType: z.string(),
    payload: z.unknown(),
    expectedRevision: z.number().int().optional(),
  }),
} as const satisfies Record<McpToolName, z.ZodTypeAny>;

/**
 * Agent-facing descriptions. The tool list is how an agent discovers what it
 * may do, so each entry states the capability and its limits rather than
 * repeating the tool name.
 */
const TOOL_DESCRIPTIONS: Record<McpToolName, string> = {
  play_session_get: 'Read a session: current game, game instance and media room.',
  play_session_join: 'Join a session as an agent participant using an invite token. Role comes from the invite, not the request.',
  play_session_leave: 'Leave the session this token is joined to and release its seat.',
  play_game_list: 'List published games with their versions and the agent roles each accepts.',
  play_game_get_capabilities: 'Read the active game manifest: rendering, transports, agent roles and player limits.',
  play_game_get_state: 'Read the authoritative snapshot, optionally only changes after sinceRevision.',
  play_game_describe:
    'Learn an unfamiliar game in one call. Returns the shared description tree: entities in state, the action vocabulary with payload schemas and examples, rules the runtime applies on its own, phases, termination conditions and any live-direction targets. Read `completeness` to see whether the game documented itself or the platform derived the tree.',
  play_game_legal_actions:
    'List the action types a seat may submit from the current position. Reports `reported:false` when the game does not implement this, in which case use the phases section of play_game_describe.',
  play_game_simulate_action:
    'Try an action against a copy of the live game and see whether it would be accepted and what state it would produce. Changes nothing and advances no revision. Use it to check a move before play_game_submit_action.',
  play_game_submit_action: 'Submit one game action for server validation. Identity comes from the token; actionId makes retries idempotent.',
  play_agent_send_message: 'Send participant-visible text to the session, or a private note to the orchestrator. Never changes game state.',
  play_orchestrator_propose_event: 'Propose a game event for the host to accept or refuse. Proposing is not applying.',
  play_orchestrator_request_switch: 'Request a switch to another published game. Host approval is still required.',
  play_admin_get_requirements: 'Read the game registration requirements plus the current per-game publication-gate report.',
  play_admin_create_game: 'Create a new game directory from the platform starter, already passing the publication gate. Supply only a name and Game Card copy.',
  play_admin_register_game: 'Publish one staged game directory into the live catalog so it appears on the homepage.',
  play_admin_reload_catalog: 'Rescan the games tree with the same strict checks and report per-directory problems.',
  play_admin_list_sessions: 'List live sessions with their current game and participant counts.',
  play_admin_session_status: 'Read one session in detail, including its participant roster.',
  play_admin_kick_participant: 'Revoke a participant token and drop its connection. The host cannot be kicked.',
  play_dm_broadcast: 'Narrate to every participant as dungeon master. Delivery only; authoritative state is unchanged.',
  play_dm_set_phase: 'Announce a narrative phase label with an optional note. Does not advance game rules.',
  play_director_describe:
    'Discover what the live game accepts mid-round: content pools to add questions, scenarios, courses or story beats to, tunable parameters and pacing controls. Each entry carries a JSON schema and a ready-to-send example. Call this before directing an unfamiliar game.',
  play_director_apply:
    'Change the running game: add or remove content, set a parameter, or issue a pacing control. Applies to authoritative state and advances the revision, so every client sees it immediately. Targets must come from play_director_describe.',
  play_agent_add_player:
    'Seat a new model-driven participant in a live session and return its agentId. The game decides whether agents may play or only observe; capacity rules are the same as for humans.',
  play_agent_list: 'List the agent participants currently seated in a session with their roles and personas.',
  play_agent_act:
    'Submit one action from a seated agent returned by play_agent_add_player. The action is attributed to that agent, not to the calling token, so several agents can play one session independently.',
};

export const TOOL_DEFINITIONS = MCP_TOOLS.map((t) => ({
  name: t.name,
  description: `${TOOL_DESCRIPTIONS[t.name as McpToolName]} (${t.scope} scope)`,
  inputSchema: objectToJsonSchema(toolSchemas[t.name as McpToolName]),
})) as { name: string; description: string; inputSchema: Record<string, unknown> }[];

// Minimal zod -> JSON Schema conversion for the flat object schemas above.
// Only ZodObject has a shape; leaf types terminate here.
function zodToJsonSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  const def = (schema as z.ZodTypeAny & { _def: { typeName: string; innerType?: z.ZodTypeAny; values?: unknown[] } })._def;
  switch (def.typeName) {
    case 'ZodString':
      return { type: 'string' };
    case 'ZodNumber':
      return { type: 'number' };
    case 'ZodBoolean':
      return { type: 'boolean' };
    case 'ZodEnum':
      return { type: 'string', enum: def.values };
    case 'ZodOptional':
    case 'ZodDefault':
      return zodToJsonSchema(def.innerType!);
    default:
      // z.unknown() and anything else: unconstrained.
      return {};
  }
}

function objectToJsonSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  const shape = (schema as z.ZodObject<z.ZodRawShape>).shape;
  const properties: Record<string, unknown> = {};
  const required: string[] = [];
  for (const [key, val] of Object.entries(shape)) {
    const s = val as z.ZodTypeAny & { _def: { typeName: string } };
    properties[key] = zodToJsonSchema(val);
    if (s._def.typeName !== 'ZodOptional' && s._def.typeName !== 'ZodDefault') required.push(key);
  }
  // `required` is always emitted (possibly empty) so consumers can rely on it.
  return { type: 'object', properties, required };
}

// ---------------------------------------------------------------------------
// Tool execution with scope enforcement
// ---------------------------------------------------------------------------
export class ToolError extends Error {
  constructor(public code: string, message: string) {
    super(message);
    this.name = 'ToolError';
  }
}

function requireScope(p: BridgeParticipant, scope: string): void {
  if (!p.scopes.has(scope)) {
    throw new ToolError('scope_denied', `Role ${p.role} lacks ${scope} scope.`);
  }
}

export async function callTool(bridge: PlatformBridge, name: McpToolName, rawArgs: unknown, participant: BridgeParticipant): Promise<unknown> {
  const schema = toolSchemas[name];
  const parsed = schema.safeParse(rawArgs);
  if (!parsed.success) {
    throw new ToolError('invalid_arguments', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
  const args = parsed.data as Record<string, unknown>;

  switch (name) {
    case 'play_session_get': {
      requireScope(participant, 'session.read');
      const s = await bridge.getSession(args['sessionId'] as string);
      if (!s) throw new ToolError('session_not_found', 'Session not found.');
      return s;
    }
    case 'play_session_join': {
      requireScope(participant, 'session.join');
      const invite = args['inviteToken'] as string | undefined;
      if (!invite) throw new ToolError('invalid_arguments', 'inviteToken is required for agent joins.');
      const joined = await bridge.joinAsAgent(args['sessionId'] as string, invite);
      return { participantId: joined.participantId, role: joined.role };
    }
    case 'play_session_leave': {
      requireScope(participant, 'session.join');
      await bridge.leave(args['sessionId'] as string, participant.participantId);
      return { left: true };
    }
    case 'play_game_list': {
      requireScope(participant, 'game.catalog.read');
      return bridge.listGames(args['sessionId'] as string | undefined);
    }
    case 'play_game_get_capabilities': {
      requireScope(participant, 'game.rules.read');
      return bridge.getCapabilities(args['sessionId'] as string);
    }
    case 'play_game_get_state': {
      requireScope(participant, 'game.state.read');
      return bridge.getState(args['sessionId'] as string, args['sinceRevision'] as number | undefined);
    }
    case 'play_game_describe': {
      requireScope(participant, 'game.rules.read');
      if (!bridge.describeGame) throw new ToolError('not_wired', 'Game description is not configured.');
      return bridge.describeGame(args['sessionId'] as string, participant);
    }
    case 'play_game_legal_actions': {
      requireScope(participant, 'game.rules.read');
      if (!bridge.legalActions) throw new ToolError('not_wired', 'Legal actions are not configured.');
      return bridge.legalActions(args['sessionId'] as string, (args['agentId'] as string | undefined) ?? participant.participantId);
    }
    case 'play_game_simulate_action': {
      requireScope(participant, 'game.state.read');
      if (!bridge.simulateAction) throw new ToolError('not_wired', 'Simulation is not configured.');
      return bridge.simulateAction({
        sessionId: args['sessionId'] as string,
        participantId: (args['agentId'] as string | undefined) ?? participant.participantId,
        actionType: args['actionType'] as string,
        payload: args['payload'],
      });
    }
    case 'play_game_submit_action': {
      requireScope(participant, 'game.action.submit');
      return bridge.submitAction({
        sessionId: args['sessionId'] as string,
        participant,
        gameInstanceId: args['gameInstanceId'] as string,
        actionId: args['actionId'] as string,
        actionType: args['actionType'] as string,
        payload: args['payload'],
        ...(args['expectedRevision'] !== undefined ? { expectedRevision: args['expectedRevision'] as number } : {}),
      });
    }
    case 'play_agent_send_message': {
      requireScope(participant, 'session.message.send');
      return bridge.sendMessage(participant.sessionId, participant, args['message'] as string, (args['visibility'] ?? 'session') as 'session' | 'orchestrator');
    }
    case 'play_orchestrator_propose_event': {
      requireScope(participant, 'game.event.propose');
      return bridge.proposeEvent(args['sessionId'] as string, participant, args['eventType'] as string, args['payload'], args['reason'] as string);
    }
    case 'play_orchestrator_request_switch': {
      requireScope(participant, 'session.game.switch');
      return bridge.requestSwitch(args['sessionId'] as string, participant, args['targetGameId'] as string, args['reason'] as string);
    }
    // --- Operator/admin tools: operator credential only (ADR-010). ---
    case 'play_admin_get_requirements': {
      requireScope(participant, 'game.admin');
      if (!bridge.getRequirements) throw new ToolError('not_wired', 'Admin bridge is not configured.');
      return bridge.getRequirements();
    }
    case 'play_admin_create_game': {
      requireScope(participant, 'game.admin');
      if (!bridge.createGame) throw new ToolError('not_wired', 'Admin bridge is not configured.');
      // Creation writes a platform-owned starter: the agent names the game
      // and supplies card copy, never source code or paths.
      const result = await bridge.createGame({
        directory: args['directory'] as string,
        title: args['title'] as string,
        description: args['description'] as string,
      });
      if (result.error) throw new ToolError('create_failed', result.error);
      return { created: result.created };
    }
    case 'play_admin_register_game': {
      requireScope(participant, 'game.admin');
      if (!bridge.registerGame) throw new ToolError('not_wired', 'Admin bridge is not configured.');
      const result = await bridge.registerGame(args['directory'] as string);
      if (result.error) throw new ToolError('registration_failed', result.error);
      return { registered: result.game };
    }    case 'play_admin_reload_catalog': {
      requireScope(participant, 'game.admin');
      if (!bridge.reloadCatalog) throw new ToolError('not_wired', 'Admin bridge is not configured.');
      return bridge.reloadCatalog();
    }
    case 'play_admin_list_sessions': {
      requireScope(participant, 'game.admin');
      if (!bridge.listSessions) throw new ToolError('not_wired', 'Admin bridge is not configured.');
      return bridge.listSessions();
    }
    case 'play_admin_session_status': {
      requireScope(participant, 'game.admin');
      if (!bridge.sessionStatus) throw new ToolError('not_wired', 'Admin bridge is not configured.');
      const status = await bridge.sessionStatus(args['sessionId'] as string);
      if (!status) throw new ToolError('session_not_found', 'Session not found.');
      return status;
    }
    case 'play_admin_kick_participant': {
      requireScope(participant, 'game.admin');
      if (!bridge.kickParticipant) throw new ToolError('not_wired', 'Admin bridge is not configured.');
      const result = await bridge.kickParticipant(args['sessionId'] as string, args['participantId'] as string);
      if (result.error) throw new ToolError('kick_failed', result.error);
      return { kicked: result.kicked };
    }
    // --- Dungeon-master tools: host role required. ---
    case 'play_dm_broadcast': {
      requireScope(participant, 'game.dm.broadcast');
      if (!bridge.dmBroadcast) throw new ToolError('not_wired', 'DM bridge is not configured.');
      const result = await bridge.dmBroadcast(args['sessionId'] as string, participant, args['message'] as string);
      if (result.error) throw new ToolError('dm_failed', result.error);
      return { delivered: result.delivered };
    }
    case 'play_dm_set_phase': {
      requireScope(participant, 'game.dm.phase');
      if (!bridge.dmSetPhase) throw new ToolError('not_wired', 'DM bridge is not configured.');
      const result = await bridge.dmSetPhase(args['sessionId'] as string, participant, args['phase'] as string, args['note'] as string | undefined);
      if (result.error) throw new ToolError('dm_failed', result.error);
      return { set: result.set };
    }
    // --- Live direction: operator-gated changes to a running game. ---
    case 'play_director_describe': {
      requireScope(participant, 'game.direct');
      if (!bridge.describeDirectives) throw new ToolError('not_wired', 'Direction is not configured.');
      const described = await bridge.describeDirectives(args['sessionId'] as string);
      if (described.directives.length === 0) {
        // An empty list is a real answer, but a bare [] reads as a failure to
        // a model, so say plainly that the game opted out.
        return { ...described, note: `${described.gameId} declares no live direction targets.` };
      }
      return described;
    }
    case 'play_director_apply': {
      requireScope(participant, 'game.direct');
      if (!bridge.applyDirective) throw new ToolError('not_wired', 'Direction is not configured.');
      const result = await bridge.applyDirective(args['sessionId'] as string, participant, {
        kind: args['kind'] as GameDirective['kind'],
        target: args['target'] as string,
        ...(args['value'] !== undefined ? { value: args['value'] } : {}),
        ...(args['reason'] !== undefined ? { reason: args['reason'] as string } : {}),
      });
      if (!result.applied) {
        throw new ToolError(result.error?.code ?? 'directive_rejected', result.error?.message ?? 'The game refused the directive.');
      }
      return { applied: true, revision: result.revision, ...(result.summary ? { summary: result.summary } : {}) };
    }
    // --- Agentic seating. ---
    case 'play_agent_add_player': {
      requireScope(participant, 'game.agents.manage');
      if (!bridge.addAgentPlayer) throw new ToolError('not_wired', 'Agent seating is not configured.');
      const displayName = args['displayName'] as string | undefined;
      const result = await bridge.addAgentPlayer(args['sessionId'] as string, {
        role: (args['role'] ?? 'player') as 'player' | 'observer',
        ...(displayName ? { persona: { displayName, icon: (args['icon'] as string | undefined) ?? '' } } : {}),
      });
      if (result.error) throw new ToolError('agent_seat_failed', result.error);
      return { agentId: result.participantId, role: result.role };
    }
    case 'play_agent_list': {
      requireScope(participant, 'game.agents.manage');
      if (!bridge.listAgents) throw new ToolError('not_wired', 'Agent seating is not configured.');
      return { agents: await bridge.listAgents(args['sessionId'] as string) };
    }
    case 'play_agent_act': {
      requireScope(participant, 'game.agents.manage');
      if (!bridge.submitAgentAction) throw new ToolError('not_wired', 'Agent seating is not configured.');
      return bridge.submitAgentAction({
        sessionId: args['sessionId'] as string,
        agentId: args['agentId'] as string,
        actionId: args['actionId'] as string,
        actionType: args['actionType'] as string,
        payload: args['payload'],
        ...(args['expectedRevision'] !== undefined ? { expectedRevision: args['expectedRevision'] as number } : {}),
      });
    }
    default:
      throw new ToolError('unknown_tool', `Unknown tool: ${name}`);
  }
}