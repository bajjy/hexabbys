# Hexabbys technical documentation map

These documents are the single technical source of truth for intended engine
behavior. They describe mechanics, state and integration without flavor prose.
Executable code must conform to them; known implementation differences are
explicitly labeled as gaps in the exhaustive inventories.

## Read by purpose

| Need | Canonical documents |
| --- | --- |
| Understand authority and guarantees | [ENGINE_CONTRACT.md](ENGINE_CONTRACT.md) |
| Follow complete gameplay timing | [ENGINE_FLOW.md](ENGINE_FLOW.md) |
| Understand serialized state/effects | [STATE_MODEL.md](STATE_MODEL.md) |
| Call or expose public commands | [COMMAND_REFERENCE.md](COMMAND_REFERENCE.md) |
| See every unit skill/passive/action | [EXISTING_SKILLS.md](EXISTING_SKILLS.md) |
| See every trophy side and card assignment | [EXISTING_TROPHIES.md](EXISTING_TROPHIES.md) |
| See every terrain, facility, tile and layout | [EXISTING_BOARD_CONTENT.md](EXISTING_BOARD_CONTENT.md) |
| Understand content schemas/resolver families | [CONTENT_MODEL.md](CONTENT_MODEL.md) |
| Extend a module safely | [ARCHITECTURE_AND_EXTENSION.md](ARCHITECTURE_AND_EXTENSION.md) |
| Integrate into another application/server | [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md) |
| Change DAI, autoplay or balance tests | [DAI_AND_TESTING.md](DAI_AND_TESTING.md) |

## Coverage snapshot

The exhaustive content references currently cover:

- 32 unit definitions;
- 66 printed skills/passives;
- three faction abilities and universal player actions;
- six trophy Substances and 28 Totems;
- every unit-card trophy assignment and missing spawned-unit assignments;
- five Landscapes, four Facilities, 13 digital tile faces;
- physical 12-cell tile geometry and verified 2/3-player layouts;
- target declarations, dice ownership, durations, cleanup, control, links,
  embedding, summons, areas, movement, Exploration and Savage relations.

These counts are a maintenance aid, not a static promise. When a catalog grows,
the same change must update the appropriate exhaustive inventory.

## Normative precedence

1. The relevant exhaustive inventory states intended content behavior.
2. Engine contract/flow/state documents define shared semantics.
3. Command and integration documents define consumer boundaries.
4. Tests demonstrate conformance; source implements it.

If there is disagreement, do not choose whichever source is convenient. Record
the discrepancy, determine intended behavior from the explicit contract/design
decision, then update implementation, tests and all affected docs together.

## Agent entry point

Repository agents must begin with [AGENTS.md](../AGENTS.md) and the repo-local
Hexabbys skill. Those files route the task to the minimum complete document set
and enforce the verification matrix.
