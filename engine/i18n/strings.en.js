// English player-facing rule, validation, and resolution strings.
export const EN = Object.freeze({
  "engine.player.default": "Player {number}",
  "engine.error.players": "At least two players are required.",
  "engine.error.faction": "Unknown faction: {faction}.",
  "engine.error.squad": "{player} has an illegal squad.",
  "engine.error.scenario": "A scenario with exact cells and tiles is required.",
  "engine.error.startTiles": "Scenario must contain one Starting Tile per player.",
  "engine.error.mapTiles": "Scenario must contain exactly three ordinary Map Tiles per player.",
  "engine.error.saveFormat": "Saved Hexabbys game is missing or incompatible.",
  "engine.error.deployControl": "Deploy one of the current player's Core Unit tokens.",
  "engine.error.deployTile": "The unit must be placed on its owner's Starting Tile.",
  "engine.error.deployOccupied": "Deployment cells must be unoccupied.",
  "engine.error.deployIncomplete": "Place all squad tokens first: {units}.",
  "engine.error.control": "Current player does not control that unit.",
  "engine.error.aliveActivation": "Only an Alive unit can activate.",
  "engine.error.controlDelay": "A newly controlled unit cannot act in the same round.",
  "engine.error.activated": "That unit already completed its Activation during this Player Turn.",
  "engine.error.activationActive": "Finish the current Activation first.",
  "engine.error.actionUsed": "The unit already used its non-Buff skill.",
  "engine.error.movementUsed": "This unit has already completed its Movement during this Activation.",
  "engine.error.hiddenDestination": "Movement destinations must be revealed.",
  "engine.error.jumpRange": "Destination exceeds Jump range {allowance}.",
  "engine.error.routeContiguous": "Declared route is not a contiguous route from actor to destination.",
  "engine.error.noRoute": "No legal Movement route reaches that cell.",
  "engine.error.movementCost": "Route costs {cost}; allowance is {allowance}.",
  "engine.error.skill": "That active skill is not available.",
  "engine.error.buffLimit": "Only one Buff may be used in an Activation.",
  "engine.error.afterMovement": "{skill} cannot be used after Movement.",
  "engine.error.jumpRequired": "Concussion is legal only after Jump.",
  "engine.error.noMelee": "Bonds prevents Melee Combat.",
  "engine.error.adjacent": "Target must be adjacent.",
  "engine.error.enemy": "Target must be an enemy.",
  "engine.error.finishTarget": "Target is not Wounded, Fast Death, or an Alive Fungoid Core Unit.",
  "engine.error.factionLimit": "Faction ability was already used this Player Turn.",
  "engine.error.factionAbility": "This faction does not have that ability.",
  "engine.error.chthonidTarget": "Choose a controlled Chthonid Core Unit.",
  "engine.error.teleportRange": "Teleportation has Range 3.",
  "engine.error.humanTargets": "Choose two different Alive allied Humans.",
  "engine.error.relocationSource": "The Tactical Relocation source must not have activated during this Player Turn.",
  "engine.error.relocationTarget": "Tactical Relocation delegates the source's turn to a Human that already completed its Normal Activation.",
  "engine.error.relocationRange": "Tactical Relocation has Range 3.",
  "engine.error.rebirthRound": "Spore Rebirth was already attempted this round.",
  "engine.error.rebirthTarget": "Choose an owned Wounded Fungoid Core Unit.",
  "engine.error.rebirthReplacement": "Replacement must be an available non-duplicate Fungoid Core Unit.",
  "engine.error.trophyLimit": "Only one trophy effect per Activation.",
  "engine.error.trophy": "Unknown trophy.",
  "engine.error.trophyPrint": "{trophy} has no printed {mode} effect.",
  "engine.error.substance": "Choose a canonical trophy substance.",
  "engine.error.totemData": "Supply the Totem printed on that trophy card.",
  "engine.error.trophyMode": "Choose Substance or Totem.",
  "engine.error.liqueurTarget": "Liqueur requires an adjacent Wounded unit.",
  "engine.error.transfer": "Transfer requires an adjacent Alive allied eligible Core Unit.",
  "engine.error.effect": "That unit did not create the selected Persistent effect.",
  "engine.error.summon": "That living summon was not created by the active unit.",
  "engine.error.pendingSavage": "No Savage choice is waiting.",
  "engine.error.savageChoice": "Choose one listed Savage action.",
  "engine.error.routeStart": "Movement path must begin at the unit's current cell.",
  "engine.error.routeStep": "Every declared Movement step must enter an adjacent hex.",
  "engine.error.hiddenPath": "A Movement path cannot enter an unrevealed tile.",
  "engine.error.terrainEnter": "{terrain} cannot be entered.",
  "engine.error.unitBlock": "Alive units block Movement paths.",
  "engine.error.savageTether": "A Savage cannot leave its spawn tile.",
  "engine.error.declaredCost": "Declared path costs {cost}; allowance is {allowance}.",
  "engine.error.quagmire": "A unit entering a Swamper's tile must stop on entry.",
  "engine.error.forcedStart": "Forced Movement must begin at the target's current cell.",
  "engine.error.forcedStep": "Every forced Movement step must enter an adjacent hex.",
  "engine.error.forcedTerrain": "Forced Movement cannot enter hidden or impassable terrain.",
  "engine.error.forcedBlock": "Units block forced Movement.",
  "engine.error.unitType": "Unknown unit type: {type}.",
  "engine.error.deploymentCells": "Starting Tile for {player} lacks deployment cells.",
  "engine.error.equidistance": "Starting areas are not symmetry-equivalent: center distances are {distances}.",
  "engine.error.phase": "Action is illegal during {phase}.",
  "engine.error.activation": "That unit does not have the current Activation.",
  "engine.error.unit": "Unknown unit: {id}.",
  "engine.error.cell": "Unknown cell: {id}.",
  "engine.error.destinationEmpty": "Destination must be empty.",
  "engine.error.destinationTerrain": "{terrain} is an illegal destination.",
  "engine.error.routeCell": "Route cannot enter {cell}.",
  "engine.error.cellOccupied": "{cell} is occupied.",
  "engine.error.targetRequired": "{skill} requires a target or destination.",
  "engine.error.targetRange": "{target} is at distance {distance}; {skill} has Range {range}.",
  "engine.error.targetCellRange": "{cell} is at distance {distance}; {skill} has Range {range}.",
  "engine.error.hiddenTargetCell": "A ranged or distortion target point must be a revealed hex.",
  "engine.error.minimumRange": "{skill} cannot target within distance {distance}.",
  "engine.error.vacuum": "Vacuum target cannot be targeted or affected.",
  "engine.error.stealth": "Stealth prevents direct targeting from Range 4 or more.",
  "engine.error.lineOfSight": "Line of Sight is blocked.",
  "engine.error.mountainSight": "{skill} ignores units but not Mountains.",
  "engine.error.destinationRange": "Destination exceeds Range {range}.",
  "engine.error.die": "Die result must be an integer from 1 to 6.",
  "engine.error.rerollDie": "Reroll result must be an integer from 1 to 6.",
  "engine.error.summonLimit": "{skill} summon limit is {limit}.",
  "engine.error.revive": "Only a Wounded non-Fast-Death unit can be revived.",
  "engine.error.savageDeck": "Savage deck is empty.",

  "engine.status.jammingHostile": "Enemy rolls from this hex suffer {modifier}. This aura does not block Movement or make the hex illegal.",
  "engine.status.jammingFriendly": "Jamming Field is active here but does not penalize friendly rolls.",
  "engine.status.jammingName": "Jamming Field",
  "engine.status.quagmireName": "Quagmire",
  "engine.status.swamperName": "Swamper",
  "engine.status.quagmire": "A unit entering this Map Tile must stop after entering it.",
  "engine.status.woundedName": "Wounded",
  "engine.status.wounded": "This unit cannot normally activate until revived.",
  "engine.status.deadName": "Dead",
  "engine.status.dead": "This unit is out of play.",
  "engine.status.paralyzedName": "Paralyzed / skip marker",
  "engine.status.paralyzed": "At its next Activation, remove one skip marker and lose that Activation.",
  "engine.status.activatedName": "Normal Activation completed",
  "engine.status.activated": "This unit cannot receive another Normal Activation this Player Turn unless a rule grants an Immediate Activation.",
  "engine.status.controlDelayName": "Cannot act this round",
  "engine.status.controlDelay": "Newly controlled units wait until a later round unless an effect explicitly grants an Immediate Activation.",
  "engine.status.controlRange": "Persistent control from {source}: current distance {distance} of Range {range}. Control ends immediately if the source is Wounded, Dead, removed or dispelled, or if this distance exceeds {range}.",
  "engine.status.noMelee": "Melee skills are blocked.",
  "engine.status.vacuum": "Cannot be targeted or affected.",
  "engine.status.marked": "Allied damaging attacks gain +1 against this unit.",
  "engine.status.skip": "Will lose its next Activation.",
  "engine.status.effect": "This rule effect is currently active.",
  "engine.status.modifier": "{modifier} to affected rolls. {duration}",
  "engine.status.activeName": "Activation in progress",
  "engine.status.active": "This unit is currently resolving its Activation.",
  "engine.duration.instant": "Instant; no continuing state remains.",
  "engine.duration.persistent": "Persistent; ends if its source is Wounded, Dead, removed or dispelled, if its Range tether breaks, or if it is legally cancelled.",
  "engine.duration.oneTime": "One-Time; remains through the other players' turns and expires before its creator's next Player Turn.",
  "engine.duration.activation": "Expires when the current Activation ends.",
  "engine.duration.nextRoll": "Consumed by the next eligible roll.",
  "engine.duration.playerTurn": "Expires when the creating Player Turn ends.",
  "engine.provenance.trophy": "{effect} was created by spending the {trophy} trophy.",
  "engine.relationship.controllerName": "Ownership and control",
  "engine.relationship.controller": "Owned by {owner}; currently controlled by {controller}. Control changes Activation authority but not printed faction, origin, trophy identity, or ownership.",
  "engine.relationship.linkName": "Dual-Faced Connection",
  "engine.relationship.link": "This is linked body {body}. Linked counterpart: {partners}. Wounds, Death, applicable effects, and shared trophies mirror across the link.",
  "engine.relationship.createdName": "Created unit",
  "engine.relationship.created": "Created by {unit} using {skill}. It remains dependent on that creator and is removed if the creating source is removed under the summon rules.",
  "engine.relationship.unknownSkill": "an unspecified creation effect",
  "engine.relationship.copiedName": "Granted / copied skills",
  "engine.relationship.copied": "{count} non-printed active skill(s) are currently granted to this unit. Their donor, granting effect, and expiry are listed below.",
  "engine.relationship.copiedExpiry": "Expires before {player}'s next Player Turn.",
  "engine.relationship.copiedPersistent": "No automatic expiry is recorded; use the granting rule's termination condition.",
  "engine.relationship.temporaryName": "Temporary Savage authority",
  "engine.relationship.temporary": "{controller} chooses only this pending Savage activation. Ownership and persistent controller do not change.",
  "engine.ui.activationAuthority": "Activation authority: {controller}; recorded owner: {owner}",
  "engine.ui.invalidControl": "No live control source is attached. This state is invalid and will be repaired when the save is loaded.",
  "engine.ui.relationshipSection": "Relationships and rule provenance",
  "engine.ui.grantedSkillSection": "Granted, copied, or hosted skills",
  "engine.ui.grantByTrophy": "granted by {trophy} trophy",
  "engine.ui.grantBySkill": "granted by a successful skill",
  "engine.ui.grantMovement": "Movement +{amount}",
  "engine.ui.grantRange": "Ranged Range +{amount}",
  "engine.ui.grantIgnoreBind": "ignores Bind",
  "engine.ui.grantExtraSkill": "one extra printed skill",
  "engine.ui.grantNextRoll": "next roll +{amount}",
  "engine.ui.grantReroll": "reroll available",
  "engine.ui.copiedFrom": "copied from {unit}",
  "engine.ui.grantedBy": "granted by {skill}",
  "engine.ui.fromTrophy": "from {trophy} trophy",
  "engine.cell.unrevealed": "Unrevealed: cannot be entered or targeted as a destination.",
  "engine.cell.impassable": "{terrain} is impassable.",
  "engine.cell.occupied": "{unit} occupies this hex.",

  "engine.movement.unknown": "Unknown unit or hex.",
  "engine.movement.adjacent": "The next Movement step must share an edge with the current path endpoint.",
  "engine.movement.hidden": "The hex is unrevealed.",
  "engine.movement.impassable": "{terrain} is impassable.",
  "engine.movement.occupied": "{unit} occupies the hex.",
  "engine.movement.savageTether": "A Savage cannot leave its spawn Map Tile.",
  "engine.movement.cost": "Entering costs {cost}, but only {remaining} Movement remains.",
  "engine.movement.prevented": "A game effect prevents this Movement step.",

  "engine.log.roundBegin": "{player} begins round 1.",
  "engine.log.deployPrompt": "{player} must place every squad token on their empty Starting Tile.",
  "engine.log.turnBegin": "{player}'s Player Turn begins.",
  "engine.log.deployUnit": "{player} places {unit} on {cell}.",
  "engine.log.deployConfirm": "{player} confirms deployment.",
  "engine.log.deployNext": "{player} now deploys on their Starting Tile.",
  "engine.log.regenerates": "{unit} regenerates.",
  "engine.log.skip": "{unit} removes a skip marker and loses this Activation.",
  "engine.log.activationBegin": "{unit} begins {activation}.",
  "engine.log.normalActivation": "its Activation",
  "engine.log.immediateActivation": "an Immediate Activation",
  "engine.log.move": "{unit} {verb} to {destination} (cost {cost}).",
  "engine.log.moves": "moves",
  "engine.log.jumps": "jumps",
  "engine.log.skill": "{unit} uses {skill}: {result}.",
  "engine.log.success": "success",
  "engine.log.failure": "failure",
  "engine.log.automatic": "automatic",
  "engine.log.teleportSuccess": "{player} teleports {unit} to {destination}.",
  "engine.log.teleportFailure": "{player}'s Teleportation fails.",
  "engine.log.relocationFailure": "Tactical Relocation fails; the source's Activation is spent. Choose another unactivated unit or finish the Player Turn.",
  "engine.log.rebirthFailure": "Spore Rebirth fails; no replacement occurs. The current Player Turn continues.",
  "engine.log.rebirthSuccess": "{oldUnit} becomes {newUnit}.",
  "engine.log.trophyUse": "{unit} uses {effect}; trophy {trophy} is discarded.",
  "engine.log.trophyTransfer": "{from} transfers {trophy} to {to}.",
  "engine.log.cancel": "{unit} cancels {created}.",
  "engine.log.activationEnd": "{unit} ends its Activation ({reason}).",
  "engine.log.unitFallback": "Unit",
  "engine.log.autoDeploy": "{player} deploys {count} unit {token} on an empty Starting Tile.",
  "engine.log.tokenSingular": "token",
  "engine.log.tokenPlural": "tokens",
  "engine.log.bind": "{unit} reacts with {skill}: {roll}.",
  "engine.log.reroll": "{unit} uses Second Chance: {natural} becomes {reroll}.",
  "engine.log.summon": "{unit} summons {summoned}.",
  "engine.log.immune": "{unit} is immune to {damageType}.",
  "engine.log.damage": "{unit} is Wounded by {reason}.",
  "engine.log.trophyReturn": "{trophy} returns to its deck.",
  "engine.log.death": "{unit} dies ({reason}).",
  "engine.log.trophyAward": "{killer} claims {dead} as a trophy.",
  "engine.log.trophyDenied": "{killer} does not receive {dead} as a trophy: {reason}",
  "engine.log.noKiller": "No unit",
  "engine.trophy.noKiller": "the Death has no direct unit killer.",
  "engine.trophy.killerNotAlive": "the killer is not Alive after resolution.",
  "engine.trophy.ineligibleKiller": "the killer is not a Core Unit or persistently controlled Savage.",
  "engine.trophy.killerOffBoard": "the killer is not on the board after resolution.",
  "resolver.hallucinationsForcedLog": "{source}'s Hallucinations forces {target} to use {skill} against {forcedTarget}. This does not consume {target}'s Normal Activation.",
  "engine.trophy.outOfRange": "the killer is at distance {distance}, beyond trophy Range {range}.",
  "engine.trophy.linkedPartnerAlive": "the other linked body is still Alive.",
  "engine.trophy.linkedAlreadyClaimed": "this linked Unit Card was already claimed.",
  "engine.log.revive": "{unit} revives{suffix}.",
  "engine.log.skipSuffix": " with a skip marker",
  "engine.log.control": "{source} controls {target}.",
  "engine.log.controlSourceEnd": "{effect} ends because its source {source} is {state} or has left play.",
  "engine.log.controlRepair": "{unit}'s unexplained controller state was repaired ({reason}).",
  "engine.log.savagePendingRepair": "{count} stale Savage decision was discarded because the game had already advanced to {phase}.",
  "engine.log.noExploration": "No face-down Map Tile is adjacent to {player}'s controlled non-Savage units.",
  "engine.log.tileReveal": "{tile} is revealed.",
  "engine.log.savageNoCell": "No legal cell exists for {savage} on {tile}; placement remains pending.",
  "engine.log.savageSpawn": "{savage} spawns on {cell}.",
  "engine.log.savageControl": "{controller} controls {savage}'s mandatory activation.",
  "engine.log.savageDaiControl": "Savage DAI resolves {savage}'s mandatory activation.",
  "engine.log.savageProcedure": "Savage procedure",
  "engine.log.savageAttack": "{savage} uses {skill} against {target}: {roll}.",
  "engine.log.savageMove": "{savage} moves to {cell} toward {target}.",
  "engine.log.savageSkip": "{savage} removes a skip marker and loses this Savage Activation.",
  "engine.log.savageVacuum": "{savage} is in Vacuum and cannot take a Savage Activation.",
  "engine.log.savageFollowup": "{savage} follows Movement with {skill}: {roll}.",
  "engine.savage.choiceLabel": "{skill} against {target} ({cell})",
  "engine.savage.choicePrompt": "Choose {savage}'s mandatory action among equally close legal options.",
  "dai.savage.human.label": "Human control В· board rules",
  "dai.savage.human.description": "The player whose nearest unit is furthest from an uncontrolled Savage chooses among tied legal actions. Rule-required ties are resolved by d6.",
  "dai.savage.base.label": "Savage DAI В· deterministic",
  "dai.savage.base.description": "Uncontrolled Savages choose automatically from legal actions using fixed, inspectable priorities. No model, learning, hidden state, or random tie-breaking is used.",
  "dai.savage.scope": "Persistent skill control remains player-directed in every mode. This option changes only uncontrolled Savages during the Savage Step.",
  "dai.player.human.label": "Human",
  "dai.player.human.description": "This player is controlled through the normal hotseat interface.",
  "dai.player.easy.label": "Easy DAI",
  "dai.player.easy.description": "A deterministic, shallow tactical opponent that attacks immediate opportunities, advances, explores, and uses straightforward skills without long-term search.",
  "dai.player.easy.passReason": "Easy DAI pass",
  "dai.player.easy.pendingSavage": "Easy DAI is choosing this temporary Savage activation.",
  "dai.player.easy.resolving": "{player}'s Easy DAI is resolving its legal actions.",
  "dai.player.easy.stopped": "Easy DAI stopped: {reason}",
  "dai.player.easy.activationRepair": "Easy DAI repaired an empty Activation state and continued the Player Turn.",
  "dai.player.normal.label": "Normal DAI",
  "dai.player.normal.description": "A tactical opponent that evaluates unit order, terrain, threats, follow-up opportunities, and occasionally varies among similarly strong legal plans.",
  "dai.player.normal.passReason": "Normal DAI pass",
  "dai.player.normal.activationRepair": "Normal DAI repaired an empty Activation state and continued the Player Turn.",
  "engine.log.playerNormalDaiBegin": "{player}'s Normal DAI begins evaluating this Player Turn.",
  "engine.log.playerNormalDaiEnd": "{player}'s Normal DAI has completed all available activations.",
  "engine.log.playerNormalDaiGuard": "{player}'s Normal DAI reached its decision safety limit and ends the Player Turn.",
  "dai.player.ui.running": "DAI autoplay is running.",
  "dai.player.ui.paused": "DAI autoplay is paused. Inspect the board, then resume or run one step.",
  "dai.player.ui.waiting": "DAI is waiting while {player} is controlled by a human.",
  "dai.player.ui.failure": "DAI paused after an error: {reason}",
  "dai.player.ui.noProgress": "The DAI command made no legal state progress.",
  "dai.player.ui.pause": "Pause DAI",
  "dai.player.ui.resume": "Resume DAI",
  "dai.player.ui.step": "Run next DAI turn / Savage decision",
  "engine.log.playerDaiBegin": "{player}'s Easy DAI begins evaluating this Player Turn.",
  "engine.log.playerDaiEnd": "{player}'s Easy DAI has completed all available activations.",
  "engine.log.playerDaiGuard": "{player}'s Easy DAI reached its decision safety limit and ends the Player Turn.",
  "engine.activation.unknownUnit": "The unit no longer exists.",
  "engine.activation.state": "Normal Activation unavailable because the unit is {state}.",
  "engine.activation.offBoard": "Normal Activation unavailable because the unit is off the board.",
  "engine.activation.controller": "Normal Activation belongs to {controller}, not the active player {player}.",
  "engine.activation.controlDelay": "Normal Activation is delayed through round {round} after gaining control.",
  "engine.activation.completedThisTurn": "This unit already completed its Normal Activation during the current Player Turn.",
  "engine.activation.phase": "Units cannot begin a Normal Activation during the {phase} phase.",
  "engine.activation.otherActive": "{unit} must finish its current Activation first.",
  "engine.activation.available": "Normal Activation available now.",
  "engine.activation.activeNow": "This unit is currently resolving an Activation.",
  "engine.activation.lastNormal": "Last Activation: round {round}, {kind}, reason: {reason}.",
  "engine.activation.lastForced": "Last forced action: {message}",
  "engine.activation.lastControl": "Last control change: {message}",
  "engine.status.parasitismHostName": "Parasitism В· occupied host",
  "engine.status.parasitismHost": "{parasite} is embedded inside this unit. The host is persistently controlled by {controller}, carries the Sporocyte's Parasitism skill, and the Sporocyte dies if this host dies.",
  "engine.status.embeddedName": "Embedded in host",
  "engine.status.embedded": "This token is removed from the board and remains alive inside {host}. It cannot exist as another Sporocyte while the host survives.",
  "engine.log.defeat": "{player} is defeated.",
  "engine.log.unspentTrophies": "{unit}'s unspent trophies return to their decks.",
  "engine.log.victory": "{player} wins.",
  "engine.log.draw": "All remaining players are defeated simultaneously. The game is a draw.",
  "engine.log.eventMissingResolver": "{event} has no registered resolver for {effect}; resolution is pending.",
  "engine.log.eventResolve": "{event} resolves.",
  "engine.log.noEvent": "No Event card is supplied by this scenario; Event step has no effect.",
  "engine.log.effectRange": "{effect} ends: {target} is distance {distance} from {source}, beyond control Range {range}.",
  "engine.log.offBoard": "off-board",
  "engine.reason.hostDeath": "host Death",
  "engine.reason.parasiteRemoved": "embedded Sporocyte removed",
  "engine.reason.summonerRemoved": "summoner removed",
  "resolver.reason.timeLordRepeat": "Time Lord repeat",
  "resolver.reason.parasitismHostChange": "Parasitism host change",
  "resolver.reason.hallucinatedAttack": "Hallucinated {skill}",
  "resolver.reason.detailsTotem": "Details Totem",
  "resolver.reason.chargeSharpTeeth": "Charge + Sharp Teeth",
  "resolver.effect.mold": "Mold",
  "skill.jumpFallbackDescription": "Jump-only Movement. {movement}",
  "terrain.plain.name": "Plain",
  "terrain.plain.description": "Open ground with no additional effect.",
  "terrain.forest.name": "Forest",
  "terrain.forest.description": "Entering costs 2 Movement points.",
  "terrain.mountain.name": "Mountain",
  "terrain.mountain.description": "Impassable. Blocks non-adjacent targeting and Line of Sight unless a rule explicitly ignores Mountains.",
  "terrain.water.name": "Water",
  "terrain.water.description": "Impassable and never a legal destination.",
  "terrain.hill.name": "Hill",
  "terrain.hill.description": "A unit attacking from here gains +1 Range with Ranged Combat skills.",
  "terrain.fortification.name": "Fortification",
  "terrain.fortification.description": "A unit attacking from here gains +1 to Melee Combat rolls.",
  "terrain.powerSite.name": "Power Site",
  "terrain.powerSite.description": "A unit acting from here gains +1 to Distortion rolls.",
  "terrain.cave.name": "Dwelling (Cave)",
  "terrain.cave.description": "When this tile is revealed, draw and place one Savage here. It activates in the Savage Step after the revealing player's Exploration.",
  "terrain.cradle.name": "Cradle",
  "terrain.cradle.description": "A unit acting from here gains +1 to Summoning rolls.",
  "scenario.unsupportedPlayers": "The physically verified standard field currently supports exactly 2 or 3 players.",
  "scenario.name": "{players}-Player Standard Field",
  "scenario.disclaimer": "Field geometry exactly follows the supplied physical references. Hidden terrain faces use the engine's fixed digital terrain deck because a canonical terrain-face atlas was not present in the repository.",
  "scenario.dwellingSuffix": "{face} Dwelling",
  "tileFace.start.name": "Starting Tile",
  "tileFace.deepForest.name": "Deep Forest",
  "tileFace.highGround.name": "High Ground",
  "tileFace.oldBastion.name": "Old Bastion",
  "tileFace.abyssalFocus.name": "Abyssal Focus",
  "tileFace.savageDen.name": "Savage Den",
  "tileFace.livingCradle.name": "Living Cradle",
  "tileFace.floodedPass.name": "Flooded Pass",
  "tileFace.brokenPeaks.name": "Broken Peaks",
  "tileFace.wildFrontier.name": "Wild Frontier",
  "tileFace.desertedVillage.name": "Deserted Village",
  "tileFace.riverCrossing.name": "River Crossing",
  "tileFace.sacredSpring.name": "Sacred Spring",
  "tileFace.forgottenOutpost.name": "Forgotten Outpost",

  "resolver.partnerMissing": "Dual-Faced partner is not in play.",
  "resolver.unityAdjacency": "Unity destination must be adjacent to the other body.",
  "resolver.historyMissing": "Target has not completed an Activation this round.",
  "resolver.snapshotMissing": "Pre-Activation snapshot is unavailable.",
  "resolver.timeParadox": "Time Lord cannot restore {unit}; {cell} is now occupied by an unrelated unit.",
  "resolver.timeLordLog": "{unit}'s Activation is restored by Time Lord; revealed information remains public.",
  "resolver.timeLordTarget": "Time Lord can target only an Alive friendly Chthonid still in play.",
  "resolver.castlingTargets": "Castling requires two different units.",
  "resolver.castlingRadius": "Both units must be in Radius 3.",
  "resolver.leapPath": "Piercing Leap requires a path of at most four cells.",
  "resolver.piercingLinePosition": "Corpse Venom requires both source and primary target to be on the board.",
  "resolver.woundedCarrion": "Carrion Eater requires a Wounded target.",
  "resolver.gravekeeperAdjacency": "Destination must be adjacent to Gravekeeper.",
  "resolver.woundedControl": "Control requires a Wounded unit.",
  "resolver.savageTargets": "Parasites controls one or two Savages.",
  "resolver.parasitismHost": "Sporocyte cannot host itself.",
  "resolver.parasitismControlBegin": "{parasite} embeds inside {host}; {controller} now controls that host through persistent Parasitism.",
  "resolver.parasitismControlEnd": "{parasite}'s control of {host} ends ({reason}).",
  "resolver.dazeRoute": "Daze requires the declared legal route to end at its declared destination.",
  "resolver.delegationTargets": "Donor and recipient must be Fungoids within Range 4.",
  "resolver.activeDonorSkill": "Choose an active donor skill.",
  "resolver.prayerMode": "Prayer mode must be healing, concentration, or exorcism.",
  "resolver.teleportRange": "Teleport destination must be within 3 of the moved unit.",
  "resolver.pullDestination": "No legal empty cell adjacent to source.",
  "resolver.pullRoute": "No legal pull route.",
  "resolver.ballistaTarget": "Ballista requires a primary target.",
  "resolver.ballistaSecondary": "Secondary target must be adjacent to primary, in Range 2, and visible.",
  "resolver.droneTarget": "Choose an existing controlled Alive drone.",
  "resolver.chargeDistance": "Charge requires distance exactly 2.",
  "resolver.chargeDestination": "Charge must finish on the declared empty cell adjacent to the target.",
  "resolver.chargePath": "The declared Charge destination is too far from the Fang.",
  "unit.dualFaced.name": "Dual-Faced",
  "skill.dualFaced.shred.name": "Shred",
  "skill.dualFaced.unity.name": "Unity",
  "skill.dualFaced.connection.name": "Connection",
  "unit.guardian.name": "Guardian",
  "skill.guardian.timeLord.name": "Time Lord",
  "skill.guardian.chainDeath.name": "Chain Death",
  "unit.legion.name": "Legion",
  "skill.legion.castling.name": "Castling",
  "skill.legion.thousandFaces.name": "Thousand Faces",
  "unit.arcanum.name": "Arcanum",
  "skill.arcanum.menagerie.name": "Menagerie",
  "skill.arcanum.paralyzingStrike.name": "Paralyzing Strike",
  "unit.deathleaper.name": "Deathleaper",
  "skill.deathleaper.vacuum.name": "Vacuum",
  "skill.deathleaper.piercingLeap.name": "Piercing Leap",
  "unit.gravekeeper.name": "Gravekeeper",
  "skill.gravekeeper.corpseVenom.name": "Corpse Venom",
  "skill.gravekeeper.carrionEater.name": "Carrion Eater",
  "unit.mistwalker.name": "Mistwalker",
  "skill.mistwalker.hallucinations.name": "Hallucinations",
  "skill.mistwalker.mold.name": "Mold",
  "unit.webWeaver.name": "Web-Weaver",
  "skill.webWeaver.control.name": "Control",
  "skill.webWeaver.parasites.name": "Parasites",
  "unit.sporocyte.name": "Sporocyte",
  "skill.sporocyte.parasitism.name": "Parasitism",
  "unit.firefly.name": "Firefly",
  "skill.firefly.daze.name": "Daze",
  "skill.firefly.parasites.name": "Parasites",
  "unit.fungusQueen.name": "Fungus Queen",
  "skill.fungusQueen.microphage.name": "Microphage",
  "skill.fungusQueen.sporophageSpit.name": "Sporophage Spit",
  "unit.rottingOne.name": "Rotting One",
  "skill.rottingOne.delegation.name": "Delegation",
  "skill.rottingOne.bonds.name": "Bonds",
  "unit.microphage.name": "Microphage",
  "skill.microphage.explosion.name": "Explosion",
  "skill.microphage.fastDeath.name": "Fast Death",
  "unit.sporophage.name": "Sporophage",
  "skill.sporophage.paralysis.name": "Paralysis",
  "skill.sporophage.fastDeath.name": "Fast Death",
  "unit.ballistician.name": "Ballistician",
  "skill.ballistician.ballista.name": "Ballista",
  "skill.ballistician.tracerRound.name": "Tracer Round",
  "unit.tank.name": "Tank",
  "skill.tank.meatGrinder.name": "Meat Grinder",
  "skill.tank.defense.name": "Defense",
  "unit.cleric.name": "Cleric",
  "skill.cleric.prayer.name": "Prayer",
  "unit.pyrotechnician.name": "Pyrotechnician",
  "skill.pyrotechnician.fireBlast.name": "Fire Blast",
  "skill.pyrotechnician.teleport.name": "Teleport",
  "unit.assassin.name": "Assassin",
  "skill.assassin.slash.name": "Slash",
  "skill.assassin.hook.name": "Hook",
  "skill.assassin.stealth.name": "Stealth",
  "unit.fighter.name": "Fighter",
  "skill.fighter.lunge.name": "Lunge",
  "skill.fighter.acceleration.name": "Acceleration",
  "unit.sniper.name": "Sniper",
  "skill.sniper.rifle.name": "Rifle",
  "skill.sniper.telescopicSight.name": "Telescopic Sight",
  "skill.sniper.blindSpot.name": "Blind Spot",
  "unit.mechanic.name": "Mechanic",
  "skill.mechanic.demolitionDrone.name": "Demolition Drone",
  "skill.mechanic.jammingDrone.name": "Jamming Drone",
  "unit.demolitionDrone.name": "Demolition Drone",
  "skill.demolitionDrone.explosion.name": "Explosion",
  "skill.demolitionDrone.fastDeath.name": "Fast Death",
  "unit.jammingDrone.name": "Jamming Drone",
  "skill.jammingDrone.jammingField.name": "Jamming Field",
  "skill.jammingDrone.fastDeath.name": "Fast Death",
  "unit.shambler.name": "Shambler",
  "skill.shambler.claw.name": "Claw",
  "skill.shambler.regeneration.name": "Regeneration",
  "unit.shadow.name": "Shadow",
  "skill.shadow.shadowTentacles.name": "Shadow Tentacles",
  "skill.shadow.intangibility.name": "Intangibility",
  "unit.arsonist.name": "Arsonist",
  "skill.arsonist.flamethrower.name": "Flamethrower",
  "skill.arsonist.hardening.name": "Hardening",
  "unit.caveDweller.name": "Cave Dweller",
  "skill.caveDweller.hallucinations.name": "Hallucinations",
  "skill.caveDweller.daze.name": "Daze",
  "unit.creature.name": "Creature",
  "skill.creature.acidSlime.name": "Acid Slime",
  "skill.creature.lure.name": "Lure",
  "unit.swamper.name": "Swamper",
  "skill.swamper.quagmire.name": "Quagmire",
  "skill.swamper.defense.name": "Defense",
  "unit.fang.name": "Fang",
  "skill.fang.sharpTeeth.name": "Sharp Teeth",
  "skill.fang.charge.name": "Charge",
  "unit.maliciousOne.name": "Malicious One",
  "skill.maliciousOne.jump.name": "Jump",
  "skill.maliciousOne.concussion.name": "Concussion",
  "skill.maliciousOne.invulnerability.name": "Invulnerability",
  "faction.chthonids.name": "Ancient Chthonids",
  "faction.fungoids.name": "Fungoids",
  "faction.humans.name": "Humans",
  "trophy.substance.liqueur.name": "Liqueur",
  "trophy.substance.stimulant.name": "Stimulant",
  "trophy.substance.secondChance.name": "Second Chance",
  "trophy.substance.energetic.name": "Energetic",
  "trophy.substance.hashish.name": "Hashish",
  "trophy.substance.powerSolution.name": "Power Solution",
  "trophy.totem.sharpSpike.name": "Sharp Spike",
  "trophy.totem.sphereOfChains.name": "Sphere of Chains",
  "trophy.totem.transformation.name": "Transformation",
  "trophy.totem.paralyzer.name": "Paralyzer",
  "trophy.totem.scrollOfVacuum.name": "Scroll of Vacuum",
  "trophy.totem.teleport.name": "Teleport",
  "trophy.totem.hallucinogen.name": "Hallucinogen",
  "trophy.totem.spores.name": "Spores",
  "trophy.totem.mutagen.name": "Mutagen",
  "trophy.totem.marker.name": "Marker",
  "trophy.totem.stoneFist.name": "Stone Fist",
  "trophy.totem.sealOfPurity.name": "Seal of Purity",
  "trophy.totem.scrollOfTeleportation.name": "Scroll of Teleportation",
  "trophy.totem.hook.name": "Hook",
  "trophy.totem.rustyKnife.name": "Rusty Knife",
  "trophy.totem.steamFist.name": "Steam Fist",
  "trophy.totem.details.name": "Details",
  "trophy.totem.cloakOfShadows.name": "Cloak of Shadows",
  "trophy.totem.fireball.name": "Fireball",
  "trophy.totem.bottleOfGlue.name": "Bottle of Glue",
  "trophy.totem.dazes.name": "Dazes",
  "trophy.totem.germination.name": "Germination",
  "trophy.totem.intangibility.name": "Intangibility",
  "trophy.totem.claw.name": "Claw",
  "trophy.totem.dazeEssence.name": "Daze Essence",
  "trophy.totem.acidSlime.name": "Acid Slime",
  "trophy.totem.sharpTeeth.name": "Sharp Teeth",
  "trophy.totem.monsterClaws.name": "Monster Claws",
  "scenario.testLab.name": "Test Lab вЂ” {players} sides",
  "scenario.testLab.disclaimer": "Sandbox scenario using the verified field geometry and canonical rules.",
  "engine.error.testMode": "Scenario editing is available only in Test Lab mode.",
  "engine.error.testOwner": "Choose a valid side.",
  "engine.error.testState": "Test Lab units may be set to Alive or Wounded.",
  "engine.error.testTrophy": "Choose a unit card that has a printed trophy.",
  "engine.error.testTile": "That map tile does not exist.",
  "engine.error.testTileOccupied": "Move or remove every unit from this tile before hiding it.",
  "engine.error.testFaction": "Choose a valid faction.",
  "engine.error.testHidden": "Reveal this tile before placing a unit on it.",
  "engine.error.testImpassable": "A unit cannot be placed on impassable terrain.",
  "engine.log.testLabBegin": "Test Lab opened with a fully revealed field.",
  "engine.log.testUnitAdded": "{unit} added for {player} on {cell}.",
  "engine.log.testUnitMoved": "{unit} repositioned to {cell}.",
  "engine.log.testUnitRemoved": "{unit} removed from the scenario.",
  "engine.log.testUnitState": "{unit} set to {state}.",
  "engine.log.testSkipMarkers": "{unit} now has {count} skip marker(s).",
  "engine.log.testUnitAssigned": "{unit} assigned to {player}.",
  "engine.log.testTrophyAdded": "{trophy} trophy added to {unit}.",
  "engine.log.testTrophyRemoved": "{trophy} trophy removed from {unit}.",
  "engine.log.testTileShown": "{tile} revealed.",
  "engine.log.testTileHidden": "{tile} hidden.",
  "engine.log.testFactionSet": "{player} changed to {faction}.",
  "engine.log.testTurnReset": "Activation state reset for {player}.",
  "engine.log.testRollQueued": "The next d6 natural result is forced to {roll}.",
  "factionAbility.teleportation.name": "Chthonid Teleportation",
  "factionAbility.teleportation.description": "Once per Player Turn while no unit is active, roll 3–6 to teleport one controlled Chthonid Core Unit to a legal empty cell within Range 3. This does not consume that unit's Normal Activation.",
  "factionAbility.tacticalRelocation.name": "Human Tactical Relocation",
  "factionAbility.tacticalRelocation.description": "Choose an unactivated Alive Human source and an allied Human within Range 3 that already activated this Player Turn. The source spends its Normal Activation. On 3–6, the target receives an extra Immediate Activation.",
  "factionAbility.sporeRebirth.name": "Fungoid Spore Rebirth",
  "factionAbility.sporeRebirth.description": "Once per round while no unit is active, roll 3–6 to replace one owned Wounded Fungoid Core Unit with an available non-duplicate Fungoid and activate the replacement immediately.",
});


// Canonical player-facing cards, skills, printed rules and trophies.  This is
// self-contained engine translation content; gameplay modules hold mechanics only.
export const CANONICAL_TEXT = Object.freeze({
  "dualfaced": {
    "name": "Dual-Faced",
    "description": "A grotesque duality, two minds bound by an unspeakable pact, forever echoing each other's pain and triumph. They move as one, yet are two, a paradox of flesh and will. Some say they were once lovers, cursed to share a single, tormented existence. Others claim they are merely the Abyss's cruel joke. Either way, they're surprisingly good at synchronized disembowelment.",
    "movementText": "3",
    "skills": {
      "shred": {
        "name": "Shred",
        "description": "A brutal melee attack, tearing through foes with synchronized fury.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 1 (Adjacent)"
        ],
        "insight": ""
      },
      "unity": {
        "name": "Unity",
        "description": "Choose one body of the Dual-Faced pair. Teleport it to a legal empty cell adjacent to the other body, regardless of distance. If no such cell exists, Unity fails and neither body moves.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Buff",
          "Range: Unlimited"
        ],
        "insight": "This skill allows for incredible tactical flexibility. Use it to quickly redeploy both halves of the Dual-Faced unit, either to focus fire on a single target or to cover more ground. It's also a great way to pull one unit out of danger by moving it to its healthier counterpart."
      },
      "connection": {
        "name": "Connection",
        "description": "Any effects (positive or negative), as well as death or wounds, apply equally to both linked Dual-Faced units. Both linked units can benefit from trophies collected. Their bond is unbreakable, even by death.",
        "additionalRules": [],
        "dice": "None",
        "properties": [
          "Category: Passive",
          "Range: Self"
        ],
        "insight": "This is a double-edged sword. While it means a single wound can cripple both, it also means a single buff or healing effect benefits both. Position them carefully to maximize shared benefits while minimizing shared risks."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Stimulant",
        "id": "stimulant",
        "description": "Grants a +1 bonus to any dice rolls the unit makes, without costing an additional action. A quick jolt to sharpen their shared senses.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "This is a versatile trophy. Use it on a unit about to make a critical attack or skill roll to increase their chances of success.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Sharp Spike",
        "id": "sharpspike",
        "description": "A piercing melee attack, delivered with a cruel precision.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "A solid offensive trophy. Use it to finish off a wounded enemy or to add extra damage to a melee engagement.",
        "value": 3
      }
    ]
  },
  "guardian": {
    "name": "Guardian",
    "description": "A sentinel of forgotten ages, the Guardian bends time itself to its will. Its presence is a ripple in the fabric of causality, undoing mistakes and weaving new destinies. It has seen countless futures, and most of them end badly for you. Don't worry, it's just a prediction. Probably.",
    "movementText": "3",
    "skills": {
      "timelord": {
        "name": "Time Lord",
        "description": "A one of your chthonid unit, as well as all units affected by that target's last action, revert to their initial state for that turn, allowing the friendly target to re-take its turn. It's like pressing the rewind button for a single unit's sequence of events.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4"
        ],
        "insight": "Details: This skill can only target a friendly Chthonid unit still in play, and only if that unit has already completed an activation in the current round. Restore the target and units directly affected by that activation to their immediately preceding unit state, but never re-hide revealed information. The targeted unit then immediately repeats its activation with new choices and rolls."
      },
      "chaindeath": {
        "name": "Chain Death",
        "description": "Choose one target within range 3. The chain includes that target and every unit connected to it through an unbroken series of adjacent occupied cells. Roll separately against every unit in that connected group; faction and controller do not protect a unit.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 3"
        ],
        "insight": "Position the Guardian to hit a cluster of enemies. Remember the \"Chained\" property means each unit in the radius is affected separately, so it's not a single roll for all. This can be very effective against tightly packed formations."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Second Chance",
        "id": "secondchance",
        "description": "Allows a re-roll of a die. Must be activated before the first roll is resolved. Because even guardians of time need a little luck.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Save this for crucial dice rolls, especially for your \"Time Lord\" skill or a high-stakes attack. A well-timed re-roll can turn the tide of battle.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Sphere of Chains",
        "id": "sphereofchains",
        "description": "Activates the \"Chain Death\" skill. A focused channeling of destructive energies.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "This trophy allows you to trigger Chain Death as a bonus action, potentially setting up devastating combos with other units or simply getting an extra attack in.",
        "value": 3
      }
    ]
  },
  "legion": {
    "name": "Legion",
    "description": "A shifting, amorphous entity, the Legion is not one, but many. It can absorb the essence of others, becoming a twisted reflection of its foes. They say it was once a single, proud warrior, but the Abyss broke its mind into a thousand fragments, each yearning for a new form. It's like a cosmic chameleon, but with more existential dread.",
    "movementText": "3",
    "skills": {
      "castling": {
        "name": "Castling",
        "description": "Swap positions any 2 unit (including Legion himself) within a radius of 3. A sudden, disorienting shift on the battlefield.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Radius: 3"
        ],
        "insight": "This is a versatile tactical repositioning tool. Use it to pull an injured ally out of danger, to place a powerful melee unit directly into the fray, or even to move an enemy unit out of a crucial position."
      },
      "thousandfaces": {
        "name": "Thousand Faces",
        "description": "The Legion unit takes on the appearance and all skills of a target unit within range 3. For a brief, terrifying moment, it becomes its enemy.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Buff",
          "Range: 3"
        ],
        "insight": "This is a highly versatile skill. Copy a powerful enemy unit's offensive skill to turn their strengths against them, or a defensive one if you need to survive. The possibilities are endless, and terrifying."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Second Chance",
        "id": "secondchance",
        "description": "Allows a re-roll of a die. Must be activated before the first roll is resolved. Even a thousand faces can't hide from bad luck without a little help.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Crucial for ensuring your \"Thousand Faces\" transformation succeeds, or for any other vital skill roll.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Transformation",
        "id": "transformation",
        "description": "Activates the \"Thousand Faces\" skill. The Legion's true nature revealed, or perhaps, concealed.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "This trophy allows you to trigger Thousand Faces as a buff, enabling quick tactical shifts and unexpected skill usage.",
        "value": 3
      }
    ]
  },
  "arcanum": {
    "name": "Arcanum",
    "description": "A master of the Abyss's arcane energies, the Arcanum weaves spells of paralysis and control. It can even coax the wild Savages into its service, a testament to its unsettling power. Its eyes glow with ancient, forbidden knowledge, and its whispers can unravel a mind. It's like a very persuasive librarian, if the library was made of screaming souls.",
    "movementText": "3",
    "skills": {
      "menagerie": {
        "name": "Menagerie",
        "description": "Summon a Savage unit from the deck into your squad. A maximum of 1 Savage can be controlled this way at any time. A new pet for the collection, how delightful!",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Summoning",
          "Range: 1 (Adjacent for placement)"
        ],
        "insight": "This is a fantastic way to gain a powerful, albeit unpredictable, ally. Use the Savage to absorb damage or deal extra blows. Remember its limitations (cannot leave segment, cannot take trophies)."
      },
      "paralyzingstrike": {
        "name": "Paralyzing Strike",
        "description": "The target skips its next turn. This skill can hit through another unit Ignores Line of Sight (can strike through another unit without being blocked). A swift, debilitating blow that leaves foes helpless.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 2"
        ],
        "insight": "Excellent for disabling dangerous melee units or preventing an enemy from reaching an objective. The ability to hit through another unit adds tactical flexibility, allowing you to target backline threats."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit. The revived unit skips its next turn. A healing touch, though not without its cost.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "A crucial support trophy. Use it to bring back a key unit, but remember they lose their next turn, so plan accordingly.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Paralyzer",
        "id": "paralyzer",
        "description": "The target skips its next turn. A focused burst of paralyzing energy.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "A direct control trophy. Use it to lock down a single, high-threat enemy for a turn, buying your other units time.",
        "value": 3
      }
    ]
  },
  "deathleaper": {
    "name": "Deathleaper",
    "description": "A blur of motion and malice, the Deathleaper is a living weapon, tearing through the battlefield with impossible speed. It leaves a trail of shredded foes in its wake, a testament to its brutal efficiency. Some say it's a living paradox, existing in multiple places at once, just long enough to inflict damage. It's like a very angry, very sharp ghost.",
    "movementText": "4",
    "skills": {
      "vacuum": {
        "name": "Vacuum",
        "description": "The target skips its turn and becomes Immune to all effects and targeting. They simply cease to exist for a brief, terrifying moment, only to return disoriented.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 3",
          "Property: One-Time"
        ],
        "insight": "Use this to temporarily remove a dangerous enemy from play, or to protect a vulnerable ally from an incoming attack. It's a powerful disruption tool, allowing you to isolate threats or buy time."
      },
      "piercingleap": {
        "name": "Piercing Leap",
        "description": "Declare a contiguous path of up to 4 cells and a legal empty destination. Intervening units and terrain do not block the leap, but the destination must be legal. After a successful activation roll, roll 4-5-6 separately against each other unit whose cell the path crosses. A unit can be affected only once per leap. Piercing Leap does not trigger Bind.",
        "additionalRules": [],
        "dice": "Skill Activation Dice Roll: 3-4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4"
        ],
        "insight": "This is a fantastic offensive movement skill. Line up your leap to hit multiple enemies, wounding them as you pass through. It's excellent for breaking up enemy formations or finishing off multiple weakened foes."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit. The revived unit skips its next turn. A brief respite from the Abyss's embrace.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Even a harbinger of death can offer a helping hand. Use this to keep your key units in the fight, especially if they are critical for your strategy.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Scroll of Vacuum",
        "id": "scrollofvacuum",
        "description": "Activate the \"Vacuum\" skill.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "",
        "value": 3
      }
    ]
  },
  "gravekeeper": {
    "name": "Gravekeeper",
    "description": "A monstrous scavenger from the depths, the Gravekeeper is both feared and revered among the Chthonids. Its armored maw devours the fallen, and its venomous breath can pierce through the thickest ranks. Legends say it can snatch the dying from the jaws of deathвЂ”or from the hands of their would-be killers. Where the Gravekeeper prowls, the boundary between life and death is thin, and the battlefield is never truly at rest.",
    "movementText": "3",
    "skills": {
      "corpsevenom": {
        "name": "Corpse Venom",
        "description": "Choose a visible target within range 2. On one successful roll, damage that target and the unit, if any, in the next cell on the same straight line directly beyond the target. No other cells are affected.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Ranged Combat",
          "Range: 2"
        ],
        "insight": "Use this to strike at enemies hiding behind their allies, or to finish off a wounded foe protected by a frontline. Positioning is key to maximize the number of targets hit."
      },
      "carrioneater": {
        "name": "Carrion Eater",
        "description": "May retrieve 1 wounded unit from anywhere within range 5 and place it adjacent to the Gravekeeper. This can be used on both allies and enemies.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 5"
        ],
        "insight": "Use this to rescue a wounded ally from danger, deny an enemy a trophy, or bring a vulnerable foe within striking distance. The Gravekeeper's reach can change the fate of the fallen in an instant."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Second Chance",
        "id": "secondchance",
        "description": "Allows a re-roll of a die. Must be activated before the first roll is resolved. Even the Gravekeeper knows that fate sometimes deserves a do-over.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Use this for critical skill rolls, especially for your piercing attack or to secure a key rescue or denial.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Teleport",
        "id": "teleport",
        "description": "Teleports a unit to any point within a radius of 3. A sudden, disorienting shift through the Abyss.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Use this to reposition a key unit, escape danger, or set up a surprise attack. The Gravekeeper's trophies are as unpredictable as the Abyss itself.",
        "value": 3
      }
    ]
  },
  "mistwalker": {
    "name": "Mistwalker",
    "description": "A master of illusions and mental manipulation, the Mistwalker weaves a veil of deceit across the battlefield. Its whispers plant seeds of doubt, turning allies against each other. It's not that they're evil, they just find human minds terribly amusing to break. And they're very good at it.",
    "movementText": "3",
    "skills": {
      "hallucinations": {
        "name": "Hallucinations",
        "description": "The target immediately uses one of its skills that can legally be directed at an opponent against the nearest legal unit. Resolve that skill's own roll and printed effect. Passive, Movement, Summoning, self-only Buff, and skills that require an additional undeclared destination are not legal Hallucinations choices.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4"
        ],
        "insight": "This is a powerful disruption tool. Force an enemy to attack their own allies."
      },
      "mold": {
        "name": "Mold",
        "description": "Depends on the target long-term effect might be: +1 to an allied unit's dice roll -1 from an enemy unit's dice roll",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 3",
          "Property: Persistent"
        ],
        "insight": "This is a powerful disruption tool. Force an enemy to attack their own allies."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent to the Mistwalker. The revived unit skips its next turn. A fungal balm for the wounded.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "A valuable support trophy for keeping your Fungoid swarm alive. It's a quick way to get a unit back into the fight, even if they miss a turn.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Hallucinogen",
        "id": "hallucinogen",
        "description": "Provokes hallucinations (distortions) in the target. A concentrated dose of mental chaos.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "This trophy allows you to trigger Hallucinations as a bonus action, making the Mistwalker even more disruptive in a single turn.",
        "value": 3
      }
    ]
  },
  "webweaver": {
    "name": "Web-Weaver",
    "description": "A silent hunter, the Web-Weaver ensnares its prey not with physical webs, but with tendrils of psychic control. It can even reanimate the fallen, turning them into puppets for its fungal master. Don't look too closely at the eyes of its victims; you might see your own reflection, staring back with an unsettling blankness.",
    "movementText": "2",
    "skills": {
      "control": {
        "name": "Control",
        "description": "Revives and takes control of 1 wounded unit. The newly controlled unit becomes your pawn. A twisted form of necromancy, fungal style.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4",
          "Property: Persistent"
        ],
        "insight": "This is a game-changer. Revive a powerful enemy unit and turn them against their former allies. Remember that control is lost if the Web-Weaver is wounded, so protect your controller!"
      },
      "parasites": {
        "name": "Parasites",
        "description": "Takes control of up to 2 Savage units. Their minds are weak, their bodies strong. A perfect combination for a Fungoid master.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4",
          "Property: Persistent"
        ],
        "insight": "Controlling Savages is a huge advantage. Use them to overwhelm enemies or secure objectives. Remember the Control skill restrictions (cannot go out of controller range, no trophies). This can quickly swing the numbers in your favor."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Stimulant",
        "id": "stimulant",
        "description": "Grants a +1 bonus to any dice rolls the unit makes, without costing an additional action. A little fungal boost.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "Crucial for increasing the success rate of your powerful \"Control\" or \"Parasites\" skills. Use it before attempting a critical control roll.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Spores",
        "id": "spores",
        "description": "Activates the \"Control\" skill. A cloud of mind-altering spores, ready to bend wills.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "This trophy allows you to trigger Control as a bonus action, making the Web-Weaver even more potent in a single turn.",
        "value": 2
      }
    ]
  },
  "sporocyte": {
    "name": "Sporocyte",
    "description": "The ultimate infiltrator, the Sporocyte sheds its own form to possess another, becoming a grotesque mimic of its victim. It is a parasitic horror, devouring identity and replacing it with fungal will. One day, it will be you. And you won't even know it.",
    "movementText": "3",
    "skills": {
      "parasitism": {
        "name": "Parasitism",
        "description": "Takes control of a target unit. Token of target unit controlled by Sporocyte. Sporocyte token is removed. But implies that unit inside of controlled unit is still there (means you cannot get another Sporocyte in game). All skills and features of the \"victim\" unit, plus \"Parasitism,\" are now available to the controlled unit. If the Sporocyte later changes to a new host, the previous host becomes Wounded and returns to its owner's control. If the current host dies, the Sporocyte dies with it and cannot change hosts as part of that Death.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 1 (Adjacent)",
          "Property: Persistent"
        ],
        "insight": "This is a high-risk, high-reward skill. Possess a powerful enemy unit to use their strengths against them. Be careful, as losing the host means losing the Sporocyte. This is a true game-changer if used correctly."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Second Chance",
        "id": "secondchance",
        "description": "Allows a re-roll of a die. Must be activated before the first roll is resolved. Even parasites need a second try sometimes.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Crucial for ensuring your \"Parasitism\" skill succeeds, as its failure can be devastating. This is a trophy you want to save for that one critical moment.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Mutagen",
        "id": "mutagen",
        "description": "Assumes the form and skills of the target unit within range 3. A less permanent, but still potent, form of mimicry.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Use this to temporarily gain a key skill from an enemy or ally without the risks of full Parasitism. Great for a quick burst of a specific ability you need.",
        "value": 3
      }
    ]
  },
  "firefly": {
    "name": "Firefly",
    "description": "A deceptively delicate Fungoid, the Firefly dances through the air, its glowing spores planting seeds of confusion and control in the minds of its enemies. It can even bend the will of Savages, turning their primal rage into a weapon for the Fungoid collective. Its light is beautiful, but its touch is insidious. And it probably hums a little.",
    "movementText": "3",
    "skills": {
      "daze": {
        "name": "Daze",
        "description": "Immediately move the target up to its printed Movement value under the Firefly controller's direction. The route must be legal, cell-entry effects trigger, and the final cell must be legal and empty. This forced movement does not trigger Bind.",
        "additionalRules": [],
        "dice": "3-4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4"
        ],
        "insight": "Excellent for preventing an enemy from reaching a critical location or escaping a trap. Combine with other units to corner your dazed foe, making them easy pickings."
      },
      "parasites": {
        "name": "Parasites",
        "description": "Takes control of up to 2 Savage units within range 4. Their primal instincts are now yours to command.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4",
          "Property: Persistent"
        ],
        "insight": "Similar to the Web-Weaver's skill, this is a great way to gain temporary, powerful allies. Having two controlled Savages can drastically increase your board presence and damage output."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Power Solution",
        "id": "powersolution",
        "description": "Allows the Firefly to use two of its abilities during its turn. A burst of fungal energy, allowing for double the mischief.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "This is incredibly powerful. Use it to chain \"Daze\" and \"Parasites\" in a single turn, or to move and then use a control skill. It maximizes the Firefly's impact in a single turn.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Dazes",
        "id": "dazes",
        "description": "Activates the \"Daze\" skill. A swift, silent command to confuse the enemy.",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 3"
        ],
        "insight": "This Totem reproduces Daze as the unit's one trophy effect for the activation. Resolve Daze with its normal target, range, and roll.",
        "value": 3
      }
    ]
  },
  "fungusqueen": {
    "name": "Fungus Queen",
    "description": "The matriarch of the fungal collective, the Fungus Queen is a living incubator, constantly spawning new horrors to overwhelm her foes. She is a grotesque monument to proliferation, and her children are legion. Don't worry, they only want to hug you... with spores. And then explode.",
    "movementText": "2",
    "skills": {
      "microphage": {
        "name": "Microphage",
        "description": "Spawns a Microphage unit. A maximum of 3 spawned units (from all sources) can be on the map simultaneously. A new, hungry mouth for the swarm.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Summoning",
          "Range: 1 (Adjacent for placement)"
        ],
        "insight": "Microphages are excellent for area denial and finishing off wounded enemies. Continuously spawn them to maintain pressure and force enemies to deal with multiple threats."
      },
      "sporophagespit": {
        "name": "Sporophage Spit",
        "description": "Create a Sporophage on a legal empty cell within range 3. It immediately activates, may use Paralysis, and is then destroyed by Fast Death.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Summoning",
          "Range: 3"
        ],
        "insight": "Provides the Fungus Queen with a much-needed ranged attack, allowing her to contribute from a distance while spawning units. Use it to support your advancing Microphages."
      },
      "spawnlimit": {
        "name": "Spawn Limit",
        "description": "A maximum of 3 spawned units (for this unit) can be on the map simultaneously.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive"
        ],
        "insight": ""
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent to the Fungus Queen. The revived unit skips its next turn. A mother's touch, even if that mother is a giant mushroom.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "Essential for keeping your Fungoid units, especially other key spawners, alive. A well-timed revival can turn the tide of a skirmish.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Germination",
        "id": "germination",
        "description": "Sprouts one of the spawned units, bringing it to life. The cycle of life and decay continues.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "This Totem reproduces the Queen's Microphage summoning effect as the unit's one trophy effect for the activation.",
        "value": 2
      }
    ]
  },
  "rottingone": {
    "name": "Rotting One",
    "description": "A decaying, yet surprisingly agile Fungoid, the Rotting One spreads debilitating spores that entangle foes and neutralize their attacks. It can even transfer its own abilities to its fungal brethren, a true master of fungal synergy. It smells terrible, but its heart is in the right place... somewhere in its mycelial network. And it's probably judging your life choices.",
    "movementText": "2",
    "skills": {
      "delegation": {
        "name": "Delegation",
        "description": "Transfers 1 skill from any Fungoid unit to another Fungoid unit within range 4. The transferred skill gains the \"One-Time\" property. If applied to the self - Rotting One, in case of success turn of the Rotting One is NOT ended.",
        "additionalRules": [],
        "dice": "3-4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4"
        ],
        "insight": "This is a unique support skill. Give a powerful offensive skill to a unit that can immediately use it, or a defensive skill to a unit in danger."
      },
      "bonds": {
        "name": "Bonds",
        "description": "Neutralizes melee combat within a radius of 2. Enemies are ensnared by invisible fungal tendrils, unable to strike effectively.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Radius: 2",
          "Property: Area Effect",
          "Property: One-Time"
        ],
        "insight": "Excellent for protecting your more vulnerable ranged or support units from melee threats. Cast this in choke points or around your backline to create a defensive zone."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Stimulant",
        "id": "stimulant",
        "description": "Grants a +1 bonus to any dice rolls the unit makes, without costing an additional action. A quick fungal energy shot.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "Use this to ensure your \"Delegation\" or \"Bonds\" skills land successfully, especially when the outcome is critical.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Intangibility",
        "id": "intangibility",
        "description": "Activates the \"Bonds\" skill. A momentary shimmer, and then the bonds are cast.",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 2"
        ],
        "insight": "This Totem reproduces Bonds as the unit's one trophy effect for the activation. Use the canonical Bonds duration and area rules.",
        "value": 2
      }
    ]
  },
  "microphage": {
    "name": "Microphage",
    "description": "A small, aggressive fungal growth, the Microphage exists only to consume and explode. It is the disposable infantry of the Fungoid collective, surprisingly effective in its brief, violent existence. Its life is short, brutish, and explosive. And it smells faintly of cheese.",
    "movementText": "2",
    "skills": {
      "explosion": {
        "name": "Explosion",
        "description": "Detonates, dealing damage to non-Fungoid units within a radius of 1. This leads to the Microphage's self-destruction. A messy, but effective, end.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Radius: 1",
          "Property: Action After Movement, Suicide, Area Effect"
        ],
        "insight": "Use Microphages to finish off wounded enemies, or to clear out clusters of weaker foes. Remember they explode after moving, so position them carefully to maximize impact and avoid friendly fire."
      },
      "fastdeath": {
        "name": "Fast Death",
        "description": "Immediately triggers \"Explosion.\" The Microphage is eager to fulfill its purpose.",
        "additionalRules": [],
        "dice": "None",
        "properties": [
          "Category: Passive",
          "Range: Self"
        ],
        "insight": "This is a passive trigger. Ensure you understand when it activates to maximize its impact. It means a Microphage is always a threat once it's in position."
      }
    },
    "trophies": []
  },
  "sporophage": {
    "name": "Sporophage",
    "description": "A formidable fungal creation, the Sporophage is a mobile artillery unit capable of debilitating foes and rapidly expanding the Fungoid presence on the battlefield. Its unique ability to split upon injury ensures a continuous, self-replicating threat.",
    "movementText": "0 (the Sporophage is an immobile projectile-spawn unless another effect moves it)",
    "skills": {
      "paralysis": {
        "name": "Paralysis",
        "description": "All non-Fungoid units within radius 1 gain one skip marker. Resolve this as one Area Effect roll. The Sporophage is then destroyed by Fast Death after the skill resolves.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Source: Distortion",
          "Radius: 1",
          "Property: Area Effect",
          "Property: Action After Movement"
        ],
        "insight": "Use Microphages to finish off wounded enemies, or to clear out clusters of weaker foes. Remember they explode after moving, so position them carefully to maximize impact and avoid friendly fire."
      },
      "fastdeath": {
        "name": "Fast Death",
        "description": "Dies immediately after damage is taken",
        "additionalRules": [],
        "dice": "None",
        "properties": [
          "Category: Passive",
          "Range: Self"
        ],
        "insight": ""
      }
    },
    "trophies": []
  },
  "ballistician": {
    "name": "Ballistician",
    "description": "A master of heavy ordnance, the Ballistician unleashes devastating volleys with calculated precision. Its ballista is a symphony of steam and steel, launching projectiles that can strike multiple foes. It's not subtle, but it is effective. The Abyss will learn to fear the sound of whirring gears and incoming explosive shells.",
    "movementText": "2",
    "skills": {
      "ballista": {
        "name": "Ballista",
        "description": "Choose a visible primary target within range 2. After resolving the first roll, you may make one second roll against one unit adjacent to the primary target and also within range 2 and Line of Sight of the Ballistician. The second target may be on either side of the primary target but cannot be the primary target again.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Ranged Combat",
          "Range: 2"
        ],
        "insight": "Position the Ballistician to maximize the number of targets hit. Aim for tightly packed enemy formations. The potential for a second roll makes this very strong against clustered foes, allowing for significant area damage."
      },
      "tracerround": {
        "name": "Tracer Round",
        "description": "Marks an enemy, adding +1 to allied units' dice rolls when using attack skill against the marked target. \"Attack skill\" means any skill that has damage as a result.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Ranged Combat",
          "Range: 3",
          "Property: One-Time"
        ],
        "insight": "Mark a high-priority enemy target (e.g., a strong melee unit or a unit with a powerful skill) to make it easier for your other units to wound or eliminate it. This is a great support skill for focusing fire."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent. The revived unit skips its next turn. A quick patch-up from the battlefield medic.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "A basic healing trophy. Useful for a quick revival of an adjacent unit.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Marker",
        "id": "marker",
        "description": "Activates the \"Tracer Round\" skill. A quick adjustment, and the target is highlighted for destruction.",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 2"
        ],
        "insight": "This Totem reproduces Tracer Round as the unit's one trophy effect for the activation.",
        "value": 2
      }
    ]
  },
  "tank": {
    "name": "Tank",
    "description": "A walking fortress of steel and defiance, the Tank is designed to absorb punishment and dish out brutal close-quarters damage. It is the immovable object, a testament to human engineering and stubbornness. Enemies often break themselves upon its armored hide, much to its amusement. And it probably has a very good sound system.",
    "movementText": "2",
    "skills": {
      "meatgrinder": {
        "name": "Meat Grinder",
        "description": "Attacks all units around itself within a radius of 1. A whirling dervish of destruction.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Radius: 1"
        ],
        "insight": "Excellent for clearing out multiple weaker enemies or softening up a group of stronger ones. Position the Tank in the middle of enemy formations to maximize its impact."
      },
      "defense": {
        "name": "Defense",
        "description": "Against melee and ranged attacks, subtract -1 from the enemy's dice roll when attacking the Tank. Its armor is thick, its resolve unyielding.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive"
        ],
        "insight": "This passive makes the Tank incredibly durable. Use it to draw enemy fire and protect more vulnerable units, acting as a true frontline anchor."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent. The revived unit skips its next turn. Even a metal behemoth can offer a moment of respite.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "A surprising support trophy for a Tank. Use it to keep your frontline strong, particularly if another Tank or durable melee unit is nearby.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Stone Fist",
        "id": "stonefist",
        "description": "A powerful melee attack, delivering a crushing blow.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "A strong single-target melee option. Use it on high-value targets that need to be removed quickly, or to secure a kill.",
        "value": 3
      }
    ]
  },
  "cleric": {
    "name": "Cleric",
    "description": "A beacon of hope in the desolate Abyss, the Cleric channels divine energy to mend wounds and bolster allies. They are the spiritual backbone of the human forces, offering solace and strength in a world that offers little of either. Also, they're surprisingly good at telling demons where to go, and they're usually right.",
    "movementText": "2",
    "skills": {
      "prayer": {
        "name": "Prayer",
        "description": "Choose one of effects: Healing: Revives a wounded unit without them losing their next turn. A divine touch that restores vitality. Concentration: Add +1 to a target allied unit's dice roll. A blessing upon their efforts. Exorcism: Frees a target unit from the effects of a \"distortion\" (negative magical or mental effect). A cleansing light against the Abyss's corruption.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 2"
        ],
        "insight": "This is your primary support skill. Use Healing on critical units to get them back into the fight immediately, or Concentration on units about to make a crucial attack or skill roll to ensure success."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Stimulant",
        "id": "stimulant",
        "description": "Grants a +1 bonus to any dice rolls the unit makes, without costing an additional action. A divine spark of inspiration.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "Use this to ensure your \"Prayer\" or \"Exorcism\" skills succeed when they matter most, or to boost another unit's critical roll.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Seal of Purity",
        "id": "sealofpurity",
        "description": "Activates the \"Prayer\" skill. A quick invocation to channel divine power.",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 2"
        ],
        "insight": "This Totem reproduces Prayer as the unit's one trophy effect for the activation. Choose the Prayer mode before rolling.",
        "value": 2
      }
    ]
  },
  "pyrotechnician": {
    "name": "Pyrotechnician",
    "description": "A master of destructive pyrotechnics and spatial displacement, the Pyrotechnician brings both fiery devastation and unexpected mobility to the battlefield. They say he once set fire to a temporal anomaly, just to see what would happen. The results were... explosive. And probably involved a few singed eyebrows.",
    "movementText": "2",
    "skills": {
      "fireblast": {
        "name": "Fire Blast",
        "description": "Creates an explosion dealing damage within a radius of 1, at a range of 3. A fiery eruption that consumes all in its path.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Ranged Combat",
          "Range: 3",
          "Radius: 1"
        ],
        "insight": "Excellent for clearing out groups of weaker enemies. Be mindful of the radius; you don't want to hit your own units. Positioning is key to maximize targets while avoiding friendly fire."
      },
      "teleport": {
        "name": "Teleport",
        "description": "Teleports a unit (or itself) to any point within a radius of 3. A sudden, disorienting jump through space.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Radius: 3"
        ],
        "insight": "Use this to quickly reposition the Pyrotechnician for a better angle on \"Fire Blast,\" or to escape from a dangerous melee engagement. It makes them surprisingly elusive."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent to the Pyrotechnician. The revived unit skips its next turn. A quick dousing of the flames of death.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "Even explosive experts can be team players. Use this to keep your frontline units alive, especially if they are absorbing a lot of damage.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Scroll of Teleportation",
        "id": "scrollofteleportation",
        "description": "Activates the \"Teleport\" skill. A hastily scribbled incantation, and then, poof!",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 2"
        ],
        "insight": "This Totem reproduces Teleport as the unit's one trophy effect for the activation.",
        "value": 2
      }
    ]
  },
  "assassin": {
    "name": "Assassin",
    "description": "A phantom in the shadows, the Assassin strikes with lethal precision, disappearing before the enemy even knows they're there. Its hook can drag unsuspecting foes into its deadly embrace. They say the Abyss itself hides from its silent footsteps, probably because it owes the Assassin money.",
    "movementText": "3",
    "skills": {
      "slash": {
        "name": "Slash",
        "description": "A swift, close-range attack, delivered with deadly intent.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 1 (Adjacent)"
        ],
        "insight": ""
      },
      "hook": {
        "name": "Hook",
        "description": "Move a target within range 3 to a legal empty cell adjacent to the Assassin along a shortest legal route. The target cannot be pulled through units, Mountains, or Water. If no adjacent destination is legal, Hook fails. As a successful Buff, Hook allows the Assassin to continue with one non-Buff skill.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Buff",
          "Range: 3"
        ],
        "insight": "Excellent for isolating enemy units, pulling them out of defensive positions, or dragging them into melee range for your other units to finish off."
      },
      "stealth": {
        "name": "Stealth",
        "description": "The Assassin is only visible and targetable by enemies if they are within 1, 2, 3 cells. At a distance of 4 cells or more, enemies cannot target the Assassin. A master of concealment, blending with the shadows of the Abyss.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive",
          "Property: Defensive"
        ],
        "insight": "This passive makes the Assassin incredibly difficult to target from afar. Use this to your advantage to approach enemies unseen, to escape ranged threats, or to secure objectives without being targeted."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Hashish",
        "id": "hashish",
        "description": "Ignore bind effect against melee skills.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Hashish prevents Melee Bind reactions against this unit during its current activation.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Hook",
        "id": "hook",
        "description": "Activates the \"Hook\" skill. A quick, disorienting puff, and the target is reeled in.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "This Totem reproduces Hook as the unit's one trophy effect for the activation.",
        "value": 3
      }
    ]
  },
  "fighter": {
    "name": "Fighter",
    "description": "A relentless brawler, the Fighter charges into the fray, ignoring attempts to bind them, and delivering powerful lunges with their rusty blade. They might not be the smartest, but they're certainly the most enthusiastic about hitting things. And they're surprisingly good at ignoring your attempts to bind them.",
    "movementText": "3",
    "skills": {
      "lunge": {
        "name": "Lunge",
        "description": "A rapid, forward attack, closing the distance to the enemy.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 1 (Adjacent)"
        ],
        "insight": ""
      },
      "acceleration": {
        "name": "Acceleration",
        "description": "Adds +2 to the unit's movement range. A burst of steam-powered speed.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Buff",
          "Range: Self"
        ],
        "insight": "Use this to quickly close the distance to a target, or to reposition the Fighter to a more advantageous position for their melee attacks."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Stimulant",
        "id": "stimulant",
        "description": "Grants a +1 bonus to any dice rolls the unit makes, without costing an additional action. A shot of pure adrenaline.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Use this to ensure your \"Lunge\" or \"Acceleration\" rolls succeed, especially when you need to land a critical hit or make a crucial move.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Rusty Knife",
        "id": "rustyknife",
        "description": "A basic melee attack, delivered with grim determination. It might be rusty, but it still cuts.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "A straightforward offensive trophy. Use it to add extra melee damage or to finish off a wounded enemy.",
        "value": 3
      }
    ]
  },
  "sniper": {
    "name": "Sniper",
    "description": "A silent death from afar, the Sniper is the bane of exposed enemies. Its rifle, coupled with a telescopic sight, can reach targets thought safe, though its blind spot makes close quarters a dangerous affair. They say it can hit a fly's wing at 100 paces, provided the fly isn't within 2 paces. They're very particular about personal space.",
    "movementText": "2",
    "skills": {
      "rifle": {
        "name": "Rifle",
        "description": "A standard ranged attack with a range of 4. Precision is paramount.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Ranged Combat",
          "Range: 4"
        ],
        "insight": ""
      },
      "telescopicsight": {
        "name": "Telescopic Sight",
        "description": "Increases attack range by +1. Extending the reach of death.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Buff",
          "Range: Self"
        ],
        "insight": "Use this to hit enemies that are just out of reach, or to maintain an even safer distance from the front lines. It makes the Sniper a truly long-range threat."
      },
      "blindspot": {
        "name": "Blind Spot",
        "description": "Cannot shoot targets within a 2-cell radius of itself. A fatal flaw for a ranged specialist.",
        "additionalRules": [],
        "dice": "None",
        "properties": [
          "Category: Passive"
        ],
        "insight": "Always be aware of the Sniper's blind spot. Keep melee units or other allies nearby to protect them from close-range threats, as they are completely vulnerable if an enemy gets too close."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Energetic",
        "id": "energetic",
        "description": "Grants a +1 bonus to movement range. A quick burst of energy for repositioning.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "Use this to get the Sniper into a better sniping position or to escape from an advancing enemy. Mobility is key for ranged units.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Steam Fist",
        "id": "steamfist",
        "description": "A powerful melee attack with an extended range of 3. A surprising close-quarters option for a ranged unit.",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 3"
        ],
        "insight": "This provides the Sniper with a desperate measure against enemies that close the distance. It's not a primary attack, but it can save them in a pinch or secure a kill on a fleeing foe.",
        "value": 3
      }
    ]
  },
  "mechanic": {
    "name": "Mechanic",
    "description": "The unsung hero of the human forces, the Mechanic deploys and controls a variety of specialized drones to support their allies and disrupt their enemies. They are the brains behind the brawn, always tinkering, always improving. Just don't ask them to fix your toaster; they might turn it into a sentient, explosive automaton. Or worse, a tea kettle.",
    "movementText": "2",
    "skills": {
      "demolitiondrone": {
        "name": "Demolition Drone",
        "description": "Creates a Demolition Drone. A small, self-propelled explosive device.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Summoning",
          "Range: 1 (Adjacent for placement)"
        ],
        "insight": "Demolition Drones are excellent for area damage. Summon them strategically to blow up enemy clusters, or to deny an area."
      },
      "jammingdrone": {
        "name": "Jamming Drone",
        "description": "Creates a Jamming Drone. A small, airborne device that disrupts enemy abilities.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Summoning",
          "Range: 1 (Adjacent for placement)"
        ],
        "insight": "Jamming Drones are great for controlling the battlefield and neutralizing dangerous enemy skills. Place them near enemy casters or units with powerful active skills."
      },
      "dronecontrol": {
        "name": "Drone Control",
        "description": "The Mechanic can control a maximum of 2 drones of any type simultaneously. A master of remote warfare.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive",
          "Range: Self"
        ],
        "insight": "This passive allows you to have a small army of drones supporting your main units. Manage your drone limit carefully to maintain maximum board presence."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Second Chance",
        "id": "secondchance",
        "description": "Allows a re-roll of a die. Must be activated before the first roll is resolved. Because even the best engineers have off days.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "Use this to ensure your drone summoning or activation rolls succeed, as a failed summon can be a wasted turn.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Details",
        "id": "details",
        "description": "Used to activate one of the Mechanic's drones. A quick command, and the drone springs to action.",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 2"
        ],
        "insight": "This Totem grants one Immediate Activation to one existing drone controlled by the trophy user. It does not create a new drone.",
        "value": 2
      }
    ]
  },
  "demolitiondrone": {
    "name": "Demolition Drone",
    "description": "A mechanical marvel of destruction, the Demolition Drone is a ticking time bomb on legs. It rolls into position, then detonates with a satisfying *boom*, leaving only craters and wounded enemies in its wake. Its purpose is simple: explode. And it excels at it. It's also surprisingly cheerful about its impending demise.",
    "movementText": "3",
    "skills": {
      "explosion": {
        "name": "Explosion",
        "description": "Detonates, dealing damage to every other unit within radius 1, including allied Humans and Fungoids. Resolve one roll separately against each affected unit. After all results are determined, the Demolition Drone destroys itself.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Radius: 1",
          "Property: Action After Movement",
          "Property: Suicide"
        ],
        "insight": "Use these drones to clear out multiple weaker enemies or to soften up a cluster of stronger ones. They are disposable, so don't be afraid to sacrifice them for tactical advantage."
      },
      "fastdeath": {
        "name": "Fast Death",
        "description": "",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive"
        ],
        "insight": ""
      }
    },
    "trophies": []
  },
  "jammingdrone": {
    "name": "Jamming Drone",
    "description": "A buzzing nuisance, the Jamming Drone creates a field of disruptive energy, scrambling enemy communications and hindering their abilities. It's the equivalent of a very annoying, very persistent mosquito, only with more technological interference. And it probably has a tiny, passive-aggressive hum.",
    "movementText": "3",
    "skills": {
      "jammingfield": {
        "name": "Jamming Field",
        "description": "Creates a field within a radius of 2 that disrupts enemy abilities or actions (-1 to enemy dice rolls). Enemies within the field find their skills faltering.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive",
          "Radius: 2"
        ],
        "insight": "Position this drone near enemy casters or units with powerful active skills to hinder their effectiveness. It's a great defensive and control tool, especially against skill-reliant factions."
      },
      "fastdeath": {
        "name": "Fast Death",
        "description": "",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive"
        ],
        "insight": ""
      }
    },
    "trophies": []
  },
  "shambler": {
    "name": "Shambler",
    "description": "A hulking, regenerating brute, the Shambler is a force of nature, slowly but inexorably advancing, shrugging off wounds that would fell lesser creatures. Its bone-crushing blows are legendary, and its persistence is terrifying. It's like a zombie, but with better dental hygiene and a surprising knack for self-repair.",
    "movementText": "3",
    "skills": {
      "claw": {
        "name": "Claw",
        "description": "A devastating melee attack delivered with raw, untamed force.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 1 (Adjacent)"
        ],
        "insight": ""
      },
      "regeneration": {
        "name": "Regeneration",
        "description": "If the Shambler is Wounded when it is next granted an activation, Regeneration returns it to Alive at the start of that activation. It then takes the activation normally. This Passive functions while Wounded.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive"
        ],
        "insight": "This makes the Shambler incredibly tough to deal with. If you wound it, try to finish it off in the same turn, or it will just heal. Focus fire to ensure it stays down."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent. The revived unit skips its next turn. A surprising act of compassion from a beast.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "If you control a Shambler, its ability to revive allies can be very useful for keeping your other units in the fight. A quick pick-me-up for your frontline.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Claw",
        "id": "claw",
        "description": "A basic melee attack, delivered with raw, untamed force.",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 3"
        ],
        "insight": "A straightforward offensive trophy. Use it when the main Claw attack isn't available or if you need a quick attack.",
        "value": 3
      }
    ]
  },
  "shadow": {
    "name": "Shadow",
    "description": "A creature of pure darkness and malice, the Shadow is almost impossible to pin down, slipping through binds and striking with shadowy tendrils. It is a whisper of fear made manifest, and its touch is chilling. Trying to hit it is like trying to catch smoke... with a very large, very angry fist. And it probably giggles.",
    "movementText": "4",
    "skills": {
      "shadowtentacles": {
        "name": "Shadow Tentacles",
        "description": "Summons shadowy tendrils to attack or impede enemies. A chilling embrace from the void.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 1 (Adjacent)"
        ],
        "insight": "A versatile melee attack that can also have secondary effects, possibly binding or slowing enemies. Use it to lock down a single enemy or to add extra damage."
      },
      "intangibility": {
        "name": "Intangibility",
        "description": "Ignores effects of melee combat binds. The Shadow simply phases through attempts to restrain it.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive"
        ],
        "insight": ""
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Stimulant",
        "id": "stimulant",
        "description": "Grants a +1 bonus to any dice rolls the unit makes, without costing an additional action. A surge of dark energy.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Use this to ensure your \"Shadow Tentacles\" or other skill rolls succeed, especially when you need to land a critical hit.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Cloak of Shadows",
        "id": "cloakofshadows",
        "description": "Activates the \"Intangibility\" skill (as Buff)",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 3"
        ],
        "insight": "This Totem grants Intangibility as a One-Time Buff until the start of the creating player's next Player Turn.",
        "value": 3
      }
    ]
  },
  "arsonist": {
    "name": "Arsonist",
    "description": "A walking inferno, the Arsonist revels in spreading chaos and immolation across the battlefield with its flamethrower. Its hardened hide makes it impervious to the very flames it wields. It's a pyromaniac's dream, and everyone else's nightmare. And it probably smells faintly of burnt toast.",
    "movementText": "2",
    "skills": {
      "flamethrower": {
        "name": "Flamethrower",
        "description": "A cone of fire dealing damage with an attack range of 3 and a radius of 1. A scorching wave that leaves nothing but ash.",
        "additionalRules": [],
        "dice": "5-6 (d6)",
        "properties": [
          "Category: Ranged Combat",
          "Range: 3",
          "Radius: 1"
        ],
        "insight": "Excellent for hitting multiple enemies in a line or small cluster. Position the Arsonist to maximize its area of effect, but be careful of friendly fire."
      },
      "hardening": {
        "name": "Hardening",
        "description": "Immune to fire attacks. The flames of the Abyss cannot harm it.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive"
        ],
        "insight": ""
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent. The revived unit skips its next turn.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "A basic healing trophy. Useful for a quick revival of an adjacent unit.",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Fireball",
        "id": "fireball",
        "description": "Launches a projectile of fire with an attack range of 2 and a radius of 1. A burst of primal magic.",
        "additionalRules": [
          "Dice Roll: 5-6 (d6)",
          "Trophy Value: 2"
        ],
        "insight": "Provides a useful ranged area-of-effect attack. Use it to chip away at groups of enemies from a distance.",
        "value": 2
      }
    ]
  },
  "cavedweller": {
    "name": "Cave Dweller",
    "description": "A creature of the deep, the Cave Dweller emerges from its subterranean lair to sow confusion and control among its enemies. Its mind-bending abilities can turn foes into puppets, or simply leave them stumbling in a daze. It's not just the darkness that hides in caves; it's also madness, and a surprising amount of dust.",
    "movementText": "2",
    "skills": {
      "hallucinations": {
        "name": "Hallucinations",
        "description": "The target uses its combat skill against the nearest unit, at a range of 4. A cruel trick of the mind, turning friend against friend.",
        "additionalRules": [],
        "dice": "3-4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4"
        ],
        "insight": "Use this to force a powerful enemy unit to attack its own allies, disrupting their formation and dealing friendly fire. This can be devastating if used on a high-damage enemy."
      },
      "daze": {
        "name": "Daze",
        "description": "Takes control of the target's movement at a range of 4. The target stumbles, unable to direct its own steps.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Distortion",
          "Range: 4"
        ],
        "insight": "Excellent for preventing an enemy from reaching a critical location or escaping a trap. Combine with other units to corner your dazed foe, making them easy to pick off."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Energetic",
        "id": "energetic",
        "description": "Grants a +1 bonus to movement range. A surge of primal energy.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Daze Essence",
        "id": "dazeessence",
        "description": "Activates the \"Daze\" skill (as Distortion).",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 3"
        ],
        "insight": "",
        "value": 3
      }
    ]
  },
  "creature": {
    "name": "Creature",
    "description": "A monstrous abomination, the Creature is a living engine of acidic destruction, pulling foes into its corrosive embrace. Its fangs drip with potent venom, and its very presence is a threat. It's not pretty, but it's effective. And it probably smells like a very old, very angry swamp.",
    "movementText": "3",
    "skills": {
      "acidslime": {
        "name": "Acid Slime",
        "description": "A corrosive melee attack, melting through armor and flesh.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 1 (Adjacent)"
        ],
        "insight": ""
      },
      "lure": {
        "name": "Lure",
        "description": "Pulls a target unit towards the Creature from a range of 3. An irresistible, terrifying pull.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Buff",
          "Range: 3"
        ],
        "insight": "Use this to drag vulnerable ranged units into melee range, or to pull enemies away from objectives. It's excellent for isolating high-value targets."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Stimulant",
        "id": "stimulant",
        "description": "Grants a +1 bonus to any dice rolls the unit makes, without costing an additional action. A surge of primal fury.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "Use this to ensure your \"Acid Slime\" or \"Lure\" rolls succeed, especially when the outcome is critical.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Acid Slime",
        "id": "acidslime",
        "description": "Activates the \"Acid Slime\" skill (as Melee Combat).",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 3"
        ],
        "insight": "",
        "value": 3
      }
    ]
  },
  "swamper": {
    "name": "Swamper",
    "description": "A lumbering, resilient denizen of the putrid swamps, the Swamper slows all who dare to tread upon its territory. Its natural defenses make it a formidable obstacle, shrugging off blows with surprising ease. It moves slowly, but so will you. And it's probably judging your fashion choices.",
    "movementText": "2",
    "skills": {
      "quagmire": {
        "name": "Quagmire",
        "description": "Within the Swamper's segment, the movement of all units is reduced to 1. The ground itself becomes a sticky, treacherous bog.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive",
          "Range: Segment Area"
        ],
        "insight": "This is a powerful area control skill. Use it to slow down enemy advances, or to create a choke point where your other units can pick off slowed foes. It can completely disrupt enemy movement strategies."
      },
      "defense": {
        "name": "Defense",
        "description": "Against melee and ranged attacks, subtract -1 from the dice roll when attacking the Swamper. Its thick hide and natural resilience make it a tough nut to crack.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive"
        ],
        "insight": "This passive makes the Swamper an excellent tank. Use it to draw enemy fire and protect more vulnerable units, as it can absorb a lot of punishment."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent. The revived unit skips its next turn.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "A basic healing trophy. Useful for a quick revival of an adjacent unit.",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Bottle of Glue",
        "id": "bottleofglue",
        "description": "Target skips its next turn, Ranged Combat. Range: 3",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "",
        "value": 3
      }
    ]
  },
  "fang": {
    "name": "Fang",
    "description": "A primal hunter with razor-sharp teeth and explosive speed, the Fang can charge across the battlefield to deliver devastating bites. Its predatory instincts and burst of speed make it a terrifying opponent in close combat. It's like a very angry, very fast dental nightmare.",
    "movementText": "3",
    "skills": {
      "sharpteeth": {
        "name": "Sharp Teeth",
        "description": "A vicious bite attack with razor-sharp fangs that tear through flesh.",
        "additionalRules": [],
        "dice": "5-6 (d6)",
        "properties": [
          "Category: Melee Combat",
          "Range: 1 (Adjacent)"
        ],
        "insight": ""
      },
      "charge": {
        "name": "Charge",
        "description": "When Fang begins its activation exactly 2 cells from the target, it may move to a legal empty cell adjacent to that target and then use Sharp Teeth. Add +2 to the Sharp Teeth roll. Charge cannot be used if no legal adjacent landing cell exists.",
        "additionalRules": [],
        "dice": "4-5-6 (d6)",
        "properties": [
          "Category: Buff"
        ],
        "insight": "Use this to cover distance quickly and deliver a powerful attack. The bonus makes it very likely to hit, so use it to finish off wounded enemies or break through defensive lines."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent. The revived unit skips its next turn.",
        "additionalRules": [
          "Trophy Value: 2"
        ],
        "insight": "",
        "value": 2
      },
      {
        "type": "totem",
        "name": "Sharp Teeth",
        "id": "sharpteeth",
        "description": "Activates the \"Sharp Teeth\" skill (as Melee Combat).",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "",
        "value": 3
      }
    ]
  },
  "maliciousone": {
    "name": "Malicious One",
    "description": "A dark and malevolent entity, the Malicious One brings concussive force and supernatural protection to the battlefield. Its ability to shake the very ground and protect itself from harm makes it a formidable opponent. It's like having a very angry earthquake with attitude.",
    "movementText": "3 (Jump movement only: choose a legal destination within 3, ignore intervening cells, but do not ignore the destination's legality)",
    "skills": {
      "concussion": {
        "name": "Concussion",
        "description": "After completing its Jump movement, the Malicious One may roll once. On 5-6, damage every other unit within radius 1 as one Area Effect. Concussion does not trigger or create Bind.",
        "additionalRules": [],
        "dice": "5-6 (d6)",
        "properties": [
          "Category: Melee Combat"
        ],
        "insight": "This skill activates automatically after movement, making the Malicious One dangerous to group around. Use its movement strategically to position for maximum area damage."
      },
      "invulnerability": {
        "name": "Invulnerability",
        "description": "Protection against ranged combat - reduces the attacker's dice roll value by 1 when attacked at range.",
        "additionalRules": [],
        "dice": "",
        "properties": [
          "Category: Passive",
          "Range: Self"
        ],
        "insight": "This passive makes the Malicious One very resilient against ranged attacks. Force enemies into melee combat where this protection doesn't apply."
      }
    },
    "trophies": [
      {
        "type": "substance",
        "name": "Liqueur",
        "id": "liqueur",
        "description": "Revives a wounded unit adjacent. The revived unit skips its next turn.",
        "additionalRules": [
          "Trophy Value: 3"
        ],
        "insight": "",
        "value": 3
      },
      {
        "type": "totem",
        "name": "Monster Claws",
        "id": "monsterclaws",
        "description": "A basic melee attack delivered with supernatural force.",
        "additionalRules": [
          "Dice Roll: 4-5-6 (d6)",
          "Trophy Value: 3"
        ],
        "insight": "",
        "value": 3
      }
    ]
  }
});
