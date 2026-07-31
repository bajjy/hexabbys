import { CHTHONID_RESOLVERS } from "./chthonids.js";
import { FUNGOID_RESOLVERS } from "./fungoids.js";
import { GENERIC_RESOLVERS } from "./generic.js";
import { HUMAN_RESOLVERS } from "./humans.js";
import { SAVAGE_RESOLVERS } from "./savages.js";

export const SKILL_RESOLVERS = Object.freeze({
  ...GENERIC_RESOLVERS,
  ...CHTHONID_RESOLVERS,
  ...FUNGOID_RESOLVERS,
  ...HUMAN_RESOLVERS,
  ...SAVAGE_RESOLVERS,
});

export function resolveConfiguredSkill(resolverId, context, source, skill, declaration, roll) {
  const resolver = SKILL_RESOLVERS[resolverId];
  if (!resolver) return false;
  resolver(context, source, skill, declaration, roll);
  return true;
}
