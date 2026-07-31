# Content and mechanic model

This document inventories the mechanical content shipped with the engine and
defines how it is extended. Names below are stable technical ids or concise
labels; localized card prose belongs in `engine/i18n/strings.en.js`.

This is the schema/overview. The exhaustive canonical inventories are:

- [EXISTING_SKILLS.md](EXISTING_SKILLS.md) for every action, printed skill,
  passive, faction ability, interaction and implementation-sensitive edge;
- [EXISTING_TROPHIES.md](EXISTING_TROPHIES.md) for acquisition, all Substance
  and Totem mechanics, values and every card assignment;
- [EXISTING_BOARD_CONTENT.md](EXISTING_BOARD_CONTENT.md) for tile geometry,
  layouts, terrain, facilities, digital faces, generation and Exploration.

## Definition boundaries

- Unit/card configuration owns faction, kind, movement, health/body data,
  trophy values, skill references, targeting metadata, dice threshold, range,
  radius, duration/property, and resolver id.
- Resolver code owns exceptional transformations and chained consequences.
- Generic systems own range, line of sight, dice, damage, effects, movement,
  control, trophies, turn timing, and logging.
- Localization owns every player-facing title, description, prompt, reason,
  result, status label, and error explanation.

Prefer configuration. Add a resolver only when the result cannot be represented
by an existing resolver family. A resolver name is a behavioral contract; do not
reuse one for a superficially similar but differently timed rule.

## Skill definition contract

A skill definition may specify category (`melee`, `ranged`, `distortion`,
`summoning`, `buff`, `movement`, `passive`), die and success threshold, range
and minimum range, radius, allegiance/target count, target-cell support,
line-of-sight policy, `afterMovement`, Bind interaction, duration/property,
generic effect parameters, and a resolver id.

Resolver declarations must also describe their selection shape:

- no selection: self-centered area or passive;
- unit target(s): exact count and allegiance/state restrictions;
- target hex: occupied or empty rules;
- unit plus destination: ordering and reference point;
- mode/subskill: allowed values and continuation.

Inspection, DAI candidate generation, UI declaration, and resolution must all
consume the same shape. A resolver that expects a destination cannot advertise
a unit-only selection, and a self-centered skill must not require either.

## Terrain and board content

| Terrain | Movement | Mechanical effect |
| --- | ---: | --- |
| Plain | 1 | none |
| Forest | 2 | none |
| Mountain | impassable | blocks line of sight |
| Water | impassable | none unless an effect overrides entry |
| Hill | 1 | +1 ranged range while source occupies it |
| Fortification | 1 | +1 melee roll |
| Power Site | 1 | +1 distortion roll |
| Cave | 1 | spawns its predetermined Savage on reveal |
| Cradle | 1 | +1 summoning roll |

Facilities are selectable inspection objects and must expose localized rules.
Ordinary hidden tiles are selected from deterministic setup content; the
default dwelling chance is 70 percent. A physical tile has twelve cells in the
`2/3/4/3` form. Standard setup uses one open start tile and three hidden map
tiles per player, with starts equidistant.

## Faction abilities

| Faction | Command and contract |
| --- | --- |
| Ancient Chthonids | Teleport one controlled Chthonid Core within distance 3 of its initial cell on 3+; ignores intervening terrain/effects, consumes faction use but not its Normal Activation, records movement. |
| Humans | An unactivated Human within 3 delegates its Activation on 3+ to an allied Human that already activated; source spends its Normal Activation, target receives an Immediate Activation. Failure spends source only. |
| Fungoids | Once per round, replace an owned wounded Fungoid with an available squad Fungoid on 3+; success creates the replacement in place with an Immediate Activation; failure returns to unit selection and never ends the Player Turn. |

## Unit and resolver registry

### Ancient Chthonids

| Unit / Move | Skills | Exceptional contract |
| --- | --- | --- |
| Dual-Faced / 3 | Shred; Unity; Connection | two linked bodies; Unity teleports one beside the other; applicable effects, injury/death, and trophy access are shared |
| Guardian / 3 | Time Lord; Chain Death | rewind the target's last activation and all units it affected, then repeat; Chain Death traverses adjacent occupied units with per-target rolls |
| Legion / 3 | Castling; Thousand Faces | atomically swap exactly two units within range 3; copy active skills until the source player's next turn |
| Arcanum / 3 | Menagerie; Paralyzing Strike | summon one random Savage; melee/range-2 strike applies skip without damage and supports declared movement timing |
| Deathleaper / 4 | Vacuum; Piercing Leap | Vacuum makes target unaffected and adds skip until creator returns; Leap moves up to 4 and rolls against every crossed unit |
| Gravekeeper / 3 | Corpse Venom; Carrion Eater | piercing line hits primary then next line cell; relocate a wounded unit to an empty cell beside source |

### Fungoids

| Unit / Move | Skills | Exceptional contract |
| --- | --- | --- |
| Mistwalker / 3 | Hallucinations; Mold | force target to use a legal combat skill against its nearest legal unit without spending its later Normal Activation; persistent allied/enemy roll modifier |
| Web-Weaver / 2 | wounded control; Parasites | revive/control a wounded unit; persistently control one or two Savages within range |
| Sporocyte / 3 | Parasitism | embed off-board in a host, control it after the current-round delay; host/parasite and previous-host injury cleanup are atomic |
| Firefly / 3 | Daze; Parasites | force a legal move; persistent Savage control |
| Fungus Queen / 2 | Microphage; Sporophage Spit | summon group-limited spawned units and grant their defined Immediate Activation |
| Rotting One / 2 | Delegation; Bonds | temporarily copy a Fungoid skill; persistent-through-opponents radius-2 no-melee aura |
| Microphage / 2 | Explosion | after movement, radius-1 self-destruction; excludes Fungoids; fast-death/death-explosion semantics |
| Sporophage / 0 | Paralysis | immediate radius-1 skip effect excluding Fungoids, then dies |

Fungoid racial contact injury is an adjacent finish action, not an attacking
skill. Any newly controlled unit waits until a later round unless a rule grants
an Immediate Activation. Control ends from the configured source injury,
distance, removal, or dispel conditions.

### Humans

| Unit / Move | Skills | Exceptional contract |
| --- | --- | --- |
| Ballistician / 2 | Ballista; Tracer Round | hit primary within 2, then optionally roll against an adjacent second unit; Tracer Round applies Marked and deals no damage |
| Tank / 2 | Meat Grinder; Defense | self-centered radius-1 melee area after movement, no target/destination; attacker penalty passive |
| Cleric / 2 | Prayer | mode: revive, concentration roll bonus, or remove one negative distortion effect |
| Pyrotechnician / 2 | Fire Blast; Teleport | aim any legal hex within 3, radius-1 independent damage; teleport target/self to empty cell within 3 of that unit |
| Assassin / 3 | Slash; Hook; Stealth | pull target toward source; cannot be targeted from distance 4 or more |
| Fighter / 3 | Lunge; Acceleration | melee; activation-scoped movement +2 |
| Sniper / 2 | Rifle; Telescopic Sight; Blind Spot | ranged 4 with minimum range 3; temporary +1 range |
| Mechanic / 2 | Demolition Drone; Jamming Drone | summon group-limited drone and grant Immediate Activation |
| Demolition Drone / 3 | Explosion | after movement radius-1 self-destruction; fast death |
| Jamming Drone / 3 | Jamming | enemies within radius 2 receive -1 to rolls; fast death |

### Savages

| Unit / Move | Skills | Exceptional contract |
| --- | --- | --- |
| Shambler / 3 | Claw; Regeneration | melee plus configured regeneration passive |
| Shadow / 4 | Tentacles; Intangibility | ignores Bind |
| Arsonist / 2 | Flamethrower; Hardening | ranged radius-1 fire; fire immunity |
| Cave Dweller / 2 | Hallucinations; Daze | forced hostile action or forced move |
| Creature / 3 | Acid Slime; Lure | melee; pull toward source |
| Swamper / 2 | Quagmire; Defense | tile movement maximum and attacker penalty |
| Fang / 3 | Sharp Teeth; Charge | on success move from exact distance 2 beside target and attack with +2 |
| Malicious One / 3 | Jump; Concussion; Invulnerability | jump movement; after-move single-roll radius concussion; ranged attacker penalty |

## Generic resolver families

- direct attack/damage, damage-free debuff, radius attack, self-centered area;
- movement, teleport, jump, swap, pull and forced movement;
- summon/create with group limits and Immediate Activation;
- skip/paralysis, roll modifier, Marked, Vacuum, no-melee aura;
- persistent control, wounded control, embedding control and control cleanup;
- revive, copy skills, extra skill, reroll and activation grants;
- piercing line, crossed-path attacks, chained occupied targets;
- linked state/effect mirroring and rewind snapshots.

Reuse these through configuration whenever their targeting and timing contracts
match exactly.

## Trophy inventory

A trophy instance copies the defeated card's configured Substance and Totem.
Linked bodies share trophy access. Uncontrolled Savages discard trophies.

Substances: Liqueur (revive adjacent wounded unit with skip), Stimulant (+1 next
roll), Second Chance (reroll a failure), Energetic (+1 movement), Hashish
(ignore Bind), Power Solution (extra non-buff skill for Firefly).

Totems currently cover Sharp Spike, Sphere of Chains, Transformation,
Paralyzer, Scroll of Vacuum, Teleport, Hallucinogen, Spores, Mutagen, Marker,
Stone Fist, Seal of Purity, Scroll of Teleportation, Hook, Rusty Knife, Steam
Fist, drone activation, Cloak of Shadows, Fireball, Bottle of Glue, Dazes,
Germination, Intangibility, Claw, Daze Essence, Acid Slime, Sharp Teeth, and
Monster Claws. Each delegates to the same resolver family and inspection rules
as an equivalent printed skill; it does not create a second rule path.

## Adding or changing content

1. Choose stable ids; add all localized strings.
2. Express parameters in config and identify the exact existing selection and
   resolver contracts.
3. If no contract fits, add one resolver with explicit declaration shape,
   atomic consequences, timing, audit data, and cleanup.
4. Make inspection and token/card status expose range, area, modifiers, control,
   source, duration, targets, and denial reasons.
5. Add deterministic tests for success, failure, every target shape, expiry,
   source death/injury, linked/embedded interactions, save/restore, and DAI legal
   candidate generation.
6. Update this registry and any affected flow/API document.
