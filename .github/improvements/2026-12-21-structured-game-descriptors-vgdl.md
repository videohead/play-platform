# Workplan: Structured Game Descriptors (VGDL / ADR-012)

**Author:** GitHub Copilot  
**Date:** 2026-12-21  
**Status:** Proposed Workplan  
**Target:** `@play-platform` catalog (`/opt/dev-projects/play-platform/games`)  
**Companion Architecture:** [`docs/adr/ADR-012-shared-game-description-tree.md`](../../docs/adr/ADR-012-shared-game-description-tree.md)  
**Theoretical Baseline:** [General Video Game AI Competition (GVGAI)](https://gaigresearch.github.io/projects/GVGAI) & Video Game Description Language (VGDL, Schaul 2013)

---

## 1. Executive Summary & Problem Statement

### The Problem
The `play-platform` repository contains 54 game directories under `games/`. Currently, an LLM agent interacting with the platform via MCP tools (`play_game_describe`, `play_game_legal_actions`, `play_game_simulate_action`, `play_game_submit_action`) faces an acute comprehension bottleneck:
- **Only 1 game ([`charades`](../../games/charades/src/index.ts#L114)) implements the authoritative `describe()` and `legalActions()` interfaces.**
- The remaining **53 games** fall back to [`services/session-service/src/describe.ts`](../../services/session-service/src/describe.ts), which inspects the raw snapshot shape and outputs a `completeness: 'derived'` tree.
- A derived tree provides field names but **no action vocabulary**, **no payload schemas**, **no state transitions**, **no rules**, and **no termination conditions**.
- Consequently, an LLM agent attempting to play or direct a game must guess action types and JSON payload structures, resulting in repeated `RuntimeActionError.invalidPayload` or `unknownActionType` errors, token waste, and high latency (minutes per game rather than milliseconds).

### The Solution: VGDL & ADR-012 Retargeting
In the General Video Game AI (GVGAI) competition, autonomous agents successfully played hundreds of unseen video games zero-shot because games were expressed in **Video Game Description Language (VGDL)**. VGDL established that any game becomes machine-readable when broken into a fixed small set of declarative sections.

[ADR-012](../../docs/adr/ADR-012-shared-game-description-tree.md) retargeted VGDL for authoritative WebRTC/WebSocket multiplayer:
| VGDL Component | ADR-012 Schema (`@play-platform/contracts`) | Purpose for LLM Agent |
| :--- | :--- | :--- |
| `SpriteSet` | `entities: EntityDescription[]` | Maps game nouns and snapshot paths (`players[].points`, `deck[]`) with key decision attributes. |
| Avatar Types & Input | `actions: ActionDescription[]` | Specifies action types, role gates, legal phases, preconditions, JSON Schemas, and concrete `example` payloads. |
| `InteractionSet` | `rules: RuleDescription[]` | Declares runtime-applied consequences as explicit `when` $\to$ `then` clauses. |
| `LevelMapping` | `phases: PhaseDescription[]` | Models the legal-move regimes (`idle`, `playing`, `reveal`) and transition triggers. |
| `TerminationSet` | `termination: TerminationDescription[]` | Specifies victory and defeat conditions (`when` $\to$ `outcome`). |
| Forward Model | `legalActions()` & `simulate()` | Allows the model to inspect valid moves from the current position and test hypotheses before sending live actions. |

Implementing this across 54 games sounds like a massive lift. However, because **31 of the games share centralized engine runtimes**, this workplan leverages high-leverage architectural boundaries to achieve **80% coverage in the first phase**, followed by targeted native game batches.

---

## 2. Catalog Audit & Complexity Breakdown

A full audit of all 54 directories in `games/` identifies four distinct implementation tiers:

```
Total Games (54)
 ├── Tier 1: Game Deck Shared Engine (24 games) [Engine-Level Leverage]
 ├── Tier 2: Stage & Hand Shared Engines (7 games) [Engine-Level Leverage]
 ├── Tier 3: Native Server-Authoritative Games (11 games) [Custom Logic]
 ├── Tier 4: Native Legacy Ports (9 games, 1 complete) [Custom Logic]
 └── Tier 5: Standalone / External Experiments (3 games) [Metadata / Passthrough]
```

### Detailed Tier Inventory

| Tier | Archetype | Count | Games | Description Scope |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Game Deck Ports** | **24** | `afterimage`, `bellows`, `blot-test`, `borrowed-eyes`, `counterpoise`, `dead-air`, `elbow-room`, `face-value`, `future-post`, `horse-trade`, `hotel-portage`, `life-raft`, `light-leaks`, `minor-estates`, `night-council`, `palinode`, `ratchet-choir`, `silence-auction`, `slip-index`, `soft-corner`, `split-nib`, `turnstile`, `unpick`, `velvet-rope` | Single shared engine ([`packages/deck-games`](../../packages/deck-games)). Actions are uniform (`ready`, `start`, `input`). Mechanics and card pools already exist in [`packages/deck-games/src/help.mjs`](../../packages/deck-games/src/help.mjs). |
| **2** | **Stage & Hand Games** | **7** | **Stage (5):** `borrowed-voices`, `chatbots`, `over-your-shoulder`, `pirate-choir`, `sherlock-hmmms`<br>**Hand (2):** `marionettes`, `sticky-fingers` | Centralized engines in [`packages/stage-games`](../../packages/stage-games) and [`packages/hand-games`](../../packages/hand-games). Formats (`murder`, `jam`, `show`, `radio`, `shoulder`) have existing board instructions. |
| **3** | **Native Platform Games** | **11** | `chaos-controller`, `gravity-pong`, `human-circuit`, `movement`, `pixel-racers`, `pocket-arena`, `quantum-maze`, `signal-lost`, `swords-and-wizards`, `tagverse`, `tiny-planet` | Bespoke TypeScript runtimes (350–600 lines each). Require custom authored `describe()` and `legalActions()` in each game's `src/index.ts`. |
| **4** | **Native Legacy Ports** | **9** | `cold-read`, `dunno`, `graphogram`, `green-screen`, `improv`, `mafia`, `semantic`, `shape-tag`<br>*(Note: `charades` already complete)* | Ported trial games with individual custom runtimes (40–250 lines). Require custom `describe()` definitions. |
| **5** | **Standalone / External** | **3** | `ant-farm`, `outta-body`, `witches-brew` | Upstream HTML experiments without native authoritative server runtimes. Require static manifest descriptors and observer hints. |

---

## 3. The 80/20 Leverage Strategy

Rather than hand-writing 54 individual descriptors, the project will exploit the shared runtime architecture:

1. **Phase 1 addresses 31 games (57% of catalog)** by editing **3 shared engine files**:
   - `packages/deck-games/src/runtime.mjs`
   - `packages/stage-games/src/engine.mjs`
   - `packages/hand-games/src/index.ts`
   Because these engines already maintain per-game rule catalogs and help text (`help.mjs`), we can synthesize complete `GameDescription` trees dynamically from their existing metadata.
2. **Phase 2 addresses the 11 flagship native platform games**, grouped into three thematic batches of 3–4 games each.
3. **Phase 3 addresses the 8 legacy ports**, using `charades` as the structural template.
4. **Phase 4 & 5 handle edge cases, CI gates, and zero-shot validation**.

---

## 4. Phased Implementation Roadmap

```mermaid
graph TD
    P1[Phase 1: Engine-Level Generic Descriptors] -->|31 games converted to declared| P2[Phase 2: Flagship Native Platform Games]
    P2 -->|11 games converted to declared| P3[Phase 3: Native Legacy Ports]
    P3 -->|8 games converted to declared| P4[Phase 4: Standalone / External Handlers]
    P4 -->|3 games documented| P5[Phase 5: CI Gates & LLM Benchmark]
    
    subgraph "Phase 1: 57% Coverage in 3 PRs"
        P1A[Deck Games Runtime: 24 games]
        P1B[Stage Games Engine: 5 games]
        P1C[Hand Games Engine: 2 games]
    end
    
    subgraph "Phase 2: Flagship Games"
        P2A[Batch 2A: Physics & Arcade]
        P2B[Batch 2B: Coop & Grid]
        P2C[Batch 2C: Strategy & Roleplay]
    end
```

### Phase 1: Engine-Level Generic Descriptors (31 Games)
**Goal:** Automatically declare full VGDL descriptors for all Deck, Stage, and Hand games at the shared runtime boundary.

#### 1.1 Deck Games Engine (`packages/deck-games/src/runtime.mjs`)
- **Coverage:** 24 games (`horse-trade`, `silence-auction`, `night-council`, etc.).
- **Mechanism:**
  - Import existing metadata from `packages/deck-games/src/help.mjs` (`HELP_BY_ID[slug]`).
  - Wire `describe()` on the object returned by `createDeckRuntime(slug)`:
    - `objective`: Extracted from `help.summary` / `help.goal`.
    - `entities`: Common deck entities (`members[]`, `players[]`, `board`, `round`, `tick`).
    - `actions`:
      - `ready`: Take a seat (`phases: ['ready']`, example: `{}`).
      - `start`: Host starts round (`phases: ['ready']`, schema for `{ bots: number, round: number }`).
      - `input`: Submit card/move (`phases: ['playing']`, schema for `{ x, y, action, down, tap, round }`).
    - `rules`: State transition from `ready` $\to$ `playing` $\to$ `reveal` on timeout/completion.
    - `phases`: `ready` (seating/setup), `playing` (live interaction), `reveal` (round scoring).
    - `termination`: Round expiration and winner scoring.
  - Wire `legalActions(state, actor)`:
    - If `phase === 'ready'`: host gets `['ready', 'start']`, guests get `['ready']`.
    - If `phase === 'playing'`: seated players get `['input']`.

#### 1.2 Stage Games Engine (`packages/stage-games/src/engine.mjs`)
- **Coverage:** 5 games (`borrowed-voices`, `chatbots`, `over-your-shoulder`, `pirate-choir`, `sherlock-hmmms`).
- **Mechanism:**
  - Tap `packages/stage-games/src/board.mjs` format descriptors (`jam`, `show`, `shoulder`, `radio`, `murder`).
  - Author generic format descriptions that populate `entities`, `actions` (`ready`, `leave`, `step`, `vote`), `phases`, and `termination`.
  - Implement `legalActions(state, actor)` based on format state and seat ownership.

#### 1.3 Hand Games Engine (`packages/hand-games/src/index.ts`)
- **Coverage:** 2 games (`marionettes`, `sticky-fingers`).
- **Mechanism:**
  - Author runtime `describe()` and `legalActions()` for puppet tracking and gesture interactions.

**Phase 1 Milestone:** 32 / 54 games (59%) report `completeness: 'declared'`.

---

### Phase 2: Flagship Native Platform Games (11 Games)
**Goal:** Implement custom `describe()` and `legalActions()` in each standalone native game's `src/index.ts`.

#### Batch 2A: Physics & Real-Time Arcade
- **Games:** `gravity-pong`, `pixel-racers`, `pocket-arena`, `movement`.
- **Characteristics:** Fast tick loops (20–60Hz), continuous input states, vector coordinates.
- **Key Actions to Schema:**
  - `pixel-racers`: `{ type: 'steer', payload: { angle: number, thrust: number } }`, `{ type: 'ready' }`.
  - `gravity-pong`: `{ type: 'paddle', payload: { y: number } }`, `{ type: 'gravity', payload: { gx: number, gy: number } }`.
- **Entities:** Ball coordinates, paddle vectors, checkpoints, lap counts, track collision bounds.

#### Batch 2B: Cooperative & Grid Schematics
- **Games:** `quantum-maze`, `human-circuit`, `signal-lost`, `tiny-planet`.
- **Characteristics:** Discrete coordinate grids, shared puzzles, asymmetric player visibility.
- **Key Actions to Schema:**
  - `quantum-maze`: `{ type: 'move', payload: { direction: 'north'|'south'|'east'|'west' } }`, `{ type: 'toggle_gate' }`.
  - `signal-lost`: `{ type: 'tune_frequency', payload: { band: number } }`, `{ type: 'transmit', payload: { message: string } }`.
- **State Guide:** Clarify what fields in `snapshotForPlayer` are private (e.g., hidden walls, encrypted transmission bands).

#### Batch 2C: Asymmetric Strategy & Social
- **Games:** `chaos-controller`, `swords-and-wizards`, `tagverse`.
- **Characteristics:** Role assignment, turn phases, card/equipment inventory.
- **Key Actions to Schema:**
  - `chaos-controller`: Controller actions (`distort`, `scramble`) vs Participant actions (`navigate`, `stabilize`).
  - `swords-and-wizards`: Turn-based actions (`cast_spell`, `equip_item`, `attack`, `end_turn`).

**Phase 2 Milestone:** 43 / 54 games (80%) report `completeness: 'declared'`.

---

### Phase 3: Native Legacy Ports (8 Games)
**Goal:** Upgrade the imported native ports to match [`charades`](../../games/charades/src/index.ts).

- **Games:** `cold-read`, `dunno`, `graphogram`, `green-screen`, `improv`, `mafia`, `semantic`, `shape-tag`.
- **Approach:**
  - Port existing JSDoc and `UPSTREAM.md` mechanics into ADR-012 structures.
  - Example (`mafia`):
    - `entities`: `players[]`, `alive`, `roles` (mafia, detective, doctor, villager), `votes{}`.
    - `phases`: `day_discussion`, `day_vote`, `night_action`, `game_over`.
    - `actions`: `vote` (day), `target` (night), `ready`.
    - `termination`: Mafia eliminated (Villagers win) vs Mafia equals or exceeds Villagers (Mafia wins).

**Phase 3 Milestone:** 51 / 54 games (94%) report `completeness: 'declared'`.

---

### Phase 4: Standalone / External Handlers (3 Games)
**Goal:** Formalize behavior for games without native server runtimes.

- **Games:** `ant-farm`, `outta-body`, `witches-brew`.
- **Approach:**
  - In `services/session-service/src/describe.ts`, explicitly identify client-only / external games.
  - Return `completeness: 'partial'` with explicit actionable notes:
    - E.g., for `witches-brew`: `"External Morphazoid audio redirect; no server-authoritative multiplayer actions exist."`
    - E.g., for `ant-farm`: `"Autonomous browser sandbox simulation; agents should connect as observers."`

**Phase 4 Milestone:** 100% of catalog audited with no unhandled or ambiguous games.

---

### Phase 5: Tooling, Automated Verification, & LLM Benchmarking
**Goal:** Prevent regression and verify that an LLM can actually play zero-shot using the descriptors.

#### 5.1 Automated Contract Linter & CI Gate
- Create `scripts/test-game-descriptors.mjs`:
  - Iterates through all games registered in `services/session-service/src/catalog.ts`.
  - Instantiates each runtime and calls `describe()`.
  - Asserts that:
    1. Output validates against `GameDescription` schema (`@play-platform/contracts`).
    2. `completeness === 'declared'` (except explicit Phase 4 exemptions).
    3. Every declared action in `actions` has a valid `payloadSchema` and a valid `example`.
    4. Passing `action.example` to `runtime.validateAction()` does not throw `invalidPayload`.
  - Add to `npm test` pipeline.

#### 5.2 Forward Model Simulation Suite
- Verify that for every game, calling `runtime.legalActions(state, actor)` returns an array of strings that matches the action types documented in `describe().phases[currentPhase].actions`.
- Test `AuthoritativeRuntime.simulate(action)` with the provided `example` payload to verify the forward model advances state as described in `rules`.

#### 5.3 Zero-Shot LLM Evaluation Harness
- Use test utilities to run a synthetic agent benchmark:
  1. Boot a test session for each game.
  2. Call `play_game_describe`.
  3. Prompt an LLM (via LiteLLM / test runner): *"Given this game description and the current snapshot, select and format your next action."*
  4. Submit the LLM's chosen action to `play_game_submit_action`.
  5. **Pass Criteria:** $\ge 95\%$ of first-turn actions are accepted without `invalidPayload` or `unknownActionType` errors.

---

## 5. Risk Assessment & Mitigations

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| **Schema Drift** | High | If `validateAction()` logic changes but `describe().actions` is not updated, models will send rejected payloads. | **Unit Test Gate:** Test each action's `example` payload against `validateAction()`. If `example` fails validation, the build fails. |
| **Private State Leakage** | High | Describing private cards or hidden roles in `entities` could leak game secrets to unauthorized players. | `describe()` returns rule templates only, never live state. Dotted paths (`stateGuide`) document that private fields are omitted from unprivileged snapshots. |
| **High-Frequency Inputs** | Medium | Games like `gravity-pong` or `pixel-racers` take 20Hz vector inputs, which overwhelm token-based LLM chat loops. | Add a `pacing: 'discrete' \| 'continuous'` attribute to `actions`. For continuous games, define high-level macro actions or discrete direction commands that agents can send. |
| **TypeScript Graph Bloat** | Low | Modifying shared packages might require rebuilds across multiple dependents. | Use existing `scripts/build-games.mjs` and project references in `tsconfig.json`. |

---

## 6. Execution Schedule & Deliverables

| Milestone | Scope | Estimated Effort | Deliverable / Gate |
| :--- | :--- | :--- | :--- |
| **M1: Engine Descriptors** | 31 games (`deck-games`, `stage-games`, `hand-games`) | 2–3 days | PR updating 3 shared runtime files. 31 games report `completeness: 'declared'`. |
| **M2: Batch 2A (Physics)** | 4 games (`gravity-pong`, `pixel-racers`, `pocket-arena`, `movement`) | 2 days | PR updating game `src/index.ts`. Manifests pass `npm run test:gameplay`. |
| **M3: Batch 2B (Coop/Grid)**| 4 games (`quantum-maze`, `human-circuit`, `signal-lost`, `tiny-planet`) | 2 days | PR updating game `src/index.ts`. Snapshot guides verify hidden seat state. |
| **M4: Batch 2C (Social)** | 3 games (`chaos-controller`, `swords-and-wizards`, `tagverse`) | 2 days | PR updating game `src/index.ts`. Turn phase machines documented. |
| **M5: Legacy Ports** | 8 games (`cold-read`, `dunno`, `graphogram`, etc.) | 2–3 days | PR matching `charades` standard. |
| **M6: CI Gate & Benchmark** | Tooling & Test Suite | 1–2 days | `scripts/test-game-descriptors.mjs` running in CI. Zero-shot LLM pass rate verified. |

---

## 7. Immediate Next Steps

1. **Review and Approve Scope:** Confirm the M1 engine-level integration plan for `@play-platform/deck-games`.
2. **Prototype M1 on Deck Games:** Implement `describe()` in `packages/deck-games/src/runtime.mjs` backed by `help.mjs`.
3. **Validate with MCP Gateway:** Run `play_game_describe` against a `horse-trade` or `silence-auction` session and verify that the output transitions from `derived` to `declared` with zero schema errors.
