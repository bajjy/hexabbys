# Hexabbys

Hexabbys is a dependency-free ECMAScript hex-tactics rules engine. This package
contains the authoritative game state machine, deterministic DAI policies,
browser test/balance tools, and the technical contract for future integrations.

It is intentionally separated from any product UI or online-service concerns.
An application imports the module, owns transport/authentication/presentation,
and sends validated commands to the engine.

## Quick start

```bash
cd hexabbys
npm test
npm start
```

Open `http://127.0.0.1:5500/engine.html` for the local hotseat/test UI and
`http://127.0.0.1:5500/engine/balance.html` for the balance lab.

## Import in an application

```js
import {
  HexabbysEngine,
  createSchematicScenario,
  PLAYER_CONTROL_MODES,
  SAVAGE_CONTROL_MODES,
} from "hexabbys";

const game = new HexabbysEngine({
  players: [
    { name: "A", faction: "humans", controlMode: PLAYER_CONTROL_MODES.HUMAN },
    { name: "B", faction: "fungoids", controlMode: PLAYER_CONTROL_MODES.DAI_NORMAL_BASE },
  ],
  scenario: createSchematicScenario(2, { mapSeed: 17 }),
  diceMode: "random",
  seed: 17,
  savageControlMode: SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE,
});

game.subscribe((state) => render(state));
game.activate("unit-id");
```

The integration must treat the engine as the only authority for legality,
dice, hidden information, effects, exploration, Savages, and turn order. See
[docs/ENGINE_CONTRACT.md](docs/ENGINE_CONTRACT.md) before building a client.

## Repository map

- `index.js` — stable public module exports.
- `engine/` — authoritative rules, content configuration, resolvers, geometry,
  persistence, test UI, and balance lab.
- `dai/` — legal-candidate decision policies only; never duplicate rule logic.
- `docs/` — integration and extension contracts.
- `.codex/skills/hexabbys-engine/` — repo-local agent workflow.

## Development guarantees

- Pure ES modules; no runtime package dependencies.
- `HexabbysEngine.exportGame()` / `HexabbysEngine.fromSavedGame()` form the
  persistence boundary.
- `RuleError` signals an illegal command; failed validation must not commit
  state.
- `engine/tests.mjs` is the mandatory regression suite for rule changes.

## Documentation

- [Technical documentation map](docs/README.md)
- [Engine contract](docs/ENGINE_CONTRACT.md)
- [State model](docs/STATE_MODEL.md)
- [Engine flow and timing](docs/ENGINE_FLOW.md)
- [Command reference](docs/COMMAND_REFERENCE.md)
- [Content and rule model](docs/CONTENT_MODEL.md)
- [Existing skills and actions](docs/EXISTING_SKILLS.md)
- [Existing trophies](docs/EXISTING_TROPHIES.md)
- [Existing board, terrain, facilities and tiles](docs/EXISTING_BOARD_CONTENT.md)
- [DAI and testing](docs/DAI_AND_TESTING.md)
- [Integration guide](docs/INTEGRATION_GUIDE.md)
- [Architecture and extension playbook](docs/ARCHITECTURE_AND_EXTENSION.md)
- [Agent operating rules](AGENTS.md)
