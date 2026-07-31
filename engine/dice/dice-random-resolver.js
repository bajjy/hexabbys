// This resolver intentionally owns only random die generation.
export const RANDOM_DICE_CONFIG = Object.freeze({
  defaultSize: 6,
  minimumSize: 2,
  minimumValue: 1,
});

export function rollRandomDie(
  dieSize = RANDOM_DICE_CONFIG.defaultSize,
  random = Math.random,
) {
  const { minimumSize, minimumValue } = RANDOM_DICE_CONFIG;
  if (!Number.isInteger(dieSize) || dieSize < minimumSize) {
    throw new RangeError(`Die size must be an integer of at least ${minimumSize}.`);
  }
  if (dieSize < minimumValue) {
    throw new RangeError(`Die size must be at least ${minimumValue}.`);
  }
  const randomValue = random();
  if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= 1) {
    throw new RangeError("Random source must return a number from 0 inclusive to 1 exclusive.");
  }
  const faceCount = dieSize - minimumValue + 1;
  return Math.floor(randomValue * faceCount) + minimumValue;
}

export class RandomDice {
  constructor(random = Math.random) {
    this.random = random;
  }

  roll(dieSize = RANDOM_DICE_CONFIG.defaultSize) {
    return rollRandomDie(dieSize, this.random);
  }

  d6() {
    return this.roll(6);
  }
}
