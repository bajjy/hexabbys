---
name: hexabbys-engine
description: Safely inspect, integrate, extend, debug, test, or refactor the Hexabbys deterministic hex-tactics engine and DAI. Use for engine lifecycle, state, commands, rules, units, skills, effects, trophies, terrain, scenarios, dice, persistence, DAI, autoplay, balance tools, browser test UI, or applications importing Hexabbys.
---

# Hexabbys Engine

Treat the engine as the sole rules authority. Start by reading `AGENTS.md`, then
use `docs/README.md` as the documentation map and route the task through
`references/task-routing.md`. Read each routed repository document completely
before editing its concern.

## Execute the work

1. Reproduce the exact state and identify whether the defect belongs to setup,
   phase, authority, declaration, geometry, roll, resolver consequence, effect
   timing, cleanup, persistence, DAI selection, or presentation.
2. Trace one equivalent mechanic end to end: config -> localization -> legal
   option/inspection -> public command -> resolver/system -> log/audit -> test.
   For content, first locate its complete canonical entry in
   `docs/EXISTING_SKILLS.md`, `docs/EXISTING_TROPHIES.md`, or
   `docs/EXISTING_BOARD_CONTENT.md`.
3. State the invariants and expected failure behavior. Use stable ids rather
   than localized names.
4. Change the smallest authoritative layer. Prefer declarative configuration
   and shared systems; create a resolver only for genuinely exceptional logic.
5. Keep resolver selection shape synchronized with inspection, DAI, and UI.
6. Make the outcome observable on map/card/status, public resolution log, and
   audit where appropriate. Put every player-facing phrase in localization.
7. Use `references/verification-matrix.md` to select tests. Update the routed
   technical docs and exhaustive inventory whenever behavior, schema, API,
   policy, assignment, generation rule, or layout changes.
8. Run `npm run check` and `npm test`. For DAI work, run bounded autoplay across
   factions and inspect an exported audit; for integration work, test save and
   restore at a pending intermediate phase.

## Diagnose before changing

Separate a rule defect from stale saved state, a UI declaration mismatch, a DAI
candidate bug, and a browser-extension console error. Record the seed, round,
phase, controller, source/targets, declaration, rolls, and relevant audit slice.
Do not compensate in UI or DAI for an engine defect.

## Preserve these boundaries

- Submit all mutations through public engine commands or resolver context.
- Let the engine own dice, geometry, legality, consequences, timing, and logs.
- Import integrations from root `index.js`; persist only with `exportGame()` /
  `fromSavedGame()`.
- Keep external rulebooks and product UI content out of runtime dependencies.
- Keep test-only setup under explicit `test*` APIs.
- Never convert balance statistics directly into canonical value changes without
  first measuring DAI competence and documenting a design decision.

## Finish with evidence

Report files changed, the rule/API invariant now enforced, tests and autoplay
performed, and any remaining design uncertainty. Do not claim full coverage
from a happy-path test.
