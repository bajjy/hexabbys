// Stable import surface for applications. Keep browser UI files out of this
// module: consumers receive only deterministic game rules and DAI policies.
export {
  HexabbysEngine,
  RuleError,
  UNITS,
  FACTIONS,
  TERRAIN,
  CANONICAL_TOTEMS,
  TROPHY_SUBSTANCES,
  RandomDice,
} from "./engine/engine.js";
export { createSchematicScenario, createTestScenario } from "./engine/scenario.js";
export { PLAYER_CONTROL_MODES, PLAYER_CONTROL_CONFIG } from "./dai/player-control.js";
export { SAVAGE_CONTROL_MODES, SAVAGE_CONTROL_CONFIG } from "./dai/savage-control.js";
