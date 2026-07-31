# Hexabbys engine internals

This directory contains the authoritative runtime and browser-facing test
surfaces. It has no dependency on external game-rule source files.

- `engine.js`: state machine, commands, persistence, dice, lifecycle.
- `skills/`: declarative unit/skill mechanics.
- `resolvers/`: specialized rule procedures.
- `systems/`: shared lifecycle subsystems such as combat, inspection, and DAI
  turn adapters.
- `board/`: terrain/facility mechanics and physical tile/layout configuration.
- `i18n/`: self-contained player-facing text and canonical card content.
- `tests.mjs`: deterministic regression suite.
- `engine.html`, `ui.js`, `styles.css`: local test/hotseat UI.
- `balance.html`, `balance/`: comparative automated simulation tooling.

Use the root documentation and `AGENTS.md` as the extension contract.
