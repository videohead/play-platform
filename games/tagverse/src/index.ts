/**
 * TagVerse: a server-authoritative multiplayer tag arena with portals.
 *
 * Clients stream a movement intent (a direction vector) and nothing else. This
 * runtime owns player positions, the tag holder, portal teleports and their
 * cooldowns, the score, and the round lifecycle. A browser can draw a runner
 * but can never place one, pass the tag, or trigger a portal. Each runner's
 * movement intent and portal/tag lockouts are private: rivals see your
 * position and who is it, never where you're steering or whether your portal
 * is ready.
 */
import {
  type ActionContext,
  type GameAction,
  type GameRuntime,
  RuntimeActionError,
  RUNTIME_ERROR_CODES as E,
} from '@play-platform/contracts';

export const TAGVERSE_MODULE_ID = 'org.play.tagverse-runtime';

/** The world is measured in the same units the client renders. */
export const WORLD = { width: 480, height: 320 } as const;

const HZ = 20;
const MAX_SEATS = 10;
const MIN_SEATS = 2;
const PLAYER_RADIUS = 6;
const RUNNER_SPEED = 100; // units per second
const IT_SPEED = 112; // the chaser is slightly faster so the hunt converges
const TAG_LOCK_TICKS = HZ; // 1s no-tag-back window after a transfer
const TAG_SCORE = 1;
const PORTAL_RADIUS = 9;
const PORTAL_COOLDOWN_TICKS = HZ * 5; // a portal pair rests 5s after firing
const PORTAL_LINK_LOCK_TICKS = HZ / 2; // the teleported runner can't instantly re-enter
const ROUND_LIMIT_TICKS = HZ * 90; // 90-second rounds
const START_DELAY_TICKS = HZ * 2;

type Vec = { x: number; y: number };

export interface TagSeat {
  id: string;
  x: number;
  y: number;
  /** Public: tags forced on others. */
  score: number;
  /** Public: whether this runner currently holds the tag. */
  it: boolean;
  /** Private: movement intent is stripped from the public snapshot. */
  intent: Vec;
  /** Private: remaining no-tag-back lockout. */
  tagLock: number;
  /** Private: remaining portal re-entry lockout for this runner. */
  portalLock: number;
}

interface Portal {
  id: number;
  x: number;
  y: number;
  /** Id of the portal this one teleports to. */
  link: number;
  /** Private: tick at which this portal pair is usable again (0 = ready). */
  cooldownUntil: number;
}

export interface TagVerseState {
  revision: number;
  tick: number;
  phase: 'lobby' | 'starting' | 'running' | 'finished';
  seats: TagSeat[];
  portals: Portal[];
  loserId: string | null;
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
  // Evenly space runners around a ring inside the arena.
  const angle = (index / Math.max(1, count)) * Math.PI * 2;
  const rx = WORLD.width / 2 - 40;
  const ry = WORLD.height / 2 - 40;
  return {
    x: WORLD.width / 2 + rx * Math.cos(angle),
    y: WORLD.height / 2 + ry * Math.sin(angle),
  };
}

/** Fixed linked portal pairs (id N <-> id N+1) laid out symmetrically. */
const PORTAL_LAYOUT: ReadonlyArray<{ x: number; y: number }> = [
  { x: 80, y: 80 }, // 0 <-> 1
  { x: WORLD.width - 80, y: WORLD.height - 80 },
  { x: WORLD.width - 80, y: 80 }, // 2 <-> 3
  { x: 80, y: WORLD.height - 80 },
];

export class TagVerseRuntime implements GameRuntime<TagVerseState> {
  async create(init: { sessionId: string; gameInstanceId: string; seed: string }): Promise<TagVerseState> {
    return {
      revision: 0,
      tick: 0,
      phase: 'lobby',
      seats: [],
      portals: PORTAL_LAYOUT.map((p, id) => ({
        id,
        x: p.x,
        y: p.y,
        link: id % 2 === 0 ? id + 1 : id - 1,
        cooldownUntil: 0,
      })),
      loserId: null,
      seed: init.seed,
      rngState: hashSeed(init.seed),
    };
  }

  async restore(s: unknown): Promise<TagVerseState> {
    return s as TagVerseState;
  }

  async snapshot(s: Readonly<TagVerseState>): Promise<unknown> {
    return this.publicSnapshot(s);
  }

  async snapshotForPlayer(s: Readonly<TagVerseState>, _actor: ActionContext): Promise<unknown> {
    return this.publicSnapshot(s);
  }

  private publicSnapshot(s: Readonly<TagVerseState>): unknown {
    return {
      revision: s.revision,
      tick: s.tick,
      phase: s.phase,
      loserId: s.loserId,
      itId: s.seats.find((seat) => seat.it)?.id ?? null,
      players: s.seats.map((seat) => ({
        id: seat.id,
        x: Math.round(seat.x * 100) / 100,
        y: Math.round(seat.y * 100) / 100,
        score: seat.score,
        it: seat.it,
        // intent/tagLock/portalLock intentionally omitted (private).
      })),
      portals: s.portals.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        link: p.link,
        ready: p.cooldownUntil <= s.tick,
        // cooldownUntil intentionally omitted (private timing).
      })),
      world: WORLD,
    };
  }

  async validateAction(a: GameAction, c: ActionContext, s: Readonly<TagVerseState>): Promise<void> {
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
      const payload = a.payload as Partial<Vec> | undefined;
      if (!payload || typeof payload.x !== 'number' || typeof payload.y !== 'number') {
        throw new RuntimeActionError(E.invalidPayload, 'move requires numeric x and y', false);
      }
      return;
    }
    throw new RuntimeActionError(E.unknownActionType, `unknown action type: ${a.type}`, false);
  }

  async applyAction(a: GameAction, c: ActionContext, s: Readonly<TagVerseState>): Promise<TagVerseState> {
    await this.validateAction(a, c, s);
    const next: TagVerseState = {
      ...s,
      seats: s.seats.map((seat) => ({ ...seat, intent: { ...seat.intent } })),
      portals: s.portals.map((p) => ({ ...p })),
    };
    if (a.type === 'join') {
      const at = spawnPoint(next.seats.length, next.seats.length + 1);
      next.seats.push({
        id: c.actorId,
        x: at.x,
        y: at.y,
        score: 0,
        it: false,
        intent: { x: 0, y: 0 },
        tagLock: 0,
        portalLock: 0,
      });
    } else if (a.type === 'start') {
      next.phase = 'starting';
      next.tick = 0;
      // Choose the first tag holder deterministically from the seed.
      const rng = mulberry(next.rngState);
      const firstIt = Math.floor(rng() * next.seats.length);
      next.seats = next.seats.map((seat, i) => ({ ...seat, it: i === firstIt }));
    } else if (a.type === 'move') {
      const seat = next.seats.find((x) => x.id === c.actorId)!;
      const payload = a.payload as Vec;
      seat.intent = normalize({ x: payload.x, y: payload.y });
    }
    next.revision += 1;
    return next;
  }

  async advanceTime(s: Readonly<TagVerseState>): Promise<TagVerseState | undefined> {
    if (s.phase === 'lobby' || s.phase === 'finished') {
      return undefined;
    }
    const next: TagVerseState = {
      ...s,
      seats: s.seats.map((seat) => ({ ...seat, intent: { ...seat.intent } })),
      portals: s.portals.map((p) => ({ ...p })),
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

    // running: integrate movement, it chases a little faster.
    const dt = 1 / HZ;
    for (const seat of next.seats) {
      if (seat.tagLock > 0) seat.tagLock -= 1;
      if (seat.portalLock > 0) seat.portalLock -= 1;
      const speed = seat.it ? IT_SPEED : RUNNER_SPEED;
      const dir = normalize(seat.intent);
      seat.x = clamp(seat.x + dir.x * speed * dt, PLAYER_RADIUS, WORLD.width - PLAYER_RADIUS);
      seat.y = clamp(seat.y + dir.y * speed * dt, PLAYER_RADIUS, WORLD.height - PLAYER_RADIUS);
    }

    // Portals: a runner entering a ready portal pops out at its partner.
    for (const seat of next.seats) {
      if (seat.portalLock > 0) continue;
      for (const portal of next.portals) {
        if (portal.cooldownUntil > next.tick) continue;
        const rr = (PLAYER_RADIUS + PORTAL_RADIUS) * (PLAYER_RADIUS + PORTAL_RADIUS);
        if (dist2(seat, portal) <= rr) {
          const exit = next.portals.find((p) => p.id === portal.link);
          if (exit) {
            seat.x = clamp(exit.x, PLAYER_RADIUS, WORLD.width - PLAYER_RADIUS);
            seat.y = clamp(exit.y, PLAYER_RADIUS, WORLD.height - PLAYER_RADIUS);
            seat.portalLock = PORTAL_LINK_LOCK_TICKS;
            // Rest both ends of the pair so the link can't chain-fire.
            portal.cooldownUntil = next.tick + PORTAL_COOLDOWN_TICKS;
            exit.cooldownUntil = next.tick + PORTAL_COOLDOWN_TICKS;
          }
          break;
        }
      }
    }

    // Tag transfer: the it-runner touching an unlocked rival passes the tag.
    const chaser = next.seats.find((seat) => seat.it);
    if (chaser) {
      for (const other of next.seats) {
        if (other.id === chaser.id || other.tagLock > 0 || chaser.tagLock > 0) continue;
        const rr = (PLAYER_RADIUS * 2) * (PLAYER_RADIUS * 2);
        if (dist2(chaser, other) <= rr) {
          chaser.it = false;
          other.it = true;
          other.score += TAG_SCORE; // forcing the transfer earns the point
          chaser.tagLock = TAG_LOCK_TICKS;
          other.tagLock = TAG_LOCK_TICKS;
          break;
        }
      }
    }

    // Win condition: everyone but the tag holder wins when the timer ends.
    if (next.tick >= ROUND_LIMIT_TICKS) {
      next.phase = 'finished';
      const holder = next.seats.find((seat) => seat.it);
      next.loserId = holder ? holder.id : null;
    }

    next.revision += 1;
    return next;
  }

  async shutdown(): Promise<void> {
    // Stateless: nothing to release.
  }
}

export const runtime = new TagVerseRuntime();
export default runtime;
