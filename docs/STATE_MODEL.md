# State model

This is the persistence-facing logical schema. Field names are implementation
details unless exported through the public facade, but their invariants are
mandatory for engine work and save migration.

## Root state

| Domain | Principal data | Invariant |
| --- | --- | --- |
| identity | `version`, game id and creation time | id is stable for one match; version controls restore migration |
| setup | scenario metadata, options, player order, first player | restored setup equals created setup |
| lifecycle | current player index, round, phase, winner/draw | exactly one authoritative phase |
| board | cell and tile maps, central cells | cells refer to existing tiles and valid axial coordinates |
| actors | units and player records | ids are unique; controller/owner references exist |
| temporal rules | effects, activation, activation stack, completed activations | duration anchors and source ids remain resolvable |
| discovery | moved/revealed/spawned lists and exploration result | hidden content becomes public only through reveal resolution |
| procedures | pending choice and Savage queue | pending shape matches the active phase |
| chance | dice configuration, last roll, bounded roll history, test roll | one resolver owns all natural rolls |
| content decks | event and Savage decks/discards | cards are not duplicated between zones |
| observability | public log, audit log, sequence counters, house rulings | entries are ordered and attributable |

## Player record

A player has a stable id, display name, faction id, controller mode, selected
squad/card ids, defeat state, and per-turn/per-round faction-use markers.
Controller mode is setup, not UI preference: it must survive save/restore and is
used by autoplay scheduling.

## Unit record

| Field group | Meaning |
| --- | --- |
| identity | runtime id and immutable card/type id |
| authority | `ownerId`, `controllerId`, faction and origin kind |
| health/location | Alive/Wounded/Dead state, cell id or off-board status |
| inventory | carried trophy instances and copied/granted skills |
| timing | skip markers/sources, effects, cannot-act round, last activation data |
| provenance | creator, creating skill, origin tile, revealing player |
| composite state | body/link id for linked units; embedded host/parasite relation |

`ownerId` does not grant command authority. `controllerId` may be `null` for an
uncontrolled Savage. A controlled Savage keeps its Savage origin but enters its
controller's normal unit-selection procedure. A created/summoned unit records
provenance because cleanup, trophies, limits, and source death depend on it.

An embedded parasite is off-board and points to one host; the host points back.
Killing/removing either side must resolve the parasitism contract atomically.
Linked bodies share one logical connection and must be repaired/removed as a
pair where the mechanic requires it.

## Cell and tile records

Cells use axial hex coordinates and a stable id. They reference tile, printed
slot, terrain/facility definition, occupancy, and transient cell effects. Tile
records contain placement/orientation, start/map kind, reveal state, and their
predetermined cell content. Hidden map content is fixed at setup; revealing a
tile never invents a replacement layout.

Standard physical tiles contain twelve cells in rows `2 / 3 / 4 / 3`, with
stable slots `C1` through `C12`. Standard scenarios contain one open start tile
and three hidden map tiles per player and place all starts equidistantly.

## Activation record

An activation records its id, acting unit/player, reason, Normal versus
Immediate status, movement/buff/non-buff/trophy usage, movement and range
grants, Bind overrides, copied extra skill, ended state, and rewind snapshot.

The activation stack preserves interrupted context. Immediate Activations are
pushed and later popped; they do not mark a different unit's Normal Activation
as spent. `activatedThisTurn` and completed activation records are separate from
the live activation so UI and rewind logic can explain both current and past
state.

## Effect record

Every effect must carry:

- stable type and mechanical parameters;
- target unit/cell/link as appropriate;
- source unit/player/skill or trophy;
- duration kind and an unambiguous expiry anchor;
- persistent-control or created-object relationship where applicable;
- visibility data needed by inspection and map badges.

Duration semantics in the current engine include Activation-scoped modifiers,
Player-Turn duration, one-time effects lasting through other players until the
creator's next Player Turn, and persistent effects that end only from an
explicit condition such as source injury, range loss, dispel, or source death.
Never implement duration by decrementing on unrelated unit selections.

## Pending procedure

`pending` represents a mandatory unresolved decision, not a UI modal. Examples
include deployment, skill subchoices, and a human-controlled Savage decision.
Its discriminator, legal candidates, acting authority, source, and continuation
must be serializable. Restore must either validate it or repair it with an audit
entry; silently dropping it can skip rules.

## Roll record

A roll record associates the roll with action, source and target. It stores die
size, natural result, aggregate and itemized modifiers where available, final
result, required threshold, success, reroll history, and group id. Group ids
allow an area action to show a distinct result for each affected unit.

## Logs

The public log is concise gameplay narration. The audit log is a durable
diagnostic stream and should include timestamps, round, phase, actor/controller,
command or automatic procedure, relevant ids, before/after facts, and failure
reason. Keep audit history sufficient to analyze DAI decisions without browser
console access.

## Repair and validation

Restore validation must detect dangling ids, double occupancy, impossible
controller state, invalid controlled Savages, broken links/embedding, an
activation whose actor cannot exist, and a pending choice inconsistent with the
phase. Prefer deterministic repair only where the canonical result is unique;
otherwise reject the save with a clear error.
