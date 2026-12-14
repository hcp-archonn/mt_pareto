import {
  CHARACTERS,
  RACKETS,
  ROM_STAT_THRESHOLDS,
  SHOES,
  SUB_STATS,
  getEquipmentDelta,
} from '../data/marioTennisStats.js';

export const MAX_EXPLICIT_ALLOCATIONS = 6;

const CHAR_ORDER = {
  alex: 0,
  nina: 1,
  harry: 2,
  kate: 3,
};

let STATIC_TIER_CACHE = null;
const MATCH_RESULT_CACHE = new Map();
const MIN_DIST_CACHE = new Map();

function evalBarWithDelta(thresholds, score, delta) {
  const raw = score < -127 ? -127 : score > 127 ? 127 : score;
  let bar = 0;
  for (let i = 0; i < 9; i++) {
    if (raw <= thresholds[i]) break;
    bar++;
  }
  const base = bar + 1;
  if (delta === 0) return base;
  const mod = base + delta;
  return mod < 1 ? 1 : mod > 10 ? 10 : mod;
}

function getStaticTierCache() {
  if (STATIC_TIER_CACHE) return STATIC_TIER_CACHE;

  const blocks = [];
  for (const ch of CHARACTERS) {
    const th = ROM_STAT_THRESHOLDS[ch.id];
    const rList = ch.canEquip ? RACKETS : [RACKETS[0]];
    const sList = ch.canEquip ? SHOES : [SHOES[0]];
    const racketIds = rList.map((r) => r.id);
    const shoesIds = sList.map((s) => s.id);
    const levels = [];

    for (let level = 1; level <= 99; level++) {
      const tot = level - 1;

      const spinByR = racketIds.map((rId) => {
        const equip = { racket: rId, shoes: 'normal' };
        const d0 = getEquipmentDelta(ch.id, 'top', equip);
        const d1 = getEquipmentDelta(ch.id, 'slice', equip);
        const tiers = [];
        for (let p = 0; p <= tot; p++) {
          const score = 5 * p - tot;
          const v0 = evalBarWithDelta(th.top, score, d0);
          const v1 = evalBarWithDelta(th.slice, score, d1);
          const last = tiers[tiers.length - 1];
          if (last && last.v0 === v0 && last.v1 === v1) {
            last.maxP = p;
          } else {
            tiers.push({ minP: p, maxP: p, v0, v1 });
          }
        }
        return tiers;
      });

      const ctrlByR = racketIds.map((rId) => {
        const equip = { racket: rId, shoes: 'normal' };
        const d0 = getEquipmentDelta(ch.id, 'angle', equip);
        const d1 = getEquipmentDelta(ch.id, 'placement', equip);
        const tiers = [];
        for (let p = 0; p <= tot; p++) {
          const score = 5 * p - tot;
          const v0 = evalBarWithDelta(th.angle, score, d0);
          const v1 = evalBarWithDelta(th.placement, score, d1);
          const last = tiers[tiers.length - 1];
          if (last && last.v0 === v0 && last.v1 === v1) {
            last.maxP = p;
          } else {
            tiers.push({ minP: p, maxP: p, v0, v1 });
          }
        }
        return tiers;
      });

      const pwrByR = racketIds.map((rId) => {
        const equip = { racket: rId, shoes: 'normal' };
        const d0 = getEquipmentDelta(ch.id, 'serve', equip);
        const d1 = getEquipmentDelta(ch.id, 'stroke', equip);
        const d2 = getEquipmentDelta(ch.id, 'volley', equip);
        const tiers = [];
        for (let p = 0; p <= tot; p++) {
          const score = 5 * p - tot;
          const v0 = evalBarWithDelta(th.serve, score, d0);
          const v1 = evalBarWithDelta(th.stroke, score, d1);
          const v2 = evalBarWithDelta(th.volley, score, d2);
          const last = tiers[tiers.length - 1];
          if (last && last.v0 === v0 && last.v1 === v1 && last.v2 === v2) {
            last.maxP = p;
          } else {
            tiers.push({ minP: p, maxP: p, v0, v1, v2 });
          }
        }
        return tiers;
      });

      const spdByS = shoesIds.map((sId) => {
        const equip = { racket: 'normal', shoes: sId };
        const d0 = getEquipmentDelta(ch.id, 'speed', equip);
        const d1 = getEquipmentDelta(ch.id, 'dash', equip);
        const d2 = getEquipmentDelta(ch.id, 'reaction', equip);
        const d3 = getEquipmentDelta(ch.id, 'stop', equip);
        const tiers = [];
        for (let p = 0; p <= tot; p++) {
          const score = 5 * p - tot;
          const v0 = evalBarWithDelta(th.speed, score, d0);
          const v1 = evalBarWithDelta(th.dash, score, d1);
          const v2 = evalBarWithDelta(th.reaction, score, d2);
          const v3 = evalBarWithDelta(th.stop, score, d3);
          const last = tiers[tiers.length - 1];
          if (
            last &&
            last.v0 === v0 &&
            last.v1 === v1 &&
            last.v2 === v2 &&
            last.v3 === v3
          ) {
            last.maxP = p;
          } else {
            tiers.push({ minP: p, maxP: p, v0, v1, v2, v3 });
          }
        }
        return tiers;
      });

      levels.push({ level, tot, spinByR, ctrlByR, pwrByR, spdByS });
    }

    blocks.push({ characterId: ch.id, racketIds, shoesIds, levels });
  }

  STATIC_TIER_CACHE = blocks;
  return blocks;
}

function countAndSampleSimplex(tot, sMin, sMax, cMin, cMax, pMin, pMax, spMin, spMax) {
  let count = 0;
  const samples = [];
  const sLo = Math.max(sMin, tot - cMax - pMax - spMax);
  const sHi = Math.min(sMax, tot - cMin - pMin - spMin);

  for (let s = sLo; s <= sHi; s++) {
    const rem1 = tot - s;
    const cLo = Math.max(cMin, rem1 - pMax - spMax);
    const cHi = Math.min(cMax, rem1 - pMin - spMin);
    for (let c = cLo; c <= cHi; c++) {
      const rem2 = rem1 - c;
      const pLo = Math.max(pMin, rem2 - spMax);
      const pHi = Math.min(pMax, rem2 - spMin);
      if (pHi >= pLo) {
        count += pHi - pLo + 1;
        for (let p = pLo; p <= pHi && samples.length < MAX_EXPLICIT_ALLOCATIONS; p++) {
          samples.push([s, c, p, rem2 - p]);
        }
      }
    }
  }

  return { count, samples };
}

export function findStoryHeroMatches(rawSubStats) {
  const target = SUB_STATS.map((s) => rawSubStats[s.key] + 1);
  const cacheKey = target.join(',');
  const cached = MATCH_RESULT_CACHE.get(cacheKey);
  if (cached) return cached;

  const blocks = getStaticTierCache();
  let bestDist = 999;
  let rawCandidates = [];

  for (let bi = 0; bi < blocks.length; bi++) {
    const { characterId, racketIds, shoesIds, levels } = blocks[bi];

    for (let li = 0; li < levels.length; li++) {
      const { level, tot, spinByR, ctrlByR, pwrByR, spdByS } = levels[li];

      const spdDistsByS = new Array(shoesIds.length);
      const minSpdByS = new Array(shoesIds.length);
      for (let si = 0; si < shoesIds.length; si++) {
        const spt = spdByS[si];
        const ds = new Array(spt.length);
        let minD = 999;
        for (let m = 0; m < spt.length; m++) {
          const sp = spt[m];
          const d =
            Math.abs(sp.v0 - target[7]) +
            Math.abs(sp.v1 - target[8]) +
            Math.abs(sp.v2 - target[9]) +
            Math.abs(sp.v3 - target[10]);
          ds[m] = d;
          if (d < minD) minD = d;
        }
        spdDistsByS[si] = ds;
        minSpdByS[si] = minD;
      }

      for (let ri = 0; ri < racketIds.length; ri++) {
        const st = spinByR[ri];
        const ct = ctrlByR[ri];
        const pt = pwrByR[ri];

        const sD = new Array(st.length);
        let minS = 999;
        for (let i = 0; i < st.length; i++) {
          const s = st[i];
          const d = Math.abs(s.v0 - target[0]) + Math.abs(s.v1 - target[1]);
          sD[i] = d;
          if (d < minS) minS = d;
        }

        const cD = new Array(ct.length);
        let minC = 999;
        for (let j = 0; j < ct.length; j++) {
          const c = ct[j];
          const d = Math.abs(c.v0 - target[2]) + Math.abs(c.v1 - target[3]);
          cD[j] = d;
          if (d < minC) minC = d;
        }

        const pD = new Array(pt.length);
        let minP = 999;
        for (let k = 0; k < pt.length; k++) {
          const p = pt[k];
          const d =
            Math.abs(p.v0 - target[4]) +
            Math.abs(p.v1 - target[5]) +
            Math.abs(p.v2 - target[6]);
          pD[k] = d;
          if (d < minP) minP = d;
        }

        const min3Base = minS + minC + minP;

        for (let si = 0; si < shoesIds.length; si++) {
          const minSp = minSpdByS[si];
          if (min3Base + minSp > bestDist) continue;

          const spt = spdByS[si];
          const spD = spdDistsByS[si];

          for (let i = 0; i < st.length; i++) {
            const ds = sD[i];
            if (ds + minC + minP + minSp > bestDist) continue;
            const s = st[i];
            if (s.minP > tot) break;

            for (let j = 0; j < ct.length; j++) {
              const dsc = ds + cD[j];
              if (dsc + minP + minSp > bestDist) continue;
              const c = ct[j];
              if (s.minP + c.minP > tot) break;

              for (let k = 0; k < pt.length; k++) {
                const d3 = dsc + pD[k];
                if (d3 + minSp > bestDist) continue;
                const p = pt[k];
                const min3 = s.minP + c.minP + p.minP;
                if (min3 > tot) break;
                const max3 = s.maxP + c.maxP + p.maxP;

                for (let m = 0; m < spt.length; m++) {
                  const sp = spt[m];
                  if (min3 + sp.minP > tot) break;
                  if (max3 + sp.maxP < tot) continue;
                  const d = d3 + spD[m];
                  if (d > bestDist) continue;

                  const cand = {
                    characterId,
                    racketId: racketIds[ri],
                    shoesId: shoesIds[si],
                    level,
                    tot,
                    s,
                    c,
                    p,
                    sp,
                  };

                  if (d < bestDist) {
                    bestDist = d;
                    rawCandidates = [cand];
                  } else {
                    rawCandidates.push(cand);
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  let totalAllocationCount = 0;
  const matches = rawCandidates.map((cand) => {
    const subStats = [
      cand.s.v0,
      cand.s.v1,
      cand.c.v0,
      cand.c.v1,
      cand.p.v0,
      cand.p.v1,
      cand.p.v2,
      cand.sp.v0,
      cand.sp.v1,
      cand.sp.v2,
      cand.sp.v3,
    ];
    const diffs = subStats.map((v, idx) => v - target[idx]);
    const simplex = countAndSampleSimplex(
      cand.tot,
      cand.s.minP,
      cand.s.maxP,
      cand.c.minP,
      cand.c.maxP,
      cand.p.minP,
      cand.p.maxP,
      cand.sp.minP,
      cand.sp.maxP,
    );
    totalAllocationCount += simplex.count;

    return {
      id: `${cand.characterId}-${cand.racketId}-${cand.shoesId}-lv${cand.level}-${cand.s.minP}-${cand.c.minP}-${cand.p.minP}-${cand.sp.minP}`,
      characterId: cand.characterId,
      racketId: cand.racketId,
      shoesId: cand.shoesId,
      level: cand.level,
      distance: bestDist,
      subStats,
      diffs,
      ranges: {
        spin: [cand.s.minP, cand.s.maxP],
        control: [cand.c.minP, cand.c.maxP],
        power: [cand.p.minP, cand.p.maxP],
        speed: [cand.sp.minP, cand.sp.maxP],
      },
      allocationCount: simplex.count,
      sampleAllocations: simplex.samples,
    };
  });

  matches.sort(
    (a, b) =>
      a.level - b.level ||
      (a.racketId === 'normal' ? 0 : 1) - (b.racketId === 'normal' ? 0 : 1) ||
      (a.shoesId === 'normal' ? 0 : 1) - (b.shoesId === 'normal' ? 0 : 1) ||
      CHAR_ORDER[a.characterId] - CHAR_ORDER[b.characterId] ||
      a.racketId.localeCompare(b.racketId) ||
      a.shoesId.localeCompare(b.shoesId),
  );

  const result = {
    targetVector: target,
    minDistance: bestDist,
    isExact: bestDist === 0,
    matches,
    totalAllocationCount,
  };

  MATCH_RESULT_CACHE.set(cacheKey, result);
  MIN_DIST_CACHE.set(cacheKey, bestDist);
  return result;
}

export function getMinStoryHeroL1Distance(rawSubStats) {
  const target = SUB_STATS.map((s) => rawSubStats[s.key] + 1);
  const cacheKey = target.join(',');
  const fullCached = MATCH_RESULT_CACHE.get(cacheKey);
  if (fullCached) return fullCached.minDistance;
  const cachedDist = MIN_DIST_CACHE.get(cacheKey);
  if (cachedDist !== undefined) return cachedDist;

  const blocks = getStaticTierCache();
  let bestDist = 999;

  for (let bi = 0; bi < blocks.length; bi++) {
    const { racketIds, shoesIds, levels } = blocks[bi];

    for (let li = 0; li < levels.length; li++) {
      const { tot, spinByR, ctrlByR, pwrByR, spdByS } = levels[li];

      const spdDistsByS = new Array(shoesIds.length);
      const minSpdByS = new Array(shoesIds.length);
      for (let si = 0; si < shoesIds.length; si++) {
        const spt = spdByS[si];
        const ds = new Array(spt.length);
        let minD = 999;
        for (let m = 0; m < spt.length; m++) {
          const sp = spt[m];
          const d =
            Math.abs(sp.v0 - target[7]) +
            Math.abs(sp.v1 - target[8]) +
            Math.abs(sp.v2 - target[9]) +
            Math.abs(sp.v3 - target[10]);
          ds[m] = d;
          if (d < minD) minD = d;
        }
        spdDistsByS[si] = ds;
        minSpdByS[si] = minD;
      }

      for (let ri = 0; ri < racketIds.length; ri++) {
        const st = spinByR[ri];
        const ct = ctrlByR[ri];
        const pt = pwrByR[ri];

        const sD = new Array(st.length);
        let minS = 999;
        for (let i = 0; i < st.length; i++) {
          const s = st[i];
          const d = Math.abs(s.v0 - target[0]) + Math.abs(s.v1 - target[1]);
          sD[i] = d;
          if (d < minS) minS = d;
        }

        const cD = new Array(ct.length);
        let minC = 999;
        for (let j = 0; j < ct.length; j++) {
          const c = ct[j];
          const d = Math.abs(c.v0 - target[2]) + Math.abs(c.v1 - target[3]);
          cD[j] = d;
          if (d < minC) minC = d;
        }

        const pD = new Array(pt.length);
        let minP = 999;
        for (let k = 0; k < pt.length; k++) {
          const p = pt[k];
          const d =
            Math.abs(p.v0 - target[4]) +
            Math.abs(p.v1 - target[5]) +
            Math.abs(p.v2 - target[6]);
          pD[k] = d;
          if (d < minP) minP = d;
        }

        const min3Base = minS + minC + minP;

        for (let si = 0; si < shoesIds.length; si++) {
          const minSp = minSpdByS[si];
          if (min3Base + minSp >= bestDist) continue;

          const spt = spdByS[si];
          const spD = spdDistsByS[si];

          for (let i = 0; i < st.length; i++) {
            const ds = sD[i];
            if (ds + minC + minP + minSp >= bestDist) continue;
            const s = st[i];
            if (s.minP > tot) break;

            for (let j = 0; j < ct.length; j++) {
              const dsc = ds + cD[j];
              if (dsc + minP + minSp >= bestDist) continue;
              const c = ct[j];
              if (s.minP + c.minP > tot) break;

              for (let k = 0; k < pt.length; k++) {
                const d3 = dsc + pD[k];
                if (d3 + minSp >= bestDist) continue;
                const p = pt[k];
                const min3 = s.minP + c.minP + p.minP;
                if (min3 > tot) break;
                const max3 = s.maxP + c.maxP + p.maxP;

                for (let m = 0; m < spt.length; m++) {
                  const sp = spt[m];
                  if (min3 + sp.minP > tot) break;
                  if (max3 + sp.maxP < tot) continue;
                  const d = d3 + spD[m];
                  if (d < bestDist) {
                    bestDist = d;
                    if (bestDist === 0) {
                      MIN_DIST_CACHE.set(cacheKey, 0);
                      return 0;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  MIN_DIST_CACHE.set(cacheKey, bestDist);
  return bestDist;
}
