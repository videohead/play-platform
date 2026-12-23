/**
 * Signal Lost: a server-authoritative cooperative comms puzzle.
 *
 * One seat is the ENCODER: the runtime shows them a secret sequence of glyphs
 * and nothing else. Their only channel to the team is a budgeted stream of
 * `signal` actions, each carrying a single glyph index. The channel is lossy —
 * the server deterministically drops a fraction of transmitted glyphs (pure
 * function of seed, round and transmission slot) — so the encoder must choose
 * redundancy and the decoder must reconstruct from what actually landed.
 *
 * The other seat is the DECODER: they never see the secret. They see only the
 * glyphs that survived, and must submit a full reconstruction before the timer
 * expires. A wrong or missing reconstruction means the signal was lost.
 *
 * This runtime owns the secret, the drop pattern, the delivered tape, the guess,
 * the per-round score and the round lifecycle. A browser can display a glyph but
 * can never reveal the secret to a decoder, drop or un-drop a signal, or move a
 * score. The secret and the encoder's raw sent-tape are the private state: they
 * reach only the encoder's snapshot, never the public or the decoder's.
 */
import {
  type ActionContext,
  type GameAction,
  type GameRuntime,
  RuntimeActionError,
  RUNTIME_ERROR_CODES as E,
} from '@play-platform/contracts';

export const SIGNAL_LOST_MODULE_ID = 'org.play.signal-lost-runtime';

export const VOCAB = 6;
export const MAX_SEATS = 8;
export const MIN_SEATS = 2;
export const ROUNDS = 3;
export const TEAM_TARGET = 2; // perfect rounds needed to win the match together

const HZ = 20;
const ROUND_SECONDS = 45;
const DEADLINE = HZ * ROUND_SECONDS;
const DROP_EVERY = 3; // one in every three slots is lost (offset by seed+round)

/** Code grows one glyph each round; the budget is a little larger for redundancy. */
export function codeLength(round: number): number {
  return 3 + Math.min(2, round);
}
export function signalBudget(round: number): number {
  return codeLength(round) + 2;
}

export interface SignalSeat {
  id: string;
  /** Public: total glyph-positions this player decoded correctly across rounds. */
  decodeScore: number;
  /** Public: times this player served as encoder. */
  encodes: number;
}

interface TapeEntry {
  icon: number;
  delivered: boolean;
}

export interface RoundResult {
  round: number;
  decode: number;
  length: number;
  perfect: boolean;
  lost: boolean;
}

export interface SignalLostState {
  phase: 'lobby' | 'running' | 'scored' | 'finished';
  round: number;
  tick: number;
  startedAt: number;
  seats: SignalSeat[];
  encoderIdx: number;
  decoderIdx: number;
  /** Private: the secret code. Never leaves the encoder's snapshot. */
  code: number[];
  /** Private: every glyph sent plus whether it survived the channel. */
  tape: TapeEntry[];
  budget: number;
  roundResults: RoundResult[];
  teamScore: number;
  perfectRounds: number;
  teamWon: boolean;
  seed: string;
  seedHash: number;
}

export interface SignalLostPlayerSnapshot {
  phase: SignalLostState['phase'];
  round: number;
  tick: number;
  deadline: number;
  vocab: number;
  codeLength: number;
  budget: number;
  sentCount: number;
  lostCount: number;
  delivered: number[];
  encoderId: string | null;
  decoderId: string | null;
  players: Array<{ id: string; decodeScore: number; role: 'encoder' | 'decoder' | 'observer' }>;
  roundResults: RoundResult[];
  teamScore: number;
  perfectRounds: number;
  target: number;
  teamWon: boolean | null;
  /** Player views only: seat index of the requester, -1 for observers. */
  me: number;
  /** Encoder view only: the secret they must convey. null otherwise. */
  secret: number[] | null;
  /** Encoder view only: every glyph they sent (survived or not). omitted otherwise. */
  sent?: number[];
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  }
  return h >>> 0;
}

function lcg(next: number): number {
  return (Math.imul(next, 1664525) + 1013904223) >>> 0;
}

/** Deterministic secret code for a (seed, round) pair. */
function makeCode(seedHash: number, round: number, length: number): number[] {
  let value = lcg((seedHash ^ (0x9e3779b9 * (round + 1))) >>> 0);
  const code: number[] = [];
  for (let i = 0; i < length; i++) {
    value = lcg(value);
    code.push(value % VOCAB);
  }
  return code;
}

/**
 * Whether the transmission at `slot` in `round` reaches the team. Pure, so
 * replays and restores agree; offset by seed so different matches differ.
 */
export function slotDelivered(seedHash: number, round: number, slot: number): boolean {
  return ((slot + seedHash + round * 7) % DROP_EVERY) !== 0;
}

function seatOf(state: Readonly<SignalLostState>, actorId: string): number {
  return state.seats.findIndex((seat) => seat.id === actorId);
}

function roleOf(state: Readonly<SignalLostState>, index: number): 'encoder' | 'decoder' | 'observer' {
  if (state.phase === 'lobby') return 'observer';
  if (index === state.encoderIdx) return 'encoder';
  if (index === state.decoderIdx) return 'decoder';
  return 'observer';
}

/** Choose the encoder/decoder pair for a round, rotating across the roster. */
function rolesFor(round: number, count: number): { encoderIdx: number; decoderIdx: number } {
  if (count < 2) return { encoderIdx: -1, decoderIdx: -1 };
  return { encoderIdx: round % count, decoderIdx: (round + 1) % count };
}

function fail(code: string, message: string, retryable = false): never {
  throw new RuntimeActionError(code, message, retryable);
}

function beginRound(next: SignalLostState, round: number, startedAt: number): void {
  next.round = round;
  next.phase = 'running';
  next.tick = 0;
  next.startedAt = startedAt;
  next.code = makeCode(next.seedHash, round, codeLength(round));
  next.tape = [];
  next.budget = signalBudget(round);
  const roles = rolesFor(round, next.seats.length);
  next.encoderIdx = roles.encoderIdx;
  next.decoderIdx = roles.decoderIdx;
  const encoder = next.seats[roles.encoderIdx];
  if (encoder) encoder.encodes += 1;
}

function finishRound(next: SignalLostState, decode: number, lost: boolean): void {
  const length = codeLength(next.round);
  const perfect = !lost && decode === length;
  next.roundResults.push({ round: next.round, decode, length, perfect, lost });
  next.teamScore += decode;
  if (perfect) next.perfectRounds += 1;
  const decoder = next.seats[next.decoderIdx];
  if (decoder && !lost) decoder.decodeScore += decode;
  next.phase = 'scored';
}

function publicFields(s: Readonly<SignalLostState>) {
  const encoder = s.seats[s.encoderIdx];
  const decoder = s.seats[s.decoderIdx];
  const delivered = s.tape.filter((entry) => entry.delivered).map((entry) => entry.icon);
  return {
    phase: s.phase,
    round: s.round,
    tick: s.tick,
    deadline: DEADLINE,
    vocab: VOCAB,
    codeLength: codeLength(s.round),
    budget: s.budget,
    sentCount: s.tape.length,
    lostCount: s.tape.filter((entry) => !entry.delivered).length,
    delivered,
    encoderId: encoder ? encoder.id : null,
    decoderId: decoder ? decoder.id : null,
    players: s.seats.map((seat, index) => ({
      id: seat.id,
      decodeScore: seat.decodeScore,
      role: roleOf(s, index),
    })),
    roundResults: s.roundResults.map((entry) => ({ ...entry })),
    teamScore: s.teamScore,
    perfectRounds: s.perfectRounds,
    target: TEAM_TARGET,
    teamWon: s.phase === 'finished' ? s.teamWon : null,
  };
}

export function createSignalLostRuntime(now: () => number = Date.now): GameRuntime<SignalLostState> {
  return {
    async create({ seed }) {
      return {
        phase: 'lobby',
        round: 0,
        tick: 0,
        startedAt: 0,
        seats: [],
        encoderIdx: -1,
        decoderIdx: -1,
        code: [],
        tape: [],
        budget: signalBudget(0),
        roundResults: [],
        teamScore: 0,
        perfectRounds: 0,
        teamWon: false,
        seed,
        seedHash: hashSeed(seed),
      };
    },

    async validateAction(action: GameAction, actor: ActionContext, state: Readonly<SignalLostState>) {
      const body = action.payload;
      const objectBody =
        body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;

      if (action.type === 'join') {
        if (!actor.grantedScopes.has('game.action.submit')) fail(E.missingScope, 'Player access is required to join.');
        if (state.phase !== 'lobby') fail(E.gameNotRunning, 'The match has already started.');
        if (seatOf(state, actor.actorId) >= 0) fail(E.invalidPayload, 'You are already on the team.');
        if (state.seats.length >= MAX_SEATS) fail(E.gameNotRunning, 'The team is full.');
        return;
      }
      if (action.type === 'leave') {
        if (!actor.grantedScopes.has('game.action.submit')) fail(E.missingScope, 'Player access is required to leave.');
        if (state.phase !== 'lobby') fail(E.gameNotRunning, 'You cannot leave once the match has started.');
        if (seatOf(state, actor.actorId) < 0) fail(E.invalidPayload, 'You are not on the team.');
        return;
      }
      if (action.type === 'start') {
        if (!actor.grantedScopes.has('session.game.switch')) fail(E.missingScope, 'Only the host starts the match.');
        if (state.phase !== 'lobby') fail(E.gameNotRunning, 'The match is already running.');
        if (state.seats.length < MIN_SEATS) fail(E.gameNotRunning, `You need at least ${MIN_SEATS} players to start.`, true);
        return;
      }
      if (action.type === 'signal') {
        if (!actor.grantedScopes.has('game.action.submit')) fail(E.missingScope, 'Player access is required to signal.');
        if (state.phase !== 'running') fail(E.gameNotRunning, 'No round is running.');
        if (!objectBody) fail(E.invalidPayload, 'Expected a signal object.');
        if (actor.actorId !== state.seats[state.encoderIdx]?.id) fail(E.missingScope, 'Only the encoder can transmit signals.');
        if (objectBody['round'] !== state.round) fail(E.invalidPayload, 'This round has already changed.');
        const icon = objectBody['icon'];
        if (typeof icon !== 'number' || !Number.isInteger(icon) || icon < 0 || icon >= VOCAB) {
          fail(E.invalidPayload, `A signal must be a glyph index from 0 to ${VOCAB - 1}.`);
        }
        if (state.tape.length >= state.budget) fail(E.gameNotRunning, 'The signal budget for this round is spent.');
        if (Object.keys(objectBody).some((key) => key !== 'round' && key !== 'icon')) fail(E.invalidPayload, 'Unexpected signal field.');
        return;
      }
      if (action.type === 'guess') {
        if (!actor.grantedScopes.has('game.action.submit')) fail(E.missingScope, 'Player access is required to guess.');
        if (state.phase !== 'running') fail(E.gameNotRunning, 'No round is running.');
        if (!objectBody) fail(E.invalidPayload, 'Expected a guess object.');
        if (actor.actorId !== state.seats[state.decoderIdx]?.id) fail(E.missingScope, 'Only the decoder can reconstruct the signal.');
        if (objectBody['round'] !== state.round) fail(E.invalidPayload, 'This round has already changed.');
        const code = objectBody['code'];
        if (!Array.isArray(code) || code.length !== codeLength(state.round)) {
          fail(E.invalidPayload, `The reconstruction must be exactly ${codeLength(state.round)} glyphs.`);
        }
        for (const glyph of code as unknown[]) {
          if (typeof glyph !== 'number' || !Number.isInteger(glyph) || glyph < 0 || glyph >= VOCAB) {
            fail(E.invalidPayload, `Each glyph must be an index from 0 to ${VOCAB - 1}.`);
          }
        }
        if (Object.keys(objectBody).some((key) => key !== 'round' && key !== 'code')) fail(E.invalidPayload, 'Unexpected guess field.');
        return;
      }
      if (action.type === 'next') {
        if (!actor.grantedScopes.has('session.game.switch')) fail(E.missingScope, 'Only the host advances the match.');
        if (state.phase !== 'scored') fail(E.gameNotRunning, 'No completed round to advance from.');
        return;
      }
      throw new RuntimeActionError(E.unknownActionType, `Unknown Signal Lost action: ${action.type}`, false);
    },

    async applyAction(action: GameAction, actor: ActionContext, state: Readonly<SignalLostState>) {
      const next = structuredClone(state) as SignalLostState;
      const body = (action.payload ?? {}) as Record<string, unknown>;

      if (action.type === 'join') {
        next.seats.push({ id: actor.actorId, decodeScore: 0, encodes: 0 });
        return next;
      }
      if (action.type === 'leave') {
        next.seats = next.seats.filter((seat) => seat.id !== actor.actorId);
        return next;
      }
      if (action.type === 'start') {
        beginRound(next, 0, now());
        return next;
      }
      if (action.type === 'signal') {
        const icon = body['icon'] as number;
        next.tape.push({ icon, delivered: slotDelivered(next.seedHash, next.round, next.tape.length) });
        return next;
      }
      if (action.type === 'guess') {
        const guess = body['code'] as number[];
        let decode = 0;
        for (let i = 0; i < guess.length; i++) if (guess[i] === next.code[i]) decode += 1;
        finishRound(next, decode, false);
        return next;
      }
      // 'next'
      const upcoming = next.round + 1;
      if (upcoming >= ROUNDS) {
        next.phase = 'finished';
        next.teamWon = next.perfectRounds >= TEAM_TARGET;
      } else {
        beginRound(next, upcoming, now());
      }
      return next;
    },

    async advanceTime(state: Readonly<SignalLostState>) {
      if (state.phase !== 'running') return undefined;
      const target = Math.min(DEADLINE, Math.floor(((now() - state.startedAt) * HZ) / 1000));
      if (target <= state.tick) return undefined;
      const next = structuredClone(state) as SignalLostState;
      next.tick = target;
      if (next.tick >= DEADLINE) {
        finishRound(next, 0, true); // the signal never got through in time
      }
      return next;
    },

    async snapshot(state: Readonly<SignalLostState>) {
      // Public/replay view: the secret and the raw sent-tape are absent.
      return { ...publicFields(state), me: -1, secret: null };
    },

    async snapshotForPlayer(state: Readonly<SignalLostState>, actor: ActionContext): Promise<SignalLostPlayerSnapshot> {
      const me = actor.grantedScopes.has('game.action.submit') ? seatOf(state, actor.actorId) : -1;
      const isEncoder = me >= 0 && me === state.encoderIdx && state.phase === 'running';
      const view: SignalLostPlayerSnapshot = {
        ...publicFields(state),
        me,
        secret: isEncoder ? [...state.code] : null,
      };
      if (isEncoder) view.sent = state.tape.map((entry) => entry.icon);
      return view;
    },

    async restore(saved: unknown) {
      const candidate = saved as SignalLostState | null;
      if (
        !candidate ||
        typeof candidate !== 'object' ||
        !Array.isArray(candidate.seats) ||
        !Array.isArray(candidate.code) ||
        !Array.isArray(candidate.tape) ||
        !Number.isInteger(candidate.seedHash)
      ) {
        fail(E.internal, 'A private Signal Lost checkpoint is required.');
      }
      return structuredClone(candidate) as SignalLostState;
    },

    async shutdown() {
      // No timers or sockets are held; the session clock owns the tick.
    },
  };
}

export const signalLostRuntime = createSignalLostRuntime();
export default signalLostRuntime;
