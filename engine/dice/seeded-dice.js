export const DICE_CONFIG = Object.freeze({
  sides: 6,
  fallbackSeed: 1,
  increment: 0x6D2B79F5,
});

export class SeededDice {
  constructor(seed = Date.now()) {
    this.state = (Number(seed) || DICE_CONFIG.fallbackSeed) >>> 0;
  }

  d6() {
    this.state += DICE_CONFIG.increment;
    let value = this.state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return 1 + (((value ^ value >>> 14) >>> 0) % DICE_CONFIG.sides);
  }
}

export function clampDie(value) {
  return Math.max(1, Math.min(DICE_CONFIG.sides, value));
}
