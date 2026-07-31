import { canonicalText, translate } from "../i18n/index.js";

const canonicalKey = (value) => String(value ?? "")
  .replace(/\s*\(Spawned Unit\)\s*/gi, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "");

export const SKILL_DEFAULTS = Object.freeze({
  description: "",
  additionalRules: Object.freeze([]),
  diceText: "",
  printedProperties: Object.freeze([]),
  insight: "",
});

export function defineSkill(unitId, config) {
  const { id, nameKey, category, variables = {} } = config;
  return Object.freeze({
    id,
    nameKey,
    name: translate(nameKey ?? `skill.${unitId}.${id}.name`),
    category,
    ...variables,
  });
}

export function defineUnit(config) {
  const {
    id, nameKey, faction, movement, origin, skills, variables = {},
  } = config;
  const name = translate(nameKey ?? `unit.${id}.name`);
  const printed = canonicalText()[canonicalKey(name)];
  const enrichedSkills = skills.map((entry) => {
    const printedSkill = printed?.skills?.[canonicalKey(entry.name)];
    return Object.freeze({
      ...SKILL_DEFAULTS,
      ...entry,
      description: printedSkill?.description || (
        entry.id === "jump"
          ? translate("skill.jumpFallbackDescription", { movement: printed?.movementText || "" })
          : ""
      ),
      additionalRules: Object.freeze(printedSkill?.additionalRules ?? []),
      diceText: printedSkill?.dice ?? "",
      printedProperties: Object.freeze(printedSkill?.properties ?? []),
      insight: printedSkill?.insight ?? "",
    });
  });
  const represented = new Set(enrichedSkills.map((entry) => canonicalKey(entry.name)));
  const printedRules = Object.values(printed?.skills ?? {})
    .filter((entry) => !represented.has(canonicalKey(entry.name)))
    .map((entry) => Object.freeze({ ...entry }));
  return Object.freeze({
    id,
    nameKey,
    name,
    faction,
    movement,
    movementText: printed?.movementText || String(movement),
    origin,
    description: printed?.description ?? "",
    skills: Object.freeze(enrichedSkills),
    printedRules: Object.freeze(printedRules),
    trophies: Object.freeze(printed?.trophies ?? []),
    ...variables,
  });
}

export function buildUnitCatalog(configs) {
  return Object.freeze(Object.fromEntries(
    Object.entries(configs).map(([id, config]) => [
      id,
      defineUnit({
        id,
        ...config,
        skills: config.skills.map((skill) => defineSkill(id, skill)),
      }),
    ]),
  ));
}
