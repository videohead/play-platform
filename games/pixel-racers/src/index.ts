/**
 * Pixel Racers: a server-authoritative sprint around a seeded circuit.
 *
 * Clients stream a steering/throttle intent and nothing else. This runtime
 * owns car physics, the track shape, boost pads, checkpoint order, lap counts
 * and the finishing order. A browser can draw a car but can never place one.
 *
 * Each racer's remaining boost is private: rivals see your position and lap
 * but not whether you are holding fuel for the last corner.
 */
import {
  type ActionContext,
  type GameAction,
  type GameRuntime,
  RuntimeActionError,
  RUNTIME_ERROR_CODES as E,
} from '@play-platform/contracts';

export const PIXEL_RACERS_MODULE_ID = 'org.play.pixel-racers-runtime';

/** The world is measured in the same pixel units the client renders. */
export const WORLD = { width: 320, height: 240, cx: 160, cy: 120 } as const;

const HZ = 20;
const SUBSTEPS = 3;
const MAX_SEATS = 6;
const LAPS = 3;
const CHECKPOINTS = 8;

const TRACK_HALF_WIDTH = 15;
const WALL_MARGIN = 6;
const CAR_RADIUS = 3;

const MAX_SPEED = 58;
const OFF_TRACK_SPEED = 23;
const ACCELERATION = 78;
const DRAG = 1.9;
const BRAKE = 96;
const TURN_RATE = 3.1;

const BOOST_MAX = 100;
const BOOST_GAIN = 45;
const BOOST_DRAIN = 52;
const BOOST_MULTIPLIER = 1.55;
const PAD_COUNT = 5;
const PAD_RADIUS = 6;
const PAD_RESPAWN_TICKS = HZ * 4;

const START_DELAY_TICKS = HZ * 3;
const RACE_LIMIT_TICKS = HZ * 180;

export interface RacerSeat {
  id: string;
  car: number;
  x: number;
  y: number;
  heading: number;
  speed: number;
  lap: number;
  checkpoint: number;
  place: number;
  finishedTick: number;
  offTrack: boolean;
  boosting: boolean;
  /** Private: stripped from the public snapshot. */
  boost: number;
  steer: number;
  throttle: number;
  wantBoost: boolean;
}

export interface BoostPad {
  x: number;
  y: number;
  readyAt: number;
}

interface TrackSpec {
  r0: number;
  a1: number;
  a2: number;
  p1: number;
  p2: number;
}

export interface PixelRacersState {
  phase: 'staging' | 'countdown' | 'racing' | 'finished';
  round: number;
  tick: number;
  startedAt: number;
  members: string[];
  seats: RacerSeat[];
  pads: BoostPad[];
  laps: number;
  finishers: string[];
  /** Private checkpoint fields; these never reach a browser. */
  seed: number;
  track: TrackSpec;
}

/** A racer as every participant may see them: no boost reserve. */
export interface PublicRacer {
  id: string;
  car: number;
  x: number;
  y: number;
  heading: number;
  speed: number;
  lap: number;
  checkpoint: number;
  place: number;
  offTrack: boolean;
  boosting: boolean;
}

export interface PixelRacersSnapshot {
  phase: PixelRacersState['phase'];
  round: number;
  tick: number;
  world: { width: number; height: number; cx: number; cy: number };
  track: { samples: Array<{ x: number; y: number }>; halfWidth: number };
  racers: PublicRacer[];
  pads: Array<{ x: number; y: number; active: boolean }>;
  laps: number;
  checkpoints: number;
  countdown: number;
  finishers: string[];
  carRadius: number;
}

export interface PixelRacersPlayerSnapshot extends PixelRacersSnapshot {
  /** Seat index of the requesting actor; -1 for observers and spectators. */
  me: number;
  /** Only the requesting racer's own boost reserve, 0 when not seated. */
  myBoost: number;
  boostMax: number;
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

function trackSpec(seed: number): TrackSpec {
  let value = nextRandom(seed);
  const r0 = 70 + (value % 9);
  value = nextRandom(value);
  const a1 = 7 + (value % 7);
  value = nextRandom(value);
  const a2 = 3 + (value % 5);
  value = nextRandom(value);
  const p1 = (value % 628) / 100;
  value = nextRandom(value);
  const p2 = (value % 628) / 100;
  return { r0, a1, a2, p1, p2 };
}

/** Closed wobbly ring; both harmonics are 2*PI periodic so the circuit joins. */
function radiusAt(track: TrackSpec, theta: number): number {
  return track.r0 + track.a1 * Math.sin(3 * theta + track.p1) + track.a2 * Math.sin(5 * theta + track.p2);
}

function centerlineAt(track: TrackSpec, theta: number): { x: number; y: number } {
  const radius = radiusAt(track, theta);
  return { x: WORLD.cx + radius * Math.cos(theta), y: WORLD.cy + radius * Math.sin(theta) };
}

function trackSamples(track: TrackSpec): Array<{ x: number; y: number }> {
  const samples: Array<{ x: number; y: number }> = [];
  for (let index = 0; index < 120; index += 1) {
    const point = centerlineAt(track, (index / 120) * Math.PI * 2);
    samples.push({ x: Math.round(point.x * 100) / 100, y: Math.round(point.y * 100) / 100 });
  }
  return samples;
}

function padsFor(track: TrackSpec, seed: number): BoostPad[] {
  const pads: BoostPad[] = [];
  let value = nextRandom(seed ^ 0x9e3779b9);
  for (let index = 0; index < PAD_COUNT; index += 1) {
    value = nextRandom(value);
    const theta = ((index + 0.5) / PAD_COUNT) * Math.PI * 2 + ((value % 40) - 20) / 400;
    const point = centerlineAt(track, theta);
    pads.push({ x: Math.round(point.x * 100) / 100, y: Math.round(point.y * 100) / 100, readyAt: 0 });
  }
  return pads;
}

function angleOf(x: number, y: number): number {
  const theta = Math.atan2(y - WORLD.cy, x - WORLD.cx);
  return theta < 0 ? theta + Math.PI * 2 : theta;
}

function sectorOf(theta: number): number {
  return Math.floor((theta / (Math.PI * 2)) * CHECKPOINTS) % CHECKPOINTS;
}

function seatOf(state: Readonly<PixelRacersState>, actorId: string): number {
  return state.seats.findIndex((seat) => seat.id === actorId);
}

function freeCar(seats: readonly RacerSeat[]): number {
  for (let car = 0; car < MAX_SEATS; car += 1) {
    if (!seats.some((seat) => seat.car === car)) return car;
  }
  return 0;
}

/** Grid slots fan out across the track width behind the start line. */
function gridPlacement(track: TrackSpec, slot: number): { x: number; y: number; heading: number } {
  const row = Math.floor(slot / 2);
  const lane = slot % 2 === 0 ? -1 : 1;
  const theta = Math.PI * 2 - ((row * 8) / 180) * Math.PI - 0.08;
  const radius = radiusAt(track, theta) + lane * 6;
  const here = { x: WORLD.cx + radius * Math.cos(theta), y: WORLD.cy + radius * Math.sin(theta) };
  const ahead = centerlineAt(track, theta + 0.12);
  return { x: here.x, y: here.y, heading: Math.atan2(ahead.y - here.y, ahead.x - here.x) };
}

function resetSeat(seat: RacerSeat, track: TrackSpec, slot: number): void {
  const placement = gridPlacement(track, slot);
  seat.x = placement.x;
  seat.y = placement.y;
  seat.heading = placement.heading;
  seat.speed = 0;
  seat.lap = 0;
  seat.checkpoint = 0;
  seat.place = 0;
  seat.finishedTick = 0;
  seat.offTrack = false;
  seat.boosting = false;
  seat.boost = 0;
  seat.steer = 0;
  seat.throttle = 0;
  seat.wantBoost = false;
}

function publicRacer(seat: RacerSeat): PublicRacer {
  return {
    id: seat.id,
    car: seat.car,
    x: Math.round(seat.x * 100) / 100,
    y: Math.round(seat.y * 100) / 100,
    heading: Math.round(seat.heading * 1000) / 1000,
    speed: Math.round(seat.speed * 100) / 100,
    lap: seat.lap,
    checkpoint: seat.checkpoint,
    place: seat.place,
    offTrack: seat.offTrack,
    boosting: seat.boosting,
  };
}

function view(state: Readonly<PixelRacersState>): PixelRacersSnapshot {
  const remaining = state.phase === 'countdown' ? Math.max(0, START_DELAY_TICKS - state.tick) : 0;
  return {
    phase: state.phase,
    round: state.round,
    tick: state.tick,
    world: { width: WORLD.width, height: WORLD.height, cx: WORLD.cx, cy: WORLD.cy },
    track: { samples: trackSamples(state.track), halfWidth: TRACK_HALF_WIDTH },
    racers: state.seats.map(publicRacer),
    pads: state.pads.map((pad) => ({ x: pad.x, y: pad.y, active: state.tick >= pad.readyAt })),
    laps: state.laps,
    checkpoints: CHECKPOINTS,
    countdown: Math.ceil(remaining / HZ),
    finishers: [...state.finishers],
    carRadius: CAR_RADIUS,
  };
}

/** One physics substep for a single car. */
function driveSeat(state: PixelRacersState, seat: RacerSeat, dt: number): void {
  const theta = angleOf(seat.x, seat.y);
  const distance = Math.hypot(seat.x - WORLD.cx, seat.y - WORLD.cy);
  seat.offTrack = Math.abs(distance - radiusAt(state.track, theta)) > TRACK_HALF_WIDTH;

  const boosting = seat.wantBoost && seat.boost > 0 && seat.finishedTick === 0 && !seat.offTrack;
  seat.boosting = boosting;
  if (boosting) seat.boost = Math.max(0, seat.boost - BOOST_DRAIN * dt);

  const ceiling = (seat.offTrack ? OFF_TRACK_SPEED : MAX_SPEED) * (boosting ? BOOST_MULTIPLIER : 1);
  const throttle = seat.finishedTick > 0 ? 0 : seat.throttle;
  if (throttle > 0) {
    seat.speed = Math.min(ceiling, seat.speed + ACCELERATION * throttle * dt);
  } else {
    seat.speed = Math.max(0, seat.speed - BRAKE * 0.45 * dt);
  }
  seat.speed = Math.max(0, seat.speed - seat.speed * DRAG * dt);
  if (seat.speed > ceiling) seat.speed = Math.max(ceiling, seat.speed - ACCELERATION * dt);

  // Steering authority scales with speed so a stopped car cannot pirouette.
  const grip = Math.min(1, seat.speed / (MAX_SPEED * 0.42));
  seat.heading += seat.steer * TURN_RATE * grip * dt;
  if (seat.heading > Math.PI) seat.heading -= Math.PI * 2;
  if (seat.heading < -Math.PI) seat.heading += Math.PI * 2;

  seat.x += Math.cos(seat.heading) * seat.speed * dt;
  seat.y += Math.sin(seat.heading) * seat.speed * dt;

  // Barriers: clamp the car back inside the grass verge and scrub momentum.
  const afterTheta = angleOf(seat.x, seat.y);
  const afterRadius = radiusAt(state.track, afterTheta);
  const afterDistance = Math.hypot(seat.x - WORLD.cx, seat.y - WORLD.cy);
  const limit = TRACK_HALF_WIDTH + WALL_MARGIN - CAR_RADIUS;
  const drift = afterDistance - afterRadius;
  if (Math.abs(drift) > limit) {
    const clamped = afterRadius + Math.sign(drift) * limit;
    seat.x = WORLD.cx + clamped * Math.cos(afterTheta);
    seat.y = WORLD.cy + clamped * Math.sin(afterTheta);
    seat.speed *= 0.4;
  }
}

function collectPads(state: PixelRacersState, seat: RacerSeat): void {
  if (seat.finishedTick > 0) return;
  for (const pad of state.pads) {
    if (state.tick < pad.readyAt) continue;
    if (Math.hypot(seat.x - pad.x, seat.y - pad.y) > PAD_RADIUS + CAR_RADIUS) continue;
    seat.boost = Math.min(BOOST_MAX, seat.boost + BOOST_GAIN);
    pad.readyAt = state.tick + PAD_RESPAWN_TICKS;
  }
}

/** Checkpoints must be taken in order, which blocks reverse-driving a lap. */
function scoreProgress(state: PixelRacersState, seat: RacerSeat): void {
  if (seat.finishedTick > 0) return;
  const sector = sectorOf(angleOf(seat.x, seat.y));
  const expected = (seat.checkpoint + 1) % CHECKPOINTS;
  if (sector !== expected) return;
  seat.checkpoint = expected;
  if (expected !== 0) return;
  seat.lap += 1;
  if (seat.lap < state.laps) return;
  seat.finishedTick = state.tick;
  seat.place = state.finishers.length + 1;
  state.finishers.push(seat.id);
}

export function createPixelRacersRuntime(now: () => number = Date.now): GameRuntime<PixelRacersState> {
  return {
    async create({ seed }) {
      const value = hash(seed);
      const track = trackSpec(value);
      return {
        phase: 'staging',
        round: 0,
        tick: 0,
        startedAt: 0,
        members: [],
        seats: [],
        pads: padsFor(track, value),
        laps: LAPS,
        finishers: [],
        seed: value,
        track,
      };
    },

    async validateAction(action: GameAction, actor: ActionContext, state: Readonly<PixelRacersState>) {
      if (!actor.grantedScopes.has('game.action.submit')) {
        throw new RuntimeActionError(E.missingScope, 'Player access is required to act.', false);
      }
      const payload = action.payload;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) fail('Expected an action object.');
      const body = payload as Record<string, unknown>;

      if (action.type === 'join') {
        if (state.phase === 'racing' || state.phase === 'countdown') fail('Wait for the current race to finish.');
        if (seatOf(state, actor.actorId) >= 0) fail('You already have a car.');
        if (state.seats.length >= MAX_SEATS) fail('Every car on the grid is taken.');
        return;
      }
      if (action.type === 'leave') {
        if (seatOf(state, actor.actorId) < 0) fail('You do not have a car.');
        return;
      }
      if (action.type === 'start') {
        if (!actor.grantedScopes.has('session.game.switch')) {
          throw new RuntimeActionError(E.missingScope, 'Only the host starts a race.', false);
        }
        if (state.phase === 'countdown' || state.phase === 'racing') fail('A race is already running.');
        if (state.seats.length < 1) fail('At least one car must be on the grid.');
        if (body['round'] !== state.round) fail('This round has already changed.');
        return;
      }
      if (action.type === 'drive') {
        if (state.phase !== 'countdown' && state.phase !== 'racing') fail('No race is running.');
        if (body['round'] !== state.round) fail('This round has already changed.');
        if (seatOf(state, actor.actorId) < 0) fail('Take a car before driving.');
        const steer = body['steer'];
        const throttle = body['throttle'];
        if (typeof steer !== 'number' || !Number.isFinite(steer) || steer < -1 || steer > 1) {
          fail('Steering must be between -1 and 1.');
        }
        if (typeof throttle !== 'number' || !Number.isFinite(throttle) || throttle < 0 || throttle > 1) {
          fail('Throttle must be between 0 and 1.');
        }
        if (body['boost'] !== undefined && typeof body['boost'] !== 'boolean') fail('Boost must be a flag.');
        const allowed = new Set(['round', 'steer', 'throttle', 'boost']);
        if (Object.keys(body).some((key) => !allowed.has(key))) fail('Unexpected drive field.');
        return;
      }
      throw new RuntimeActionError(E.unknownActionType, `Unknown Pixel Racers action: ${action.type}`, false);
    },

    async applyAction(action: GameAction, actor: ActionContext, state: Readonly<PixelRacersState>) {
      const next = structuredClone(state) as PixelRacersState;
      const body = action.payload as Record<string, unknown>;

      if (action.type === 'join') {
        if (!next.members.includes(actor.actorId)) next.members.push(actor.actorId);
        const seat: RacerSeat = {
          id: actor.actorId,
          car: freeCar(next.seats),
          x: 0,
          y: 0,
          heading: 0,
          speed: 0,
          lap: 0,
          checkpoint: 0,
          place: 0,
          finishedTick: 0,
          offTrack: false,
          boosting: false,
          boost: 0,
          steer: 0,
          throttle: 0,
          wantBoost: false,
        };
        resetSeat(seat, next.track, next.seats.length);
        next.seats.push(seat);
        return next;
      }
      if (action.type === 'leave') {
        next.seats = next.seats.filter((seat) => seat.id !== actor.actorId);
        next.members = next.members.filter((id) => id !== actor.actorId);
        next.finishers = next.finishers.filter((id) => id !== actor.actorId);
        if (next.seats.length === 0) {
          next.phase = 'staging';
          next.finishers = [];
        }
        return next;
      }
      if (action.type === 'start') {
        next.round += 1;
        next.tick = 0;
        next.phase = 'countdown';
        next.startedAt = now();
        next.finishers = [];
        next.pads = padsFor(next.track, next.seed);
        next.seats.forEach((seat, slot) => resetSeat(seat, next.track, slot));
        return next;
      }

      const seat = next.seats[seatOf(next, actor.actorId)]!;
      seat.steer = Math.round(Number(body['steer']) * 1000) / 1000;
      seat.throttle = Math.round(Number(body['throttle']) * 1000) / 1000;
      seat.wantBoost = body['boost'] === true;
      return next;
    },

    async advanceTime(state: Readonly<PixelRacersState>) {
      if (state.phase !== 'countdown' && state.phase !== 'racing') return undefined;
      const target = Math.floor(((now() - state.startedAt) * HZ) / 1000);
      if (target <= state.tick) return undefined;

      const next = structuredClone(state) as PixelRacersState;
      const dt = 1 / (HZ * SUBSTEPS);
      let budget = target - next.tick;
      while (budget > 0 && next.phase !== 'finished') {
        budget -= 1;
        next.tick += 1;
        if (next.phase === 'countdown') {
          if (next.tick >= START_DELAY_TICKS) {
            next.phase = 'racing';
            next.startedAt += (START_DELAY_TICKS * 1000) / HZ;
            next.tick = 0;
          }
          continue;
        }
        for (const seat of next.seats) {
          for (let step = 0; step < SUBSTEPS; step += 1) driveSeat(next, seat, dt);
          collectPads(next, seat);
          scoreProgress(next, seat);
        }
        if (next.seats.length > 0 && next.seats.every((seat) => seat.finishedTick > 0)) next.phase = 'finished';
        if (next.tick >= RACE_LIMIT_TICKS) next.phase = 'finished';
      }
      return next;
    },

    async snapshot(state: Readonly<PixelRacersState>) {
      return view(state);
    },

    async snapshotForPlayer(state: Readonly<PixelRacersState>, actor: ActionContext) {
      const me = actor.grantedScopes.has('game.action.submit') ? seatOf(state, actor.actorId) : -1;
      const player: PixelRacersPlayerSnapshot = {
        ...view(state),
        me,
        myBoost: me >= 0 ? Math.round(state.seats[me]!.boost) : 0,
        boostMax: BOOST_MAX,
      };
      return player;
    },

    async restore(saved: unknown) {
      const candidate = saved as PixelRacersState | null;
      if (
        !candidate ||
        typeof candidate !== 'object' ||
        !Array.isArray(candidate.seats) ||
        !Array.isArray(candidate.members) ||
        !Array.isArray(candidate.pads) ||
        !candidate.track ||
        !Number.isInteger(candidate.seed)
      ) {
        fail('A private Pixel Racers checkpoint is required.');
      }
      return structuredClone(candidate) as PixelRacersState;
    },

    async shutdown() {
      // No timers or sockets are held; the session clock owns the tick.
    },
  };
}

export const pixelRacersRuntime = createPixelRacersRuntime();
