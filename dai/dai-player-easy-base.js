export const DAI_PLAYER_EASY_BASE_CONFIG = Object.freeze({
  id: "daiEasyBase",
  labelKey: "dai.player.easy.label",
  descriptionKey: "dai.player.easy.description",
  factionAbilityByFaction: Object.freeze({
    humans: "tacticalRelocation",
    chthonids: "teleportation",
    fungoids: "sporeRebirth",
  }),
  maximumTurnDecisions: 160,
  maximumMovementRoutes: 180,
  score: Object.freeze({
    adjacentFinish: 1000,
    killWounded: 420,
    damageAlive: 260,
    controlWounded: 330,
    controlSavage: 280,
    harmfulStatus: 180,
    safeAreaEnemy: 150,
    friendlyAreaPenalty: 240,
    usefulBuff: 80,
    summon: 70,
    exploration: 150,
    attackPosition: 95,
    distanceReduction: 18,
    dangerDistance: 3,
  }),
});

const HOSTILE_CATEGORIES = new Set(["melee", "ranged", "distortion"]);
function stableCompare(a, b) {
  return b.score - a.score
    || String(a.tie ?? "").localeCompare(String(b.tie ?? ""));
}

function catalogEntry(catalog, id) {
  const key = String(id ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  return Object.entries(catalog).find(([entryId, entry]) => (
    entryId.toLowerCase().replace(/[^a-z0-9]+/g, "") === key
    || String(entry.id ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "") === key
  ))?.[1] ?? null;
}

function livingBoardUnits(ctx) {
  return Object.values(ctx.state.units).filter((unit) => (
    unit.state !== "dead" && unit.cellId && !ctx.hasStatus(unit, "vacuum")
  ));
}

function targetValue(unit) {
  return unit.state === "wounded"
    ? DAI_PLAYER_EASY_BASE_CONFIG.score.killWounded
    : DAI_PLAYER_EASY_BASE_CONFIG.score.damageAlive;
}

function unitsInRadius(ctx, cellId, radius) {
  return livingBoardUnits(ctx)
    .filter((unit) => ctx.distance(cellId, unit.cellId) <= radius);
}

function areaScore(ctx, source, cellId, radius, excludeFaction = null) {
  return unitsInRadius(ctx, cellId, radius).reduce((score, unit) => {
    if (unit.id === source.id) return score;
    if (excludeFaction && unit.faction === excludeFaction) return score;
    if (unit.controllerId === source.controllerId) {
      return score - DAI_PLAYER_EASY_BASE_CONFIG.score.friendlyAreaPenalty;
    }
    return score + DAI_PLAYER_EASY_BASE_CONFIG.score.safeAreaEnemy
      + (unit.state === "wounded" ? 70 : 0);
  }, 0);
}

function forcedDazeDeclaration(ctx, target) {
  const movement = ctx.forcedMovementOptions(target.id);
  const destinationId = [...movement.legalNext].sort()[0];
  return destinationId
    ? { targetId: target.id, targetIds: [target.id], destinationId, route: [target.cellId, destinationId] }
    : null;
}

function summonCandidates(ctx, unit, skill, range) {
  const livingCreations = Object.values(ctx.state.units)
    .filter((created) => created.createdBy === unit.id && created.state !== "dead").length;
  return Object.values(ctx.state.cells)
    .filter((cell) => cell.revealed && !cell.occupantId && !ctx.terrain[cell.terrain]?.impassable)
    .filter((cell) => ctx.distance(unit.cellId, cell.id) <= range)
    .map((cell) => {
      const nearestEnemy = livingBoardUnits(ctx)
        .filter((target) => target.controllerId !== unit.controllerId)
        .reduce((best, target) => Math.min(best, ctx.distance(cell.id, target.cellId)), Infinity);
      return {
        type: "skill",
        skill,
        declaration: { destinationId: cell.id },
        score: DAI_PLAYER_EASY_BASE_CONFIG.score.summon
          - Math.min(nearestEnemy, 8)
          - (livingCreations > 0 ? 65 : 0),
        tie: `${skill.id}:${cell.id}`,
      };
    });
}

function skillCandidates(ctx, unit, skill) {
  const range = ctx.skillRangeInfo(unit.id, skill.id)?.effective ?? skill.range ?? 0;
  const boardUnits = livingBoardUnits(ctx);
  const enemies = boardUnits.filter((target) => target.controllerId !== unit.controllerId && target.id !== unit.id);
  const allies = boardUnits.filter((target) => target.controllerId === unit.controllerId);
  const inRange = (target) => {
    const distance = ctx.distance(unit.cellId, target.cellId);
    return distance <= range && distance >= (skill.minimumRange ?? 0);
  };

  if (skill.summon) return summonCandidates(ctx, unit, skill, range);

  if (skill.targeting === "self" || (skill.radius !== undefined && skill.areaEffect)) {
    const score = areaScore(ctx, unit, unit.cellId, skill.radius ?? 0, skill.excludeFaction);
    return score > 0 ? [{
      type: "skill", skill, declaration: {}, score, tie: skill.id,
    }] : [];
  }

  if (skill.resolver === "radiusAttack") {
    return enemies.filter(inRange).map((target) => ({
      type: "skill",
      skill,
      declaration: { targetCellId: target.cellId },
      score: areaScore(ctx, unit, target.cellId, skill.radius ?? 0, skill.excludeFaction),
      tie: `${skill.id}:${target.id}`,
    })).filter((candidate) => candidate.score > 0);
  }

  if (skill.resolver === "teleportTarget") {
    const nearestEnemy = enemies.sort((a, b) => (
      ctx.distance(unit.cellId, a.cellId) - ctx.distance(unit.cellId, b.cellId)
      || a.id.localeCompare(b.id)
    ))[0];
    if (!nearestEnemy) return [];
    const currentDistance = ctx.distance(unit.cellId, nearestEnemy.cellId);
    return Object.values(ctx.state.cells)
      .filter((cell) => cell.revealed && !cell.occupantId && !ctx.terrain[cell.terrain]?.impassable)
      .filter((cell) => ctx.distance(unit.cellId, cell.id) <= 3)
      .map((cell) => ({
        type: "skill",
        skill,
        declaration: { destinationId: cell.id },
        score: Math.max(0, currentDistance - ctx.distance(cell.id, nearestEnemy.cellId))
          * DAI_PLAYER_EASY_BASE_CONFIG.score.distanceReduction,
        tie: `${skill.id}:${cell.id}`,
      }))
      .filter((candidate) => candidate.score > 0);
  }

  if (skill.resolver === "unity") {
    const partner = allies.find((target) => target.linkId && target.linkId === unit.linkId && target.id !== unit.id);
    if (!partner) return [];
    return Object.values(ctx.state.cells)
      .filter((cell) => cell.revealed && !cell.occupantId && !ctx.terrain[cell.terrain]?.impassable)
      .filter((cell) => ctx.distance(cell.id, partner.cellId) === 1)
      .map((cell) => ({
        type: "skill",
        skill,
        declaration: { destinationId: cell.id },
        score: 65,
        tie: `${skill.id}:${cell.id}`,
      }));
  }

  if (skill.resolver === "piercingLeap") {
    return Object.values(ctx.state.cells)
      .filter((cell) => cell.revealed && !cell.occupantId && !ctx.terrain[cell.terrain]?.impassable)
      .filter((cell) => ctx.distance(unit.cellId, cell.id) <= range)
      .map((cell) => {
        const route = ctx.hexLine(ctx.getCell(unit.cellId), cell).map((point) => ctx.keyOf(point.q, point.r));
        const crossed = route.slice(1, -1)
          .map((id) => ctx.getCell(id)?.occupantId)
          .filter(Boolean)
          .map((id) => ctx.getUnit(id));
        const score = crossed.reduce((total, target) => (
          total + (target.controllerId === unit.controllerId ? -180 : targetValue(target))
        ), 0);
        return {
          type: "skill",
          skill,
          declaration: { destinationId: cell.id, route },
          score,
          tie: `${skill.id}:${cell.id}`,
        };
      })
      .filter((candidate) => candidate.score > 0);
  }

  if (skill.resolver === "controlSavages") {
    return enemies
      .filter((target) => target.origin === "savage" && target.controllerId === null && inRange(target))
      .map((target) => ({
        type: "skill", skill, declaration: { targetIds: [target.id] },
        score: DAI_PLAYER_EASY_BASE_CONFIG.score.controlSavage,
        tie: `${skill.id}:${target.id}`,
      }));
  }

  if (skill.resolver === "controlWounded") {
    return enemies.filter((target) => target.state === "wounded" && inRange(target)).map((target) => ({
      type: "skill", skill, declaration: { targetId: target.id },
      score: DAI_PLAYER_EASY_BASE_CONFIG.score.controlWounded,
      tie: `${skill.id}:${target.id}`,
    }));
  }

  if (skill.resolver === "prayer") {
    const healing = allies.filter((target) => target.state === "wounded" && inRange(target)).map((target) => ({
      type: "skill", skill, declaration: { targetId: target.id, mode: "healing" },
      score: 220, tie: `${skill.id}:heal:${target.id}`,
    }));
    const concentration = allies.filter((target) => target.state === "alive" && inRange(target)).map((target) => ({
      type: "skill", skill, declaration: { targetId: target.id, mode: "concentration" },
      score: 65, tie: `${skill.id}:focus:${target.id}`,
    }));
    return [...healing, ...concentration];
  }

  if (skill.resolver === "timeLord") {
    return allies.filter((target) => (
      target.faction === "chthonids"
      && inRange(target)
      && ctx.state.completedActivations.some((entry) => entry.unitId === target.id && entry.round === ctx.state.round)
    )).map((target) => ({
      type: "skill", skill, declaration: { targetId: target.id },
      score: 115, tie: `${skill.id}:${target.id}`,
    }));
  }

  if (skill.resolver === "castling") {
    const nearby = allies
      .filter((target) => target.id !== unit.id && ctx.distance(unit.cellId, target.cellId) <= (skill.radius ?? 3))
      .sort((a, b) => a.id.localeCompare(b.id));
    if (nearby.length < 2) return [];
    return [{
      type: "skill",
      skill,
      declaration: { targetIds: [nearby[0].id, nearby[1].id] },
      score: 25,
      tie: skill.id,
    }];
  }

  if (skill.resolver === "copySkills") {
    return allies.filter((target) => target.id !== unit.id && inRange(target)).map((target) => ({
      type: "skill", skill, declaration: { targetId: target.id },
      score: 55, tie: `${skill.id}:${target.id}`,
    }));
  }

  if (skill.resolver === "carrionEater") {
    const emptyAdjacent = Object.values(ctx.state.cells)
      .filter((cell) => cell.revealed && !cell.occupantId && !ctx.terrain[cell.terrain]?.impassable)
      .filter((cell) => ctx.distance(unit.cellId, cell.id) === 1)
      .sort((a, b) => a.id.localeCompare(b.id))[0];
    if (!emptyAdjacent) return [];
    return enemies.filter((target) => target.state === "wounded" && inRange(target)).map((target) => ({
      type: "skill",
      skill,
      declaration: { targetId: target.id, destinationId: emptyAdjacent.id },
      score: 170,
      tie: `${skill.id}:${target.id}`,
    }));
  }

  if (skill.resolver === "daze") {
    return enemies.filter(inRange).map((target) => {
      const declaration = forcedDazeDeclaration(ctx, target);
      return declaration ? {
        type: "skill",
        skill,
        declaration,
        score: DAI_PLAYER_EASY_BASE_CONFIG.score.harmfulStatus,
        tie: `${skill.id}:${target.id}`,
      } : null;
    }).filter(Boolean);
  }

  if (skill.resolver === "delegation") {
    const fungoids = allies.filter((target) => target.faction === "fungoids" && inRange(target));
    const candidates = [];
    for (const donor of fungoids) {
      const copied = ctx.getCard(donor).skills.find((entry) => !["passive", "movement"].includes(entry.category));
      if (!copied) continue;
      for (const recipient of fungoids.filter((target) => target.id !== donor.id)) {
        candidates.push({
          type: "skill",
          skill,
          declaration: {
            targetIds: [donor.id, recipient.id],
            donorId: donor.id,
            recipientId: recipient.id,
            copiedSkillId: copied.id,
          },
          score: 50,
          tie: `${skill.id}:${donor.id}:${recipient.id}`,
        });
      }
    }
    return candidates;
  }

  if (skill.category === "buff") {
    if (skill.resolver === "pull" || skill.resolver === "charge") {
      return enemies.filter(inRange).map((target) => ({
        type: "skill", skill, declaration: { targetId: target.id },
        score: 120, tie: `${skill.id}:${target.id}`,
      }));
    }
    return [{
      type: "skill",
      skill,
      declaration: {},
      score: DAI_PLAYER_EASY_BASE_CONFIG.score.usefulBuff,
      tie: skill.id,
    }];
  }

  if (HOSTILE_CATEGORIES.has(skill.category)) {
    return enemies.filter(inRange).map((target) => ({
      type: "skill",
      skill,
      declaration: { targetId: target.id, targetIds: [target.id] },
      score: targetValue(target) + (skill.damage === false ? -100 : 0),
      tie: `${skill.id}:${target.id}`,
    }));
  }
  return [];
}

function movementRoutes(ctx, unit) {
  const initial = ctx.movementOptions(unit.id);
  const queue = [[unit.cellId]];
  const routes = [];
  const bestSpent = new Map([[unit.cellId, 0]]);
  while (queue.length && routes.length < DAI_PLAYER_EASY_BASE_CONFIG.maximumMovementRoutes) {
    const route = queue.shift();
    const options = ctx.movementOptions(unit.id, route);
    if (options.canFinish) routes.push({ route, destinationId: options.destinationId, spent: options.spent });
    for (const next of [...options.legalNext].sort()) {
      const nextRoute = [...route, next];
      const nextOptions = ctx.movementOptions(unit.id, nextRoute);
      if ((bestSpent.get(next) ?? Infinity) <= nextOptions.spent) continue;
      bestSpent.set(next, nextOptions.spent);
      queue.push(nextRoute);
    }
  }
  return routes;
}

function touchesHiddenTile(ctx, cellId) {
  const cell = ctx.getCell(cellId);
  return ctx.neighbors(cell).some((point) => {
    const neighbor = ctx.getCell(ctx.keyOf(point.q, point.r));
    return neighbor?.tileType === "map" && !neighbor.revealed;
  });
}

function movementCandidates(ctx, unit) {
  const enemies = livingBoardUnits(ctx).filter((target) => target.controllerId !== unit.controllerId);
  const currentNearest = enemies.reduce((best, target) => Math.min(best, ctx.distance(unit.cellId, target.cellId)), Infinity);
  const hostileSkills = ctx.getCard(unit).skills.filter((skill) => HOSTILE_CATEGORIES.has(skill.category));
  return movementRoutes(ctx, unit).map((entry) => {
    const nearest = enemies.reduce((best, target) => Math.min(best, ctx.distance(entry.destinationId, target.cellId)), Infinity);
    const exploration = touchesHiddenTile(ctx, entry.destinationId)
      ? DAI_PLAYER_EASY_BASE_CONFIG.score.exploration
      : 0;
    const reduction = Number.isFinite(currentNearest)
      ? Math.max(0, currentNearest - nearest) * DAI_PLAYER_EASY_BASE_CONFIG.score.distanceReduction
      : 0;
    const attackPosition = hostileSkills.some((skill) => enemies.some((target) => {
      const distance = ctx.distance(entry.destinationId, target.cellId);
      return distance <= (skill.range ?? (skill.category === "melee" ? 1 : 0))
        && distance >= (skill.minimumRange ?? 0);
    })) ? DAI_PLAYER_EASY_BASE_CONFIG.score.attackPosition : 0;
    return {
      type: "move",
      ...entry,
      score: exploration + reduction + attackPosition,
      tie: entry.destinationId,
    };
  }).filter((candidate) => candidate.score > 0);
}

export function rankEasyDaiActions(ctx, unit) {
  const enemies = livingBoardUnits(ctx).filter((target) => target.controllerId !== unit.controllerId);
  const finish = enemies.filter((target) => (
    ctx.distance(unit.cellId, target.cellId) === 1
    && (target.state === "wounded"
      || (target.state === "alive" && target.faction === "fungoids" && target.origin === "core"))
  )).map((target) => ({
    type: "finish",
    targetId: target.id,
    score: DAI_PLAYER_EASY_BASE_CONFIG.score.adjacentFinish,
    tie: target.id,
  }));
  const legal = ctx.legalActions(unit.id);
  const skills = legal
    .filter((action) => action.type === "skill")
    .flatMap((action) => skillCandidates(ctx, unit, action.skill));
  const movement = legal.some((action) => action.type === "move")
    ? movementCandidates(ctx, unit)
    : [];
  const trophies = rankEasyDaiTrophyActions(ctx, unit);
  return [...finish, ...trophies, ...skills, ...movement].sort(stableCompare);
}

export function rankEasyDaiTrophyActions(ctx, unit) {
  if (ctx.state.activation?.unitId !== unit.id || ctx.state.activation.usedTrophy) return [];
  const candidates = [];
  for (const trophy of ctx.trophyOptions(unit.id)) {
    for (const effect of trophy.effects) {
      if (effect.type === "substance") {
        if (String(effect.id).toLowerCase() === "liqueur") {
          const target = livingBoardUnits(ctx)
            .filter((entry) => entry.controllerId === unit.controllerId && entry.state === "wounded")
            .filter((entry) => ctx.distance(unit.cellId, entry.cellId) === 1)
            .sort((a, b) => a.id.localeCompare(b.id))[0];
          if (target) candidates.push({
            type: "trophy",
            trophyIndex: trophy.trophyIndex,
            mode: "substance",
            declaration: { targetId: target.id },
            score: 600,
            tie: `${trophy.trophyIndex}:substance`,
          });
          continue;
        }
        if (String(effect.id).toLowerCase() === "powersolution" && unit.type !== "firefly") continue;
        candidates.push({
          type: "trophy",
          trophyIndex: trophy.trophyIndex,
          mode: "substance",
          declaration: {},
          score: 360,
          tie: `${trophy.trophyIndex}:substance`,
        });
        continue;
      }
      if (effect.type !== "totem") continue;
      const definition = catalogEntry(ctx.canonicalTotems, effect.id);
      if (!definition) continue;
      const skill = { id: effect.id, ...definition };
      const totemCandidates = skillCandidates(ctx, unit, skill);
      for (const candidate of totemCandidates) {
        candidates.push({
          type: "trophy",
          trophyIndex: trophy.trophyIndex,
          mode: "totem",
          declaration: candidate.declaration,
          score: candidate.score + 40,
          tie: `${trophy.trophyIndex}:totem:${candidate.tie}`,
        });
      }
    }
  }
  return candidates.sort(stableCompare);
}

export function rankEasyDaiFactionActions(ctx) {
  const player = ctx.currentPlayer();
  if (player.factionUsedThisTurn) return [];
  const ability = DAI_PLAYER_EASY_BASE_CONFIG.factionAbilityByFaction[player.faction];
  const controlled = livingBoardUnits(ctx).filter((unit) => unit.controllerId === player.id);
  const enemies = livingBoardUnits(ctx).filter((unit) => unit.controllerId !== player.id);

  if (ability === "sporeRebirth") {
    const existing = new Set(Object.values(ctx.state.units)
      .filter((unit) => unit.ownerId === player.id && unit.state !== "dead")
      .map((unit) => unit.type));
    const replacementType = ctx.factions.fungoids.core.find((type) => !existing.has(type));
    if (!replacementType) return [];
    return controlled
      .filter((unit) => unit.faction === "fungoids" && unit.origin === "core" && unit.state === "wounded")
      .map((unit) => ({
        type: "faction",
        ability,
        declaration: { targetId: unit.id, replacementType },
        score: 250,
        tie: unit.id,
      }));
  }

  if (ability === "tacticalRelocation") {
    const activated = controlled.filter((unit) => (
      unit.faction === "humans" && unit.state === "alive" && ctx.state.activatedThisTurn.includes(unit.id)
    ));
    const sources = controlled.filter((unit) => (
      unit.faction === "humans" && unit.state === "alive" && !ctx.state.activatedThisTurn.includes(unit.id)
    ));
    return sources.flatMap((source) => activated
      .filter((target) => target.id !== source.id && ctx.distance(source.cellId, target.cellId) <= 3)
      .map((target) => ({
        type: "faction",
        ability,
        declaration: { sourceId: source.id, targetId: target.id },
        score: 105,
        tie: `${source.id}:${target.id}`,
      }))).sort(stableCompare);
  }

  if (ability === "teleportation") {
    return controlled
      .filter((unit) => unit.faction === "chthonids" && unit.origin === "core" && unit.state === "alive")
      .flatMap((unit) => {
        const nearestEnemy = enemies.sort((a, b) => (
          ctx.distance(unit.cellId, a.cellId) - ctx.distance(unit.cellId, b.cellId)
          || a.id.localeCompare(b.id)
        ))[0];
        if (!nearestEnemy) return [];
        const currentDistance = ctx.distance(unit.cellId, nearestEnemy.cellId);
        return Object.values(ctx.state.cells)
          .filter((cell) => cell.revealed && !cell.occupantId && !ctx.terrain[cell.terrain]?.impassable)
          .filter((cell) => ctx.distance(unit.cellId, cell.id) <= 3)
          .map((cell) => ({
            type: "faction",
            ability,
            declaration: { unitId: unit.id, destinationId: cell.id },
            score: Math.max(0, currentDistance - ctx.distance(cell.id, nearestEnemy.cellId)) * 12,
            tie: `${unit.id}:${cell.id}`,
          }))
          .filter((candidate) => candidate.score > 0);
      }).sort(stableCompare);
  }
  return [];
}

export function chooseEasyDaiUnit(ctx, units) {
  const enemies = livingBoardUnits(ctx).filter((target) => target.controllerId !== ctx.currentPlayer().id);
  return [...units].sort((a, b) => {
    const aAttack = ctx.getCard(a).skills.some((skill) => (
      HOSTILE_CATEGORIES.has(skill.category)
      && enemies.some((target) => ctx.distance(a.cellId, target.cellId) <= (skill.range ?? 1))
    ));
    const bAttack = ctx.getCard(b).skills.some((skill) => (
      HOSTILE_CATEGORIES.has(skill.category)
      && enemies.some((target) => ctx.distance(b.cellId, target.cellId) <= (skill.range ?? 1))
    ));
    const aDistance = enemies.reduce((best, target) => Math.min(best, ctx.distance(a.cellId, target.cellId)), Infinity);
    const bDistance = enemies.reduce((best, target) => Math.min(best, ctx.distance(b.cellId, target.cellId)), Infinity);
    return Number(bAttack) - Number(aAttack)
      || aDistance - bDistance
      || a.id.localeCompare(b.id);
  })[0] ?? null;
}
