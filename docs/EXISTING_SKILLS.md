# Existing skills and actions

This is the canonical technical inventory of every executable printed skill,
passive, faction ability, and universal action currently shipped by Hexabbys.
It contains no flavor text. Code must conform to this contract; if executable
behavior differs, treat the difference as a defect or record an intentional
contract change in this file and its tests.

## How to read an entry

- **Declaration** is the data the command must collect.
- **Resolution** describes the state transition after validation and rolling.
- **Timing** describes Activation consumption and duration.
- **Interactions / thin places** identifies important shared-system behavior,
  unusual geometry, cleanup, or a known implementation-sensitive gap.
- All distances are axial hex distance. A source cell is distance 0 and an
  adjacent cell is distance 1.

## Inherited category defaults

Explicit skill fields override these defaults.

| Category | Default roll/range | Default consequence and timing |
| --- | --- | --- |
| Movement | no skill roll | does not itself end Activation; movement command owns route/cost/Bind |
| Melee | d6 4+, range 1 | damage; creates Bind; permitted after movement |
| Ranged | d6 4+ | damage; requires line of sight; declaring it may trigger Bind |
| Distortion | d6 4+, range 0 | resolver/status defines result |
| Summoning | d6 4+, range 1 | destination must be empty/legal; declaring it may trigger Bind |
| Buff | d6 4+, range 0 | one Buff per Activation; success can coexist with one non-Buff; failure ends Activation |
| Passive | none | never selectable; evaluated by the relevant system |

Unless explicitly excluded, damaging areas can affect allied and enemy units.
`Vacuum` removes a unit from targeting and damage/effect application. Mountains
and explicit cell effects are the only line-of-sight blockers. Ranged range is
modified by Hill and activation bonuses. A normal non-Buff skill ends the
Activation after resolution. A skill may be used after movement only when it is
Melee, Buff, or declares `afterMovement`.

## Universal actions

### Normal movement

- **Declaration:** destination and optionally an explicit contiguous route.
- **Resolution:** pay printed terrain cost for each entered cell within printed
  movement plus activation grants; destination must be revealed, empty and
  passable. An uncontrolled Savage cannot leave its tether tile.
- **Timing:** once per Activation and before a non-Buff action. Movement may be
  followed only by Melee, Buff, or an explicit `afterMovement` skill.
- **Interactions:** enemy legal Melee skills create Bind rolls before movement;
  Intangibility/Hashish bypass Bind. The full route and moved unit are recorded
  for visibility and Exploration.

### Pass Activation

Ends the current Activation without taking another action. It does not end the
Player Turn and does not remove other units' Normal Activations.

### Finish Player Turn

Ends any live Activation, resolves Exploration, Cave spawns, the Savage step,
round/event work, victory, and handoff. It is not equivalent to Pass Activation.

### Adjacent finish / Fungoid organic vulnerability

- **Declaration:** adjacent enemy target.
- **Legal target:** Wounded unit, Fast Death unit, or Alive Fungoid Core Unit.
- **Resolution:** an Alive Fungoid Core is Wounded without an attacking skill;
  a Wounded or Fast Death target is killed. Ends the actor's Activation.
- **Thin place:** the `organicVulnerability` faction config flag exists, but the
  current behavior is recognized directly by faction/origin in the engine.

### Trophy use and transfer

One carried trophy side may be used per Activation as a bonus action; using it
does not itself consume movement or the normal non-Buff skill. Adjacent allied
eligible carriers can receive a transfer. Linked Dual-Faced bodies share one
logical trophy. See [EXISTING_TROPHIES.md](EXISTING_TROPHIES.md).

## Ancient Chthonid skills

### Dual-Faced (`dualFaced`, Core, Move 3, two bodies)

#### Shred (`shred`)

- **Type:** Melee; inherited range 1, d6 4+, damage and Bind.
- **Declaration:** one unit target.
- **Resolution:** Wounds Alive or kills Wounded target.
- **Interactions:** either linked body can use shared carried trophies.

#### Unity (`unity`)

- **Type:** Buff; d6 3+; resolver `unity`.
- **Declaration:** `destinationId`; no unit target.
- **Resolution:** teleports the acting body to an empty, revealed, passable cell
  exactly adjacent to its living linked partner; records a position change.
- **Timing:** successful Buff leaves the non-Buff action available; failure ends
  Activation.
- **Thin places:** distance is measured from partner, not source. Partner may be
  Alive or Wounded but not Dead. Intervening cells are ignored.

#### Connection (`connection`)

- **Type:** Passive; resolver is intentionally a no-op because generic linked
  systems implement the mechanic.
- **Resolution:** applicable Wounded/Dead state and applied statuses mirror to
  both bodies; source-effect cleanup occurs for both. Trophies are duplicated
  with one shared id and are removed from both when used/transferred.
- **Thin places:** award only one trophy after both linked bodies are Dead.
  Effects must never remain on only one body when Connection says they mirror.

### Guardian (`guardian`, Core, Move 3)

#### Time Lord (`timeLord`)

- **Type:** Distortion; range 4; d6 3+; resolver `timeLord`.
- **Declaration:** one Alive allied Chthonid target with a completed Activation
  in the current round.
- **Resolution:** restore target and every unit/effect recorded as affected by
  that completed Activation from its pre-Activation snapshot, then grant target
  an Immediate Activation to repeat its turn.
- **Timing:** the repeat is nested; it does not refund another Normal Activation.
- **Thin places:** revealed information is not rewound. If a restored cell is
  occupied by an unrelated unit, resolution must fail atomically as a time
  paradox. Snapshot coverage depends on affected-unit/effect recording.

#### Chain Death (`chainDeath`)

- **Type:** Distortion; range 3; d6 3+ printed; resolver `chainDeath`.
- **Declaration:** one starting unit target.
- **Resolution:** build the complete connected component of occupied adjacent
  cells starting at target. Roll separately against every unit in that group;
  each success damages that unit. Faction/controller do not exclude targets.
- **Timing:** one non-Buff action. Chained targets need not be in source range or
  line of sight.
- **Thin places:** the resolver, not the normal action roll, owns all rolls.
  `simultaneous` is declared, so target membership is fixed before damage.

### Legion (`legion`, Core, Move 3)

#### Castling (`castling`)

- **Type:** Distortion; range/radius 3; d6 3+; resolver `castling`.
- **Declaration:** exactly two distinct unit targets.
- **Resolution:** both targets must be within 3 of Legion; atomically exchange
  their cells and record both position changes. Destination terrain must be
  revealed/passable after temporarily clearing the two occupants.
- **Interactions:** any on-board units are mechanically selectable; allegiance
  is not restricted by the resolver.
- **Thin places:** this is a direct swap, not a destination action and never
  uses range 0. Exploration can observe both relocated units.

#### Thousand Faces (`thousandFaces`)

- **Type:** Buff; range 3; d6 3+; one-time; resolver `copySkills`.
- **Declaration:** one unit target.
- **Resolution:** Legion receives copies of the target card's printed active
  skills. Passive, already-copied and trophy skills are excluded. Copy ids are
  prefixed `copy-`.
- **Duration:** persists through other players/Savages and expires before the
  source controller's next Player Turn after the round advances.
- **Thin places:** copied declarations/resolvers must work with prefixed ids.

### Arcanum (`arcanum`, Core, Move 3)

#### Menagerie (`menagerie`)

- **Type:** Summoning; range 1; d6 3+; summon `randomSavage`; per-source limit 1.
- **Declaration:** `destinationId` in an empty adjacent legal cell.
- **Resolution:** draw next Savage type, create it controlled by Arcanum's
  controller, and grant it one Immediate Activation. It is a controlled squad
  Savage, may leave the spawn tile, and is not processed by the Savage step.
- **Cleanup:** source injury/death ends created units. The created Savage uses
  its printed trophy card if defeated.

#### Paralyzing Strike (`paralyzingStrike`)

- **Type:** Melee; range 2; d6 3+; no damage; applies one skip marker; Bind;
  allowed after movement.
- **Declaration:** one unit target.
- **Resolution:** target loses its next attempted Activation by removing one
  marker. Linked targets receive the mirrored marker.
- **Thin places:** despite being Melee it has range 2 and explicitly rejects a
  Mountain in the intervening line. It also binds at range 2.

### Deathleaper (`deathleaper`, Core, Move 4)

#### Vacuum (`vacuum`)

- **Type:** Distortion; range 3; d6 3+; one-time.
- **Declaration:** one unit target.
- **Resolution:** apply `vacuum` plus one skip marker. While Vacuum is active the
  target cannot be targeted, damaged, or affected by radius resolution, and an
  uncontrolled Savage cannot receive a Savage action.
- **Duration:** through all intervening turns/Savages; expires before the
  creator's next Player Turn. The skip marker is independent and remains until
  an Activation consumes it.

#### Piercing Leap (`piercingLeap`)

- **Type:** Distortion movement; source activation roll d6 2+; maximum route 4;
  resolver `piercingLeap`.
- **Declaration:** empty `destinationId` and optional ordered `route` beginning
  at source and ending at destination. Without a route, use the geometric hex
  line.
- **Resolution:** relocate source, then independently roll d6 4+ against every
  unique unit in intermediate route cells and damage successes. Allies are not
  excluded.
- **Thin places:** this ignores intervening occupancy/terrain. Supplied routes
  must remain contiguous; this is an implementation-sensitive validation point.

### Gravekeeper (`gravekeeper`, Core, Move 3)

#### Corpse Venom (`corpseVenom`)

- **Type:** Ranged; range 2; d6 4+; line of sight; resolver `piercingLine`.
- **Declaration:** one primary unit target.
- **Resolution:** on the primary roll's success, damage primary and the occupant
  of the immediately following cell on the same line. The second unit receives
  no separate roll and can be allied.
- **Thin places:** capture the line before a Wounded primary is killed and
  removed. Only primary targeting performs normal range/LoS validation.

#### Carrion Eater (`carrionEater`)

- **Type:** Distortion; source-to-target range 5; d6 4+.
- **Declaration:** one Wounded unit target plus empty `destinationId` exactly
  adjacent to Gravekeeper.
- **Resolution:** relocate target to destination and record its movement.
- **Interactions:** allegiance is unrestricted; Vacuum blocks selection.

## Fungoid skills

### Mistwalker (`mistwalker`, Core, Move 3)

#### Hallucinations (`hallucinations`)

- **Type:** Distortion; range 4; d6 4+.
- **Declaration:** target unit and optional `forcedSkillId` / `forcedTargetId`.
- **Resolution:** choose a target printed/effective Melee, Ranged or Distortion
  skill with positive range that can be directed at another unit. Force it
  against a nearest legal unit; resolve that skill's own independent roll and
  consequence. This forced action does not spend the target's Normal Activation.
- **Excluded resolvers:** drone activation, Castling, Delegation,
  Hallucinations, Prayer, Time Lord and Unity.
- **Thin places:** passive, Movement, Summoning, self-only and destination-heavy
  actions are excluded. Current nearest-unit generation does not filter by
  controller, so the mechanically nearest unit can be an ally; deliberate
  enemy-only behavior requires an explicit contract/code change.

#### Mold (`mold`)

- **Type:** Distortion; range 3; d6 4+; persistent.
- **Declaration:** one unit target.
- **Resolution:** target gets +1 to rolls if controlled by source controller at
  application, otherwise -1. Linked bodies receive mirrored effects.
- **Duration/cleanup:** effect is anchored to source and target, breaks if range
  exceeds 3, and ends when source is Wounded/Dead/removed or effect is dispelled.
- **Thin place:** the stored modifier applies to every roll category; the
  positive/negative sign is not recomputed after later controller changes.

### Web-Weaver (`webWeaver`, Core, Move 2)

#### Control (`control`)

- **Type:** Distortion; range 4; d6 4+; persistent; resolver `controlWounded`.
- **Declaration:** one Wounded unit.
- **Resolution:** revive it without a skip marker, change controller to source
  controller, and prevent it acting in the current round.
- **Cleanup:** breaks beyond range 4, on source injury/death/removal, or dispel.
  Core returns to owner. Savage becomes uncontrolled, retethers to its current
  tile, discards trophies, and is scheduled by released-Savage rules.

#### Parasites (`parasites`)

- **Type:** Distortion; range 4; d6 4+; persistent.
- **Declaration:** one or two Savage unit targets.
- **Resolution:** change each controller to source controller and delay them for
  the current round. Controlled Savages join normal squad Activations, may
  leave their original tile, and keep/use trophies while controlled.
- **Cleanup:** identical to persistent Control. Round end alone never breaks it.

### Sporocyte (`sporocyte`, Core, Move 3)

#### Parasitism (`parasitism`)

- **Type:** Melee; range 1; d6 4+; persistent.
- **Declaration:** one other unit as host.
- **Resolution:** remove Sporocyte from the board and embed it in host; set host
  controller to Sporocyte owner, delay host for current round, and grant host a
  copied `host-parasitism` action for changing hosts.
- **Change host:** restore previous host to its owner/uncontrolled state, remove
  granted skill, Wound previous host, then embed in the new host.
- **Death/cleanup:** host death also kills embedded Sporocyte. Removing/killing
  parasite releases host and removes its copied skill. Both relationships must
  be visible on token/card and persisted.
- **Thin places:** the embedded token is off-board but remains a live unit and
  unavailable as a separate squad Activation.

### Firefly (`firefly`, Core, Move 3)

#### Daze (`daze`)

- **Type:** Distortion; range 4; d6 3+.
- **Declaration:** one unit target, legal destination and optional explicit
  route beginning at target.
- **Resolution:** forcibly move target along a revealed, passable, empty route
  with total terrain cost no greater than target's printed movement. Record
  target movement. Uncontrolled Savage tether still applies.
- **Interactions:** forced movement does not invoke normal Bind and does not
  spend the target's Normal Activation.

#### Parasites

Same mechanical contract as Web-Weaver Parasites: range 4, d6 4+, one or two
Savages, persistent control and current-round delay.

### Fungus Queen (`fungusQueen`, Core, Move 2)

#### Microphage (`microphage`)

- **Type:** Summoning; range 1; d6 4+.
- **Declaration:** empty legal destination.
- **Resolution:** create Microphage and grant Immediate Activation.
- **Limit:** at most three living Queen-spawn units created by this source,
  shared with Sporophage Spit through group `queenSpawn`.

#### Sporophage Spit (`sporophageSpit`)

- **Type:** Summoning; range 3; d6 4+.
- **Declaration:** empty legal destination.
- **Resolution:** create Sporophage and grant Immediate Activation.
- **Limit:** same per-source three-unit `queenSpawn` group.

### Rotting One (`rottingOne`, Core, Move 2)

#### Delegation (`delegation`)

- **Type:** Distortion; range 4; d6 3+; one-time.
- **Declaration:** `donorId`, `recipientId`, `copiedSkillId`.
- **Resolution:** donor and recipient must be Fungoids within 4 of Rotting One;
  recipient receives one copy of donor's printed active skill, prefixed
  `delegated-`. Passive/copied skills are excluded.
- **Duration:** through intervening players and Savages; expires before Rotting
  One controller's next Player Turn after round advancement.
- **Thin place:** current resolver constrains faction but not controller; enemy
  Fungoids are mechanically valid donors/recipients unless contract is changed.

#### Bonds (`bonds`)

- **Type:** Distortion; self-centered radius 2; d6 4+; single action roll;
  one-time aura; status `noMelee`.
- **Declaration:** none.
- **Resolution:** every unit currently or later within radius 2 of living source
  is unable to select Melee skills and cannot act as a Bind source. Applies to
  allies, enemies and source.
- **Duration:** remains through opponents and Savage steps; expires before the
  creator controller's next Player Turn.

### Microphage (`microphage`, Spawned, Move 2)

#### Explosion (`explosion`)

- **Type:** Distortion; self-centered radius 1; per-target d6 4+; afterMovement;
  resolver `explosion`; suicide.
- **Declaration:** none.
- **Resolution:** independently roll against every non-Fungoid unit within 1,
  excluding source; damage successes, then kill source.
- **Fast Death (`fastDeath`):** any damage kills it immediately. If damaged before its own
  explosion and death explosion has not resolved, it explodes once before death.

### Sporophage (`sporophage`, Spawned, Move 0)

#### Paralysis (`paralysis`)

- **Type:** Distortion; self-centered radius 1; one d6 4+ action roll;
  `areaEffect`; no per-target rolls.
- **Declaration:** none.
- **Resolution:** on success apply one skip marker to every non-Fungoid unit in
  area. Vacuum units are excluded.
- **Fast Death (`fastDeath`):** any damage kills it. It dies after its Immediate Activation
  ends even if it passed or its action failed.

## Human skills

### Ballistician (`ballistician`, Core, Move 2)

#### Ballista (`ballista`)

- **Type:** Ranged; range 2; d6 4+; line of sight.
- **Declaration:** ordered primary target and optional secondary target.
- **Resolution:** initial roll applies to primary. On success damage primary;
  optional secondary must be adjacent to primary, within 2 of Ballistician and
  in line of sight, then receives its own d6 4+ roll and damage on success.
- **Thin place:** secondary geometry must use the primary's death cell if the
  primary was Wounded and dies from the first hit.

#### Tracer Round (`tracerRound`)

- **Type:** Ranged; range 3; d6 4+; no damage; one-time `marked` status.
- **Declaration:** one unit target.
- **Resolution:** attacks by the marker's controller gain +1 when rolling a
  Melee, Ranged or Distortion action against marked target.
- **Duration:** through intervening turns; expires before creator's next Player
  Turn. Area skills aimed at a cell receive the bonus only where target-aware
  roll resolution identifies the marked unit.

### Tank (`tank`, Core, Move 2)

#### Meat Grinder (`meatGrinder`)

- **Type:** Melee; self-centered radius 1; per-target d6 4+; afterMovement;
  resolver `explosion`.
- **Declaration:** none—no target and no destination.
- **Resolution:** independently roll against all surrounding units except Tank;
  damage each success. Friendly fire is enabled.

#### Defense (`defense`)

- **Type:** Passive.
- **Resolution:** attacks targeting Tank receive -1 when category is Melee or
  Ranged. Distortion and unrolled consequences are unaffected.

### Cleric (`cleric`, Core, Move 2)

#### Prayer (`prayer`)

- **Type:** Distortion; range 2; d6 4+.
- **Declaration:** one target plus mode `healing`, `concentration`, or `exorcism`.
- **Healing:** revive Wounded non-Fast-Death target without skip.
- **Concentration:** target's next roll receives +1; linked bodies mirror it;
  consumed by the next roll regardless of category.
- **Exorcism:** remove the first negative, global target effect whose category
  is Distortion.
- **Thin places:** Exorcism does not remove passive auras such as Jamming and
  does not currently scan unit-local effects.

### Pyrotechnician (`pyrotechnician`, Core, Move 2)

#### Fire Blast (`fireBlast`)

- **Type:** Ranged; range 3; radius 1; per-target d6 4+; line of sight to center;
  resolver `radiusAttack`.
- **Declaration:** any revealed legal `targetCellId`, occupied or empty; a unit
  target may also supply the center.
- **Resolution:** independently damage every unit in radius 1 on success,
  including allies and potentially Pyrotechnician.
- **Interactions:** Hill and Telescopic-style activation bonuses increase source
  range. Units in the radius do not receive separate LoS validation from center.

#### Teleport (`teleport`)

- **Type:** Distortion; d6 4+; resolver `teleportTarget`.
- **Declaration:** optional unit target (defaults to source) and empty revealed
  legal destination.
- **Resolution:** destination must be within 3 of the moved unit's current cell;
  intervening cells are ignored; record movement.
- **Thin place:** the printed skill range is also 3, but destination geometry is
  intentionally measured from moved target, not Pyrotechnician.

### Assassin (`assassin`, Core, Move 3)

#### Slash (`slash`)

Inherited Melee: range 1, d6 4+, damage, Bind, allowed after movement.

#### Hook (`hook`)

- **Type:** Buff; range 3; d6 4+; resolver `pull`.
- **Declaration:** one unit target.
- **Resolution:** choose an empty passable neighbor of Assassin nearest target;
  require any legal path to it, then relocate target there. No movement-cost
  maximum and no normal Bind for target.
- **Timing:** success preserves Assassin's non-Buff action; failure ends it.
- **Thin places:** allegiance is unrestricted. The engine selects destination;
  caller does not declare it.

#### Stealth (`stealth`)

- **Type:** Passive.
- **Resolution:** Assassin cannot be directly selected as a unit target at
  distance 4 or greater.
- **Thin places:** aimed cell areas can still affect it because it was not
  directly selected. Current engine enforces the unit type/distance directly;
  the configured `untargetableAt` flag is not yet the generic authority.

### Fighter (`fighter`, Core, Move 3)

#### Lunge (`lunge`)

Inherited Melee: range 1, d6 4+, damage, Bind, allowed after movement.

#### Acceleration (`acceleration`)

- **Type:** Buff; d6 4+; activation duration.
- **Declaration:** none.
- **Resolution:** add 2 to current Activation's movement allowance.
- **Thin place:** using after movement is legal as a Buff but cannot retroactively
  grant a second movement.

### Sniper (`sniper`, Core, Move 2)

#### Rifle (`rifle`)

- **Type:** Ranged; range 4; minimum range 3; d6 4+; line of sight; damage.
- **Declaration:** one unit target at distance 3 or 4 before bonuses.
- **Interactions:** Hill and Telescopic Sight extend maximum, not minimum.

#### Telescopic Sight (`telescopicSight`)

- **Type:** Buff; d6 4+; activation duration.
- **Declaration:** none.
- **Resolution:** add 1 to all Ranged skill maximum ranges during this Activation.

#### Blind Spot (`blindSpot`)

- **Type:** Passive; configured `rangedMinimum: 3`.
- **Canonical effect:** Sniper's Ranged actions cannot target within distance 3;
  Rifle explicitly encodes minimum range 3.
- **Implementation-sensitive:** the generic engine currently does not consume
  `rangedMinimum`; new Sniper Ranged skills must declare `minimumRange` until the
  passive becomes generic.

### Mechanic (`mechanic`, Core, Move 2)

#### Demolition Drone (`demolitionDrone`)

- **Type:** Summoning; range 1; d6 4+.
- **Declaration:** empty adjacent legal destination.
- **Resolution:** create Demolition Drone and grant Immediate Activation.
- **Limit:** two living Mechanic drones created by this source, shared with
  Jamming Drone through group `mechanicDrone`.

#### Jamming Drone (`jammingDrone`)

Same summoning contract, creating Jamming Drone and sharing the per-source limit
of two living drones.

### Demolition Drone (`demolitionDrone`, Drone, Move 3)

#### Explosion

Self-centered radius 1, per-target d6 4+, afterMovement, excludes source but not
allies, then kills source. Fast Death (`fastDeath`) means any damage kills it
immediately.

### Jamming Drone (`jammingDrone`, Drone, Move 3)

#### Jamming Field (`jammingField`)

- **Type:** Passive; radius 2.
- **Resolution:** every enemy source within 2 receives -1 to every dice roll.
  Multiple enemy Jamming Drones stack. The drone's cell need not be selected.
- **Visibility:** affected source tokens/cells must explain the penalty and its
  source. Fast Death (`fastDeath`) means any damage kills the drone.

## Savage skills

Uncontrolled Savages use these skills only through mandatory closest-enemy
procedure. Controlled Savages use them through normal player Activations.

### Shambler (`shambler`, Savage, Move 3)

- **Claw (`claw`):** inherited Melee, range 1, d6 4+, damage and Bind.
- **Regeneration (`regeneration`):** when an Activation is attempted while
  Wounded, become Alive before the alive-state check. Skip markers then resolve.

### Shadow (`shadow`, Savage, Move 4)

- **Shadow Tentacles (`shadowTentacles`):** inherited Melee.
- **Intangibility (`intangibility`):** ignores Bind from movement, Summoning and
  Ranged declarations. It is not immunity to attacks or terrain.

### Arsonist (`arsonist`, Savage, Move 2)

- **Flamethrower (`flamethrower`):** Ranged 3, radius 1, per-target d6 5+,
  fire damage, aimed at a legal revealed cell/unit, friendly fire enabled.
- **Hardening (`hardening`):** immune to consequences carrying damage type
  `fire`; log immunity instead of damage.

### Cave Dweller (`caveDweller`, Savage, Move 2)

- **Hallucinations:** range 4, d6 3+; otherwise identical resolver contract to
  Mistwalker.
- **Daze:** range 4, d6 4+; otherwise identical to Firefly Daze.

### Creature (`creature`, Savage, Move 3)

- **Acid Slime (`acidSlime`):** inherited Melee.
- **Lure (`lure`):** Buff, range 3, d6 4+, same resolver contract as Hook.

### Swamper (`swamper`, Savage, Move 2)

- **Quagmire (`quagmire`):** while an Alive Swamper shares the moving unit's
  physical tile, that unit's normal movement allowance is capped at 1. A normal
  route entering a different tile containing an Alive Swamper cannot continue
  through that tile; it may end at its first legal entered cell. Forced movement
  and teleport-style relocation do not use this normal-route restriction.
- **Defense:** attacks targeting Swamper receive -1 for Melee and Ranged.

### Fang (`fang`, Savage, Move 3)

- **Sharp Teeth (`sharpTeeth`):** Melee range 1, d6 5+, damage and Bind.
- **Charge (`charge`):** Buff range exactly 2, initial d6 4+. Declare target at
  distance 2 and empty destination adjacent to target and no farther than 2 from
  Fang. On success relocate Fang and immediately roll Sharp Teeth with +2 to
  final value (clamped to die limits); damage on Sharp Teeth success.
- **Thin places:** Charge relocation is not normal path movement and does not
  invoke Bind. It remains a Buff, so success can be followed by a non-Buff.

### Malicious One (`maliciousOne`, Savage, Move 3)

- **Jump (`jump`):** its only movement mode; move to empty revealed passable
  destination within allowance, ignoring intervening cells and Bind.
- **Concussion (`concussion`):** requires Jump earlier in the same Activation;
  self-centered radius 1, one d6 5+ roll shared by the area, damage every unit
  in area on success, includes source, no Bind property.
- **Invulnerability (`invulnerability`):** Ranged attacks targeting it receive
  -1. Melee/Distortion are unaffected.

## Faction abilities

### Chthonid Teleportation (`teleportation`)

- **Timing:** `chooseUnit`; once per Player Turn; does not spend Normal
  Activation.
- **Declaration:** controlled Chthonid Core unit and empty legal destination
  within 3 of its current cell.
- **Roll/result:** Distortion d6 3+; success teleports and records movement;
  failure consumes faction ability only. Intervening terrain/effects are ignored.

### Human Tactical Relocation (`tacticalRelocation`)

- **Timing:** `chooseUnit`; once per Player Turn.
- **Declaration:** unactivated Alive allied Human source and already-activated
  Alive allied Human target within 3.
- **Roll/result:** Distortion d6 3+. Source spends its Normal Activation on both
  success and failure. Success grants target an Immediate Activation; failure
  returns to `chooseUnit` without ending Player Turn.

### Fungoid Spore Rebirth (`sporeRebirth`)

- **Timing:** `chooseUnit`; once per round and consumes faction use for turn.
- **Declaration:** owned Wounded Fungoid Core and an available Fungoid Core type
  not represented by another living same-type owned unit. Selecting the same
  type as the Wounded target is mechanically allowed because that target is
  excluded from the duplicate check.
- **Roll/result:** Distortion d6 3+. Success removes target without trophy award,
  creates replacement in same cell and grants Immediate Activation. Failure
  returns to `chooseUnit`; it never ends Player Turn.

## Cross-skill interaction rules

- **Bind:** triggers before Movement, Summoning or Ranged declaration from every
  alive enemy with an in-range Bind-capable Melee skill. Bonds disables binder;
  Intangibility/Hashish bypasses it.
- **Damage:** Alive -> Wounded -> Dead. Fast Death skips Wounded. Source injury
  ends persistent effects and kills living units it created.
- **Skip:** each marker consumes one attempted Activation. It does not grant an
  action afterward and does not advance the whole Player Turn.
- **Control:** changes authority, not owner/faction/origin. New control delays
  current round. Persistent range is enforced after resolution/movement.
- **Vacuum:** prevents direct targeting and radius damage/status, and blocks
  Savage activation. It does not itself move or kill the target.
- **Marked:** +1 is based on effect source controller and a target-aware roll.
- **Copied skills:** retain resolver and targeting semantics; prefixes change
  runtime id only.
- **Area rolls:** `areaEffect: true` uses one action roll and applies to all;
  `explosion`/`radiusAttack` roll separately per target.
- **Summons:** are marked activated for the Player Turn before receiving one
  Immediate Activation, preventing repeated Normal activation. Source removal
  kills them.
- **Exploration:** every resolver that relocates a unit must call movement
  tracking; finishing Player Turn then uses the canonical exploration procedure.

## Declared but incompletely generalized fields

These are intentional warnings for maintainers, not alternative rules:

| Field | Declared location | Current limitation |
| --- | --- | --- |
| `rangedMinimum` | Sniper Blind Spot | not consumed generically; Rifle duplicates minimum 3 |
| `tileMovementMaximum` | Swamper Quagmire | behavior exists but is hard-coded by Swamper type/tile rather than reading this field generically |
| `untargetableAt` | Assassin Stealth | behavior is hard-coded to Assassin/distance 4 |
| `organicVulnerability` | Fungoid faction | behavior is hard-coded in adjacent finish |
| `simultaneous` | Chain Death/Piercing Leap | target capture partly supplies semantics; no universal simultaneous transaction layer |

When fixing one, migrate behavior to the declared field, add interaction tests,
and keep the result described here. Do not remove the warning without evidence.
