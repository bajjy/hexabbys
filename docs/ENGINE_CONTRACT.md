# Engine contract

This document defines the architectural and behavioral boundary of Hexabbys.
It is a technical specification, not a rulebook and not a UI guide.

## Source-of-truth policy

The documents under `docs/` are the canonical technical specification for
intended engine behavior. `EXISTING_SKILLS.md`, `EXISTING_TROPHIES.md`, and
`EXISTING_BOARD_CONTENT.md` enumerate shipped content mechanically. Source code
is the executable implementation and tests are conformance evidence. When code,
tests and documentation disagree, do not silently rewrite the documents to
match an accidental implementation: identify the intended contract, record any
known executable gap explicitly, and reconcile code/tests/docs in one change.

## Authority and layer ownership

`HexabbysEngine` is the sole authority for mutable match state and legality.
Every human client, DAI policy, test harness, persistence adapter, and future
network service must submit intents through engine commands. A caller may
inspect state and legal choices, but must never calculate a different result or
mutate exported state as a substitute for a command.

| Layer | Owns | Must not own |
| --- | --- | --- |
| `engine/engine.js` | lifecycle, command validation, state transitions, activation stack, persistence boundary | presentation policy or strategic choice |
| `engine/systems/` | reusable rule subsystems and legal-option computation | content-specific prose or UI state |
| `engine/resolvers/` | exceptional mechanics that cannot be expressed by config | general turn sequencing |
| `engine/config/`, faction/board config | declarative mechanics and values | hidden mutation or phase changes |
| `engine/i18n/` | all player-facing names, descriptions, notices, and labels | mechanical parameters |
| `dai/` | selection among engine-issued legal candidates | legality, dice, damage, timing, or direct state mutation |
| browser UI / application | rendering, input collection, camera, local preferences | rules or authoritative state |

## Public package boundary

Import only from `index.js`. Internal paths are not stable API.

The public facade exports:

- `HexabbysEngine` and `RuleError`;
- the content catalog needed to build setup interfaces;
- `createSchematicScenario`;
- player and Savage controller-mode constants.

The engine constructor accepts player setup, a complete scenario, an optional
seed, a dice mode or injected roller, optional event resolvers, deployment
policy, and Savage-control policy. Scenario validation requires one start tile
and three hidden map tiles per player in the standard mode. Invalid setup fails
before a playable state is exposed.

See [COMMAND_REFERENCE.md](COMMAND_REFERENCE.md) for commands and
[STATE_MODEL.md](STATE_MODEL.md) for snapshots.

## Mutation transaction contract

1. A caller submits one intent through a public command.
2. The engine validates phase, authority, source, targets, costs, range,
   visibility, and mechanic-specific constraints.
3. A failed command throws `RuleError` and must not commit a partial state.
4. A valid command resolves all mandatory reactions and atomic consequences.
5. The engine records public log/audit data, emits a subscription update, and
   returns control to the caller or advances an automatic step.

Resolvers are part of the same transaction. They receive an engine-controlled
context and must use its helpers for rolls, damage, effects, control, movement,
summoning, and audit entries. Direct state writes are allowed only where the
existing resolver context explicitly exposes the owned structure.

## Match lifecycle

The high-level state machine is:

```text
construction
  -> deployment (unless auto-deployed)
  -> player-turn start
  -> choose unit
  -> activation [zero or more, one per eligible controlled unit]
  -> finish player turn
  -> exploration
  -> Savage step
  -> event/round boundary as applicable
  -> next player-turn start
  -> game over
```

An Activation is not a Player Turn. A player may activate every eligible unit
they control, in any order, and may finish early. Immediate Activations are
stacked interruptions and do not erase the surrounding Player Turn. A failed
roll ends only the action or Activation defined by that mechanic; it never
advances the player unless the lifecycle explicitly reaches `endPlayerTurn()`.

The detailed timing model is in [ENGINE_FLOW.md](ENGINE_FLOW.md).

## Inspection versus command APIs

Read APIs (`getView`, unit/cell lookup, skill inspection, range inspection,
movement options, exploration preview, trophy options, status inspection) are
side-effect-free projections. Use them to render precise reasons, affected
areas, modifiers, paths, and controller/effect markers before an intent is
submitted.

Command APIs (`activate`, `move`, `useSkill`, `useFactionAbility`, `useTrophy`,
turn completion, Savage decisions) are authoritative mutations. Never infer a
command's legality merely because a control is visible: request current legal
actions again immediately before submission.

`getView()` is currently a local trusted snapshot. An online adapter must add a
player-specific projection before sending it to clients so hidden tile contents
or other future secret state cannot leak.

## Dice contract

All rolls go through the configured dice resolver. The resolver supplies a
natural value; the engine then applies rule modifiers, clamps the result,
resolves permitted rerolls, records the complete roll, and decides success.
No caller may pre-roll or pass a claimed success.

Supported modes are deterministic seeded dice and simple random dice. Tests may
queue the next roll. A roll record contains die size, natural value, modifiers,
final value, threshold, result, source, target, optional group, and reroll data.
Area and multi-target actions must preserve target-to-roll association.

## Persistence and versioning

`exportGame()` is the only save boundary. `HexabbysEngine.fromSavedGame()` is
the only restore boundary. A save includes rules state, setup/controller modes,
dice state, phase, pending choices, activation stack, logs, and audit history.
UI state such as selected panels or camera position belongs outside the save.

When state shape changes:

1. increment or interpret the save version deliberately;
2. migrate missing fields in the restore path, never in UI code;
3. revalidate controller ownership, pending choices, effects, and unit links;
4. add a fixture for the previous shape and a round-trip test;
5. document behavioral incompatibility.

A restored match must resume the original full setup, including player control
modes, selected units, Savage policy, dice mode, scenario, and pending phase.

## Event and audit observability

The public resolution log explains player-visible outcomes. The audit log is a
time-ordered technical trail of selection, activation, declarations, rolls,
movement, damage, control, trophies, phase changes, DAI decisions, repairs, and
errors. New state-changing mechanics must add enough information to reconstruct
why the transition occurred. Do not log secrets to a player-facing projection.

Subscriptions are notifications, not a command queue. A subscriber must not
issue re-entrant commands while a previous resolution is incomplete. A future
server adapter should serialize intents per match, attach a revision, reject
stale commands, persist the new snapshot, then broadcast projections.

## Universal invariants

- A unit occupies at most one cell; an occupiable cell contains at most one
  on-board unit.
- Dead or embedded/off-board units cannot be selected as normal board targets.
- `controllerId` determines present command authority; `ownerId` records origin.
- An uncontrolled Savage does not participate in normal player Activations.
- A controlled Savage behaves as a squad unit until its live control source
  ends; on release it becomes uncontrolled, retethers to its current tile, and
  discards carried trophies.
- A unit completes at most one Normal Activation per Player Turn unless a rule
  grants an Immediate Activation.
- Skip markers consume an attempted Activation one at a time.
- Persistent and one-time effects expire from their declared source/timing, not
  from whichever unit happens to be selected next.
- Linked bodies mirror the states and effects defined by Connection; they do
  not become two independent copies of a shared condition.
- Exploration, Savage activation, trophy transfer, and game-over checks resolve
  in engine order and cannot be skipped by a client.
- Display text is localized; mechanical identifiers remain stable.

## Integration rule

An application adapter may translate transport messages into engine intents and
engine snapshots into view models. It must not expose internal mutable objects,
import internal modules, override legality, or duplicate resolver behavior.
Follow [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md) when embedding the package.
