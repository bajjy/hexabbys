# Deterministic Artificial Intelligence (DAI)

DAI modules choose between actions that the rules engine has already proved legal. They do not own movement, range, line of sight, dice, damage, timing, control effects, or any other game rule.

## Savage control modes

### `humanBoardRules`

This preserves the physical board-game procedure:

1. Immediately before an uncontrolled Savage activates, measure the distance from the Savage to each player's nearest living controlled unit.
2. The player with the greatest nearest-unit distance is the temporary controller for this activation only.
3. Ties use highest d6 and reroll tied highest results.
4. The temporary controller chooses only among legal actions supplied by the engine and must obey closest-enemy behavior.

Persistent control, such as Parasites, is different. A persistently controlled Savage belongs to that player's squad and never uses this temporary-control module until the persistent control is lost.

### `daiSavageBase`

This replaces temporary human choice for uncontrolled Savages. It is deterministic: identical state and legal candidates always produce the same decision. Dice are still rolled where the game rule or selected skill requires them.

The base decision order is:

1. Only closest legal enemies are considered. The engine enforces this before DAI sees candidates.
2. Prefer a Wounded target over an Alive target.
3. Prefer a directly damaging resolver over a non-damaging hostile resolver.
4. Prefer the action with the lower required success roll.
5. Prefer categories in this order: Melee, Ranged, Distortion.
6. Resolve any remaining tie by stable target ID, then stable skill ID.

If no hostile skill is legal, the engine moves toward a nearest enemy along a shortest legal route. When several nearest enemies are tied, base DAI prefers Wounded, then stable unit ID. Destination legality and Savage tile tethering remain engine rules.

## Extension contract

A future DAI may rank candidates differently, but it must receive and return engine-issued candidate objects. It must never construct an unchecked action. This boundary allows tactical personalities and world expansions without duplicating or weakening canonical rules.

## Player control modes

Each player independently selects a controller at game creation.

### `human`

The player uses the normal hotseat deployment, declaration, and handoff interface.

### `daiEasyBase`

Easy DAI controls deployment and complete Player Turns. It is deterministic except for normal game dice and seeded board content. It does not search a game tree or predict dice. Every decision uses only the current public state and the immediate consequences described below.

Its base priorities are:

1. Finish an adjacent Wounded enemy or use the Fungoid adjacent-wound rule.
2. Attack or control an immediately legal target, preferring Wounded targets.
3. Use an area skill only when its simple enemy value exceeds its friendly-fire penalty.
4. Use straightforward healing, control, status, summon, and self-buff skills.
5. Move toward the nearest enemy or toward a position that will reveal a hidden tile.
6. Pass when it cannot produce a useful declaration.

Movement examines reachable endpoints for the current Movement only. Skill selection examines the current Activation only. It does not plan combinations across several units, estimate future rounds, remember an opponent's habits, or inspect hidden Map Tiles.

Dedicated shallow declarations cover target-hex attacks, forced Daze movement, summoning, control, Prayer, Castling, Delegation, Piercing Leap, Teleport Target, Unity, and other common skill shapes. Easy DAI may still decline a legal skill when its immediate score is not useful; it does not search for multi-unit combinations that would make the skill valuable later.

### `daiNormalBase`

Normal DAI remains rules-only and bounded: it does not inspect hidden tiles, predict dice, or run an unbounded game-tree search. It begins from the same legal candidate set as Easy DAI, then simulates short action plans using cloned copies of the real engine state.

For each leading legal action from each eligible unit, it resolves the action in a private engine copy and values the resulting board. It then evaluates the best legal follow-up from that new state. This allows it to choose plans such as a damaging setup followed by an allied finisher, a sacrifice that is worth the trophies gained, or a control/status action that creates a better subsequent activation. Movement, skill effects, trophies, revival, summons, links, and all resolver-specific rules are resolved by the engine rather than copied into DAI logic.

The planning branch assumes a successful roll to discover the upside, then discounts that upside by the printed chance of success. It is therefore a bounded expected-value estimate, not a claim to know future dice. A small amount of variation is used only among close-scoring plans; it never deliberately selects a low-value action merely to be random.

Every Normal DAI selection is written to the ordinary game audit with `dai.normal.*` events, including its projected plan value. This makes its behaviour inspectable and provides a basis for later faction-specific strategy modules and deeper search.

When a DAI-controlled player becomes the temporary controller of an uncontrolled Savage under the physical board rules, it resolves that Savage choice automatically using the deterministic Savage priorities.
