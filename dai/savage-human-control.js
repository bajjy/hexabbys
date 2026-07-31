export const SAVAGE_HUMAN_CONTROL_CONFIG = Object.freeze({
  id: "humanBoardRules",
  labelKey: "dai.savage.human.label",
  descriptionKey: "dai.savage.human.description",
});

export function determineTemporarySavageController({
  savage,
  players,
  units,
  distance,
  rollD6,
}) {
  const candidates = players
    .filter((player) => !player.defeated)
    .map((player) => {
      const controlledUnits = units.filter((unit) => (
        unit.controllerId === player.id
        && unit.cellId
        && unit.state !== "dead"
      ));
      return {
        player,
        distance: controlledUnits.length
          ? Math.min(...controlledUnits.map((unit) => distance(savage.cellId, unit.cellId)))
          : -Infinity,
      };
    })
    .filter((entry) => Number.isFinite(entry.distance));

  if (!candidates.length) return null;
  const greatestDistance = Math.max(...candidates.map((entry) => entry.distance));
  let finalists = candidates.filter((entry) => entry.distance === greatestDistance);
  while (finalists.length > 1) {
    const rolls = finalists.map((candidate) => ({ candidate, roll: rollD6() }));
    const best = Math.max(...rolls.map((entry) => entry.roll));
    finalists = rolls
      .filter((entry) => entry.roll === best)
      .map((entry) => entry.candidate);
  }
  return finalists[0].player.id;
}

export function chooseHumanSavageAction(choices) {
  if (!choices.length) return { choice: null, requiresHuman: false };
  if (choices.length === 1) return { choice: choices[0], requiresHuman: false };
  return { choice: null, requiresHuman: true };
}
