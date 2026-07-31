# Engine flow and timing

## Player Turn

At Player-Turn start the engine selects the active player, resets per-turn
collections, expires effects anchored to this player's return, applies round
bookkeeping, and enters unit selection. Every eligible controlled unit may take
one Normal Activation in any order. Finishing early is legal.

Activation sequence:

1. Validate authority, alive state, phase, already-activated state, and delay.
2. Consume one skip marker and end this Activation if present.
3. Create the live Activation and its rewind snapshot.
4. Allow legal movement, buff, trophy, active skill, and pass actions according
   to usage flags and skill properties.
5. Resolve Bind/reactions before the triggering movement, summon, or ranged
   effect when applicable.
6. Finish the Activation, record it, and return to the surrounding activation
   or unit-selection context.

Movement is declared as a path. The engine validates adjacency, occupancy,
terrain cost, available movement, Bind, and destination. Teleport/jump/swap/pull
use their resolver rules and must still record position changes for inspection
and exploration. Ordinary movement can precede only buffs, melee,
`afterMovement` skills, or other expressly permitted actions.

## Action economy

A buff and one non-buff action can coexist only where the Activation flags and
skill definition permit it. A failed buff still ends the Activation. Passive
skills are never selectable actions. Trophies are limited to one use per
Activation unless a mechanic explicitly changes that limit.

An Immediate Activation is a complete nested Activation granted by a summon,
replacement, relocation, drone activation, or similar mechanic. It is neither a
second Normal Activation nor permission to act repeatedly until pass. When it
ends, control returns to the previous Player Turn.

## Targeting, range, and line of sight

Hex range is axial distance from the declared source specified by the mechanic.
Range bonuses apply only from declared effects or terrain. A ranged or
distortion skill may aim at any legal revealed hex when its resolver supports a
cell target; it need not contain an enemy. Self-centered areas require no target.

Only Mountains and explicit special effects/facilities block line of sight.
Units and ordinary terrain do not. Minimum range, Vacuum immunity, Assassin
Stealth, occupancy, and target allegiance are separate validation filters.
Inspection must report the failed filter rather than presenting an inert cell.

## Rolls and multi-target resolution

The engine rolls only after a legal declaration. Terrain, effects, defender
passives, Marked, Jamming Drone, and action-specific modifiers are combined by
the roll pipeline. Each target that requires an independent roll receives an
independent record. A configured single-roll area shares one recorded roll.

Damage normally changes Alive to Wounded and Wounded to Dead. Fast-death units
die on damage. Death explosions, Connection mirroring, control cleanup, created
unit cleanup, trophy award, and victory checks are mandatory consequences and
resolve before another player command.

## Trophies

On an eligible defeat, the killer receives the defeated card as a trophy when
the killer is alive, on the board, and within the required death-cell range.
Created/summoned and naturally revealed units still provide their configured
trophies; provenance alone is not a no-trophy rule. Uncontrolled Savages cannot
carry trophies. Linked bodies produce one award after their shared defeat is
complete. A trophy grants its configured Substance and Totem abilities and must
be visible in the carrier's card and token markers.

## Control

Control changes `controllerId`; it does not rewrite ownership. Newly controlled
units cannot act in the same round unless the effect grants an Immediate
Activation. Persistent control remains until its declared break condition,
including source injury/death, range loss, dispel, or a mechanic-specific end.

Controlled Savages leave the autonomous Savage procedure, may leave their
origin tile, and act as squad units. When control ends they become uncontrolled,
retether to the tile containing their current cell, discard trophies, and enter
the released-Savage timing procedure. Vacuum and skip markers apply to Savage
Activations exactly as to other attempted activations: a skipped or immune unit
cannot attack merely because the Savage step was reached.

## Exploration and Savage step

`endPlayerTurn()` is the only normal gateway to Exploration. The engine reveals
all eligible adjacent face-down map tiles simultaneously for the finishing
player, uses each tile's predetermined orientation/content, activates terrain
and facilities, and spawns Cave Savages. Initial deployment and uncontrolled
Savages do not trigger exploration.

The Savage step queues newly revealed and scheduled uncontrolled Savages. A
Savage attacks a closest legal enemy with a hostile skill; if none exists, it
moves toward a nearest enemy by a shortest legal route while remaining on its
tether tile. Human-board policy delegates tied legal decisions to the temporary
controller determined by distance and dice. Savage DAI selects from the same
engine-issued mandatory candidates. Skip and Vacuum are resolved before any
choice is offered.

## Effect timing examples

- A prolonged one-time aura cast by Player 1 remains during Player 2, Savages,
  and Player 3, then expires before Player 1's next Player Turn.
- A persistent Parasites control does not expire at round end.
- A skip marker removes one attempted Activation, not the entire Player Turn.
- A copied Delegation skill lasts until the declared source/player timing, not
  until the recipient is next selected.
- Connection mirrors applicable injury, death, and effects to both linked
  bodies and cleans them as one logical relationship.

## Player-Turn finish

After exploration and Savages, the engine resolves event/round-boundary work,
cleans expired/released state, checks defeat, advances current player and round,
and starts the next Player Turn. No UI or DAI scheduler may call the next player
directly or resolve a Savage decision after the phase has already advanced.
