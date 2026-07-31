# Existing trophies

This is the canonical technical inventory of trophy acquisition, inventory,
Substances, Totems, card assignments, and implementation-sensitive cases.
Flavor descriptions are intentionally excluded.

## Acquisition and ownership

When a unit dies, its killer claims that unit card as a trophy only when:

- a direct killer unit exists and remains Alive;
- killer is a Core Unit or a currently controlled Savage;
- killer remains on the board;
- killer is no farther than 3 from the defeated unit's death cell;
- for Dual-Faced, both bodies are Dead and the linked card was not already
  claimed by this killer.

Created, summoned, Cave-spawned, and previously controlled units are not
excluded merely by provenance. The defeated card must still contain configured
trophy sides. Uncontrolled Savages cannot carry trophies. When a Savage loses
control, all carried trophies return to their decks.

Dual-Faced bodies receive cloned inventory entries with the same
`sharedTrophyId`. Using or transferring either copy removes both. A dead unit's
unspent trophies return to their decks before its own card is awarded.

## Use economy

- A living unit can use at most one trophy side in each Activation.
- Trophy use is a bonus action: it does not itself set `usedNonBuff` or end the
  Activation.
- A selected trophy is removed before its effect resolves and is permanently
  spent even when its roll fails.
- Substance/Totem availability comes from the defeated card, not from a
  caller-supplied ability.
- An adjacent living allied Core or controlled Savage can receive a transfer.
  Transfer does not currently consume the one-trophy-use marker.
- All trophy-created skills use the same targeting, dice, resolver, status,
  area, Bind and inspection systems as printed skills.

## Substances

| Stable id | Declaration | Technical result | Duration / thin places |
| --- | --- | --- | --- |
| `liqueur` | adjacent Wounded unit | revive; add one skip marker | cannot revive Fast Death; does not require roll |
| `stimulant` | none | +1 to carrier's next roll | consumed by next roll of any category |
| `secondChance` | none | automatically reroll carrier's next failed roll | modifier is retained; effect expires with Activation if never triggered |
| `energetic` | none | +1 movement allowance in current Activation | cannot grant a second movement after movement was spent |
| `hashish` | none | ignore Bind during current Activation | affects Movement, Summoning and Ranged Bind triggers |
| `powerSolution` | none | Firefly may use one extra non-Buff skill | has no extra-skill effect on other unit types |

## Totems

### Direct attacks and debuffs

| Stable id | Technical definition | Declaration and result |
| --- | --- | --- |
| `sharpSpike` | Melee, range 1, d6 4+ | one unit; damage and normal Bind semantics |
| `stoneFist` | Melee, range 1, d6 4+ | one unit; damage and Bind |
| `rustyKnife` | Melee, range 1, d6 4+ | one unit; damage and Bind |
| `claw` | Melee, range 1, d6 4+ | one unit; damage and Bind |
| `acidSlime` | Melee, range 1, d6 4+ | one unit; damage and Bind |
| `sharpTeeth` | Melee, range 1, d6 5+ | one unit; damage and Bind |
| `monsterClaws` | Melee, range 1, d6 4+ | one unit; damage and Bind |
| `steamFist` | Ranged, range 3, d6 4+ | one unit; LoS, damage and Ranged Bind trigger |
| `paralyzer` | Distortion, range 2, d6 4+ | one unit; add one skip marker, no default damage |
| `bottleOfGlue` | Ranged, range 3, d6 4+ | one unit; current config applies Ranged default damage **and** one skip marker |
| `marker` | Ranged, range 3, d6 4+ | one unit; current config applies Ranged default damage and `marked` status |

`marker` and `bottleOfGlue` do not declare `damage: false`. Their current
executable behavior therefore includes damage. If their intended canonical rule
is debuff-only, fix config/tests and update this table; do not special-case UI.
`marker` also omits a duration, so its non-skip status currently has no normal
expiry boundary and ends only through source-effect cleanup/removal. This must
be made explicit before treating it as equivalent to Tracer Round.

### Existing resolver powers

| Stable id | Definition | Technical contract |
| --- | --- | --- |
| `sphereOfChains` | Distortion, range 3, d6 4+, `chainDeath` | select start unit; independently roll/damage complete adjacent occupied component |
| `transformation` | Buff, range 3, d6 4+, `copySkills` | carrier copies target's printed active skills until carrier controller's next turn boundary |
| `mutagen` | Buff, range 3, d6 4+, `copySkills` | same resolver as Transformation |
| `teleport` | Distortion, range 3, d6 4+, `teleportTarget` | optional unit plus destination within 3 of moved unit |
| `scrollOfTeleportation` | same | same Teleport contract |
| `hallucinogen` | Distortion, range 4, d6 4+, `hallucinations` | force target's legal combat skill against nearest legal unit without consuming its Normal Activation |
| `spores` | Distortion, range 4, d6 4+, persistent `controlWounded` | revive Wounded unit, control it, delay current round; range/source cleanup |
| `sealOfPurity` | Distortion, range 2, d6 4+, `prayer` | target plus healing/concentration/exorcism mode |
| `hook` | Buff, range 3, d6 4+, `pull` | pull selected unit to engine-chosen empty cell beside source |
| `dazes` | Distortion, range 4, d6 4+, `daze` | target plus forced destination/route |
| `dazeEssence` | same | same Daze contract |
| `germination` | Summoning, range 1, d6 4+ | summon Microphage; group `queenSpawn`, per-source limit 3, Immediate Activation |
| `details` | resolver `activateDrone` | intended to select an allied living Drone and grant Immediate Activation |

`details` currently declares no category or range. Generic target validation
therefore gives effective range 0, making another token on a different cell
unselectable. This is a known configuration gap; the resolver itself correctly
checks allied controller, Drone origin and Alive state.

### Areas, immunity and statuses

| Stable id | Definition | Technical contract |
| --- | --- | --- |
| `scrollOfVacuum` | Distortion, range 3, d6 4+, `vacuum` plus skip | target becomes untargetable/unaffected and gets one skip |
| `cloakOfShadows` | Buff, d6 4+, one-time `intangible` | carrier ignores Bind through intervening turns until creator returns |
| `fireball` | Ranged, range 2, radius 1, per-target d6 5+ | aim any legal revealed cell/unit; friendly fire; LoS to center |
| `intangibility` | Distortion, self radius 2, one action d6 4+, one-time aura | all units in aura cannot use Melee or provide Bind |

`scrollOfVacuum` omits an explicit duration. The generic status path stores
duration `instant`, but `instant` non-skip effects are not automatically removed
by current expiry logic. This is a known timing gap; its intended duration must
be made explicit before relying on it as a reusable Vacuum implementation.

## Trophy sides printed by unit card

The numeric value is metadata shown to players and DAI; it does not modify the
effect's dice or trophy-award distance.

### Ancient Chthonids

| Defeated card | Substance | Totem |
| --- | --- | --- |
| Dual-Faced | Stimulant, value 3 | Sharp Spike, value 3 |
| Guardian | Second Chance, value 3 | Sphere of Chains, value 3 |
| Legion | Second Chance, value 3 | Transformation, value 3 |
| Arcanum | Liqueur, value 3 | Paralyzer, value 3 |
| Deathleaper | Liqueur, value 3 | Scroll of Vacuum, value 3 |
| Gravekeeper | Second Chance, value 3 | Teleport, value 3 |

### Fungoids

| Defeated card | Substance | Totem |
| --- | --- | --- |
| Mistwalker | Liqueur, value 3 | Hallucinogen, value 3 |
| Web-Weaver | Stimulant, value 2 | Spores, value 2 |
| Sporocyte | Second Chance, value 3 | Mutagen, value 3 |
| Firefly | Power Solution, value 3 | Dazes, value 3 |
| Fungus Queen | Liqueur, value 2 | Germination, value 2 |
| Rotting One | Stimulant, value 2 | Intangibility, value 2 |

### Humans

| Defeated card | Substance | Totem |
| --- | --- | --- |
| Ballistician | Liqueur, value 2 | Marker, value 2 |
| Tank | Liqueur, value 2 | Stone Fist, value 3 |
| Cleric | Stimulant, value 2 | Seal of Purity, value 2 |
| Pyrotechnician | Liqueur, value 2 | Scroll of Teleportation, value 2 |
| Assassin | Hashish, value 3 | Hook, value 3 |
| Fighter | Stimulant, value 3 | Rusty Knife, value 3 |
| Sniper | Energetic, value 2 | Steam Fist, value 3 |
| Mechanic | Second Chance, value 2 | Details, value 2 |

### Savages

| Defeated card | Substance | Totem |
| --- | --- | --- |
| Shambler | Liqueur, value 3 | Claw, value 3 |
| Shadow | Stimulant, value 3 | Cloak of Shadows, value 3 |
| Arsonist | Liqueur, value 2 | Fireball, value 2 |
| Cave Dweller | Energetic, value 2 | Daze Essence, value 3 |
| Creature | Stimulant, value 3 | Acid Slime, value 3 |
| Swamper | Liqueur, value 3 | Bottle of Glue, value 3 |
| Fang | Liqueur, value 2 | Sharp Teeth, value 3 |
| Malicious One | Liqueur, value 3 | Monster Claws, value 3 |

### Spawned/drone cards

Microphage, Sporophage, Demolition Drone and Jamming Drone currently have no
configured Substance or Totem. The engine can still award their card as a
trophy object, but it has no usable side. This conflicts with the global design
requirement that every unit provide trophy abilities and is an explicit content
gap to resolve rather than an implicit no-trophy rule.

## Trophy test obligations

For every side, test legal/illegal declaration, failed/successful roll, removal
from linked inventory, one-use limit, source provenance in effects, expiry,
save/restore, and DAI discoverability. For attack-like Totems, also test Bind,
range/LoS boundaries, friendly fire and multi-target roll labels.
