import { randomInt } from 'node:crypto';
import { type ActionContext, type GameRuntime, RuntimeActionError, RUNTIME_ERROR_CODES as E } from '@play-platform/contracts';
import { prompts } from './deck.js';

export const CHARADES_MODULE_ID = 'org.little-games.charades-runtime';
export interface CharadesState {
  phase: 'idle' | 'playing' | 'reveal';
  turn: number;
  deadline: number;
  actor: string | null;
  prompt: string;
  deck: string[];
  players: Array<{ id: string; points: number }>;
  guesses: Record<string, string>;
  winner: string | null;
  reason: string;
  /** Round length, retunable mid-session by a director. */
  roundSeconds: number;
}

const DEFAULT_ROUND_SECONDS = 60;

/** Shared validation for the prompt lists carried by content directives. */
function readPrompts(value: unknown): string[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 80) invalid('Use 1-80 prompts.');
  const cleaned = value.map(prompt => {
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 100) invalid('Each prompt must be 1-100 characters.');
    return prompt.trim();
  });
  return cleaned;
}
export interface CharadesView {
  phase: CharadesState['phase']; turn: number; deadline: number; actor: string | null;
  players: CharadesState['players']; guesses: Record<string, string>; winner: string | null;
  reason: string; prompt?: string;
}
const normalize = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
function invalid(message: string): never { throw new RuntimeActionError(E.invalidPayload, message, false); }
function finish(state: CharadesState, reason: string, winner: string | null = null): CharadesState {
  const next = structuredClone(state);
  next.phase = 'reveal'; next.reason = reason; next.winner = winner;
  if (winner !== null) for (const player of next.players) if (player.id === winner || player.id === next.actor) player.points++;
  return next;
}
function view(state: Readonly<CharadesState>, actor?: ActionContext): CharadesView {
  return {
    phase: state.phase, turn: state.turn, deadline: state.deadline, actor: state.actor,
    players: structuredClone(state.players), guesses: structuredClone(state.guesses), winner: state.winner, reason: state.reason,
    ...(state.phase === 'reveal' || (actor?.actorId === state.actor && actor.grantedScopes.has('game.action.submit')) ? { prompt: state.prompt } : {}),
  };
}
export function createCharadesRuntime(now: () => number = Date.now, choose: (max: number) => number = randomInt): GameRuntime<CharadesState> {
  return {
    async create() { return { phase: 'idle', turn: 0, deadline: 0, actor: null, prompt: '', deck: [...prompts], players: [], guesses: {}, winner: null, reason: '', roundSeconds: DEFAULT_ROUND_SECONDS }; },
    async validateAction(action, actor, state) {
      if (!actor.grantedScopes.has('game.action.submit')) throw new RuntimeActionError(E.missingScope, 'Player access required.', false);
      if (!['ready', 'next', 'guess', 'pass', 'award', 'deck', 'leave'].includes(action.type)) throw new RuntimeActionError(E.unknownActionType, 'Unknown charades action.', false);
      const seated = state.players.some(player => player.id === actor.actorId);
      if (action.type === 'ready') {
        if (seated) return;
        if (state.phase === 'playing' || state.players.length >= 5) invalid('Take a seat between rounds; maximum five players.');
        return;
      }
      if (action.type === 'leave') { if (!seated) invalid('You do not have a seat.'); return; }
      if (!action.payload || typeof action.payload !== 'object' || Array.isArray(action.payload)) invalid('Invalid action payload.');
      const payload = action.payload as { turn?: number; text?: string; playerId?: string; prompts?: unknown };
      if (payload.turn !== state.turn) invalid('This round has changed.');
      if (action.type === 'next' || action.type === 'deck') {
        if (!actor.grantedScopes.has('session.game.switch')) throw new RuntimeActionError(E.missingScope, 'Only the session host controls rounds and decks.', false);
        if (state.phase === 'playing') invalid('Wait for the current round to end.');
        if (action.type === 'next' && !state.players.length) invalid('At least one player must take a seat.');
        if (action.type === 'deck' && (!Array.isArray(payload.prompts) || payload.prompts.length < 1 || payload.prompts.length > 80
          || payload.prompts.some(prompt => typeof prompt !== 'string' || !prompt.trim() || prompt.length > 100))) invalid('Use 1-80 prompts, each 1-100 characters.');
        return;
      }
      if (!seated || state.phase !== 'playing' || now() >= state.deadline) invalid('This round is closed to your action.');
      if (action.type === 'guess') {
        if (actor.actorId === state.actor) invalid('The actor cannot guess their own prompt.');
        if (typeof payload.text !== 'string' || !normalize(payload.text) || payload.text.length > 100) invalid('Enter a guess of 1-100 characters.');
      } else {
        if (actor.actorId !== state.actor) invalid('Only the current actor can pass or award a guess.');
        if (action.type === 'award' && (!state.players.some(player => player.id === payload.playerId)
          || (state.players.length > 1 && payload.playerId === actor.actorId))) invalid('Choose another seated player.');
      }
    },
    async applyAction(action, actor, state) {
      const next: CharadesState = structuredClone(state);
      const payload = action.payload as { text?: string; playerId?: string; prompts?: string[] };
      switch (action.type) {
        case 'ready': if (!next.players.some(player => player.id === actor.actorId)) next.players.push({ id: actor.actorId, points: 0 }); break;
        case 'leave':
          next.players = next.players.filter(player => player.id !== actor.actorId);
          delete next.guesses[actor.actorId];
          if (next.phase === 'playing' && next.actor === actor.actorId) return finish(next, 'Actor left');
          break;
        case 'deck': next.deck = [...new Set(payload.prompts!.map(prompt => prompt.trim()))]; break;
        case 'next':
          next.actor = next.players[next.turn % next.players.length]!.id;
          next.turn++; next.phase = 'playing'; next.deadline = now() + next.roundSeconds * 1000;
          next.prompt = next.deck[choose(next.deck.length)]!;
          next.guesses = {}; next.winner = null; next.reason = '';
          break;
        case 'guess':
          next.guesses = { ...next.guesses, [actor.actorId]: payload.text!.trim() };
          if (normalize(payload.text!) === normalize(next.prompt)) return finish(next, 'Got it', actor.actorId);
          break;
        case 'pass': return finish(next, 'Passed');
        case 'award': return finish(next, 'Got it', payload.playerId!);
      }
      return next;
    },
    async snapshot(state) { return view(state); },
    async snapshotForPlayer(state, actor) { return view(state, actor); },
    async describe() {
      return {
        title: 'Charades',
        objective: 'One seated player acts out a secret prompt while the others race to guess it. The actor and the first correct guesser both score.',
        players: { min: 1, max: 5 },
        agentRoles: ['player', 'observer'],
        entities: [
          { name: 'players', description: 'Seated participants and their scores.', statePath: 'players[]', attributes: [
            { name: 'id', description: 'Participant id; matches your actorId when it is your seat.' },
            { name: 'points', description: 'Running score, incremented on a correct guess.' },
          ] },
          { name: 'actor', description: 'Participant id of the player acting this round, or null between rounds.', statePath: 'actor' },
          { name: 'prompt', description: 'The secret phrase. Visible only to the actor until the round is revealed.', statePath: 'prompt' },
          { name: 'deck', description: 'Prompt pool drawn from at the start of each round. Directable at runtime.', statePath: 'deck[]' },
          { name: 'guesses', description: 'Latest guess text per participant id for this round.', statePath: 'guesses' },
          { name: 'deadline', description: 'Epoch milliseconds at which the round expires.', statePath: 'deadline' },
        ],
        actions: [
          { type: 'ready', description: 'Take a seat. Only between rounds, and only while fewer than five players are seated.', phases: ['idle', 'reveal'], example: {} },
          { type: 'leave', description: 'Give up your seat. If the actor leaves, the round ends.', example: {} },
          { type: 'next', description: 'Start the next round, choosing the actor in seat order and drawing a prompt.', roles: ['host'], phases: ['idle', 'reveal'], payloadSchema: { type: 'object', properties: { turn: { type: 'number' } }, required: ['turn'] }, example: { turn: 0 }, preconditions: ['At least one player must be seated.'] },
          { type: 'deck', description: 'Replace the whole prompt deck. Hosts only; prefer a content.add directive to extend it instead.', roles: ['host'], phases: ['idle', 'reveal'], payloadSchema: { type: 'object', properties: { turn: { type: 'number' }, prompts: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 80 } }, required: ['turn', 'prompts'] }, example: { turn: 0, prompts: ['walking a tightrope'] } },
          { type: 'guess', description: 'Guess the prompt. Matching ignores case and punctuation. The actor may not guess.', phases: ['playing'], payloadSchema: { type: 'object', properties: { turn: { type: 'number' }, text: { type: 'string', minLength: 1, maxLength: 100 } }, required: ['turn', 'text'] }, example: { turn: 1, text: 'riding a bicycle' } },
          { type: 'pass', description: 'Actor gives up on the current prompt and ends the round with no score.', phases: ['playing'], payloadSchema: { type: 'object', properties: { turn: { type: 'number' } }, required: ['turn'] }, example: { turn: 1 } },
          { type: 'award', description: 'Actor credits a guesser directly, ending the round in their favour.', phases: ['playing'], payloadSchema: { type: 'object', properties: { turn: { type: 'number' }, playerId: { type: 'string' } }, required: ['turn', 'playerId'] }, example: { turn: 1, playerId: 'par_example' } },
        ],
        rules: [
          { when: 'A guess normalizes to the same text as the prompt', then: 'The round ends; the guesser and the actor each score one point.' },
          { when: 'The deadline passes while a round is playing', then: 'The round ends with no score and the prompt is revealed.' },
          { when: 'The acting player leaves mid-round', then: 'The round ends immediately with no score.' },
          { when: 'A round starts', then: 'The actor is the next player in seat order and a prompt is drawn at random from the deck.' },
        ],
        phases: [
          { name: 'idle', description: 'No round has started. Players take seats here.', actions: ['ready', 'leave', 'next', 'deck'], transitions: [{ to: 'playing', when: 'the host submits next with at least one player seated' }] },
          { name: 'playing', description: 'A prompt is live and the clock is running.', actions: ['guess', 'pass', 'award', 'leave'], transitions: [{ to: 'reveal', when: 'the prompt is guessed, passed, awarded, or the deadline passes' }] },
          { name: 'reveal', description: 'The prompt is shown to everyone and scores are settled.', actions: ['ready', 'leave', 'next', 'deck'], transitions: [{ to: 'playing', when: 'the host starts the next round' }] },
        ],
        termination: [
          { when: 'A guess matches the prompt', outcome: 'Round ends; guesser and actor each gain a point.' },
          { when: 'The actor passes or the clock expires', outcome: 'Round ends with no points awarded.' },
        ],
        stateGuide: [
          { field: 'turn', meaning: 'Round counter. Every action payload must echo it or the action is refused as stale.' },
          { field: 'prompt', meaning: 'Absent from your snapshot unless you are the actor or the round has been revealed.' },
          { field: 'deadline', meaning: 'Compare against the current time to know how long the round has left.' },
        ],
      };
    },
    async legalActions(state, actor) {
      if (!actor.grantedScopes.has('game.action.submit')) return [];
      const seated = state.players.some(player => player.id === actor.actorId);
      const host = actor.grantedScopes.has('session.game.switch');
      if (state.phase === 'playing') {
        if (!seated || now() >= state.deadline) return [];
        return actor.actorId === state.actor ? ['pass', 'award', 'leave'] : ['guess', 'leave'];
      }
      // Between rounds: seats open, and the host controls rounds and decks.
      return [
        ...(seated ? ['leave'] : state.players.length < 5 ? ['ready'] : []),
        ...(host ? ['deck', ...(state.players.length > 0 ? ['next'] : [])] : []),
      ];
    },
    async describeDirectives(state) {
      return [
        {
          kind: 'content.add', target: 'prompts',
          description: `Add charade prompts to the live deck. Duplicates are dropped; the deck currently holds ${state.deck.length}.`,
          valueSchema: { type: 'array', items: { type: 'string', minLength: 1, maxLength: 100 }, minItems: 1, maxItems: 80 },
          example: ['riding a unicycle', 'defusing a bomb'],
        },
        {
          kind: 'content.remove', target: 'prompts',
          description: 'Remove prompts from the deck by exact text. The deck never empties: the last prompt is kept.',
          valueSchema: { type: 'array', items: { type: 'string' }, minItems: 1 },
          example: ['riding a unicycle'],
        },
        {
          kind: 'parameter.set', target: 'roundSeconds',
          description: 'Length of each round in seconds, 10-300. Applies from the next round onward.',
          valueSchema: { type: 'number', minimum: 10, maximum: 300 },
          example: 90,
        },
        {
          kind: 'control', target: 'endRound',
          description: 'End the round in progress immediately, scoring nobody. Does nothing when no round is live.',
          example: null,
        },
      ];
    },
    async applyDirective(directive, state) {
      const next: CharadesState = structuredClone(state);
      const key = `${directive.kind}:${directive.target}`;
      switch (key) {
        case 'content.add:prompts': {
          const added = readPrompts(directive.value);
          const before = next.deck.length;
          next.deck = [...new Set([...next.deck, ...added])];
          return { state: next, summary: `Added ${next.deck.length - before} charade prompt(s); deck now holds ${next.deck.length}.` };
        }
        case 'content.remove:prompts': {
          const drop = new Set(readPrompts(directive.value));
          const kept = next.deck.filter(prompt => !drop.has(prompt));
          // A deck can be pruned but never emptied: `next` draws from it and
          // would otherwise pick undefined at the start of the next round.
          if (kept.length === 0) invalid('Removing those prompts would empty the deck.');
          const removed = next.deck.length - kept.length;
          next.deck = kept;
          return { state: next, summary: `Removed ${removed} charade prompt(s); deck now holds ${kept.length}.` };
        }
        case 'parameter.set:roundSeconds': {
          const seconds = directive.value;
          if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 10 || seconds > 300) invalid('roundSeconds must be a number between 10 and 300.');
          next.roundSeconds = Math.round(seconds);
          return { state: next, summary: `Rounds now run ${next.roundSeconds} seconds.` };
        }
        case 'control:endRound': {
          if (next.phase !== 'playing') return { state: next, summary: 'No round was in progress.' };
          return { state: finish(next, 'Ended by the director'), summary: 'Ended the round in progress.' };
        }
        default:
          throw new RuntimeActionError(E.unknownDirectiveTarget, `charades does not accept ${key}.`, false);
      }
    },
    async advanceTime(state) { return state.phase === 'playing' && now() >= state.deadline ? finish(state as CharadesState, 'Time is up') : undefined; },
    async restore(saved) {
      const state = saved as CharadesState;
      if (!state || !Array.isArray(state.deck) || !Array.isArray(state.players) || typeof state.prompt !== 'string') invalid('Private server checkpoint required.');
      // Checkpoints written before round length became directable carry no
      // roundSeconds; restore them at the original fixed length.
      return { ...structuredClone(state), roundSeconds: typeof state.roundSeconds === 'number' ? state.roundSeconds : DEFAULT_ROUND_SECONDS };
    },
    async shutdown() {},
  };
}
export const charadesRuntime = createCharadesRuntime();