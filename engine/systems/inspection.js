import { TERRAIN } from "../board/terrain.js";
import { axialDistance } from "../geometry.js";
import { translate } from "../i18n/index.js";

export const INSPECTION_CONFIG = Object.freeze({
  jammingRadius: 2,
  jammingEnemyModifier: -1,
  defaultMoveCost: 1,
  marker: Object.freeze({
    activated: { code: "A", color: "#697b65", priority: 80 },
    controlDelay: { code: "D", color: "#ff6b45", priority: 10 },
    control: { code: "C", color: "#9c68b6", priority: 5 },
    copiedSkills: { code: "SK", color: "#7be0a3", priority: 45 },
    created: { code: "Σ", color: "#ff9f43", priority: 55 },
    intangible: { code: "I", color: "#63dbe5", priority: 25 },
    jammingField: { code: "J", color: "#a88cff", priority: 35 },
    link: { code: "L", color: "#63dbe5", priority: 40 },
    marked: { code: "MK", color: "#f3c969", priority: 20 },
    noMelee: { code: "M×", color: "#a88cff", priority: 15 },
    parasitismHost: { code: "P", color: "#9c68b6", priority: 1 },
    quagmire: { code: "Q", color: "#49724f", priority: 60 },
    reroll: { code: "R", color: "#7be0a3", priority: 30 },
    rollModifier: { code: "±", color: "#7be0a3", priority: 30 },
    skip: { code: "S", color: "#ff6b45", priority: 8 },
    temporaryControl: { code: "T", color: "#f3c969", priority: 4 },
    vacuum: { code: "V", color: "#3d3a3a", priority: 12 },
    other: { code: "E", color: "#ff6b45", priority: 70 },
  }),
});

function playerLabel(ctx, playerId) {
  const index = ctx.state.players.findIndex((player) => player.id === playerId);
  return index >= 0 ? `P${index + 1}` : "?";
}

function durationText(duration) {
  return translate(`engine.duration.${duration ?? "instant"}`);
}

function provenanceText(effect) {
  if (effect.provenance?.kind === "trophy") {
    return translate("engine.provenance.trophy", {
      effect: effect.provenance.effectName ?? effect.name ?? effect.type,
      trophy: effect.provenance.trophyName,
    });
  }
  return null;
}

function markerForStatus(status) {
  const config = INSPECTION_CONFIG.marker;
  if (status.marker) return status.marker;
  if (status.type === "paralyzed") return { ...config.skip, code: `S${status.count ?? ""}` };
  if (status.type === "control") return config.control;
  if (status.type === "rollModifier") {
    return { ...config.rollModifier, code: status.modifier > 0 ? `+${status.modifier}` : `${status.modifier}` };
  }
  if (status.type === "nextRoll") return { ...config.rollModifier, code: status.modifier > 0 ? `N+${status.modifier}` : "N" };
  return config[status.type] ?? config.other;
}

export function inspectCell(ctx, cellId, perspectiveUnitId = null) {
  const cell = ctx.getCell(cellId);
  if (!cell) return null;
  const perspective = ctx.getUnit(perspectiveUnitId);
  const occupant = ctx.getUnit(cell.occupantId);
  const terrain = TERRAIN[cell.terrain] ?? TERRAIN.plain;
  const auras = [];
  for (const unit of Object.values(ctx.state.units)) {
    if (!unit.cellId || unit.state === "dead") continue;
    if (unit.type === "jammingDrone"
        && ctx.distance(unit.cellId, cell.id) <= INSPECTION_CONFIG.jammingRadius) {
      const hostile = perspective && unit.controllerId !== perspective.controllerId;
      auras.push({
        type: "jammingField",
        name: translate("engine.status.jammingName"),
        sourceId: unit.id,
        sourceName: ctx.getCard(unit).name,
        modifier: hostile ? INSPECTION_CONFIG.jammingEnemyModifier : 0,
        description: hostile
          ? translate("engine.status.jammingHostile", { modifier: INSPECTION_CONFIG.jammingEnemyModifier })
          : translate("engine.status.jammingFriendly"),
      });
    }
  }
  for (const effect of ctx.state.effects) {
    if (!effect.aura || effect.radius === undefined) continue;
    const source = ctx.getUnit(effect.sourceId);
    if (!source?.cellId || source.state === "dead"
        || ctx.distance(source.cellId, cell.id) > effect.radius) continue;
    auras.push({
      ...ctx.clone(effect),
      sourceName: ctx.getCard(source).name,
      description: effect.type === "noMelee"
        ? translate("engine.status.noMelee")
        : translate("engine.status.effect"),
    });
  }
  if (ctx.tileHasSwamper(cell.tileId)) {
    auras.push({
      type: "quagmire",
      name: translate("engine.status.quagmireName"),
      sourceName: translate("engine.status.swamperName"),
      description: translate("engine.status.quagmire"),
    });
  }
  const effects = occupant
    ? [...occupant.effects, ...ctx.state.effects.filter((effect) => effect.targetId === occupant.id)]
      .map(ctx.clone)
    : [];
  return {
    cellId: cell.id,
    revealed: cell.revealed,
    tileId: cell.tileId,
    terrain: cell.terrain,
    terrainName: terrain.name,
    terrainDescription: terrain.description,
    occupantId: occupant?.id ?? null,
    occupantName: occupant ? ctx.getCard(occupant).name : null,
    auras,
    effects,
    restrictions: [
      !cell.revealed ? translate("engine.cell.unrevealed") : null,
      terrain.impassable ? translate("engine.cell.impassable", { terrain: terrain.name }) : null,
      occupant ? translate("engine.cell.occupied", { unit: ctx.getCard(occupant).name }) : null,
    ].filter(Boolean),
  };
}

export function inspectUnit(ctx, unitId) {
  const unit = ctx.getUnit(unitId);
  if (!unit) return null;
  const card = ctx.getCard(unit);
  const statuses = [];
  if (unit.state === "wounded") {
    statuses.push({ type: "wounded", name: translate("engine.status.woundedName"), description: translate("engine.status.wounded") });
  }
  if (unit.state === "dead") {
    statuses.push({ type: "dead", name: translate("engine.status.deadName"), description: translate("engine.status.dead") });
  }
  if (unit.skipMarkers > 0) {
    const skipSources = (unit.skipSources ?? []).map((entry) => ({
      ...ctx.clone(entry),
      sourceName: ctx.getCard(entry.sourceId)?.name ?? null,
      provenanceText: provenanceText(entry),
    }));
    statuses.push({
      type: "paralyzed",
      count: unit.skipMarkers,
      name: `${translate("engine.status.paralyzedName")} ×${unit.skipMarkers}`,
      description: translate("engine.status.paralyzed"),
      sources: skipSources,
    });
  }
  if (ctx.state.activatedThisTurn.includes(unit.id)) {
    statuses.push({
      type: "activated",
      name: translate("engine.status.activatedName"),
      description: translate("engine.status.activated"),
    });
  }
  if (unit.cannotActRound === ctx.state.round) {
    statuses.push({
      type: "controlDelay",
      name: translate("engine.status.controlDelayName"),
      description: translate("engine.status.controlDelay"),
    });
  }
  const parasite = unit.hostOf ? ctx.getUnit(unit.hostOf) : null;
  if (parasite && parasite.state !== "dead" && parasite.embeddedIn === unit.id) {
    const controller = ctx.state.players.find((player) => player.id === parasite.ownerId);
    statuses.push({
      type: "parasitismHost",
      name: translate("engine.status.parasitismHostName"),
      sourceId: parasite.id,
      sourceName: ctx.getCard(parasite).name,
      duration: "persistent",
      provenance: { kind: "parasitism", parasiteId: parasite.id },
      description: translate("engine.status.parasitismHost", {
        parasite: ctx.getCard(parasite).name,
        controller: controller?.name ?? parasite.ownerId,
      }),
    });
  }
  const host = unit.embeddedIn ? ctx.getUnit(unit.embeddedIn) : null;
  if (host && host.state !== "dead" && host.hostOf === unit.id) {
    statuses.push({
      type: "embedded",
      name: translate("engine.status.embeddedName"),
      sourceId: host.id,
      sourceName: ctx.getCard(host).name,
      duration: "persistent",
      description: translate("engine.status.embedded", { host: ctx.getCard(host).name }),
    });
  }
  for (const effect of [...unit.effects, ...ctx.state.effects.filter((entry) => entry.targetId === unit.id)]) {
    const controlRange = effect.type === "control"
      ? ctx.controlRangeInfo(unit.id).find((entry) => entry.effectId === effect.id)
      : null;
    statuses.push({
      ...ctx.clone(effect),
      type: effect.type,
      name: effect.name ?? effect.type,
      description: controlRange ? translate("engine.status.controlRange", {
        distance: controlRange.distance,
        range: controlRange.range,
        source: controlRange.sourceName ?? effect.sourceId,
      })
        : effect.type === "noMelee" ? translate("engine.status.noMelee")
        : effect.type === "vacuum" ? translate("engine.status.vacuum")
          : effect.type === "marked" ? translate("engine.status.marked")
            : effect.type === "skip" ? translate("engine.status.skip")
              : effect.modifier
                ? translate("engine.status.modifier", {
                  modifier: `${effect.modifier > 0 ? "+" : ""}${effect.modifier}`,
                  duration: effect.duration ?? "",
                }).trim()
                : translate("engine.status.effect"),
      sourceId: effect.sourceId,
      sourceName: ctx.getCard(effect.sourceId)?.name ?? effect.sourceId,
      provenanceText: provenanceText(effect),
      durationText: durationText(effect.duration),
    });
  }
  const cell = unit.cellId ? inspectCell(ctx, unit.cellId, unit.id) : null;
  statuses.push(...(cell?.auras ?? []));
  const relationships = [];

  const hasExplicitControl = statuses.some((status) =>
    ["control", "parasitismHost"].includes(status.type));
  if (unit.controllerId !== unit.ownerId || hasExplicitControl) {
    const owner = ctx.state.players.find((player) => player.id === unit.ownerId);
    const controller = ctx.state.players.find((player) => player.id === unit.controllerId);
    relationships.push({
      type: "controller",
      name: translate("engine.relationship.controllerName"),
      description: translate("engine.relationship.controller", {
        owner: owner?.name ?? unit.ownerId,
        controller: controller?.name ?? translate("engine.log.savageProcedure"),
      }),
      ownerId: unit.ownerId,
      controllerId: unit.controllerId,
      marker: {
        code: playerLabel(ctx, unit.controllerId),
        color: "controller",
        playerId: unit.controllerId,
        priority: 2,
      },
    });
  }

  if (unit.linkId) {
    const partners = Object.values(ctx.state.units).filter((entry) =>
      entry.linkId === unit.linkId && entry.id !== unit.id);
    relationships.push({
      type: "link",
      name: translate("engine.relationship.linkName"),
      description: translate("engine.relationship.link", {
        body: unit.body ?? "?",
        partners: partners.map((entry) =>
          `${ctx.getCard(entry).name} body ${entry.body ?? "?"} (${entry.state}, ${entry.cellId ?? "off-board"})`).join(", "),
      }),
      partnerIds: partners.map((entry) => entry.id),
      marker: {
        ...INSPECTION_CONFIG.marker.link,
        code: `L${unit.body ?? ""}`,
      },
    });
  }

  if (unit.createdBy) {
    const creator = ctx.getUnit(unit.createdBy);
    relationships.push({
      type: "created",
      name: translate("engine.relationship.createdName"),
      description: translate("engine.relationship.created", {
        unit: creator ? ctx.getCard(creator).name : unit.createdBy,
        skill: unit.createdBySkillName ?? translate("engine.relationship.unknownSkill"),
      }),
      sourceId: unit.createdBy,
      provenance: unit.creationProvenance,
      marker: INSPECTION_CONFIG.marker.created,
    });
  }

  const copiedSkills = (unit.copiedSkills ?? []).map((entry) => {
    const inferredParasiteId = parasite && entry.sourceId === parasite.id ? parasite.id : null;
    const donorId = entry.copiedFromUnitId ?? inferredParasiteId;
    const donor = ctx.getUnit(donorId);
    const source = ctx.getUnit(entry.sourceId);
    const expiresPlayerId = entry.expiresBeforePlayerTurnOf
      ?? ctx.getUnit(entry.expiresBeforeActivationOf)?.controllerId
      ?? null;
    const expiresPlayer = ctx.state.players.find((player) => player.id === expiresPlayerId);
    return {
      id: entry.skill.id,
      skill: ctx.clone(entry.skill),
      sourceId: entry.sourceId,
      sourceName: source ? ctx.getCard(source).name : entry.sourceId,
      donorId,
      donorName: donor ? ctx.getCard(donor).name : null,
      grantedBySkillId: entry.grantedBySkillId ?? (inferredParasiteId ? "parasitism" : null),
      grantedBySkillName: entry.grantedBySkillName
        ?? (inferredParasiteId ? translate("skill.sporocyte.parasitism.name") : null),
      provenance: entry.provenance
        ?? (inferredParasiteId ? { kind: "parasitism", parasiteId: inferredParasiteId } : null),
      expiresBeforePlayerTurnOf: expiresPlayerId,
      expiryText: expiresPlayer
        ? translate("engine.relationship.copiedExpiry", { player: expiresPlayer.name })
        : translate("engine.relationship.copiedPersistent"),
    };
  });
  if (copiedSkills.length && !parasite) {
    relationships.push({
      type: "copiedSkills",
      name: translate("engine.relationship.copiedName"),
      description: translate("engine.relationship.copied", { count: copiedSkills.length }),
      marker: {
        ...INSPECTION_CONFIG.marker.copiedSkills,
        code: `SK${copiedSkills.length}`,
      },
    });
  }

  const pendingSavage = ctx.state.pending.find((entry) =>
    entry.type === "savageChoice" && entry.savageId === unit.id);
  if (pendingSavage) {
    const controller = ctx.state.players.find((player) => player.id === pendingSavage.controllerId);
    relationships.push({
      type: "temporaryControl",
      name: translate("engine.relationship.temporaryName"),
      description: translate("engine.relationship.temporary", {
        controller: controller?.name ?? pendingSavage.controllerId,
      }),
      controllerId: pendingSavage.controllerId,
      marker: {
        ...INSPECTION_CONFIG.marker.temporaryControl,
        code: `T${playerLabel(ctx, pendingSavage.controllerId)}`,
      },
    });
  }

  const activation = ctx.state.activation?.unitId === unit.id ? ctx.clone(ctx.state.activation) : null;
  if (activation) {
    statuses.push({
      type: "active",
      name: translate("engine.status.activeName"),
      description: translate("engine.status.active"),
      marker: { code: "▶", color: "#d8ff59", priority: 0 },
    });
  }

  const markers = [
    ...relationships.map((entry) => entry.marker).filter(Boolean),
    ...statuses
      .filter((status) => !["wounded", "dead", "embedded"].includes(status.type))
      .map(markerForStatus),
  ]
    .filter(Boolean)
    .sort((a, b) => a.priority - b.priority)
    .filter((marker, index, all) =>
      all.findIndex((entry) => entry.code === marker.code && entry.playerId === marker.playerId) === index);
  return {
    unitId: unit.id,
    name: card.name,
    state: unit.state,
    statuses,
    relationships,
    copiedSkills,
    activation,
    markers,
    trophies: ctx.trophyOptions(unit.id),
  };
}

export function inspectMovementStep(ctx, unitId, cellId, route = null) {
  const unit = ctx.getUnit(unitId);
  const cell = ctx.getCell(cellId);
  if (!unit || !cell) return { legal: false, reasons: [translate("engine.movement.unknown")] };
  const path = route?.length ? [...route] : [unit.cellId];
  let options;
  try {
    options = ctx.movementOptions(unit.id, path);
  } catch (error) {
    return { legal: false, reasons: [error.message], cell: inspectCell(ctx, cellId, unitId) };
  }
  const reasons = [];
  const last = ctx.getCell(path.at(-1));
  if (axialDistance(last, cell) !== 1) reasons.push(translate("engine.movement.adjacent"));
  if (!cell.revealed) reasons.push(translate("engine.movement.hidden"));
  if (TERRAIN[cell.terrain]?.impassable) {
    reasons.push(translate("engine.movement.impassable", { terrain: TERRAIN[cell.terrain].name }));
  }
  if (cell.occupantId) {
    reasons.push(translate("engine.movement.occupied", { unit: ctx.getCard(ctx.getUnit(cell.occupantId)).name }));
  }
  if (unit.origin === "savage" && unit.controllerId === null
      && unit.spawnTileId && cell.tileId !== unit.spawnTileId) {
    reasons.push(translate("engine.movement.savageTether"));
  }
  const cost = TERRAIN[cell.terrain]?.moveCost ?? INSPECTION_CONFIG.defaultMoveCost;
  if (cost > options.remaining) {
    reasons.push(translate("engine.movement.cost", { cost, remaining: options.remaining }));
  }
  if (!options.legalNext.includes(cell.id) && !reasons.length) {
    reasons.push(translate("engine.movement.prevented"));
  }
  return {
    legal: options.legalNext.includes(cell.id),
    reasons,
    cell: inspectCell(ctx, cellId, unitId),
  };
}
