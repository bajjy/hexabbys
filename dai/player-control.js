export const PLAYER_CONTROL_CONFIG = Object.freeze({
  defaultMode: "human",
  modes: Object.freeze({
    human: Object.freeze({
      id: "human",
      labelKey: "dai.player.human.label",
      descriptionKey: "dai.player.human.description",
    }),
    daiEasyBase: Object.freeze({
      id: "daiEasyBase",
      labelKey: "dai.player.easy.label",
      descriptionKey: "dai.player.easy.description",
    }),
    daiNormalBase: Object.freeze({
      id: "daiNormalBase",
      labelKey: "dai.player.normal.label",
      descriptionKey: "dai.player.normal.description",
    }),
  }),
});

export const PLAYER_CONTROL_MODES = Object.freeze({
  HUMAN: "human",
  DAI_EASY_BASE: "daiEasyBase",
  DAI_NORMAL_BASE: "daiNormalBase",
});

export function isDaiPlayerControlMode(mode) {
  return [PLAYER_CONTROL_MODES.DAI_EASY_BASE, PLAYER_CONTROL_MODES.DAI_NORMAL_BASE].includes(mode);
}

export function normalizePlayerControlMode(mode) {
  return PLAYER_CONTROL_CONFIG.modes[mode]
    ? mode
    : PLAYER_CONTROL_CONFIG.defaultMode;
}

export function playerControlDefinition(mode) {
  return PLAYER_CONTROL_CONFIG.modes[normalizePlayerControlMode(mode)];
}
