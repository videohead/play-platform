# Architecture v0.1

## Boundaries
- Browser shell: React/TypeScript/Vite; lobby, invitations, game viewport, media controls.
- Session service: Node.js with in-memory sessions, membership, invitations and authoritative game state. PostgreSQL/Redis persistence remains future work; a service restart clears rooms and progress.
- Media: LiveKit SFU with ICE/STUN/TURN and React components; persistent media room per play session.
- Game runtime: authoritative action validation, ordered revisions, snapshots, game instances.
- Plugin SDK: manifest validation, browser lifecycle, optional rendering adapters.
- Agent gateway: MCP tools and scoped roles; same action path as humans. Also serves an OpenAI-compatible `/v1` surface over the identical tool implementations.

## Public surface
The platform runs on its own virtual host, `play-platform.videohead.duckdns.org`,
with everything at root: the browser shell, `/api` and `/ws` (session service),
`/mcp` and `/v1` and `/tts` (agent gateway), `/livekit` (SFU signaling) and
`/admin` (operator screen). The former `/play-platform` path mount on the shared
host redirects there, preserving deep links; its `/play-platform/api`, `/ws` and
`/mcp` routers remain for existing clients. Routers live in Traefik's file
provider at `/opt/traefik/dynamic.yml`; the shell's asset base is the
`VITE_BASE` build argument, which defaults to root.

## Flow
Public play: choose a game card -> join that game's shared room -> issue scoped
participant/media tokens -> load the plugin -> take a game seat -> start play.
The first arrival hosts; human players can use Assume host. Public rooms remain
assigned to their game, and players move to another room through the lobby.

Private play: create a session -> share the invite link -> join the same session
and LiveKit room -> enroll in the game -> play. A host-requested game switch uses
prepare/commit/abort; `sessionId` and `mediaRoomId` persist while `gameInstanceId`
changes. Game plugins consume session media and release only their own resources.

## Controls And Media

The shell owns room membership, invitations, host takeover and camera/microphone
controls. Games own their enrollment and gameplay controls. All 24 Deck games
place Take a Seat, Start Game and New Round above the board; other families have
game-specific enrollment. Named actions should not also be painted as duplicate
canvas buttons. Direct board manipulation remains supported.

Ordinary game switches keep published media tracks alive. Graphogram uses a
restricted voice policy: entering it clears targets and turns off an existing
microphone publication. Transitions involving that private mode remain
restricted while switching, rather than temporarily broadcasting private audio.
Explicit device shutdown unpublishes the track and stops capture.

## Decisions
Implemented: React/Vite, a custom authoritative Node.js runtime, LiveKit/TURN,
plugin lifecycle hosting and authenticated agent tools. P2P remains a
non-authoritative future/demo concern, not the transport used by native games.
Remaining work includes durable persistence, snapshot retention and broader
external-network media verification. Consult individual ADRs for their status;
the original planning backlog is not a statement that every item is unfinished.
Every ADR must document alternatives, consequences, migration and test impact.
