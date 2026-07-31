export const DAI_SAVAGE_BASE_CONFIG = Object.freeze({
  id: "daiSavageBase",
  labelKey: "dai.savage.base.label",
  descriptionKey: "dai.savage.base.description",
  targetStatePriority: Object.freeze({
    wounded: 0,
    alive: 1,
  }),
  hostileCategoryPriority: Object.freeze({
    melee: 0,
    ranged: 1,
    distortion: 2,
  }),
  damagingActionPriority: Object.freeze({
    true: 0,
    false: 1,
  }),
  fallbackPriority: 99,
});

function priority(table, key) {
  return table[key] ?? DAI_SAVAGE_BASE_CONFIG.fallbackPriority;
}

export function compareDeterministicSavageActions(a, b) {
  return (
    priority(DAI_SAVAGE_BASE_CONFIG.targetStatePriority, a.targetState)
    - priority(DAI_SAVAGE_BASE_CONFIG.targetStatePriority, b.targetState)
    || priority(DAI_SAVAGE_BASE_CONFIG.damagingActionPriority, String(Boolean(a.damage)))
      - priority(DAI_SAVAGE_BASE_CONFIG.damagingActionPriority, String(Boolean(b.damage)))
    || (a.success ?? DAI_SAVAGE_BASE_CONFIG.fallbackPriority)
      - (b.success ?? DAI_SAVAGE_BASE_CONFIG.fallbackPriority)
    || priority(DAI_SAVAGE_BASE_CONFIG.hostileCategoryPriority, a.category)
      - priority(DAI_SAVAGE_BASE_CONFIG.hostileCategoryPriority, b.category)
    || String(a.targetId).localeCompare(String(b.targetId))
    || String(a.skillId).localeCompare(String(b.skillId))
  );
}

export function chooseDeterministicSavageAction(choices) {
  if (!choices.length) return null;
  return [...choices].sort(compareDeterministicSavageActions)[0];
}

export function chooseDeterministicSavageTarget(targets) {
  if (!targets.length) return null;
  return [...targets].sort((a, b) => (
    priority(DAI_SAVAGE_BASE_CONFIG.targetStatePriority, a.state)
      - priority(DAI_SAVAGE_BASE_CONFIG.targetStatePriority, b.state)
    || String(a.id).localeCompare(String(b.id))
  ))[0];
}
