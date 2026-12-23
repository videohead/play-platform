/**
 * Operator administration and dungeon-master surface (ADR-010).
 *
 * These routes exist so the MCP gateway can administer and narrate sessions
 * without inventing state of its own: every call lands on the same manager,
 * durable store and fanout that human clients use. Authorization is the
 * operator credential only; a participant token never reaches these routes,
 * and nothing here mutates authoritative game state. A dungeon master that
 * needs a state change submits an action or proposes an event like any
 * other actor.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  DIRECTIVE_KINDS,
  DIRECTIVE_TARGET_MAX,
  DIRECTIVE_VALUE_BYTES_MAX,
  SESSION_NOTICE_KINDS,
  SESSION_NOTICE_MESSAGE_MAX,
  type DirectiveKind,
  type Envelope,
  type GameDirective,
  type ParticipantRole,
  type SessionNotice,
  type SessionNoticeKind,
} from '@play-platform/contracts';
import { createOperatorTokenCheck } from './game-registration.js';
import type { DurableStore, EphemeralStore } from './store.js';
import type { SessionManager } from './manager.js';

const MAX_BODY_BYTES = 4096;
/**
 * Directives carry authored content (question sets, scenarios, story beats),
 * so they get their own ceiling instead of the 4 KiB that suits notices.
 */
const MAX_DIRECTIVE_BODY_BYTES = DIRECTIVE_VALUE_BYTES_MAX + 4096;
const PHASE_MAX = 64;
const NOTE_MAX = 500;

export interface AdminOptions {
  operatorToken?: string;
  durable: DurableStore;
  ephemeral: EphemeralStore;
  manager: SessionManager;
  newMessageId(): string;
}

async function readJsonBody(req: IncomingMessage, maxBytes = MAX_BODY_BYTES): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).byteLength;
    if (size > maxBytes) return { ok: false, status: 413, error: 'body_too_large' };
    chunks.push(chunk as Buffer);
  }
  if (size === 0) return { ok: true, body: {} };
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { ok: false, status: 400, error: 'malformed_body' };
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'malformed_body' };
  }
}

/**
 * Returns an http handler that answers /api/admin/* and reports whether it
 * claimed the request, matching the registration handler's contract.
 */
export function createAdminHandler(options: AdminOptions) {
  const authorized = createOperatorTokenCheck(options.operatorToken);
  const configured = Boolean(options.operatorToken);

  return async (req: IncomingMessage, res: ServerResponse): Promise<boolean> => {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (!path.startsWith('/api/admin/')) return false;

    const send = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify(body));
    };

    if (!configured) { send(503, { error: 'administration_disabled' }); return true; }
    if (!authorized(req.headers.authorization ?? '')) { send(401, { error: 'unauthorized' }); return true; }

    if (path === '/api/admin/sessions') {
      if (req.method !== 'GET') { send(405, { error: 'method_not_allowed' }); return true; }
      const sessions = await options.durable.listSessions();
      const rows = await Promise.all(sessions.map(async (s) => ({
        sessionId: s.sessionId,
        currentGameId: s.currentGameId,
        gameInstanceId: s.gameInstanceId,
        switchEpoch: s.switchEpoch,
        participants: (await options.durable.listParticipants(s.sessionId)).length,
        createdAt: s.createdAt,
      })));
      send(200, { sessions: rows });
      return true;
    }

    const sessionMatch = /^\/api\/admin\/session\/([^/]+)(\/kick|\/notice|\/directives|\/directive|\/agents|\/describe|\/legal-actions|\/simulate)?$/.exec(path);
    if (!sessionMatch) { send(404, { error: 'not_found' }); return true; }
    const sessionId = sessionMatch[1]!;
    const action = sessionMatch[2];
    const session = await options.durable.getSession(sessionId);
    if (!session) { send(404, { error: 'session_not_found' }); return true; }

    // Discovery: what the live game accepts right now. Read-only, so it
    // answers before the POST-only gate below.
    if (action === '/directives' && req.method === 'GET') {
      send(200, await options.manager.describeDirectives(sessionId));
      return true;
    }
    if (action === '/agents' && req.method === 'GET') {
      const participants = await options.durable.listParticipants(sessionId);
      send(200, {
        agents: participants
          .filter((p) => p.kind === 'agent')
          .map((p) => ({ participantId: p.participantId, role: p.role, joinedAt: p.joinedAt, ...(p.persona ? { persona: p.persona } : {}) })),
      });
      return true;
    }

    // --- shared description tree and forward model (ADR-012) ---
    // `participantId` selects whose seat the answer is written for; the
    // operator credential authorizes the call either way.
    const seatFor = async (id: unknown) => {
      if (typeof id !== 'string' || id.length === 0) return undefined;
      const seat = await options.durable.getParticipant(id);
      return seat && seat.sessionId === sessionId ? seat : undefined;
    };

    if (action === '/describe' && req.method === 'GET') {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const seat = await seatFor(url.searchParams.get('participantId'));
      send(200, await options.manager.describeGame(sessionId, seat));
      return true;
    }

    if (action === '/legal-actions' && req.method === 'GET') {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const seat = await seatFor(url.searchParams.get('participantId'));
      if (!seat) { send(400, { error: 'participant_required', message: 'Legal actions are per-seat; name a participant in this session.' }); return true; }
      const actions = await options.manager.legalActions(sessionId, seat);
      if (actions === undefined) {
        // Distinguish "this game does not report" from "nothing is legal":
        // an agent should fall back to the description tree, not conclude it
        // is stuck.
        send(200, { reported: false, note: `${session.currentGameId} does not report legal actions; read the description tree instead.` });
        return true;
      }
      send(200, { reported: true, participantId: seat.participantId, actions });
      return true;
    }

    if (!action && req.method === 'GET') {
      const participants = await options.durable.listParticipants(sessionId);
      send(200, {
        sessionId: session.sessionId,
        mediaRoomId: session.mediaRoomId,
        currentGameId: session.currentGameId,
        gameInstanceId: session.gameInstanceId,
        switchEpoch: session.switchEpoch,
        createdAt: session.createdAt,
        hostParticipantId: session.hostParticipantId,
        participants: participants.map((p) => ({
          participantId: p.participantId,
          role: p.role,
          kind: p.kind,
          ...(p.persona ? { persona: p.persona } : {}),
        })),
      });
      return true;
    }

    if (req.method !== 'POST') { send(405, { error: 'method_not_allowed' }); return true; }
    const parsedBody = await readJsonBody(req, action === '/directive' ? MAX_DIRECTIVE_BODY_BYTES : MAX_BODY_BYTES);
    if (!parsedBody.ok) { send(parsedBody.status, { error: parsedBody.error }); return true; }
    const body = parsedBody.body;

    if (action === '/simulate') {
      const seat = await seatFor(body['participantId']);
      if (!seat) { send(400, { error: 'participant_required', message: 'Simulation runs from a seat; name a participant in this session.' }); return true; }
      const actionType = body['actionType'];
      if (typeof actionType !== 'string' || actionType.length === 0) { send(400, { error: 'action_type_required' }); return true; }
      const result = await options.manager.simulateAction(sessionId, seat, session.gameInstanceId, {
        // The id is cosmetic here: a simulation is never recorded, so it can
        // never collide with a real action's dedupe entry.
        actionId: typeof body['actionId'] === 'string' ? body['actionId'] : `sim_${Date.now().toString(16)}`,
        type: actionType,
        payload: body['payload'],
      });
      send(200, result);
      return true;
    }

    if (action === '/directive') {
      const kind = body['kind'];
      if (typeof kind !== 'string' || !(DIRECTIVE_KINDS as readonly string[]).includes(kind)) {
        send(400, { error: 'invalid_kind', allowed: DIRECTIVE_KINDS });
        return true;
      }
      const target = body['target'];
      if (typeof target !== 'string' || target.trim().length === 0 || target.length > DIRECTIVE_TARGET_MAX) {
        send(400, { error: 'invalid_target', maxLength: DIRECTIVE_TARGET_MAX });
        return true;
      }
      if (body['value'] !== undefined && JSON.stringify(body['value']).length > DIRECTIVE_VALUE_BYTES_MAX) {
        send(413, { error: 'value_too_large', maxBytes: DIRECTIVE_VALUE_BYTES_MAX });
        return true;
      }
      const reason = body['reason'];
      if (reason !== undefined && (typeof reason !== 'string' || reason.length > NOTE_MAX)) {
        send(400, { error: 'invalid_reason', maxLength: NOTE_MAX });
        return true;
      }
      // Attribution is the host seat unless the operator names another one:
      // a directive is always traceable to a participant in the roster.
      const issuedBy = typeof body['issuedBy'] === 'string' ? body['issuedBy'] : session.hostParticipantId;
      const directive: GameDirective = {
        kind: kind as DirectiveKind,
        target,
        issuedBy,
        ...(body['value'] !== undefined ? { value: body['value'] } : {}),
        ...(typeof reason === 'string' ? { reason } : {}),
      };
      const outcome = await options.manager.applyDirective(sessionId, directive);
      if (!outcome.applied) {
        // A game that declines a target is a client mistake, not a server
        // fault: 409 keeps it distinct from an unknown session or bad JSON.
        send(outcome.error?.code === 'game_not_running' ? 409 : 422, {
          error: outcome.error?.code ?? 'directive_rejected',
          message: outcome.error?.message ?? 'The game refused the directive.',
          retryable: outcome.error?.retryable ?? false,
        });
        return true;
      }
      send(200, { applied: true, revision: outcome.revision, ...(outcome.summary ? { summary: outcome.summary } : {}) });
      return true;
    }

    if (action === '/agents') {
      const requestedRole = body['role'] ?? 'player';
      if (requestedRole !== 'player' && requestedRole !== 'observer') {
        send(400, { error: 'invalid_role', allowed: ['player', 'observer'] });
        return true;
      }
      try {
        const joined = await options.manager.addAgent(sessionId, {
          requestedRole: requestedRole as ParticipantRole,
          ...(body['persona'] !== undefined ? { persona: body['persona'] } : {}),
        });
        send(201, { participantId: joined.participantId, role: joined.role, token: joined.token });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'agent seating failed';
        const code = (err as { code?: string }).code ?? 'agent_seat_failed';
        send(code === 'session_not_found' ? 404 : 409, { error: code, message });
      }
      return true;
    }

    if (action === '/kick') {
      const participantId = body['participantId'];
      if (typeof participantId !== 'string' || participantId.length === 0) { send(400, { error: 'participant_id_required' }); return true; }
      const participant = await options.durable.getParticipant(participantId);
      if (!participant || participant.sessionId !== sessionId) { send(404, { error: 'participant_not_found' }); return true; }
      // Revokes the token and drops the socket; the participant must be
      // re-invited to return. Host removal is refused: it would strand the
      // session with no one able to switch games or admit players.
      if (participant.participantId === session.hostParticipantId) { send(409, { error: 'cannot_kick_host' }); return true; }
      await options.manager.leave(sessionId, participantId);
      // Drop the record so status and participant lists reflect the kick.
      await options.durable.removeParticipant(participantId);
      await options.manager.participantsChanged(sessionId);
      send(200, { kicked: true, participantId });
      return true;
    }

    if (action === '/notice') {
      const kind = body['kind'];
      if (typeof kind !== 'string' || !(SESSION_NOTICE_KINDS as readonly string[]).includes(kind)) {
        send(400, { error: 'invalid_kind', allowed: SESSION_NOTICE_KINDS });
        return true;
      }
      const from = typeof body['from'] === 'string' ? body['from'] : session.hostParticipantId;
      const notice: SessionNotice = { kind: kind as SessionNoticeKind, from, fromRole: 'host', at: new Date().toISOString() };

      if (kind === 'phase') {
        const phase = body['phase'];
        if (typeof phase !== 'string' || phase.trim().length === 0 || phase.length > PHASE_MAX || /[\r\n]/.test(phase)) {
          send(400, { error: 'invalid_phase' });
          return true;
        }
        notice.phase = phase;
        const note = body['note'];
        if (note !== undefined) {
          if (typeof note !== 'string' || note.length > NOTE_MAX) { send(400, { error: 'invalid_note' }); return true; }
          notice.note = note;
        }
      } else {
        const message = body['message'];
        if (typeof message !== 'string' || message.trim().length === 0 || message.length > SESSION_NOTICE_MESSAGE_MAX) {
          send(400, { error: 'invalid_message', maxLength: SESSION_NOTICE_MESSAGE_MAX });
          return true;
        }
        notice.message = message;
      }

      const envelope: Envelope = {
        protocol: 'play.session',
        protocolVersion: '0.1.0',
        type: 'session.notice',
        messageId: options.newMessageId(),
        sessionId,
        payload: notice,
      };
      options.ephemeral.fanout(sessionId, JSON.stringify(envelope));
      send(200, { delivered: true, notice });
      return true;
    }

    send(404, { error: 'not_found' });
    return true;
  };
}
