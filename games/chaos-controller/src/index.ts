/**
 * Chaos Controller: one player runs a course, everybody else rewrites it.
 *
 * The runner sends a movement intent. Controllers play rule cards that bend
 * gravity, push wind across the course or strip the friction off every
 * platform. This runtime owns the runner's physics, which rules are live and
 * for how long, the card economy, the lives and the verdict.
 *
 * Each controller's hand is private. The runner is told how many cards a
 * controller holds, never which, so the next distortion stays a surprise.
 */
import {
  type ActionContext,
  type GameAction,
  type GameRuntime,
  RuntimeActionError,
  RUNTIME_ERROR_CODES as E,
} from '@play-platform/contracts';

export const CHAOS_CONTROLLER_MODULE_ID = 'org.play.chaos-controller-runtime';

/** Three power families, four cards. */
export const CARDS = ['HEAVY', 'FLOAT', 'GUST', 'SLICK'] as const;
export type Card = (typeof CARDS)[number];

export const COURSE = { width: 2400, height: 360, floor: 400 } as const;

const HZ = 20;
const SUBSTEPS = 2;
const MAX_SEATS = 8;
const HAND_LIMIT = 3;
const DEAL_COOLDOWN = HZ * 5;
const TIME_LIMIT = HZ * 150;
const LIVES = 3;

const BASE_GRAVITY = 980;
const RUN_SPEED = 172;
const JUMP_SPEED = 392;
const AIR_CONTROL = 0.55;

const EFFECT_TICKS = HZ * 6;
const GUST_TICKS = HZ * 5;
const HEAVY_SCALE = 1.9;
const FLOAT_SCALE = 0.45;
const GUST_FORCE = 155;
const SLICK_SCALE = 0.22;

export interface Platform {
  x: number;
  y: number;
  width: number;
}

export interface Runner {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  lives: number;
  checkpoint: number;
  furthest: number;
  dir: number;
  wantJump: boolean;
}

export interface Controller {
  id: string;
  /** Private: the cards this controller is holding. */
  hand: Card[];
  dealAt: number;
  played: number;
}

export interface LiveRule {
  card: Card;
  by: string;
  until: number;
  value: number;
}

export interface ChaosControllerState {
  phase: 'lobby' | 'running' | 'runner-won' | 'controllers-won';
  round: number;
  tick: number;
  startedAt: number;
  members: string[];
  runner: Runner | null;
  controllers: Controller[];
  platforms: Platform[];
  goalX: number;
  rules: LiveRule[];
  log: string[];
  /** Private checkpoint fields; these never reach a browser. */
  seed: number;
  random: number;
}

export interface PublicController {
  id: string;
  /** How many cards are held, never which ones. */
  handSize: number;
  played: number;
  ready: boolean;
}

export interface ChaosControllerSnapshot {
  phase: ChaosControllerState['phase'];
  round: number;
  tick: number;
  course: { width: number; height: number; floor: number };
  platforms: Platform[];
  goalX: number;
  runner: {
    id: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    onGround: boolean;
    lives: number;
    furthest: number;
  } | null;
  controllers: PublicController[];
  rules: Array<{ card: Card; by: string; remaining: number }>;
  gravityScale: number;
  wind: number;
  friction: number;
  remaining: number;
  lives: number;
  log: string[];
}

export interface ChaosControllerPlayerSnapshot extends ChaosControllerSnapshot {
  /** 'runner', 'controller' or 'observer' for the requesting actor. */
  seat: 'runner' | 'controller' | 'observer';
  /** Only the requesting controller's own hand; empty for anyone else. */
  hand: Card[];
  handLimit: number;
  /** Ticks until this controller is dealt another card. */
  dealIn: number;
}

function fail(message: string): never {
  throw new RuntimeActionError(E.invalidPayload, message, false);
}

function hash(seed: string): number {
  let value = 2166136261;
  for (const letter of seed) value = Math.imul(value ^ letter.charCodeAt(0), 16777619) >>> 0;
  return value >>> 0;
}

function nextRandom(value: number): number {
  let next = value >>> 0;
  next ^= next << 13;
  next >>>= 0;
  next ^= next >>> 17;
  next ^= next << 5;
  return next >>> 0;
}

/** A seeded run of one-way platforms from the start pad to the goal pad. */
function buildCourse(seed: number): { platforms: Platform[]; goalX: number } {
  const platforms: Platform[] = [{ x: 0, y: 300, width: 250 }];
  let value = nextRandom(seed);
  let cursor = 250;
  let height = 300;
  while (cursor < COURSE.width - 260) {
    value = nextRandom(value);
    const gap = 62 + (value % 58);
    value = nextRandom(value);
    const width = 92 + (value % 98);
    value = nextRandom(value);
    const rise = ((value % 5) - 2) * 26;
    height = Math.max(170, Math.min(322, height + rise));
    cursor += gap;
    platforms.push({ x: cursor, y: height, width });
    cursor += width;
  }
  const goalPad: Platform = { x: COURSE.width - 250, y: Math.max(170, Math.min(322, height)), width: 250 };
  platforms.push(goalPad);
  return { platforms, goalX: goalPad.x + 120 };
}

function drawCard(state: ChaosControllerState): Card {
  state.random = nextRandom(state.random);
  return CARDS[state.random % CARDS.length]!;
}

function note(state: ChaosControllerState, message: string): void {
  state.log.unshift(message);
  if (state.log.length > 8) state.log.length = 8;
}

function controllerOf(state: Readonly<ChaosControllerState>, actorId: string): number {
  return state.controllers.findIndex((entry) => entry.id === actorId);
}

function spawnAt(state: ChaosControllerState, platformIndex: number): void {
  const runner = state.runner;
  if (!runner) return;
  const pad = state.platforms[platformIndex] ?? state.platforms[0]!;
  runner.x = pad.x + Math.min(40, pad.width / 2);
  runner.y = pad.y - 18;
  runner.vx = 0;
  runner.vy = 0;
  runner.onGround = true;
  runner.checkpoint = platformIndex;
}

/** Live rules collapse into three scalars the physics step consumes. */
function effectsOf(state: Readonly<ChaosControllerState>): { gravityScale: number; wind: number; friction: number } {
  let gravityScale = 1;
  let wind = 0;
  let friction = 1;
  for (const rule of state.rules) {
    if (rule.until <= state.tick) continue;
    if (rule.card === 'HEAVY') gravityScale = Math.max(gravityScale, rule.value);
    if (rule.card === 'FLOAT') gravityScale = Math.min(gravityScale, rule.value);
    if (rule.card === 'GUST') wind += rule.value;
    if (rule.card === 'SLICK') friction = Math.min(friction, rule.value);
  }
  return { gravityScale, wind, friction };
}

function stepRunner(state: ChaosControllerState, dt: number): void {
  const runner = state.runner;
  if (!runner) return;
  const { gravityScale, wind, friction } = effectsOf(state);

  const control = runner.onGround ? 1 : AIR_CONTROL;
  const target = runner.dir * RUN_SPEED;
  // Low friction means a slow approach to the intended speed, so SLICK reads
  // as a skid rather than a speed change.
  const grip = runner.onGround ? friction : friction * 0.65;
  runner.vx += (target - runner.vx) * Math.min(1, grip * control * 9 * dt);
  runner.vx += wind * dt;

  if (runner.wantJump && runner.onGround) {
    runner.vy = -JUMP_SPEED;
    runner.onGround = false;
  }
  runner.wantJump = false;

  runner.vy += BASE_GRAVITY * gravityScale * dt;
  const previousY = runner.y;
  runner.x += runner.vx * dt;
  runner.y += runner.vy * dt;
  if (runner.x < 0) {
    runner.x = 0;
    runner.vx = 0;
  }

  // One-way platforms: land only while descending through the surface.
  runner.onGround = false;
  if (runner.vy >= 0) {
    for (const pad of state.platforms) {
      if (runner.x < pad.x - 8 || runner.x > pad.x + pad.width + 8) continue;
      if (previousY > pad.y - 16 || runner.y < pad.y - 18) continue;
      runner.y = pad.y - 18;
      runner.vy = 0;
      runner.onGround = true;
      break;
    }
  }

  const standingOn = state.platforms.findIndex(
    (pad) => runner.x >= pad.x - 8 && runner.x <= pad.x + pad.width + 8,
  );
  if (runner.onGround && standingOn >= 0) runner.checkpoint = standingOn;
  runner.furthest = Math.max(runner.furthest, Math.round(runner.x));
}

function view(state: Readonly<ChaosControllerState>): ChaosControllerSnapshot {
  const { gravityScale, wind, friction } = effectsOf(state);
  return {
    phase: state.phase,
    round: state.round,
    tick: state.tick,
    course: { width: COURSE.width, height: COURSE.height, floor: COURSE.floor },
    platforms: state.platforms.map((pad) => ({ ...pad })),
    goalX: state.goalX,
    runner: state.runner
      ? {
          id: state.runner.id,
          x: Math.round(state.runner.x * 100) / 100,
          y: Math.round(state.runner.y * 100) / 100,
          vx: Math.round(state.runner.vx * 100) / 100,
          vy: Math.round(state.runner.vy * 100) / 100,
          onGround: state.runner.onGround,
          lives: state.runner.lives,
          furthest: state.runner.furthest,
        }
      : null,
    controllers: state.controllers.map((entry) => ({
      id: entry.id,
      handSize: entry.hand.length,
      played: entry.played,
      ready: entry.hand.length > 0,
    })),
    rules: state.rules
      .filter((rule) => rule.until > state.tick)
      .map((rule) => ({ card: rule.card, by: rule.by, remaining: rule.until - state.tick })),
    gravityScale: Math.round(gravityScale * 100) / 100,
    wind: Math.round(wind),
    friction: Math.round(friction * 100) / 100,
    remaining: state.phase === 'running' ? Math.max(0, TIME_LIMIT - state.tick) : 0,
    lives: LIVES,
    log: [...state.log],
  };
}

export function createChaosControllerRuntime(now: () => number = Date.now): GameRuntime<ChaosControllerState> {
  return {
    async create({ seed }) {
      const value = hash(seed);
      const course = buildCourse(value);
      return {
        phase: 'lobby',
        round: 0,
        tick: 0,
        startedAt: 0,
        members: [],
        runner: null,
        controllers: [],
        platforms: course.platforms,
        goalX: course.goalX,
        rules: [],
        log: [],
        seed: value,
        random: value,
      };
    },

    async validateAction(action: GameAction, actor: ActionContext, state: Readonly<ChaosControllerState>) {
      if (!actor.grantedScopes.has('game.action.submit')) {
        throw new RuntimeActionError(E.missingScope, 'Player access is required to act.', false);
      }
      const payload = action.payload;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) fail('Expected an action object.');
      const body = payload as Record<string, unknown>;

      if (action.type === 'join') {
        if (state.phase === 'running') fail('Wait for the current run to finish.');
        if (state.members.includes(actor.actorId)) fail('You are already in this run.');
        if (state.members.length >= MAX_SEATS) fail('This run is full.');
        return;
      }
      if (action.type === 'leave') {
        if (!state.members.includes(actor.actorId)) fail('You are not in this run.');
        return;
      }
      if (action.type === 'start') {
        if (!actor.grantedScopes.has('session.game.switch')) {
          throw new RuntimeActionError(E.missingScope, 'Only the host starts a run.', false);
        }
        if (state.phase === 'running') fail('A run is already going.');
        if (state.members.length < 1) fail('At least one player must be in the run.');
        if (body['round'] !== state.round) fail('This round has already changed.');
        return;
      }
      if (action.type === 'move') {
        if (state.phase !== 'running') fail('No run is going.');
        if (body['round'] !== state.round) fail('This round has already changed.');
        if (state.runner?.id !== actor.actorId) fail('Only the runner moves.');
        const dir = body['dir'];
        if (typeof dir !== 'number' || !Number.isFinite(dir) || dir < -1 || dir > 1) {
          fail('Direction must be between -1 and 1.');
        }
        if (body['jump'] !== undefined && typeof body['jump'] !== 'boolean') fail('Jump must be a flag.');
        const allowed = new Set(['round', 'dir', 'jump']);
        if (Object.keys(body).some((key) => !allowed.has(key))) fail('Unexpected move field.');
        return;
      }
      if (action.type === 'play') {
        if (state.phase !== 'running') fail('No run is going.');
        if (body['round'] !== state.round) fail('This round has already changed.');
        const index = controllerOf(state, actor.actorId);
        if (index < 0) fail('Only a controller plays rule cards.');
        const card = body['card'];
        if (typeof card !== 'string' || !(CARDS as readonly string[]).includes(card)) fail('That is not a rule card.');
        if (!state.controllers[index]!.hand.includes(card as Card)) fail('That card is not in your hand.');
        if (Object.keys(body).some((key) => key !== 'round' && key !== 'card')) fail('Unexpected card field.');
        return;
      }
      throw new RuntimeActionError(E.unknownActionType, `Unknown Chaos Controller action: ${action.type}`, false);
    },

    async applyAction(action: GameAction, actor: ActionContext, state: Readonly<ChaosControllerState>) {
      const next = structuredClone(state) as ChaosControllerState;
      const body = action.payload as Record<string, unknown>;

      if (action.type === 'join') {
        next.members.push(actor.actorId);
        return next;
      }
      if (action.type === 'leave') {
        next.members = next.members.filter((id) => id !== actor.actorId);
        next.controllers = next.controllers.filter((entry) => entry.id !== actor.actorId);
        if (next.runner?.id === actor.actorId) {
          next.runner = null;
          next.phase = next.members.length ? 'lobby' : 'lobby';
          next.rules = [];
        }
        if (next.members.length === 0) {
          next.phase = 'lobby';
          next.runner = null;
          next.controllers = [];
          next.rules = [];
        }
        return next;
      }
      if (action.type === 'start') {
        next.round += 1;
        next.tick = 0;
        next.phase = 'running';
        next.startedAt = now();
        next.rules = [];
        next.log = [];
        // The baton rotates by round so the runner seat is never permanent.
        const order = [...next.members];
        const runnerId = order[(next.round - 1) % order.length]!;
        next.runner = {
          id: runnerId,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          onGround: true,
          lives: LIVES,
          checkpoint: 0,
          furthest: 0,
          dir: 0,
          wantJump: false,
        };
        next.controllers = order
          .filter((id) => id !== runnerId)
          .map((id) => ({ id, hand: [] as Card[], dealAt: 0, played: 0 }));
        for (const controller of next.controllers) {
          while (controller.hand.length < HAND_LIMIT) controller.hand.push(drawCard(next));
        }
        spawnAt(next, 0);
        note(next, 'Run started.');
        return next;
      }
      if (action.type === 'move') {
        const runner = next.runner!;
        runner.dir = Math.round(Number(body['dir']));
        if (body['jump'] === true) runner.wantJump = true;
        return next;
      }

      const index = controllerOf(next, actor.actorId);
      const controller = next.controllers[index]!;
      const card = body['card'] as Card;
      controller.hand.splice(controller.hand.indexOf(card), 1);
      controller.played += 1;
      if (controller.dealAt <= next.tick) controller.dealAt = next.tick + DEAL_COOLDOWN;
      const value =
        card === 'HEAVY' ? HEAVY_SCALE : card === 'FLOAT' ? FLOAT_SCALE : card === 'SLICK' ? SLICK_SCALE : GUST_FORCE;
      const signedValue = card === 'GUST' ? (next.tick % 2 === 0 ? value : -value) : value;
      next.rules = next.rules.filter((rule) => rule.until > next.tick && rule.card !== card);
      next.rules.push({
        card,
        by: actor.actorId,
        until: next.tick + (card === 'GUST' ? GUST_TICKS : EFFECT_TICKS),
        value: signedValue,
      });
      note(next, `${card} played.`);
      return next;
    },

    async advanceTime(state: Readonly<ChaosControllerState>) {
      if (state.phase !== 'running') return undefined;
      const target = Math.floor(((now() - state.startedAt) * HZ) / 1000);
      if (target <= state.tick) return undefined;

      const next = structuredClone(state) as ChaosControllerState;
      const dt = 1 / (HZ * SUBSTEPS);
      let budget = target - next.tick;
      while (budget > 0 && next.phase === 'running') {
        budget -= 1;
        next.tick += 1;

        for (let step = 0; step < SUBSTEPS; step += 1) stepRunner(next, dt);

        for (const controller of next.controllers) {
          if (controller.hand.length >= HAND_LIMIT) continue;
          if (controller.dealAt > next.tick) continue;
          controller.hand.push(drawCard(next));
          controller.dealAt = next.tick + DEAL_COOLDOWN;
        }
        next.rules = next.rules.filter((rule) => rule.until > next.tick);

        const runner = next.runner;
        if (!runner) continue;

        if (runner.y > COURSE.floor) {
          runner.lives -= 1;
          note(next, runner.lives > 0 ? 'Runner fell.' : 'Runner is out of lives.');
          if (runner.lives <= 0) {
            next.phase = 'controllers-won';
            continue;
          }
          spawnAt(next, runner.checkpoint);
        }

        if (runner.x >= next.goalX) {
          next.phase = 'runner-won';
          note(next, 'Runner reached the goal.');
          continue;
        }
        if (next.tick >= TIME_LIMIT) {
          next.phase = 'controllers-won';
          note(next, 'Time expired.');
        }
      }
      return next;
    },

    async snapshot(state: Readonly<ChaosControllerState>) {
      return view(state);
    },

    async snapshotForPlayer(state: Readonly<ChaosControllerState>, actor: ActionContext) {
      const player = actor.grantedScopes.has('game.action.submit');
      const index = controllerOf(state, actor.actorId);
      const seat: ChaosControllerPlayerSnapshot['seat'] = !player
        ? 'observer'
        : state.runner?.id === actor.actorId
          ? 'runner'
          : index >= 0
            ? 'controller'
            : 'observer';
      const controller = index >= 0 && seat === 'controller' ? state.controllers[index]! : undefined;
      const snapshot: ChaosControllerPlayerSnapshot = {
        ...view(state),
        seat,
        hand: controller ? [...controller.hand] : [],
        handLimit: HAND_LIMIT,
        dealIn: controller ? Math.max(0, controller.dealAt - state.tick) : 0,
      };
      return snapshot;
    },

    async restore(saved: unknown) {
      const candidate = saved as ChaosControllerState | null;
      if (
        !candidate ||
        typeof candidate !== 'object' ||
        !Array.isArray(candidate.members) ||
        !Array.isArray(candidate.controllers) ||
        !Array.isArray(candidate.platforms) ||
        !Number.isInteger(candidate.random)
      ) {
        fail('A private Chaos Controller checkpoint is required.');
      }
      return structuredClone(candidate) as ChaosControllerState;
    },

    async shutdown() {
      // No timers or sockets are held; the session clock owns the tick.
    },
  };
}

export const chaosControllerRuntime = createChaosControllerRuntime();
