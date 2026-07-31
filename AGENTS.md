# Hexabbys agent operating contract

Hexabbys is a rules product. Preserve `HexabbysEngine` as the single authority,
make every mechanic observable, and keep changes importable independently from
the browser test UI.

Use `docs/README.md` as the documentation map. The exhaustive inventories are
normative for shipped content; explicitly labeled implementation gaps must not
be mistaken for accepted alternative rules.

## Required reading by task

| Work | Read before editing |
| --- | --- |
| lifecycle, state, effects, persistence | `docs/ENGINE_CONTRACT.md`, `docs/STATE_MODEL.md`, `docs/ENGINE_FLOW.md` |
| public API or application integration | `docs/COMMAND_REFERENCE.md`, `docs/INTEGRATION_GUIDE.md` |
| units, skills, faction abilities and universal actions | `docs/CONTENT_MODEL.md`, `docs/EXISTING_SKILLS.md`, then the equivalent config and resolver |
| trophy acquisition, sides or assignments | `docs/EXISTING_TROPHIES.md`, `docs/EXISTING_SKILLS.md` for reused resolver contracts |
| terrain, facilities, tiles, layouts or Exploration content | `docs/EXISTING_BOARD_CONTENT.md`, `docs/ENGINE_FLOW.md` |
| DAI, Savage policy, autoplay, balance | `docs/DAI_AND_TESTING.md`, then the engine legal-option provider and chosen policy |
| repository architecture or any extension | `docs/ARCHITECTURE_AND_EXTENSION.md` |
| agent workflow | `.codex/skills/hexabbys-engine/SKILL.md` and its referenced checklist |

Do not start from names or card prose. Trace the live definition, resolver,
generic systems it calls, inspection output, localization keys, and tests.

## Change protocol

1. Reproduce or specify the exact phase, source, declaration, roll, target,
   expected state, and timing boundary.
2. Identify the smallest authority layer. Prefer config, then an existing
   resolver family, then a focused resolver; modify core lifecycle only for a
   universal rule.
3. Write the invariant and failure cases before editing.
4. Implement through engine-controlled helpers. Keep selection shape identical
   across inspection, UI declarations, DAI candidates, and resolver validation.
5. Expose every meaningful status, source, duration, area, roll, control state,
   and denial reason through inspection/log/audit data and localization.
6. Add deterministic regression and interaction tests. Add save/restore and DAI
   execution tests when temporal or candidate state changes.
7. Update every affected technical document and content registry.
8. Run `npm run check` and `npm test`; for DAI, also run bounded faction
   autoplay and inspect exported audits.

## Layer rules

- Keep mechanics in `engine/`. DAI and consumers select only legal engine
  commands; they never calculate damage, dice, path cost, range, line of sight,
  expiry, control, exploration, or turn progression.
- Keep mechanical ids/values in configs and all player-facing strings in
  `engine/i18n/strings.en.js`. Do not import original board-game files or an
  external product content file at runtime.
- Do not mutate live state outside engine commands/resolver contexts.
- Do not persist internal references or UI state. Use `exportGame()` and
  `fromSavedGame()` and migrate versioned saves deliberately.
- Do not expose internal module paths as integration API. Export stable symbols
  through root `index.js`.
- Do not add DAI-only legality, special damage paths, or a testing exception to
  production commands. Sandbox mutation remains under explicit `test*` APIs.

## Non-negotiable rule invariants

- Player Turn, Normal Activation, Immediate Activation, Exploration, and Savage
  step are different timing scopes.
- An eligible unit receives at most one Normal Activation per Player Turn;
  Immediate Activation does not spend or restore another unit's Normal one.
- Skip markers consume attempted Activations one at a time.
- Only Mountains or explicit mechanics block line of sight.
- Range uses axial distance from the resolver's declared reference point.
- Aimed range/area skills may target legal empty hexes unless explicitly
  restricted; self-centered areas select nothing.
- Controlled Savages act as squad units. Released Savages retether where they
  stand and discard trophies. Persistent control never expires just because a
  round ended.
- Prolonged one-time effects remain through opponents and Savages and expire
  before their creator's next Player Turn.
- Linked and embedded units resolve effects, death, control, cleanup, and
  trophies atomically according to their relationship.
- Created, summoned, revealed, and previously controlled units provide their
  configured trophies unless a mechanic explicitly removes eligibility.
- Failed faction abilities/actions do not end the Player Turn unless their
  documented timing says so.

## Documentation synchronization

| Changed concern | Required document update |
| --- | --- |
| root state/save/effect shape | `STATE_MODEL.md`, `ENGINE_CONTRACT.md` |
| phase or timing | `ENGINE_FLOW.md`, command preconditions |
| public method/export/declaration | `COMMAND_REFERENCE.md`, `INTEGRATION_GUIDE.md`, README if introductory |
| unit/skill/faction ability/resolver | `CONTENT_MODEL.md`, `EXISTING_SKILLS.md` |
| trophy behavior or card assignment | `EXISTING_TROPHIES.md` |
| terrain/facility/tile/layout/generation | `EXISTING_BOARD_CONTENT.md` |
| DAI candidate/strategy/scheduler/balance | `DAI_AND_TESTING.md` |
| workflow or repository layout | this file and repo-local skill |

Documentation describes current executable behavior. Do not document planned
behavior as implemented; label open design decisions separately.

## Definition of done

A change is done only when legal and illegal paths are tested, UI/DAI can
discover the result without private knowledge, logs identify multi-target rolls
and automatic consequences, saves resume the same phase/setup, documentation is
current, and both required commands pass. Balance output alone is not proof of
rule correctness.
