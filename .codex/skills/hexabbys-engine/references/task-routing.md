# Task routing

Read only the routes that match the task, but read each selected document fully.

| Concern | Documents | Code trail |
| --- | --- | --- |
| turn/activation/exploration/Savage timing | `docs/ENGINE_CONTRACT.md`, `docs/ENGINE_FLOW.md` | `engine/engine.js`, relevant `engine/systems/` |
| state/effects/control/save repair | `docs/STATE_MODEL.md`, `docs/ENGINE_FLOW.md` | constructor/restore, effect and combat systems |
| public API/application/server adapter | `docs/COMMAND_REFERENCE.md`, `docs/INTEGRATION_GUIDE.md` | root `index.js`, public methods only |
| unit/skill/faction ability/action | `docs/CONTENT_MODEL.md`, `docs/EXISTING_SKILLS.md` | exact config, resolver, i18n keys, inspection, test |
| trophy/side/card assignment | `docs/EXISTING_TROPHIES.md`, reused mechanic in `docs/EXISTING_SKILLS.md` | catalog, printed card mapping, resolver, inventory system |
| terrain/facility/tile/layout/exploration content | `docs/EXISTING_BOARD_CONTENT.md`, `docs/ENGINE_FLOW.md` | board config, scenario, exploration, movement/LoS/dice |
| targeting/range/LoS/movement/dice | `docs/ENGINE_FLOW.md`, `docs/CONTENT_MODEL.md` | inspection + generic system + resolver |
| DAI/Savage policy/autoplay/balance | `docs/DAI_AND_TESTING.md` | engine candidates, selected `dai/` policy, scheduler |
| browser test UI | applicable rule docs plus `docs/COMMAND_REFERENCE.md` | engine inspection/commands, then UI rendering |
| architecture/new extension | `docs/ARCHITECTURE_AND_EXTENSION.md` plus the concern-specific document | use the end-to-end trace and extension recipe |

For any bug, trace the last valid state, submitted command, validation path,
resolver consequences, committed state, logs, and restore behavior. For any new
mechanic, find the nearest existing mechanic and explain why its resolver shape
is or is not reusable.
