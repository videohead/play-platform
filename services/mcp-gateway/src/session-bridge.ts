/**
 * Live bridge from MCP tools to the session service (MCP-002 host
 * integration). The gateway still holds no authority of its own: play tools
 * run over a real participant WebSocket so actions take the same validated
 * path as a browser, and administration calls the operator HTTP surface.
 *
 * Without SESSION_SERVICE_URL the gateway keeps its standalone read-only
 * bridge; this module is what turns declared tools into working ones.
 */
import type { DirectiveSpec, Envelope, GameDescription, GameDirective, GameSnapshot } from '@play-platform/contracts';
import type { BridgeParticipant, PlatformBridge } from './tools.js';

const JOIN_TIMEOUT_MS = 10_000;
const ACTION_TIMEOUT_MS = 10_000;

export interface SessionBridgeOptions {
  /** Base URL of the session service, e.g. http://session:8940. */
  baseUrl: string;
  /** Operator credential for /api/admin/* and /api/games/*. */
  operatorToken?: string;
  fetchImpl?: typeof fetch;
  /** Injectable for tests; defaults to the Node 22 global WebSocket. */
  webSocketImpl?: typeof WebSocket;
}

interface AgentConnection {
  socket: WebSocket;
  participantId: string;
  gameInstanceId: string;
  latest?: GameSnapshot;
  pending: Map<string, (env: Envelope) => void>;
}

function wsUrl(baseUrl: string): string {
  return `${baseUrl.replace(/^http/, 'ws').replace(/\/$/, '')}/ws`;
}

/**
 * One WebSocket per joined agent participant, keyed by session. Snapshots are
 * cached from the same fanout a browser receives, so `play_game_get_state`
 * reports what the session actually broadcast rather than a second view
 * assembled by the gateway.
 */
export class SessionServiceBridge implements PlatformBridge {
  private connections = new Map<string, AgentConnection>();
  /** Director-seated agents, keyed by participant id rather than session. */
  private agents = new Map<string, AgentConnection>();
  private readonly fetchImpl: typeof fetch;
  private readonly WebSocketImpl: typeof WebSocket;

  constructor(private readonly options: SessionBridgeOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.WebSocketImpl = options.webSocketImpl ?? WebSocket;
  }

  private url(path: string): string {
    return `${this.options.baseUrl.replace(/\/$/, '')}${path}`;
  }

  private async request(path: string, init: RequestInit = {}): Promise<{ status: number; body: unknown }> {
    const headers: Record<string, string> = { accept: 'application/json', ...(init.headers as Record<string, string> | undefined) };
    if (this.options.operatorToken) headers['authorization'] = `Bearer ${this.options.operatorToken}`;
    if (init.body !== undefined) headers['content-type'] = 'application/json';
    const response = await this.fetchImpl(this.url(path), { ...init, headers });
    const text = await response.text();
    let body: unknown = undefined;
    if (text.length > 0) {
      try { body = JSON.parse(text); } catch { body = text; }
    }
    return { status: response.status, body };
  }

  private static problem(body: unknown, fallback: string): string {
    if (body && typeof body === 'object') {
      const record = body as Record<string, unknown>;
      const parts = [record['error'], record['message']].filter((v) => typeof v === 'string');
      if (parts.length > 0) return parts.join(': ');
      return JSON.stringify(body);
    }
    return fallback;
  }

  // --- session and play ------------------------------------------------------

  async getSession(sessionId: string): Promise<{ sessionId: string; mediaRoomId: string; currentGameId: string; gameInstanceId: string } | undefined> {
    const { status, body } = await this.request(`/api/session/${encodeURIComponent(sessionId)}`);
    if (status !== 200 || !body || typeof body !== 'object') return undefined;
    return body as { sessionId: string; mediaRoomId: string; currentGameId: string; gameInstanceId: string };
  }

  async joinAsAgent(sessionId: string, inviteToken: string): Promise<BridgeParticipant> {
    const { status, body } = await this.request(`/api/session/${encodeURIComponent(sessionId)}/join`, {
      method: 'POST',
      body: JSON.stringify({ inviteToken, kind: 'agent' }),
    });
    if (status !== 200) throw new Error(SessionServiceBridge.problem(body, 'join rejected'));
    const joined = body as { participantId: string; role: 'host' | 'player' | 'observer'; token: string };
    const session = await this.getSession(sessionId);
    if (!session) throw new Error('session disappeared during join');
    await this.connect(sessionId, joined.participantId, joined.token, session.gameInstanceId);
    const { SCOPE_BY_ROLE } = await import('@play-platform/contracts');
    return {
      participantId: joined.participantId,
      sessionId,
      role: joined.role,
      kind: 'agent',
      scopes: SCOPE_BY_ROLE[joined.role],
    };
  }

  /**
   * Opens the participant socket and resolves once the session accepts it.
   *
   * `registry`/`key` decide where the live connection is filed: the calling
   * token's own seat is keyed by session, while seated agents are keyed by
   * their participant id so one session can run several of them at once.
   */
  private connect(
    sessionId: string,
    participantId: string,
    participantToken: string,
    gameInstanceId: string,
    registry: Map<string, AgentConnection> = this.connections,
    key: string = sessionId,
  ): Promise<void> {
    const socket = new this.WebSocketImpl(wsUrl(this.options.baseUrl));
    const connection: AgentConnection = { socket, participantId, gameInstanceId, pending: new Map() };
    registry.set(key, connection);

    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('session.join timed out')), JOIN_TIMEOUT_MS);
      let joined = false;

      socket.addEventListener('message', (event: MessageEvent) => {
        let envelope: Envelope;
        try { envelope = JSON.parse(String(event.data)) as Envelope; } catch { return; }
        if (envelope.type === 'session.joined') {
          joined = true;
          connection.gameInstanceId = envelope.payload.gameInstanceId;
          clearTimeout(timer);
          resolve();
          return;
        }
        if (envelope.type === 'game.state.snapshot') {
          connection.latest = envelope.payload;
          return;
        }
        if (envelope.type === 'game.action.receipt') {
          connection.pending.get(envelope.payload.actionId)?.(envelope);
          connection.pending.delete(envelope.payload.actionId);
          return;
        }
        if (envelope.type === 'session.error' && !joined) {
          clearTimeout(timer);
          reject(new Error(`${envelope.payload.code}: ${envelope.payload.message}`));
        }
      });
      socket.addEventListener('error', () => {
        if (!joined) { clearTimeout(timer); reject(new Error('session socket failed')); }
      });
      socket.addEventListener('close', () => {
        if (registry.get(key) === connection) registry.delete(key);
      });
      socket.addEventListener('open', () => {
        const join: Envelope = {
          protocol: 'play.session',
          protocolVersion: '0.1.0',
          type: 'session.join',
          messageId: `msg_join_${Date.now().toString(16)}`,
          sessionId,
          payload: { participantToken },
        };
        socket.send(JSON.stringify(join));
      });
    });
  }

  private require(sessionId: string): AgentConnection {
    const connection = this.connections.get(sessionId);
    if (!connection) throw new Error('Join the session with play_session_join before using session-bound tools.');
    return connection;
  }

  async leave(sessionId: string, participantId: string): Promise<void> {
    const connection = this.connections.get(sessionId);
    connection?.socket.close();
    this.connections.delete(sessionId);
    // Closing the socket frees the connection; the seat is released by the
    // operator surface so the roster updates for everyone else too.
    await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/kick`, {
      method: 'POST',
      body: JSON.stringify({ participantId }),
    });
  }

  async listGames(): Promise<{ id: string; version: string; agentRoles: string[] }[]> {
    const { status, body } = await this.request('/api/games');
    if (status !== 200 || !Array.isArray(body)) return [];
    return (body as { id: string; version: string; capabilities?: { agentRoles?: string[] } }[]).map((m) => ({
      id: m.id,
      version: m.version,
      agentRoles: m.capabilities?.agentRoles ?? [],
    }));
  }

  async getCapabilities(sessionId: string): Promise<unknown> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error('session not found');
    const { body } = await this.request('/api/games');
    const manifests = Array.isArray(body) ? (body as { id: string }[]) : [];
    return manifests.find((m) => m.id === session.currentGameId) ?? { id: session.currentGameId };
  }

  async getState(sessionId: string, sinceRevision?: number): Promise<unknown> {
    const connection = this.require(sessionId);
    const snapshot = connection.latest;
    if (!snapshot) return { gameInstanceId: connection.gameInstanceId, revision: 0, state: null, pending: true };
    if (sinceRevision !== undefined && snapshot.revision <= sinceRevision) {
      return { gameInstanceId: snapshot.gameInstanceId, revision: snapshot.revision, unchanged: true };
    }
    return snapshot;
  }

  async submitAction(input: {
    sessionId: string;
    participant: BridgeParticipant;
    gameInstanceId: string;
    actionId: string;
    actionType: string;
    payload: unknown;
    expectedRevision?: number;
  }): Promise<{ status: 'accepted' | 'rejected'; revision?: number; error?: { code: string; message: string; retryable: boolean } }> {
    return SessionServiceBridge.sendAction(this.require(input.sessionId), input);
  }

  /**
   * Sends one action over a specific participant's socket and awaits its
   * receipt. Identity rides on the socket, so the session attributes the
   * action to whichever seat owns `connection` and never to the caller.
   */
  private static async sendAction(
    connection: AgentConnection,
    input: { sessionId: string; actionId: string; actionType: string; payload: unknown; gameInstanceId?: string; expectedRevision?: number },
  ): Promise<{ status: 'accepted' | 'rejected'; revision?: number; error?: { code: string; message: string; retryable: boolean } }> {
    const envelope: Envelope = {
      protocol: 'play.session',
      protocolVersion: '0.1.0',
      type: 'game.action.submit',
      messageId: `msg_act_${input.actionId}`,
      sessionId: input.sessionId,
      payload: {
        actionId: input.actionId,
        type: input.actionType,
        payload: input.payload,
        gameInstanceId: input.gameInstanceId || connection.gameInstanceId,
        ...(input.expectedRevision !== undefined ? { expectedRevision: input.expectedRevision } : {}),
      },
    };

    const receipt = await new Promise<Envelope | undefined>((resolve) => {
      const timer = setTimeout(() => { connection.pending.delete(input.actionId); resolve(undefined); }, ACTION_TIMEOUT_MS);
      connection.pending.set(input.actionId, (env) => { clearTimeout(timer); resolve(env); });
      connection.socket.send(JSON.stringify(envelope));
    });

    if (!receipt || receipt.type !== 'game.action.receipt') {
      return { status: 'rejected', error: { code: 'no_receipt', message: 'The session did not acknowledge the action.', retryable: true } };
    }
    const { status, revision, error } = receipt.payload;
    return { status, ...(revision !== undefined ? { revision } : {}), ...(error ? { error } : {}) };
  }

  async sendMessage(sessionId: string, participant: BridgeParticipant, message: string, visibility: 'session' | 'orchestrator'): Promise<{ delivered: boolean }> {
    if (visibility === 'orchestrator') return { delivered: true };
    const { status } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/notice`, {
      method: 'POST',
      body: JSON.stringify({ kind: 'message', message, from: participant.participantId }),
    });
    return { delivered: status === 200 };
  }

  async proposeEvent(sessionId: string, participant: BridgeParticipant, eventType: string, payload: unknown, reason: string): Promise<{ proposed: boolean; error?: string }> {
    // Proposals are narration until a host acts on them: they reach the
    // session as a notice and never touch authoritative state.
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/notice`, {
      method: 'POST',
      body: JSON.stringify({ kind: 'message', from: participant.participantId, message: `Proposed ${eventType}: ${reason} ${JSON.stringify(payload ?? null)}`.slice(0, 4000) }),
    });
    return status === 200 ? { proposed: true } : { proposed: false, error: SessionServiceBridge.problem(body, 'proposal rejected') };
  }

  async requestSwitch(sessionId: string, participant: BridgeParticipant, targetGameId: string, reason: string): Promise<{ requested: boolean; error?: string }> {
    const connection = this.connections.get(sessionId);
    if (!connection) return { requested: false, error: 'Join the session before requesting a switch.' };
    const envelope: Envelope = {
      protocol: 'play.session',
      protocolVersion: '0.1.0',
      type: 'game.switch.request',
      messageId: `msg_switch_${Date.now().toString(16)}`,
      sessionId,
      payload: { targetGameId, reason },
    };
    connection.socket.send(JSON.stringify(envelope));
    return { requested: true };
  }

  // --- operator administration -----------------------------------------------

  async getRequirements(): Promise<unknown> {
    const [requirements, conformance] = await Promise.all([
      this.request('/api/games/requirements'),
      this.request('/api/games/conformance'),
    ]);
    return { requirements: requirements.body, conformance: conformance.body };
  }

  async createGame(input: { directory: string; title: string; description: string }): Promise<{ created?: unknown; error?: string }> {
    const { status, body } = await this.request('/api/games/scaffold', { method: 'POST', body: JSON.stringify(input) });
    if (status !== 201) return { error: SessionServiceBridge.problem(body, `scaffold failed with status ${status}`) };
    return { created: body };
  }

  async registerGame(directory: string): Promise<{ game?: unknown; error?: string }> {
    const { status, body } = await this.request('/api/games', { method: 'POST', body: JSON.stringify({ directory }) });
    if (status !== 201) return { error: SessionServiceBridge.problem(body, `registration failed with status ${status}`) };
    return { game: (body as { game?: unknown }).game };
  }

  async reloadCatalog(): Promise<{ games?: string[]; problems?: { directory: string; reason: string }[] }> {
    const { body } = await this.request('/api/games/reload', { method: 'POST', body: JSON.stringify({}) });
    return (body ?? {}) as { games?: string[]; problems?: { directory: string; reason: string }[] };
  }

  async listSessions(): Promise<{ sessionId: string; currentGameId: string; participants: number; createdAt: string }[]> {
    const { status, body } = await this.request('/api/admin/sessions');
    if (status !== 200) throw new Error(SessionServiceBridge.problem(body, 'session listing failed'));
    return (body as { sessions?: { sessionId: string; currentGameId: string; participants: number; createdAt: string }[] }).sessions ?? [];
  }

  async sessionStatus(sessionId: string): Promise<unknown> {
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}`);
    if (status !== 200) return undefined;
    return body;
  }

  async kickParticipant(sessionId: string, participantId: string): Promise<{ kicked: boolean; error?: string }> {
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/kick`, {
      method: 'POST',
      body: JSON.stringify({ participantId }),
    });
    if (status !== 200) return { kicked: false, error: SessionServiceBridge.problem(body, `kick failed with status ${status}`) };
    return { kicked: true };
  }

  // --- dungeon master ---------------------------------------------------------

  async dmBroadcast(sessionId: string, participant: BridgeParticipant, message: string): Promise<{ delivered: boolean; error?: string }> {
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/notice`, {
      method: 'POST',
      body: JSON.stringify({ kind: 'dm-broadcast', message, from: participant.participantId }),
    });
    if (status !== 200) return { delivered: false, error: SessionServiceBridge.problem(body, `broadcast failed with status ${status}`) };
    return { delivered: true };
  }

  async dmSetPhase(sessionId: string, participant: BridgeParticipant, phase: string, note?: string): Promise<{ set: boolean; error?: string }> {
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/notice`, {
      method: 'POST',
      body: JSON.stringify({ kind: 'phase', phase, from: participant.participantId, ...(note !== undefined ? { note } : {}) }),
    });
    if (status !== 200) return { set: false, error: SessionServiceBridge.problem(body, `phase failed with status ${status}`) };
    return { set: true };
  }

  // --- description tree and forward model (ADR-012) ---------------------------

  /**
   * The caller's own seat is used when it has joined, so the tree reports
   * legal actions for that seat; otherwise the session answers generically.
   */
  async describeGame(sessionId: string, participant: BridgeParticipant): Promise<GameDescription> {
    const seat = this.connections.get(sessionId)?.participantId ?? (participant.sessionId === sessionId ? participant.participantId : undefined);
    const query = seat ? `?participantId=${encodeURIComponent(seat)}` : '';
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/describe${query}`);
    if (status !== 200) throw new Error(SessionServiceBridge.problem(body, `description failed with status ${status}`));
    return body as GameDescription;
  }

  async legalActions(sessionId: string, participantId: string): Promise<{ reported: boolean; actions?: string[]; note?: string }> {
    const seat = this.agents.get(participantId)?.participantId ?? this.connections.get(sessionId)?.participantId ?? participantId;
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/legal-actions?participantId=${encodeURIComponent(seat)}`);
    if (status !== 200) {
      return { reported: false, note: SessionServiceBridge.problem(body, `legal actions failed with status ${status}`) };
    }
    return body as { reported: boolean; actions?: string[]; note?: string };
  }

  async simulateAction(input: { sessionId: string; participantId: string; actionType: string; payload: unknown }): Promise<unknown> {
    // Simulation needs a real seat: scopes and per-player visibility are what
    // make the answer meaningful, so fall back to the caller's own socket.
    const seat = this.agents.get(input.participantId)?.participantId ?? this.connections.get(input.sessionId)?.participantId ?? input.participantId;
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(input.sessionId)}/simulate`, {
      method: 'POST',
      body: JSON.stringify({ participantId: seat, actionType: input.actionType, payload: input.payload }),
    });
    if (status !== 200) throw new Error(SessionServiceBridge.problem(body, `simulation failed with status ${status}`));
    return body;
  }

  // --- live direction (ADR-011) ----------------------------------------------

  async describeDirectives(sessionId: string): Promise<{ gameId: string; gameInstanceId: string; directives: DirectiveSpec[] }> {
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/directives`);
    if (status !== 200) throw new Error(SessionServiceBridge.problem(body, `directive discovery failed with status ${status}`));
    return body as { gameId: string; gameInstanceId: string; directives: DirectiveSpec[] };
  }

  async applyDirective(
    sessionId: string,
    participant: BridgeParticipant,
    directive: Omit<GameDirective, 'issuedBy'>,
  ): Promise<{ applied: boolean; revision?: number; summary?: string; error?: { code: string; message: string } }> {
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/directive`, {
      method: 'POST',
      body: JSON.stringify({ ...directive, issuedBy: participant.participantId }),
    });
    if (status !== 200) {
      const record = (body ?? {}) as { error?: string; message?: string };
      return {
        applied: false,
        error: { code: record.error ?? 'directive_rejected', message: record.message ?? SessionServiceBridge.problem(body, `directive failed with status ${status}`) },
      };
    }
    return body as { applied: boolean; revision?: number; summary?: string };
  }

  // --- agentic seating --------------------------------------------------------

  /**
   * Seats an agent and opens its own participant socket, so the gateway can
   * act for it later. The socket is what makes the seat usable: without it
   * the agent would appear in the roster but could never move.
   */
  async addAgentPlayer(
    sessionId: string,
    input: { role: 'player' | 'observer'; persona?: { displayName: string; icon: string } },
  ): Promise<{ participantId: string; role: string; error?: string }> {
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/agents`, {
      method: 'POST',
      body: JSON.stringify({ role: input.role, ...(input.persona ? { persona: input.persona } : {}) }),
    });
    if (status !== 201) {
      return { participantId: '', role: input.role, error: SessionServiceBridge.problem(body, `agent seating failed with status ${status}`) };
    }
    const seated = body as { participantId: string; role: string; token: string };
    const session = await this.getSession(sessionId);
    if (!session) return { participantId: seated.participantId, role: seated.role, error: 'session disappeared during seating' };
    try {
      await this.connect(sessionId, seated.participantId, seated.token, session.gameInstanceId, this.agents, seated.participantId);
    } catch (err) {
      return { participantId: seated.participantId, role: seated.role, error: err instanceof Error ? err.message : 'agent socket failed' };
    }
    return { participantId: seated.participantId, role: seated.role };
  }

  async listAgents(sessionId: string): Promise<{ participantId: string; role: string; persona?: unknown }[]> {
    const { status, body } = await this.request(`/api/admin/session/${encodeURIComponent(sessionId)}/agents`);
    if (status !== 200) return [];
    return (body as { agents?: { participantId: string; role: string; persona?: unknown }[] }).agents ?? [];
  }

  async submitAgentAction(input: {
    sessionId: string;
    agentId: string;
    actionId: string;
    actionType: string;
    payload: unknown;
    expectedRevision?: number;
  }): Promise<{ status: 'accepted' | 'rejected'; revision?: number; error?: { code: string; message: string; retryable: boolean } }> {
    const connection = this.agents.get(input.agentId);
    if (!connection) {
      return {
        status: 'rejected',
        error: { code: 'unknown_agent', message: 'No seated agent with that id. Seat one with play_agent_add_player first.', retryable: false },
      };
    }
    return SessionServiceBridge.sendAction(connection, input);
  }

  /** Closes every agent socket; used on gateway shutdown. */
  closeAll(): void {
    for (const connection of this.connections.values()) connection.socket.close();
    this.connections.clear();
    for (const connection of this.agents.values()) connection.socket.close();
    this.agents.clear();
  }
}
