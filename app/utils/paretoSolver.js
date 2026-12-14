import {
  CHARACTER_MAP,
  DEFAULT_EQUIPMENT,
  FRONTIER_SCOPE_MAP,
  RACKETS,
  SHOES,
  SUB_STATS,
  getAvailableEquipmentKey,
  getExactCategorySubStats,
  normalizeAvailableEquipment,
  normalizeEquipmentForCharacter,
} from '../data/marioTennisStats.js';

function getCategorySubStats(characterId, categoryId, score, equipment) {
  return getExactCategorySubStats(characterId, categoryId, score, equipment);
}

function packSubStatsKey(s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10) {
  return (
    s0 +
    s1 * 16 +
    s2 * 256 +
    s3 * 4096 +
    s4 * 65536 +
    s5 * 1048576 +
    (s6 + s7 * 16 + s8 * 256 + s9 * 4096 + s10 * 65536) * 16777216
  );
}

const FRONTIER_CACHE = new Map();
const SCOPE_FRONTIER_CACHE = new Map();
const MAX_FRONTIER_CACHE_ENTRIES = 200;

function setBoundedFrontierCache(cache, key, value) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= MAX_FRONTIER_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, value);
}

const CHARACTER_ORDER = {
  alex: 0,
  nina: 1,
  harry: 2,
  kate: 3,
};

export function computeParetoFrontier(
  characterId,
  endLevel,
  availableEquipment,
  onProgress,
) {
  const clampedEnd = Math.max(1, Math.min(99, endLevel));
  const profile = CHARACTER_MAP[characterId];
  const normAvail = profile.canEquip
    ? normalizeAvailableEquipment(availableEquipment)
    : null;
  const equipKey = normAvail ? getAvailableEquipmentKey(normAvail) : 'base';
  const cacheKey = `${characterId}-${clampedEnd}-${equipKey}`;
  const cached = FRONTIER_CACHE.get(cacheKey);
  if (cached) {
    if (onProgress) onProgress(100, `Loaded ${profile.name}`);
    return cached;
  }

  const startLevel = Math.max(1, clampedEnd - 3);
  const racketList = normAvail
    ? RACKETS.filter((r) => normAvail.rackets.includes(r.id))
    : [RACKETS[0]];
  const shoesList = normAvail
    ? SHOES.filter((s) => normAvail.shoes.includes(s.id))
    : [SHOES[0]];

  const levelCache = [];

  for (let level = startLevel; level <= clampedEnd; level++) {
    const totalPts = level - 1;

    const spinByR = racketList.map((r) => {
      const equip = { racket: r.id, shoes: 'normal' };
      const tiers = [];
      for (let p = 0; p <= totalPts; p++) {
        const vals = getCategorySubStats(characterId, 'spin', 5 * p - totalPts, equip);
        const last = tiers[tiers.length - 1];
        if (last && last.v0 === vals[0] && last.v1 === vals[1]) {
          last.maxP = p;
        } else {
          tiers.push({ minP: p, maxP: p, v0: vals[0], v1: vals[1], sum: vals[0] + vals[1] });
        }
      }
      return tiers;
    });

    const ctrlByR = racketList.map((r) => {
      const equip = { racket: r.id, shoes: 'normal' };
      const tiers = [];
      for (let p = 0; p <= totalPts; p++) {
        const vals = getCategorySubStats(characterId, 'control', 5 * p - totalPts, equip);
        const last = tiers[tiers.length - 1];
        if (last && last.v0 === vals[0] && last.v1 === vals[1]) {
          last.maxP = p;
        } else {
          tiers.push({ minP: p, maxP: p, v0: vals[0], v1: vals[1], sum: vals[0] + vals[1] });
        }
      }
      return tiers;
    });

    const pwrByR = racketList.map((r) => {
      const equip = { racket: r.id, shoes: 'normal' };
      const tiers = [];
      for (let p = 0; p <= totalPts; p++) {
        const vals = getCategorySubStats(characterId, 'power', 5 * p - totalPts, equip);
        const last = tiers[tiers.length - 1];
        if (last && last.v0 === vals[0] && last.v1 === vals[1] && last.v2 === vals[2]) {
          last.maxP = p;
        } else {
          tiers.push({
            minP: p,
            maxP: p,
            v0: vals[0],
            v1: vals[1],
            v2: vals[2],
            sum: vals[0] + vals[1] + vals[2],
          });
        }
      }
      return tiers;
    });

    const spdByS = shoesList.map((s) => {
      const equip = { racket: 'normal', shoes: s.id };
      const tiers = [];
      for (let p = 0; p <= totalPts; p++) {
        const vals = getCategorySubStats(characterId, 'speed', 5 * p - totalPts, equip);
        const last = tiers[tiers.length - 1];
        if (
          last &&
          last.v0 === vals[0] &&
          last.v1 === vals[1] &&
          last.v2 === vals[2] &&
          last.v3 === vals[3]
        ) {
          last.maxP = p;
        } else {
          tiers.push({
            minP: p,
            maxP: p,
            v0: vals[0],
            v1: vals[1],
            v2: vals[2],
            v3: vals[3],
            sum: vals[0] + vals[1] + vals[2] + vals[3],
          });
        }
      }
      return tiers;
    });

    levelCache.push({ level, totalPts, spinByR, ctrlByR, pwrByR, spdByS });
  }

  const jointMap = new Map();
  let totalUniqueStates = 0;
  const totalLoadouts = Math.max(1, racketList.length * shoesList.length);
  let completedLoadouts = 0;

  if (onProgress) {
    onProgress(5, `Evaluating ${profile.name} equipment loadouts...`);
  }

  for (let rIdx = 0; rIdx < racketList.length; rIdx++) {
    for (let sIdx = 0; sIdx < shoesList.length; sIdx++) {
      const equip = {
        racket: racketList[rIdx].id,
        shoes: shoesList[sIdx].id,
      };
      const gearMap = new Map();

      for (let lIdx = 0; lIdx < levelCache.length; lIdx++) {
        const lc = levelCache[lIdx];
        const { level, totalPts } = lc;
        const spinTiers = lc.spinByR[rIdx];
        const ctrlTiers = lc.ctrlByR[rIdx];
        const pwrTiers = lc.pwrByR[rIdx];
        const spdTiers = lc.spdByS[sIdx];

        for (let i = 0; i < spinTiers.length; i++) {
          const s = spinTiers[i];
          if (s.minP > totalPts) break;

          for (let j = 0; j < ctrlTiers.length; j++) {
            const c = ctrlTiers[j];
            if (s.minP + c.minP > totalPts) break;

            for (let k = 0; k < pwrTiers.length; k++) {
              const p = pwrTiers[k];
              const usedMin3 = s.minP + c.minP + p.minP;
              if (usedMin3 > totalPts) break;
              const usedMax3 = s.maxP + c.maxP + p.maxP;

              for (let m = 0; m < spdTiers.length; m++) {
                const sp = spdTiers[m];
                const sumMin = usedMin3 + sp.minP;
                if (sumMin > totalPts) break;
                if (usedMax3 + sp.maxP < totalPts) continue;

                const key = packSubStatsKey(
                  s.v0,
                  s.v1,
                  c.v0,
                  c.v1,
                  p.v0,
                  p.v1,
                  p.v2,
                  sp.v0,
                  sp.v1,
                  sp.v2,
                  sp.v3,
                );

                const existing = gearMap.get(key);
                if (existing && existing.alsoAtLevels.includes(level)) {
                  continue;
                }

                let slack = totalPts - sumMin;
                const addSpin = Math.min(slack, s.maxP - s.minP);
                slack -= addSpin;
                const addCtrl = Math.min(slack, c.maxP - c.minP);
                slack -= addCtrl;
                const addPwr = Math.min(slack, p.maxP - p.minP);
                slack -= addPwr;
                const addSpd = Math.min(slack, sp.maxP - sp.minP);

                const pSpin = s.minP + addSpin;
                const pCtrl = c.minP + addCtrl;
                const pPwr = p.minP + addPwr;
                const pSpd = sp.minP + addSpd;

                const levelAlloc = {
                  level,
                  points: {
                    spin: pSpin,
                    control: pCtrl,
                    power: pPwr,
                    speed: pSpd,
                  },
                  scores: {
                    spin: 5 * pSpin - totalPts,
                    control: 5 * pCtrl - totalPts,
                    power: 5 * pPwr - totalPts,
                    speed: 5 * pSpd - totalPts,
                  },
                };

                if (existing) {
                  existing.alsoAtLevels.push(level);
                  existing.levelAllocations.push(levelAlloc);
                  continue;
                }

                gearMap.set(key, {
                  key,
                  level,
                  alsoAtLevels: [level],
                  levelAllocations: [levelAlloc],
                  equipment: equip,
                  pSpin,
                  pCtrl,
                  pPwr,
                  pSpd,
                  s0: s.v0,
                  s1: s.v1,
                  s2: c.v0,
                  s3: c.v1,
                  s4: p.v0,
                  s5: p.v1,
                  s6: p.v2,
                  s7: sp.v0,
                  s8: sp.v1,
                  s9: sp.v2,
                  s10: sp.v3,
                  spinSum: s.sum,
                  ctrlSum: c.sum,
                  pwrSum: p.sum,
                  spdSum: sp.sum,
                  balancedTotal: s.sum / 2 + c.sum / 2 + p.sum / 3 + sp.sum / 4,
                });
              }
            }
          }
        }
      }

      totalUniqueStates += gearMap.size;

      const cands = Array.from(gearMap.values()).sort(
        (a, b) =>
          b.balancedTotal - a.balancedTotal ||
          b.spinSum + b.ctrlSum + b.pwrSum + b.spdSum -
            (a.spinSum + a.ctrlSum + a.pwrSum + a.spdSum) ||
          a.level - b.level,
      );

      const gearFrontier = [];
      for (let i = 0; i < cands.length; i++) {
        const c = cands[i];
        let dominated = false;
        for (let j = 0; j < gearFrontier.length; j++) {
          const f = gearFrontier[j];
          if (
            f.s0 >= c.s0 &&
            f.s1 >= c.s1 &&
            f.s2 >= c.s2 &&
            f.s3 >= c.s3 &&
            f.s4 >= c.s4 &&
            f.s5 >= c.s5 &&
            f.s6 >= c.s6 &&
            f.s7 >= c.s7 &&
            f.s8 >= c.s8 &&
            f.s9 >= c.s9 &&
            f.s10 >= c.s10
          ) {
            dominated = true;
            break;
          }
        }
        if (!dominated) {
          gearFrontier.push(c);
          const primaryAlloc = c.levelAllocations[0];
          const variant = {
            characterId,
            equipment: c.equipment,
            level: c.level,
            alsoAtLevels: c.alsoAtLevels,
            points: primaryAlloc.points,
            scores: primaryAlloc.scores,
            levelAllocations: c.levelAllocations,
          };

          const jointEntry = jointMap.get(c.key);
          if (!jointEntry) {
            jointMap.set(c.key, {
              key: c.key,
              s0: c.s0,
              s1: c.s1,
              s2: c.s2,
              s3: c.s3,
              s4: c.s4,
              s5: c.s5,
              s6: c.s6,
              s7: c.s7,
              s8: c.s8,
              s9: c.s9,
              s10: c.s10,
              spinSum: c.spinSum,
              ctrlSum: c.ctrlSum,
              pwrSum: c.pwrSum,
              spdSum: c.spdSum,
              balancedTotal: c.balancedTotal,
              variants: [variant],
            });
          } else {
            jointEntry.variants.push(variant);
          }
        }
      }

      completedLoadouts++;
      if (onProgress) {
        const pct = 10 + Math.round((completedLoadouts / totalLoadouts) * 70);
        onProgress(
          pct,
          `Evaluating ${profile.name} (${completedLoadouts}/${totalLoadouts} loadouts)...`,
        );
      }
    }
  }

  if (onProgress) {
    onProgress(85, `Pruning ${profile.name} Pareto frontier...`);
  }

  const allCandidates = Array.from(jointMap.values()).sort((a, b) => {
    const balDiff = b.balancedTotal - a.balancedTotal;
    if (balDiff !== 0) return balDiff;
    const sumDiff =
      b.spinSum + b.ctrlSum + b.pwrSum + b.spdSum -
      (a.spinSum + a.ctrlSum + a.pwrSum + a.spdSum);
    if (sumDiff !== 0) return sumDiff;
    return a.variants[0].level - b.variants[0].level;
  });

  const jointFrontier = [];
  for (let i = 0; i < allCandidates.length; i++) {
    const c = allCandidates[i];
    let dominated = false;
    for (let j = 0; j < jointFrontier.length; j++) {
      const f = jointFrontier[j];
      if (
        f.s0 >= c.s0 &&
        f.s1 >= c.s1 &&
        f.s2 >= c.s2 &&
        f.s3 >= c.s3 &&
        f.s4 >= c.s4 &&
        f.s5 >= c.s5 &&
        f.s6 >= c.s6 &&
        f.s7 >= c.s7 &&
        f.s8 >= c.s8 &&
        f.s9 >= c.s9 &&
        f.s10 >= c.s10
      ) {
        dominated = true;
        break;
      }
    }
    if (!dominated) {
      jointFrontier.push(c);
    }
  }

  const builds = jointFrontier.map((item) => {
    const sortedVariants = [...item.variants].sort(
      (a, b) =>
        a.level - b.level ||
        (a.equipment.racket === 'normal' ? 0 : 1) -
          (b.equipment.racket === 'normal' ? 0 : 1) ||
        (a.equipment.shoes === 'normal' ? 0 : 1) -
          (b.equipment.shoes === 'normal' ? 0 : 1),
    );
    const primary = sortedVariants[0];
    const totalStats = item.spinSum + item.ctrlSum + item.pwrSum + item.spdSum;

    return {
      id: `${profile.id}-${primary.equipment.racket}-${primary.equipment.shoes}-${primary.level}-${primary.points.spin}-${primary.points.control}-${primary.points.power}-${primary.points.speed}`,
      characterId,
      equipment: primary.equipment,
      level: primary.level,
      alsoAtLevels: primary.alsoAtLevels,
      points: primary.points,
      scores: primary.scores,
      variants: sortedVariants,
      subStats: {
        top: item.s0,
        slice: item.s1,
        angle: item.s2,
        placement: item.s3,
        serve: item.s4,
        stroke: item.s5,
        volley: item.s6,
        speed: item.s7,
        dash: item.s8,
        reaction: item.s9,
        stop: item.s10,
      },
      categorySums: {
        spin: item.spinSum,
        control: item.ctrlSum,
        power: item.pwrSum,
        speed: item.spdSum,
      },
      categoryAvgs: {
        spin: item.spinSum / 2,
        control: item.ctrlSum / 2,
        power: item.pwrSum / 3,
        speed: item.spdSum / 4,
      },
      totalStats,
      balancedTotal: item.balancedTotal,
    };
  });

  const result = {
    scopeId: characterId,
    characterId,
    startLevel,
    endLevel: clampedEnd,
    evaluatedUniqueStates: totalUniqueStates,
    builds,
  };

  setBoundedFrontierCache(FRONTIER_CACHE, cacheKey, result);
  return result;
}

export function computeScopeFrontier(
  scopeId,
  endLevel,
  availableEquipment,
  onProgress,
) {
  const clampedEnd = Math.max(1, Math.min(99, endLevel));
  const scopeMeta = FRONTIER_SCOPE_MAP[scopeId];
  if (!scopeMeta.isCombined) {
    return computeParetoFrontier(
      scopeMeta.memberIds[0],
      clampedEnd,
      availableEquipment,
      onProgress,
    );
  }

  const equipKey = scopeMeta.canEquip
    ? getAvailableEquipmentKey(availableEquipment)
    : 'base';
  const cacheKey = `${scopeId}-${clampedEnd}-${equipKey}`;
  const cached = SCOPE_FRONTIER_CACHE.get(cacheKey);
  if (cached) {
    if (onProgress) onProgress(100, `Loaded ${scopeMeta.name}`);
    return cached;
  }

  const startLevel = Math.max(1, clampedEnd - 3);
  const memberCount = scopeMeta.memberIds.length;
  const memberFrontiers = scopeMeta.memberIds.map((memberId, idx) => {
    const memberName = CHARACTER_MAP[memberId].name;
    return computeParetoFrontier(
      memberId,
      clampedEnd,
      availableEquipment,
      onProgress
        ? (subPct, subMsg) => {
            const base = (idx / memberCount) * 75;
            const span = 75 / memberCount;
            onProgress(
              Math.round(base + (subPct / 100) * span),
              `${memberName} (${idx + 1}/${memberCount}): ${subMsg}`,
            );
          }
        : undefined,
    );
  });

  if (onProgress) {
    onProgress(80, `Merging ${scopeMeta.name} Pareto frontier...`);
  }

  let evaluatedUniqueStates = 0;
  const mergedMap = new Map();

  for (const mf of memberFrontiers) {
    evaluatedUniqueStates += mf.evaluatedUniqueStates;
    for (const b of mf.builds) {
      const bs = b.subStats;
      const key = packSubStatsKey(
        bs.top,
        bs.slice,
        bs.angle,
        bs.placement,
        bs.serve,
        bs.stroke,
        bs.volley,
        bs.speed,
        bs.dash,
        bs.reaction,
        bs.stop,
      );
      const existing = mergedMap.get(key);
      if (!existing) {
        mergedMap.set(key, {
          ref: b,
          variants: [...b.variants],
          s0: bs.top,
          s1: bs.slice,
          s2: bs.angle,
          s3: bs.placement,
          s4: bs.serve,
          s5: bs.stroke,
          s6: bs.volley,
          s7: bs.speed,
          s8: bs.dash,
          s9: bs.reaction,
          s10: bs.stop,
        });
      } else {
        existing.variants.push(...b.variants);
      }
    }
  }

  const candidates = Array.from(mergedMap.values()).sort(
    (a, b) =>
      b.ref.balancedTotal - a.ref.balancedTotal ||
      b.ref.totalStats - a.ref.totalStats ||
      a.ref.level - b.ref.level,
  );

  const surviving = [];
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const c0 = c.s0;
    const c1 = c.s1;
    const c2 = c.s2;
    const c3 = c.s3;
    const c4 = c.s4;
    const c5 = c.s5;
    const c6 = c.s6;
    const c7 = c.s7;
    const c8 = c.s8;
    const c9 = c.s9;
    const c10 = c.s10;
    let dominated = false;
    for (let j = 0; j < surviving.length; j++) {
      const f = surviving[j];
      if (
        f.s0 >= c0 &&
        f.s1 >= c1 &&
        f.s2 >= c2 &&
        f.s3 >= c3 &&
        f.s4 >= c4 &&
        f.s5 >= c5 &&
        f.s6 >= c6 &&
        f.s7 >= c7 &&
        f.s8 >= c8 &&
        f.s9 >= c9 &&
        f.s10 >= c10
      ) {
        dominated = true;
        break;
      }
    }
    if (!dominated) {
      surviving.push(c);
    }
  }

  if (onProgress) {
    onProgress(96, 'Finalizing optimal builds...');
  }

  const builds = surviving.map(({ ref, variants }) => {
    const sortedVariants = [...variants].sort(
      (a, b) =>
        a.level - b.level ||
        (a.equipment.racket === 'normal' ? 0 : 1) -
          (b.equipment.racket === 'normal' ? 0 : 1) ||
        (a.equipment.shoes === 'normal' ? 0 : 1) -
          (b.equipment.shoes === 'normal' ? 0 : 1) ||
        CHARACTER_ORDER[a.characterId] - CHARACTER_ORDER[b.characterId],
    );
    const primary = sortedVariants[0];

    return {
      ...ref,
      id: `${primary.characterId}-${primary.equipment.racket}-${primary.equipment.shoes}-${primary.level}-${primary.points.spin}-${primary.points.control}-${primary.points.power}-${primary.points.speed}`,
      characterId: primary.characterId,
      equipment: primary.equipment,
      level: primary.level,
      alsoAtLevels: primary.alsoAtLevels,
      points: primary.points,
      scores: primary.scores,
      variants: sortedVariants,
    };
  });

  const result = {
    scopeId,
    characterId: scopeMeta.memberIds[0],
    startLevel,
    endLevel: clampedEnd,
    evaluatedUniqueStates,
    builds,
  };

  setBoundedFrontierCache(SCOPE_FRONTIER_CACHE, cacheKey, result);
  return result;
}

export function resolveBuildForFilters(
  build,
  characterFilter,
  racketFilter,
  shoesFilter,
  levelFilter = 'all',
) {
  if (
    characterFilter === 'all' &&
    racketFilter === 'all' &&
    shoesFilter === 'all' &&
    levelFilter === 'all'
  ) {
    return build;
  }
  const matchingVariants = build.variants.filter(
    (v) =>
      (characterFilter === 'all' || v.characterId === characterFilter) &&
      (racketFilter === 'all' || v.equipment.racket === racketFilter) &&
      (shoesFilter === 'all' || v.equipment.shoes === shoesFilter) &&
      (levelFilter === 'all' || v.alsoAtLevels.includes(levelFilter)),
  );
  if (matchingVariants.length === 0) return null;

  let match = matchingVariants[0];
  if (levelFilter !== 'all' && matchingVariants.length > 1) {
    match = [...matchingVariants].sort(
      (a, b) =>
        (a.equipment.racket === 'normal' ? 0 : 1) -
          (b.equipment.racket === 'normal' ? 0 : 1) ||
        (a.equipment.shoes === 'normal' ? 0 : 1) -
          (b.equipment.shoes === 'normal' ? 0 : 1) ||
        a.level - b.level ||
        CHARACTER_ORDER[a.characterId] - CHARACTER_ORDER[b.characterId],
    )[0];
  }

  const levelAlloc =
    levelFilter === 'all'
      ? null
      : (match.levelAllocations.find((la) => la.level === levelFilter) ?? null);
  const resolvedLevel = levelAlloc ? levelAlloc.level : match.level;
  const resolvedPoints = levelAlloc ? levelAlloc.points : match.points;
  const resolvedScores = levelAlloc ? levelAlloc.scores : match.scores;

  if (
    match.characterId === build.characterId &&
    match.equipment.racket === build.equipment.racket &&
    match.equipment.shoes === build.equipment.shoes &&
    resolvedLevel === build.level
  ) {
    return build;
  }
  return {
    ...build,
    id: `${match.characterId}-${match.equipment.racket}-${match.equipment.shoes}-${resolvedLevel}-${resolvedPoints.spin}-${resolvedPoints.control}-${resolvedPoints.power}-${resolvedPoints.speed}`,
    characterId: match.characterId,
    equipment: match.equipment,
    level: resolvedLevel,
    alsoAtLevels: match.alsoAtLevels,
    points: resolvedPoints,
    scores: resolvedScores,
  };
}

export function resolveBuildForEquipmentFilter(build, racketFilter, shoesFilter) {
  return resolveBuildForFilters(build, 'all', racketFilter, shoesFilter);
}

export function getSubStatLabelList() {
  return SUB_STATS;
}

export function getValidRangesForLevel(level) {
  const clampedLevel = Math.max(1, Math.min(99, Math.floor(level)));
  const minEnd = clampedLevel;
  const maxEnd = Math.min(99, clampedLevel + 3);
  const ranges = [];
  for (let end = minEnd; end <= maxEnd; end++) {
    ranges.push({ startLevel: Math.max(1, end - 3), endLevel: end });
  }
  return ranges;
}

export function evaluateBuildAtLevel(
  characterId,
  level,
  points,
  equipment = DEFAULT_EQUIPMENT,
) {
  const normEquip = normalizeEquipmentForCharacter(characterId, equipment);
  const totalPts = level - 1;
  const scores = {
    spin: 5 * points.spin - totalPts,
    control: 5 * points.control - totalPts,
    power: 5 * points.power - totalPts,
    speed: 5 * points.speed - totalPts,
  };

  const spinVals = getCategorySubStats(characterId, 'spin', scores.spin, normEquip);
  const ctrlVals = getCategorySubStats(characterId, 'control', scores.control, normEquip);
  const pwrVals = getCategorySubStats(characterId, 'power', scores.power, normEquip);
  const spdVals = getCategorySubStats(characterId, 'speed', scores.speed, normEquip);

  const subStats = {
    top: spinVals[0],
    slice: spinVals[1],
    angle: ctrlVals[0],
    placement: ctrlVals[1],
    serve: pwrVals[0],
    stroke: pwrVals[1],
    volley: pwrVals[2],
    speed: spdVals[0],
    dash: spdVals[1],
    reaction: spdVals[2],
    stop: spdVals[3],
  };

  const spinSum = spinVals[0] + spinVals[1];
  const ctrlSum = ctrlVals[0] + ctrlVals[1];
  const pwrSum = pwrVals[0] + pwrVals[1] + pwrVals[2];
  const spdSum = spdVals[0] + spdVals[1] + spdVals[2] + spdVals[3];

  const spinAvg = spinSum / 2;
  const ctrlAvg = ctrlSum / 2;
  const pwrAvg = pwrSum / 3;
  const spdAvg = spdSum / 4;

  const variant = {
    characterId,
    equipment: normEquip,
    level,
    alsoAtLevels: [level],
    points: { ...points },
    scores,
    levelAllocations: [
      {
        level,
        points: { ...points },
        scores,
      },
    ],
  };

  return {
    id: `custom-${characterId}-${normEquip.racket}-${normEquip.shoes}-${level}-${points.spin}-${points.control}-${points.power}-${points.speed}`,
    characterId,
    equipment: normEquip,
    level,
    alsoAtLevels: [level],
    points: { ...points },
    scores,
    variants: [variant],
    subStats,
    categorySums: {
      spin: spinSum,
      control: ctrlSum,
      power: pwrSum,
      speed: spdSum,
    },
    categoryAvgs: {
      spin: spinAvg,
      control: ctrlAvg,
      power: pwrAvg,
      speed: spdAvg,
    },
    totalStats: spinSum + ctrlSum + pwrSum + spdSum,
    balancedTotal: spinAvg + ctrlAvg + pwrAvg + spdAvg,
  };
}

function strictlyDominates(a, b) {
  let hasStrictlyGreater = false;
  for (let i = 0; i < SUB_STATS.length; i++) {
    const key = SUB_STATS[i].key;
    const va = a.subStats[key];
    const vb = b.subStats[key];
    if (va < vb) return false;
    if (va > vb) hasStrictlyGreater = true;
  }
  return hasStrictlyGreater;
}

function hasIdenticalSubStats(a, b) {
  for (let i = 0; i < SUB_STATS.length; i++) {
    const key = SUB_STATS[i].key;
    if (a.subStats[key] !== b.subStats[key]) return false;
  }
  return true;
}

export function checkCustomBuildAgainstFrontier(
  characterId,
  level,
  points,
  equipment = DEFAULT_EQUIPMENT,
  frontier,
  availableEquipment,
) {
  const normEquip = normalizeEquipmentForCharacter(characterId, equipment);
  const scopeMeta = FRONTIER_SCOPE_MAP[frontier.scopeId];
  const rangeStart = frontier.startLevel;
  const rangeEnd = frontier.endLevel;
  const requiredPts = level - 1;

  const charProfile = CHARACTER_MAP[characterId];
  const normAvail = normalizeAvailableEquipment(availableEquipment);
  const isGearAvailable =
    !charProfile.canEquip ||
    (normAvail.rackets.includes(normEquip.racket) &&
      normAvail.shoes.includes(normEquip.shoes));
  const isCandidateInFrontier =
    scopeMeta.memberIds.includes(characterId) &&
    level >= rangeStart &&
    level <= rangeEnd &&
    isGearAvailable;

  if (!Number.isInteger(level) || level < 1 || level > 99) {
    return {
      isValid: false,
      validationError: 'Level must be a whole number between 1 and 99.',
      characterId,
      targetScopeId: frontier.scopeId,
      equipment: normEquip,
      level,
      rangeStart,
      rangeEnd,
      isCandidateInFrontier,
      customBuild: null,
      isOnFrontier: false,
      matchingFrontierBuild: null,
      dominatingBuilds: [],
    };
  }

  const vals = [points.spin, points.control, points.power, points.speed];
  if (vals.some((v) => !Number.isInteger(v) || v < 0)) {
    return {
      isValid: false,
      validationError: 'All four stat group allocations must be non-negative whole numbers.',
      characterId,
      targetScopeId: frontier.scopeId,
      equipment: normEquip,
      level,
      rangeStart,
      rangeEnd,
      isCandidateInFrontier,
      customBuild: null,
      isOnFrontier: false,
      matchingFrontierBuild: null,
      dominatingBuilds: [],
    };
  }

  const spentSum = points.spin + points.control + points.power + points.speed;
  if (spentSum !== requiredPts) {
    const diff = requiredPts - spentSum;
    return {
      isValid: false,
      validationError:
        diff > 0
          ? `Allocations sum to ${spentSum}, which is ${diff} point${diff === 1 ? '' : 's'} short of ${requiredPts} (Level − 1).`
          : `Allocations sum to ${spentSum}, which exceeds ${requiredPts} (Level − 1) by ${Math.abs(diff)} point${Math.abs(diff) === 1 ? '' : 's'}.`,
      characterId,
      targetScopeId: frontier.scopeId,
      equipment: normEquip,
      level,
      rangeStart,
      rangeEnd,
      isCandidateInFrontier,
      customBuild: null,
      isOnFrontier: false,
      matchingFrontierBuild: null,
      dominatingBuilds: [],
    };
  }

  const customBuild = evaluateBuildAtLevel(characterId, level, points, normEquip);

  const dominatingBuilds = frontier.builds.filter((f) =>
    strictlyDominates(f, customBuild),
  );
  const rawMatch =
    dominatingBuilds.length === 0
      ? (frontier.builds.find((f) => hasIdenticalSubStats(f, customBuild)) ?? null)
      : null;

  const matchingFrontierBuild = rawMatch
    ? (resolveBuildForFilters(rawMatch, characterId, normEquip.racket, normEquip.shoes) ??
      resolveBuildForFilters(rawMatch, characterId, 'all', 'all') ??
      rawMatch)
    : null;

  return {
    isValid: true,
    validationError: null,
    characterId,
    targetScopeId: frontier.scopeId,
    equipment: normEquip,
    level,
    rangeStart,
    rangeEnd,
    isCandidateInFrontier,
    customBuild,
    isOnFrontier: dominatingBuilds.length === 0,
    matchingFrontierBuild,
    dominatingBuilds,
  };
}
