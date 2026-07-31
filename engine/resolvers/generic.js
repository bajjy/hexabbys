// Resolver configuration is declared before implementation so skills remain data-driven.
export const GENERIC_RESOLVER_CONFIG = Object.freeze({
  explosion: { excludeSource: true },
  radiusAttack: { center: "declaredTargetOrCell" },
  areaSingleRoll: { areaEffect: true },
  connection: { passiveOnly: true },
});

export const GENERIC_RESOLVERS = Object.freeze({
  explosion: (ctx, source, skill) => ctx.resolveRadius(source, skill, {}, GENERIC_RESOLVER_CONFIG.explosion.excludeSource),
  radiusAttack: (ctx, source, skill, declaration) => {
    const center = declaration.targetId
      ? ctx.requireUnit(declaration.targetId).cellId
      : declaration.targetCellId;
    ctx.resolveRadius(source, skill, { centerCellId: center });
  },
  areaSingleRoll: (ctx, source, skill) => ctx.resolveRadius(
    source,
    { ...skill, areaEffect: GENERIC_RESOLVER_CONFIG.areaSingleRoll.areaEffect },
    {},
  ),
  connection: () => {},
});
