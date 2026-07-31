# Architecture and extension playbook

## Module map

| Path | Responsibility |
| --- | --- |
| `index.js` | stable package exports only |
| `engine/engine.js` | match state machine, public commands, persistence, resolver context |
| `engine/catalog.js` | assembled runtime catalog and lookup boundary |
| `engine/scenario.js` | scenario construction and standard player-count layouts |
| `engine/geometry.js` | axial hex coordinates, distance, adjacency, paths and lines |
| `engine/core/` | player normalization and `RuleError` |
| `engine/board/terrain.js` | terrain/facility mechanics |
| `engine/board/tile-config.js` | tile geometry, content/chances, physical setup parameters |
| `engine/skills/*.js` | declarative unit, printed skill, trophy and faction content by faction |
| `engine/resolvers/*.js` | exceptional resolution by faction plus generic resolver families |
| `engine/systems/combat-effects.js` | damage, effects, control, cleanup, trophies and related consequences |
| `engine/systems/exploration.js` | reveal and tile activation procedure |
| `engine/systems/savage-turn.js` | autonomous Savage candidates and mandatory procedure |
| `engine/systems/inspection.js` | UI/DAI-readable status and legality explanation |
| `engine/systems/dai-*-turn.js` | engine-to-policy orchestration/context; not strategy data |
| `engine/dice/` | seeded and random natural-roll providers and common dice boundary |
| `engine/i18n/` | player-facing strings and localization lookup |
| `dai/` | Human/Savage/Easy/Normal controller policies and mode constants |
| `engine/ui.js`, HTML/CSS | local test consumer, camera and presentation only |
| `engine/balance/` | simulation runner and report UI |
| `engine/tests.mjs` | deterministic regression suite |

## End-to-end mechanic trace

For a selectable skill, follow this complete path:

```text
localized card strings
  -> faction skill/unit definition
  -> catalog assembly
  -> legalActions / inspection target geometry
  -> UI or DAI declaration
  -> HexabbysEngine.useSkill validation and roll
  -> resolver registry dispatch
  -> generic system consequences
  -> status / roll / public log / audit projections
  -> exportGame and restore
  -> regression and DAI candidate tests
```

An incomplete path produces common failures: a card appears but cannot be
selected; UI selects the wrong declaration shape; DAI submits null targets;
effects work but are invisible; or saves restore an impossible controller.

## Extension recipes

### Add a unit

1. Add stable unit/skill ids and localized strings.
2. Define the card in the correct `engine/skills/<faction>.js`, including move,
   kind, trophies, all skill metadata and resolver references.
3. Reuse existing resolvers or implement the missing resolver contract.
4. Add the unit to catalog/setup availability and any DAI faction-role mapping.
5. Verify card/token inspection, deployment, activation, trophy award, defeat,
   creation provenance where relevant, and save/restore.
6. Add it to `CONTENT_MODEL.md`.
7. Add or update its exhaustive entries in `EXISTING_SKILLS.md` and
   `EXISTING_TROPHIES.md`.

### Add a skill or trophy power

1. Specify declaration shape, reference point, category, target filters, range,
   radius, LoS, Bind, roll grouping, result, duration and cleanup.
2. Check generic resolver families before writing code.
3. Add config and localization. Trophy skills must invoke the same mechanic path
   as printed skills and obey trophy-use limits.
4. Update inspection and DAI candidate construction if the shape is new.
5. Test range boundaries, every declaration variant, failure, target immunity,
   source removal, expiry, linked/embedded units and serialization.
6. Update `EXISTING_SKILLS.md`; for trophy powers or changed card sides also
   update `EXISTING_TROPHIES.md`.

### Add an effect or duration

1. Define source, target, visibility, stacking rule, duration anchor, break
   conditions and whether it mirrors across links.
2. Apply/remove through combat-effect helpers.
3. Render a token marker and detailed card/cell status with source and expiry.
4. Add cleanup at the correct lifecycle boundary and restore validation.
5. Test across every intervening player's turn and the Savage step.

### Add terrain, facility or tile content

1. Put movement/LoS/roll mechanics in board config and text in localization.
2. Preserve stable `C1..C12` physical slots and deterministic face-down content.
3. Add inspection, entry/movement validation, reveal activation and scenario
   generation tests for 2, 3 and additional supported player counts.
4. Never randomize a tile at reveal unless the scenario was created as an
   explicit random-generation variant.
5. Update `EXISTING_BOARD_CONTENT.md` with exact slots, values and timing.

### Add a faction ability

1. Define Player-Turn timing, source/target declaration, per-turn/per-round use,
   roll, whether the source spends a Normal Activation, and whether success
   grants an Immediate Activation.
2. Add command validation and inspection/DAI candidate support.
3. Ensure failure returns to the documented phase without accidental Player-
   Turn advance.
4. Persist use markers and add Easy/Normal policy evaluation.

### Add a DAI strategy

1. Add a stable controller mode and setup/localization option.
2. Consume only engine-issued candidates and public commands.
3. Separate candidate generation, tactical evaluation, plan sequencing,
   tie/randomization policy, progress guard and audit reason.
4. Preserve pause, single-step, restore and safety limits.
5. Run all faction pairings and analyze invalid/no-progress games separately
   from balance.

### Add a scenario or mode

1. Define player count, start/map tiles, hidden-information policy, squads,
   decks/events, setup variants and victory conditions.
2. Validate standard equidistance and tile-count assumptions only when the new
   mode claims standard setup.
3. Keep sandbox mutations behind `test*` commands.
4. Round-trip the full scenario identity/config in saves.

### Change the public API

1. Prefer an additive root export or optional declaration field.
2. Update command validation and error behavior atomically.
3. Add compatibility/migration tests and integration acceptance coverage.
4. Update root README, `COMMAND_REFERENCE.md`, `INTEGRATION_GUIDE.md`, and this
   playbook.

## Core-state change threshold

Modify `engine/engine.js` lifecycle only if the mechanic changes a rule common
to multiple content definitions: phase transitions, Activation economy,
universal target validation, persistence, resolver context, or subscription
commit behavior. A single card exception belongs in configuration/resolver code.

Before a core change, list every procedure it can affect: Human, Easy/Normal
DAI, controlled Savage, uncontrolled Savage, Immediate Activation, exploration,
save restore, test sandbox, linked body and embedded host.

## Review checklist

- No duplicated rule computation outside engine authority.
- Stable ids and localized text are separated.
- Declaration shape matches inspection, DAI, UI and resolver.
- Illegal input is atomic and explained.
- Automatic consequences are logged and audited.
- Token/card/cell status exposes all non-obvious state.
- Temporal behavior survives save/restore at its midpoint.
- Deterministic tests cover boundary and interaction cases.
- Technical registry and command/flow docs describe current behavior.
