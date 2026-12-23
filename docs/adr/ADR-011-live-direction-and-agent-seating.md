# ADR-011: Live direction and agentic seating

Status: implemented for v0.1.0.

Orchestrating models could observe a session and talk to it, but could not
change a running game or field players of their own. Two gaps caused this.

First, agents were pinned to the observer role: `SessionManager.join` forced
`role = 'observer'` whenever `kind === 'agent'`, so a model could never take a
seat even in a game whose manifest advertised `agentRoles: ['player']`. Join
also required an invite token, which an orchestrator has no way to obtain.

Second, nothing could change authoritative state except a player action.
`play_orchestrator_propose_event` degraded into a chat notice, and the DM
tools are delivery-only by design. "Add a question", "retune the clock" and
"end this round" had nowhere to land.

## Directives

A directive is the one way authoritative state changes outside a player
action. Games opt in by implementing two runtime hooks: `describeDirectives`
reports the targets it accepts, and `applyDirective` applies one. A game that
implements neither is undirectable, which is a valid answer rather than an
error.

Directives are deliberately not actions. They carry no seat, so a director
cannot play on a participant's behalf, and `AuthoritativeRuntime.applyDirective`
runs them on the same serialized queue as actions so injected content cannot
interleave with a half-applied move. An applied directive advances the
revision exactly as an action does, which keeps every client's
`expectedRevision` honest rather than leaving boards silently diverged. A
refused directive advances nothing.

Each applied directive also fans out a session notice. Players deserve to know
the game changed under them; delivery failure never unwinds the change.

Discovery is first class. `describeDirectives` returns a description, a JSON
Schema and a worked example per target, because a model that must guess the
shape of a content pool will guess wrong.

## Agent seating

`SessionManager.addAgent` mints a single-use invite and redeems it immediately
rather than writing a participant record directly, so capacity limits,
agent-role admission and persona validation apply to agents exactly as they do
to humans. The role an agent receives is the one the active game's manifest
actually admits; a game that wants human-only players still gets observers
without a special case in the manager.

The gateway opens a participant socket per seated agent, keyed by participant
id. That socket is what makes a seat usable: without it an agent would appear
in the roster but could never move. `play_agent_act` sends over the agent's own
socket, so the session attributes the action to that seat and several agents
can play one session independently.

## Authorization

Direction and seating are operator-scoped (`game.direct`, `game.agents.manage`),
joining `game.admin` and the DM scopes in `OPERATOR_SCOPES`. The reasoning
matches kicking: a seated player must never be able to retune the game they
are losing, and a participant token must never reach these routes.

Alternatives rejected: letting directives bypass the action queue (interleaving
risk); applying directives without a revision bump (silent divergence);
granting agents player seats unconditionally (ignores what games declare);
and writing agent participants straight into the store (skips capacity and
persona validation).

Evidence: runtime tests covering directive queueing, revision advance, refusal
of unknown targets and unsupported games; charades tests covering content add
and removal, the non-empty deck invariant, parameter retuning and round
control; and a live loop on the deployed stack seating an agent as a player
and applying content and parameter directives through the MCP gateway.
