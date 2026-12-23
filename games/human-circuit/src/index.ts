/**
 * Human Circuit: one machine, divided between its operators.
 *
 * A signal packet walks a chain of stages. Each stage is owned by an operator
 * who sets its bus, but the bus a stage *requires* is legible only to the
 * operator of the stage behind it. Nobody can see the whole wiring diagram, so
 * the machine only runs if people read their gauges out loud.
 *
 * The runtime owns the packet, the dwell deadline, every fault, the level
 * ladder and the required wiring. Clients set one bus selector and nothing else.
 */
import {
  type ActionContext,
  type GameAction,
  type GameRuntime,
  RuntimeActionError,
  RUNTIME_ERROR_CODES as E,
} from '@play-platform/contracts';

export const HUMAN_CIRCUIT_MODULE_ID = 'org.play.human-circuit-runtime';

/** Bus selector positions available at every stage. */
export const BUSES = ['MAIN', 'BYPASS', 'GROUND', 'BUFFER'] as const;
export type Bus = (typeof BUSES)[number];

const HZ = 10;
const MAX_SEATS = 6;
const FAULT_LIMIT = 3;
const QUOTA = 3;

/** Level ladder: more stages, less dwell. Level 1 is the three-component MVP. */
const LEVELS = [
  { stages: 3, dwell: 60 },
  { stages: 4, dwell: 48 },
  { stages: 5, dwell: 38 },
] as const;

export interface Station {
  stage: number;
  owner: string | null;
  bus: number;
}

export interface Packet {
  stage: number;
  enteredTick: number;
  serial: number;
}

export interface HumanCircuitState {
  phase: 'idle' | 'running' | 'tripped' | 'complete';
  round: number;
  tick: number;
  startedAt: number;
  level: number;
  members: string[];
  stations: Station[];
  packet: Packet | null;
  faults: number;
  delivered: number;
  quota: number;
  lastEvent: 'none' | 'routed' | 'faulted' | 'delivered' | 'levelled';
  log: string[];
  /** Private checkpoint fields; these never reach a browser. */
  seed: number;
  random: number;
  /** The wiring the machine demands, indexed by stage. Never published whole. */
  requirements: number[];
}

export interface PublicStation {
  stage: number;
  owner: string | null;
  bus: number;
  busLabel: Bus;
}

export interface HumanCircuitSnapshot {
  phase: HumanCircuitState['phase'];
  round: number;
  tick: number;
  level: number;
  levels: number;
  stations: PublicStation[];
  buses: readonly Bus[];
  packet: { stage: number; serial: number; remaining: number } | null;
  dwell: number;
  faults: number;
  faultLimit: number;
  delivered: number;
  quota: number;
  lastEvent: HumanCircuitState['lastEvent'];
  log: string[];
  operators: number;
}

export interface HumanCircuitPlayerSnapshot extends HumanCircuitSnapshot {
  /** Stage indices this actor operates; empty for observers. */
  mine: number[];
  /**
   * Gauges this actor can read: the required bus for the stage *after* each
   * stage they own. This is the only place a requirement is ever disclosed.
   */
  relays: Array<{ stage: number; required: number; requiredLabel: Bus }>;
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

function levelAt(level: number): { stages: number; dwell: number } {
  return LEVELS[Math.min(LEVELS.length - 1, Math.max(0, level - 1))]!;
}

function seatIndex(state: Readonly<HumanCircuitState>, actorId: string): number {
  return state.members.indexOf(actorId);
}

/** Stations are dealt round-robin so every operator holds at least one stage. */
function assignStations(state: HumanCircuitState): void {
  const { stages } = levelAt(state.level);
  const stations: Station[] = [];
  for (let stage = 0; stage < stages; stage += 1) {
    const owner = state.members.length ? state.members[stage % state.members.length]! : null;
    const existing = state.stations[stage];
    stations.push({ stage, owner, bus: existing ? existing.bus : 0 });
  }
  state.stations = stations;
}

/** Draws a fresh wiring demand for every stage of the current level. */
function rewire(state: HumanCircuitState): void {
  const { stages } = levelAt(state.level);
  const requirements: number[] = [];
  let value = state.random;
  for (let stage = 0; stage < stages; stage += 1) {
    value = nextRandom(value);
    requirements.push(value % BUSES.length);
  }
  state.random = value;
  state.requirements = requirements;
}

function note(state: HumanCircuitState, message: string): void {
  state.log.unshift(message);
  if (state.log.length > 8) state.log.length = 8;
}

function spawnPacket(state: HumanCircuitState): void {
  rewire(state);
  const serial = (state.packet?.serial ?? 0) + 1;
  state.packet = { stage: 0, enteredTick: state.tick, serial };
}

function view(state: Readonly<HumanCircuitState>): HumanCircuitSnapshot {
  const { dwell } = levelAt(state.level);
  return {
    phase: state.phase,
    round: state.round,
    tick: state.tick,
    level: state.level,
    levels: LEVELS.length,
    stations: state.stations.map((station) => ({
      stage: station.stage,
      owner: station.owner,
      bus: station.bus,
      busLabel: BUSES[station.bus]!,
    })),
    buses: BUSES,
    packet: state.packet
      ? {
          stage: state.packet.stage,
          serial: state.packet.serial,
          remaining: Math.max(0, dwell - (state.tick - state.packet.enteredTick)),
        }
      : null,
    dwell,
    faults: state.faults,
    faultLimit: FAULT_LIMIT,
    delivered: state.delivered,
    quota: state.quota,
    lastEvent: state.lastEvent,
    log: [...state.log],
    operators: state.members.length,
  };
}

export function createHumanCircuitRuntime(now: () => number = Date.now): GameRuntime<HumanCircuitState> {
  return {
    async create({ seed }) {
      const value = hash(seed);
      const state: HumanCircuitState = {
        phase: 'idle',
        round: 0,
        tick: 0,
        startedAt: 0,
        level: 1,
        members: [],
        stations: [],
        packet: null,
        faults: 0,
        delivered: 0,
        quota: QUOTA,
        lastEvent: 'none',
        log: [],
        seed: value,
        random: value,
        requirements: [],
      };
      assignStations(state);
      rewire(state);
      return state;
    },

    async validateAction(action: GameAction, actor: ActionContext, state: Readonly<HumanCircuitState>) {
      if (!actor.grantedScopes.has('game.action.submit')) {
        throw new RuntimeActionError(E.missingScope, 'Operator access is required to act.', false);
      }
      const payload = action.payload;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) fail('Expected an action object.');
      const body = payload as Record<string, unknown>;

      if (action.type === 'join') {
        if (state.phase === 'running') fail('Wait for the current run to finish.');
        if (seatIndex(state, actor.actorId) >= 0) fail('You already hold a station.');
        if (state.members.length >= MAX_SEATS) fail('Every station is staffed.');
        return;
      }
      if (action.type === 'leave') {
        if (seatIndex(state, actor.actorId) < 0) fail('You do not hold a station.');
        return;
      }
      if (action.type === 'start') {
        if (!actor.grantedScopes.has('session.game.switch')) {
          throw new RuntimeActionError(E.missingScope, 'Only the host powers up the machine.', false);
        }
        if (state.phase === 'running') fail('The machine is already running.');
        if (state.members.length < 1) fail('At least one operator must be present.');
        if (body['round'] !== state.round) fail('This round has already changed.');
        return;
      }
      if (action.type === 'set') {
        if (state.phase !== 'running') fail('The machine is not running.');
        if (body['round'] !== state.round) fail('This round has already changed.');
        const stage = body['stage'];
        const bus = body['bus'];
        if (typeof stage !== 'number' || !Number.isInteger(stage) || stage < 0 || stage >= state.stations.length) {
          fail('That stage is not on this machine.');
        }
        if (typeof bus !== 'number' || !Number.isInteger(bus) || bus < 0 || bus >= BUSES.length) {
          fail('That bus position does not exist.');
        }
        if (state.stations[stage]!.owner !== actor.actorId) fail('You do not operate that stage.');
        if (Object.keys(body).some((key) => key !== 'round' && key !== 'stage' && key !== 'bus')) {
          fail('Unexpected selector field.');
        }
        return;
      }
      throw new RuntimeActionError(E.unknownActionType, `Unknown Human Circuit action: ${action.type}`, false);
    },

    async applyAction(action: GameAction, actor: ActionContext, state: Readonly<HumanCircuitState>) {
      const next = structuredClone(state) as HumanCircuitState;
      const body = action.payload as Record<string, unknown>;

      if (action.type === 'join') {
        next.members.push(actor.actorId);
        assignStations(next);
        return next;
      }
      if (action.type === 'leave') {
        next.members = next.members.filter((id) => id !== actor.actorId);
        assignStations(next);
        if (next.members.length === 0) {
          next.phase = 'idle';
          next.packet = null;
          next.faults = 0;
          next.delivered = 0;
          next.level = 1;
          next.lastEvent = 'none';
          assignStations(next);
          rewire(next);
        }
        return next;
      }
      if (action.type === 'start') {
        next.round += 1;
        next.tick = 0;
        next.phase = 'running';
        next.startedAt = now();
        next.level = 1;
        next.faults = 0;
        next.delivered = 0;
        next.lastEvent = 'none';
        next.log = [];
        assignStations(next);
        next.stations = next.stations.map((station) => ({ ...station, bus: 0 }));
        spawnPacket(next);
        note(next, 'Machine powered up.');
        return next;
      }

      const stage = Number(body['stage']);
      next.stations[stage]!.bus = Number(body['bus']);
      return next;
    },

    async advanceTime(state: Readonly<HumanCircuitState>) {
      if (state.phase !== 'running') return undefined;
      const target = Math.floor(((now() - state.startedAt) * HZ) / 1000);
      if (target <= state.tick) return undefined;

      const next = structuredClone(state) as HumanCircuitState;
      let budget = target - next.tick;
      while (budget > 0 && next.phase === 'running') {
        budget -= 1;
        next.tick += 1;
        const packet = next.packet;
        if (!packet) continue;
        const { stages, dwell } = levelAt(next.level);
        if (next.tick - packet.enteredTick < dwell) continue;

        const station = next.stations[packet.stage]!;
        const required = next.requirements[packet.stage]!;
        if (station.bus !== required) {
          next.faults += 1;
          next.lastEvent = 'faulted';
          note(next, `Stage ${packet.stage + 1} was on ${BUSES[station.bus]}, not ${BUSES[required]}.`);
          if (next.faults >= FAULT_LIMIT) {
            next.phase = 'tripped';
            next.packet = null;
            note(next, 'Breaker tripped.');
            continue;
          }
          spawnPacket(next);
          continue;
        }

        packet.stage += 1;
        packet.enteredTick = next.tick;
        if (packet.stage < stages) {
          next.lastEvent = 'routed';
          continue;
        }

        next.delivered += 1;
        next.lastEvent = 'delivered';
        note(next, `Signal ${packet.serial} delivered.`);
        if (next.delivered >= next.quota) {
          if (next.level >= LEVELS.length) {
            next.phase = 'complete';
            next.packet = null;
            note(next, 'All circuits cleared.');
            continue;
          }
          next.level += 1;
          next.delivered = 0;
          next.lastEvent = 'levelled';
          assignStations(next);
          next.stations = next.stations.map((item) => ({ ...item, bus: 0 }));
          note(next, `Circuit ${next.level} engaged.`);
        }
        spawnPacket(next);
      }
      return next;
    },

    async snapshot(state: Readonly<HumanCircuitState>) {
      return view(state);
    },

    async snapshotForPlayer(state: Readonly<HumanCircuitState>, actor: ActionContext) {
      const operator = actor.grantedScopes.has('game.action.submit');
      const mine = operator
        ? state.stations.filter((station) => station.owner === actor.actorId).map((station) => station.stage)
        : [];
      // Each operator reads the gauge for the stage downstream of their own.
      const relays = mine.map((stage) => {
        const target = (stage + 1) % Math.max(1, state.stations.length);
        const required = state.requirements[target] ?? 0;
        return { stage: target, required, requiredLabel: BUSES[required]! };
      });
      const player: HumanCircuitPlayerSnapshot = { ...view(state), mine, relays };
      return player;
    },

    async restore(saved: unknown) {
      const candidate = saved as HumanCircuitState | null;
      if (
        !candidate ||
        typeof candidate !== 'object' ||
        !Array.isArray(candidate.stations) ||
        !Array.isArray(candidate.members) ||
        !Array.isArray(candidate.requirements) ||
        !Number.isInteger(candidate.random)
      ) {
        fail('A private Human Circuit checkpoint is required.');
      }
      return structuredClone(candidate) as HumanCircuitState;
    },

    async shutdown() {
      // No timers or sockets are held; the session clock owns the tick.
    },
  };
}

export const humanCircuitRuntime = createHumanCircuitRuntime();
