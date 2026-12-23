# Versioned Contracts v0.1.0

The platform implements these contracts. This document summarizes their
boundaries; examples are abbreviated, not a replacement for the exported types
in [packages/contracts/src/index.ts](../packages/contracts/src/index.ts).
Runtime validation and contract tests define the executable behavior. Contract
changes require review and an ADR; preserve existing protocol versions and
authority boundaries.

## Identity and lifecycle
`sessionId` persistent, `mediaRoomId` persistent, `gameInstanceId` replaceable. Plugin lifecycle: initialize -> start -> pause/resume -> stop -> dispose. Dispose must be idempotent and release listeners, timers, renderers and game-specific RTC connections, not session media.

### Host takeover
`POST /api/session/:sessionId/host` accepts `{token}` containing the caller's own participant token. Only an authenticated human player or current host in that session may call it. The operation serializes with public-room membership changes, promotes the caller, demotes any previous host to player, and broadcasts `session.participants.changed`. Repeated requests by the current host are idempotent. It returns `{participantId, role: "host"}`; invalid/revoked/cross-session credentials, observers and agents are rejected. It does not change game state, session/media/instance IDs, or media connections. Existing WebSocket messages and their version are unchanged. See [ADR-013](adr/ADR-013-participant-host-takeover.md).

## Plugin manifest example
Publication additionally requires a homepage Game Card: nonblank single-line
`title` (at most 80 characters) and `description` (at most 240 characters), plus
a `tests` block naming the Playwright gameplay selector and the compiled
authoritative unit suite. Use `PublishedGameManifest` and SDK
`validateManifest` with `requirePublication: true`. `GET /api/games` drives
homepage cards automatically.
See [Game Registration SDK and API](game-registration.md) for `POST /api/games`,
staging requirements, operator authorization and mandatory card-launch tests.
```json
{"manifestVersion":"0.1.0","id":"org.example.movement","version":"0.1.0","sdkRange":">=0.1.0 <0.2.0","title":"Movement Arena","description":"Move together in a shared arena.","client":{"entrypoint":"./client.js","integrity":"sha256-REPLACE"},"server":{"moduleId":"org.example.movement-runtime","version":"0.1.0"},"players":{"min":1,"max":8},"capabilities":{"rendering":["canvas2d"],"transports":["authoritative-ws"],"agentRoles":["player","observer"]},"tests":{"gameplay":"movement","unit":"games/movement/dist/test/movement.test.js","players":2}}
```
Validate registry allowlist, bundle integrity, SDK version, declared browser capabilities and server module ID. Capability values are closed vocabularies: `rendering` is `dom`/`canvas2d`/`webgl`, `transports` must include `authoritative-ws` (the only implemented transport), and `agentRoles` is `player`/`observer`/`dungeon-master`.

## TypeScript plugin API
```ts
export interface GameAction {actionId:string;type:string;payload:unknown;expectedRevision?:number}
export interface ActionReceipt {actionId:string;status:'accepted'|'rejected';revision?:number;error?:{code:string;message:string;retryable:boolean}}
export interface GameSnapshot {gameInstanceId:string;revision:number;state:unknown;serverTime:string}
export interface GameContext {readonly sessionId:string;readonly gameInstanceId:string;readonly mountElement:HTMLElement;submitAction(action:GameAction):Promise<ActionReceipt>;getSnapshot():Promise<GameSnapshot>;onSnapshot(fn:(s:GameSnapshot)=>void):()=>void}
export interface GamePlugin {initialize(ctx:GameContext):Promise<void>;start():Promise<void>;pause():Promise<void>;resume():Promise<void>;stop(reason:'switch'|'session-end'|'error'):Promise<void>;dispose():Promise<void>}
export interface ActionContext {sessionId:string;gameInstanceId:string;actorId:string;actorKind:'human'|'agent';grantedScopes:ReadonlySet<string>}
export interface GameRuntime<S=unknown> {create(init:{sessionId:string;gameInstanceId:string;seed:string}):Promise<S>;validateAction(a:GameAction,c:ActionContext,s:Readonly<S>):Promise<void>;applyAction(a:GameAction,c:ActionContext,s:Readonly<S>):Promise<S>;snapshot(s:Readonly<S>):Promise<unknown>;restore(s:unknown):Promise<S>;shutdown():Promise<void>}
```
Runtime derives actor identity from authenticated connection. Serialize accepted actions, increment revisions, deduplicate actionId per actor/instance, reject stale expectedRevision and cross-session actions.

## WebSocket envelope
```json
{"protocol":"play.session","protocolVersion":"0.1.0","type":"game.action.submit","messageId":"msg_1","sessionId":"ses_1","gameInstanceId":"gin_1","payload":{"actionId":"act_1","type":"move","payload":{"dx":1,"dy":0}}}
```
Types: session.join, session.joined, session.participants.changed, session.resume, game.switch.request, game.switch.prepare, game.switch.commit, game.switch.abort, game.action.submit, game.action.receipt, game.state.snapshot, game.state.delta, session.notice, session.error. Switch epoch fences old actions; abort before commit retains previous game. Reconnect returns snapshot when revision missing. `session.notice` carries out-of-band text only (agent messages, dungeon-master broadcasts and phase calls) and never mutates authoritative state.

## MCP tool catalog `play.tools/0.1.0`
Use MCP Streamable HTTP `/mcp`, authenticated; MCP protocol revision independent of platform contract version. Publish JSON Schema inputSchema and structured outputs where supported.
| Tool | Scope | Arguments |
|---|---|---|
| play_session_get | session.read | sessionId |
| play_session_join | session.join | sessionId, requestedRole, inviteToken? |
| play_session_leave | session.join | sessionId |
| play_game_list | game.catalog.read | sessionId? |
| play_game_get_capabilities | game.rules.read | sessionId |
| play_game_get_state | game.state.read | sessionId, sinceRevision? |
| play_game_submit_action | game.action.submit | sessionId, gameInstanceId, actionId, actionType, payload, expectedRevision? |
| play_agent_send_message | session.message.send | sessionId, message, visibility |
| play_orchestrator_propose_event | game.event.propose | sessionId, eventType, payload, reason |
| play_orchestrator_request_switch | session.game.switch | sessionId, targetGameId, reason |

Observer cannot mutate. Orchestrator game switching requires host approval by default. Game action schemas are discoverable but still server validated. Deny arbitrary execution, secret access and privilege escalation.

### Participant additions after 0.1.0
The ten tools above are frozen: nothing may be removed, renamed or reordered. These read-only additions are participant-scoped because understanding a game is not an administrative act (ADR-012). `packages/contracts/test` asserts this list explicitly so the participant catalog cannot grow by accident.

| Tool | Scope | Arguments |
|---|---|---|
| play_game_describe | game.rules.read | sessionId |
| play_game_legal_actions | game.rules.read | sessionId, agentId? |
| play_game_simulate_action | game.state.read | sessionId, actionType, payload, agentId? |

`play_game_describe` returns the shared description tree (entities, actions with payload schemas, rules, phases, termination), derived from the snapshot and labelled `completeness` when a game declares none. `play_game_simulate_action` runs an action against a clone and changes nothing.

### Operator-scoped additions
Authoring, administration, dungeon-mastering, live direction and agent seating are additive and reach only tokens carrying the operator credential (`OPERATOR_SCOPES`); no participant role holds `game.admin`, and only a host holds the `game.dm.*` scopes.

| Tool | Scope | Arguments |
|---|---|---|
| play_admin_get_requirements | game.admin | — |
| play_admin_create_game | game.admin | directory, title, description |
| play_admin_register_game | game.admin | directory |
| play_admin_reload_catalog | game.admin | — |
| play_admin_list_sessions | game.admin | — |
| play_admin_session_status | game.admin | sessionId |
| play_admin_kick_participant | game.admin | sessionId, participantId |
| play_dm_broadcast | game.dm.broadcast | sessionId, message |
| play_dm_set_phase | game.dm.phase | sessionId, phase, note? |
| play_director_describe | game.direct | sessionId |
| play_director_apply | game.direct | sessionId, kind, target, value?, reason? |
| play_agent_add_player | game.agents.manage | sessionId, role, displayName?, icon? |
| play_agent_list | game.agents.manage | sessionId |
| play_agent_act | game.agents.manage | sessionId, agentId, actionId, actionType, payload, expectedRevision? |

Direction changes authoritative state and advances the revision; targets come from `play_director_describe` and are refused unless the game declares them (ADR-011). Seated agents act from their own seat, never the caller's.

The same catalog is also served as OpenAI function tools at `/v1/chat/completions`, `/v1/models` and `/v1/tools`, filtered to the caller's scopes and executed through the identical tool implementations. See [Game Registration SDK and API](game-registration.md#agent-surfaces).

## P2P adapter for kevglass reference
Source https://github.com/kevglass/simple-webrtc-p2p-game ; relay https://github.com/kevglass/simple-webrtc-p2p-game-relay . Fork at pinned SHA, preserve BSD-3-Clause notices. Wrap canvas and RTCDataChannel, inject scoped signaling and ICE servers; never depend on upstream public relay. P2P browser host is untrusted demo authority. Implement separate authoritative-ws movement for MCP agents. Stop/dispose closes game RTC only. Test host loss and forced TURN.

## Tests
Manifest rejection; idempotent dispose; forged actor rejection; duplicate action exactly once; revision conflict; media-preserving switch; reconnect snapshot; MCP player accepted/observer denied; cross-session signaling denied; forced TURN; P2P host loss preserves session.
