/**
 * Pocket Arena: a server-authoritative top-down elimination arena.
 *
 * Clients stream a movement intent (a direction vector) and nothing else. This
 * runtime owns player positions, power-up spawns, collision/elimination, the
 * score, and the round lifecycle. A browser can draw a player but can never
 * place one. Each player's remaining dash cooldown is private: rivals see your
 * position and score, not whether your dash is ready.
 */
import {
  type ActionContext,
  type GameAction,
  type GameRuntime,
  RuntimeActionError,
  RUNTIME_ERROR_CODES as E,
} from '@play-platform/contracts';

export const POCKET_ARENA_MODULE_ID = 'org.play.pocket-arena-runtime';

/** The world is measured in the same units the client renders. */
export const WORLD = { width: 400, height: 300 } as const;

const HZ = 20;
const MAX_SEATS = 8;
const MIN_SEATS = 2;
const PLAYER_RADIUS = 6;
const SPEED = 90; // units per second
const DASH_SPEED = 260;
const DASH_TICKS = HZ / 5; // dash lasts 0.2s
const DASH_COOLDOWN_TICKS = HZ * 3;
const POWERUP_RADIUS = 7;
const POWERUP_COUNT = 3;
const POWERUP_RESPAWN_TICKS = HZ * 6;
const ROUND_LIMIT_TICKS = HZ * 120; // 2-minute rounds
const START_DELAY_TICKS = HZ * 2;
const ELIM_SCORE = 1;

type Vec = { x: number; y: number };

export interface ArenaSeat {
  id: string;
  x: number;
  y: number;
  /** Public score. */
  score: number;
  alive: boolean;
  /** Private: dash state is stripped from the public snapshot. */
  dashTicks: number;
  dashCooldown: number;
  intent: Vec;
}

interface PowerUp {
  id: number;
  x: number;
  y: number;
  active: boolean;
  respawnAt: number;
}

export interface ArenaState {
  revision: number;
  tick: number;
  phase: 'lobby' | 'starting' | 'running' | 'finished';
  seats: ArenaSeat[];
  powerups: PowerUp[];
  winnerId: string | null;
  seed: string;
  rngState: number;
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist2(a: Vec, b: Vec): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function normalize(v: Vec): Vec {
  const len = Math.hypot(v.x, v.y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

function spawnPoint(index: number, count: number): Vec {
  // Evenly space players around a ring inside the arena.
  const angle = (index / Math.max(1, count)) * Math.PI * 2;
  const rx = WORLD.width / 2 - 40;
  const ry = WORLD.height / 2 - 40;
  return {
    x: WORLD.width / 2 + rx * Math.cos(angle),
    y: WORLD.height / 2 + ry * Math.sin(angle),
  };
}

export class PocketArenaRuntime implements GameRuntime<ArenaState> {
  async create(init: { sessionId: string; gameInstanceId: string; seed: string }): Promise<ArenaState> {
    return {
      revision: 0,
      tick: 0,
      phase: 'lobby',
      seats: [],
      powerups: [],
      winnerId: null,
      seed: init.seed,
      rngState: hashSeed(init.seed),
    };
  }

  async restore(s: unknown): Promise<ArenaState> {
    return s as ArenaState;
  }

  async snapshot(s: Readonly<ArenaState>): Promise<unknown> {
    return this.publicSnapshot(s);
  }

  async snapshotForPlayer(s: Readonly<ArenaState>, _actor: ActionContext): Promise<unknown> {
    return this.publicSnapshot(s);
  }

  private publicSnapshot(s: Readonly<ArenaState>): unknown {
    return {
      revision: s.revision,
      tick: s.tick,
      phase: s.phase,
      winnerId: s.winnerId,
      players: s.seats.map((seat) => ({
        id: seat.id,
        x: Math.round(seat.x * 100) / 100,
        y: Math.round(seat.y * 100) / 100,
        score: seat.score,
        alive: seat.alive,
        // dash state intentionally omitted (private).
      })),
      powerups: s.powerups
        .filter((p) => p.active)
        .map((p) => ({ id: p.id, x: Math.round(p.x), y: Math.round(p.y) })),
      world: WORLD,
    };
  }

  async validateAction(a: GameAction, c: ActionContext, s: Readonly<ArenaState>): Promise<void> {
    if (a.type === 'join') {
      if (s.phase !== 'lobby') {
        throw new RuntimeActionError(E.gameNotRunning, 'cannot join after the round has started', false);
      }
      if (s.seats.length >= MAX_SEATS) {
        throw new RuntimeActionError(E.gameNotRunning, 'arena is full', false);
      }
      if (s.seats.some((seat) => seat.id === c.actorId)) {
        throw new RuntimeActionError(E.invalidPayload, 'already seated', false);
      }
      return;
    }
    if (a.type === 'start') {
      if (s.phase !== 'lobby') {
        throw new RuntimeActionError(E.gameNotRunning, 'round already started', false);
      }
      if (s.seats.length < MIN_SEATS) {
        throw new RuntimeActionError(E.gameNotRunning, `need at least ${MIN_SEATS} players to start`, true);
      }
      return;
    }
    if (a.type === 'move') {
      if (s.phase !== 'running') {
        throw new RuntimeActionError(E.gameNotRunning, 'round is not running', true);
      }
      const seat = s.seats.find((x) => x.id === c.actorId);
      if (!seat) {
        throw new RuntimeActionError(E.invalidPayload, 'you are not in this arena', false);
      }
      if (!seat.alive) {
        throw new RuntimeActionError(E.gameNotRunning, 'eliminated players cannot move', false);
      }
      const payload = a.payload as Partial<Vec> | undefined;
      if (!payload || typeof payload.x !== 'number' || typeof payload.y !== 'number') {
        throw new RuntimeActionError(E.invalidPayload, 'move requires numeric x and y', false);
      }
      return;
    }
    if (a.type === 'dash') {
      if (s.phase !== 'running') {
        throw new RuntimeActionError(E.gameNotRunning, 'round is not running', true);
      }
      const seat = s.seats.find((x) => x.id === c.actorId);
      if (!seat || !seat.alive) {
        throw new RuntimeActionError(E.gameNotRunning, 'you cannot dash now', false);
      }
      if (seat.dashCooldown > 0 || seat.dashTicks > 0) {
        throw new RuntimeActionError(E.invalidPayload, 'dash is on cooldown', true);
      }
      return;
    }
    throw new RuntimeActionError(E.unknownActionType, `unknown action type: ${a.type}`, false);
  }

  async applyAction(a: GameAction, c: ActionContext, s: Readonly<ArenaState>): Promise<ArenaState> {
    await this.validateAction(a, c, s);
    const next: ArenaState = {
      ...s,
      seats: s.seats.map((seat) => ({ ...seat, intent: { ...seat.intent } })),
      powerups: s.powerups.map((p) => ({ ...p })),
    };
    if (a.type === 'join') {
      const at = spawnPoint(next.seats.length, next.seats.length + 1);
      next.seats.push({
        id: c.actorId,
        x: at.x,
        y: at.y,
        score: 0,
        alive: true,
        dashTicks: 0,
        dashCooldown: 0,
        intent: { x: 0, y: 0 },
      });
    } else if (a.type === 'start') {
      next.phase = 'starting';
      next.tick = 0;
      next.powerups = this.spawnPowerups(next);
    } else if (a.type === 'move') {
      const seat = next.seats.find((x) => x.id === c.actorId)!;
      const payload = a.payload as Vec;
      seat.intent = normalize({ x: payload.x, y: payload.y });
    } else if (a.type === 'dash') {
      const seat = next.seats.find((x) => x.id === c.actorId)!;
      seat.dashTicks = DASH_TICKS;
      seat.dashCooldown = DASH_COOLDOWN_TICKS;
    }
    next.revision += 1;
    return next;
  }

  private spawnPowerups(s: ArenaState): PowerUp[] {
    const rng = mulberry(s.rngState);
    const out: PowerUp[] = [];
    for (let i = 0; i < POWERUP_COUNT; i++) {
      out.push({
        id: i,
        x: 30 + rng() * (WORLD.width - 60),
        y: 30 + rng() * (WORLD.height - 60),
        active: true,
        respawnAt: 0,
      });
    }
    return out;
  }

  async advanceTime(s: Readonly<ArenaState>): Promise<ArenaState | undefined> {
    if (s.phase === 'lobby' || s.phase === 'finished') {
      return undefined;
    }
    const next: ArenaState = {
      ...s,
      seats: s.seats.map((seat) => ({ ...seat, intent: { ...seat.intent } })),
      powerups: s.powerups.map((p) => ({ ...p })),
    };
    next.tick = s.tick + 1;

    if (next.phase === 'starting') {
      if (next.tick >= START_DELAY_TICKS) {
        next.phase = 'running';
        next.tick = 0;
      }
      next.revision += 1;
      return next;
    }

    // running
    const dt = 1 / HZ;
    for (const seat of next.seats) {
      if (!seat.alive) continue;
      if (seat.dashCooldown > 0) seat.dashCooldown -= 1;
      const dashing = seat.dashTicks > 0;
      if (dashing) seat.dashTicks -= 1;
      const speed = dashing ? DASH_SPEED : SPEED;
      const dir = normalize(seat.intent);
      seat.x = clamp(seat.x + dir.x * speed * dt, PLAYER_RADIUS, WORLD.width - PLAYER_RADIUS);
      seat.y = clamp(seat.y + dir.y * speed * dt, PLAYER_RADIUS, WORLD.height - PLAYER_RADIUS);
    }

    // Eliminations: a dashing player eliminates anyone they collide with.
    for (const dasher of next.seats) {
      if (!dasher.alive || dasher.dashTicks <= 0) continue;
      for (const other of next.seats) {
        if (other.id === dasher.id || !other.alive) continue;
        const rr = (PLAYER_RADIUS * 2) * (PLAYER_RADIUS * 2);
        if (dist2(dasher, other) <= rr) {
          other.alive = false;
          dasher.score += ELIM_SCORE;
        }
      }
    }

    // Power-up pickup resets dash cooldown (the reward for map movement).
    for (const p of next.powerups) {
      if (!p.active) {
        if (p.respawnAt > 0 && next.tick >= p.respawnAt) {
          p.active = true;
          p.respawnAt = 0;
        }
        continue;
      }
      for (const seat of next.seats) {
        if (!seat.alive) continue;
        const rr = (PLAYER_RADIUS + POWERUP_RADIUS) * (PLAYER_RADIUS + POWERUP_RADIUS);
        if (dist2(seat, p) <= rr) {
          p.active = false;
          p.respawnAt = next.tick + POWERUP_RESPAWN_TICKS;
          seat.dashCooldown = 0;
          break;
        }
      }
    }

    // Win condition: last player alive, or highest score when the timer ends.
    const alive = next.seats.filter((seat) => seat.alive);
    if (alive.length === 1 && next.seats.length > 1) {
      next.phase = 'finished';
      next.winnerId = alive[0] ? alive[0].id : null;
    } else if (next.tick >= ROUND_LIMIT_TICKS) {
      next.phase = 'finished';
      const best = [...next.seats].sort((a, b) => b.score - a.score)[0];
      next.winnerId = best ? best.id : null;
    }

    next.revision += 1;
    return next;
  }

  async shutdown(): Promise<void> {
    // Stateless: nothing to release.
  }
}

export const runtime = new PocketArenaRuntime();
export default runtime;
