# ADR-012: Shared game description tree and forward model

Status: implemented for v0.1.0.

The catalog holds roughly sixty games with nothing in common for a model to
read. A manifest gives a title, player limits and capability lists; a snapshot
gives an untyped state blob. Everything that matters — what the actions are,
what they do, when they are legal, how the game ends — had to be reverse
engineered per game, usually by guessing payload shapes and watching them get
rejected. An agent therefore learned sixty games instead of learning the
platform once.

## Prior art

VGDL (Schaul 2013; PyVGDL 2.0) makes any game machine-readable by fixing a
small set of sections: `SpriteSet`, `InteractionSet`, `TerminationSet` and
`LevelMapping`. The durable idea is not the grammar but the fixed shape: one
parser reads every game. "Game Generation via Large Language Models"
(arXiv:2404.08706) relies on exactly that property when prompting models to
author rules and levels together.

Those section names assume a sprite grid, so they are retargeted here for
authoritative multiplayer:

| VGDL              | Here          | Answers                              |
| ----------------- | ------------- | ------------------------------------ |
| `SpriteSet`       | `entities`    | what exists in state                 |
| `InteractionSet`  | `rules`       | when X happens, the runtime does Y   |
| `TerminationSet`  | `termination` | how it ends and who wins             |
| `LevelMapping`    | `phases`      | what is legal right now              |
| avatar type       | `actions`     | what I may submit, with schema       |

The action vocabulary is explicit rather than implied by an avatar type,
because in a multiplayer game it varies by seat and by phase.

GVGAI contributes the second half: agents there get a clonable forward model
they can advance to test a move before committing, plus the set of actions
available in the current position. For an LLM this is the difference between
guessing with humans watching and checking first.

## Description tree

`GameRuntime.describe` is optional. Games that implement it document
themselves; the rest are described by `buildDescription`, which derives
entities from the snapshot's own shape and the action vocabulary from
`legalActions` where available.

Derived trees are labelled honestly. `completeness` is `declared` only when the
game authored the sections an agent actually needs to act — actions, rules and
termination — and `partial` or `derived` otherwise, with `notes` naming what
could not be determined. A model should weigh a derived tree as a hint and a
declared one as documentation. The alternative, returning an empty tree for
undocumented games, is useless to a model; the alternative of presenting
derived guesses as authoritative is worse.

The tree is descriptive, never executable. Nothing in it validates an action:
`validateAction` remains the only authority, so a description that drifts from
the rules is a documentation bug rather than an exploit.

## Forward model

`AuthoritativeRuntime.simulate` validates and applies an action against a
`structuredClone` of live state and reports whether it would be accepted, what
revision it would produce and what state the actor would then see. It runs on
the serialized action queue so the copy is taken between applied actions
rather than mid-apply, and the clone is discarded either way: a simulation
cannot leak into authoritative state, consumes no `actionId`, fans nothing out
and advances no revision.

`legalActions` is deliberately optional and distinguishes "this game does not
report" from "nothing is legal", so an agent falls back to the phases section
instead of concluding it is stuck.

## Exposure

`play_game_describe`, `play_game_legal_actions` and `play_game_simulate_action`
are participant-scoped read-only tools (`game.rules.read`, `game.state.read`),
not operator tools: understanding a game is not an administrative act. They are
additions to the frozen play.tools/0.1.0 participant catalog, which the
contracts test now enforces as an explicit declared list so the catalog cannot
grow by accident.

Alternatives rejected: adopting VGDL's grammar literally (assumes a sprite
grid and single-player avatars); making `describe` mandatory (would block ~60
shipped games); returning nothing for undocumented games; and exposing
simulation by re-running real actions and rolling back (cannot be made safe
against fanout and dedupe).

Evidence: runtime tests covering simulation isolation, actionId reuse after a
simulation and cross-session refusal; description tests covering the derived,
partial and declared paths; charades tests pinning the tree against the action
types `validateAction` admits; and live verification on the deployed stack
showing a declared tree for charades, a derived tree with honest notes for
movement, and three simulations leaving the session at its original revision.
