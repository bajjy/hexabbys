import {
  DAI_SAVAGE_BASE_CONFIG,
  chooseDeterministicSavageAction,
  chooseDeterministicSavageTarget,
} from "./dai-savage-base.js";
import {
  SAVAGE_HUMAN_CONTROL_CONFIG,
  chooseHumanSavageAction,
  determineTemporarySavageController,
} from "./savage-human-control.js";

export const SAVAGE_CONTROL_CONFIG = Object.freeze({
  defaultMode: SAVAGE_HUMAN_CONTROL_CONFIG.id,
  modes: Object.freeze({
    [SAVAGE_HUMAN_CONTROL_CONFIG.id]: SAVAGE_HUMAN_CONTROL_CONFIG,
    [DAI_SAVAGE_BASE_CONFIG.id]: DAI_SAVAGE_BASE_CONFIG,
  }),
});

export const SAVAGE_CONTROL_MODES = Object.freeze({
  HUMAN_BOARD_RULES: SAVAGE_HUMAN_CONTROL_CONFIG.id,
  DAI_SAVAGE_BASE: DAI_SAVAGE_BASE_CONFIG.id,
});

export function normalizeSavageControlMode(mode) {
  return SAVAGE_CONTROL_CONFIG.modes[mode]
    ? mode
    : SAVAGE_CONTROL_CONFIG.defaultMode;
}

export function savageControlDefinition(mode) {
  return SAVAGE_CONTROL_CONFIG.modes[normalizeSavageControlMode(mode)];
}

export function selectSavageAction({
  mode,
  choices,
  savage,
  players,
  units,
  distance,
  rollD6,
}) {
  const normalizedMode = normalizeSavageControlMode(mode);
  if (normalizedMode === SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE) {
    return {
      choice: chooseDeterministicSavageAction(choices),
      controllerId: null,
      requiresHuman: false,
    };
  }
  const controllerId = determineTemporarySavageController({
    savage,
    players,
    units,
    distance,
    rollD6,
  });
  return {
    ...chooseHumanSavageAction(choices),
    controllerId,
  };
}

export function selectSavageMovementTarget({ mode, targets }) {
  if (normalizeSavageControlMode(mode) === SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE) {
    return chooseDeterministicSavageTarget(targets);
  }
  return targets[0] ?? null;
}
