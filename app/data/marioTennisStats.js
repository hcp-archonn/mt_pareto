export const DEFAULT_EQUIPMENT = {
  racket: 'normal',
  shoes: 'normal',
};

export const RACKETS = [
  {
    id: 'normal',
    name: 'Normal Racket',
    shortName: 'Normal',
    summary: 'No modifiers',
    deltas: {},
  },
  {
    id: 'large',
    name: 'Large Racket',
    shortName: 'Large',
    summary: 'Angle +2, Placement +1 | Top −2, Slice −2, Serve −1, Stroke −1',
    deltas: { top: -2, slice: -2, serve: -1, stroke: -1, angle: 2, placement: 1 },
  },
  {
    id: 'small',
    name: 'Small Racket',
    shortName: 'Small',
    summary: 'Serve +2, Top +1, Slice +1, Stroke +1 | Angle −2, Placement −2',
    deltas: { top: 1, slice: 1, serve: 2, stroke: 1, angle: -2, placement: -2 },
  },
  {
    id: 'iron',
    name: 'Iron Racket',
    shortName: 'Iron',
    summary: 'Serve −2, Stroke −2, Volley −2 (training gear)',
    deltas: { serve: -2, stroke: -2, volley: -2 },
  },
  {
    id: 'gold',
    name: 'Gold Racket',
    shortName: 'Gold',
    summary: 'Serve +2, Stroke +2 | Volley −1, Angle −1',
    deltas: { serve: 2, stroke: 2, volley: -1, angle: -1 },
  },
  {
    id: 'silver',
    name: 'Silver Racket',
    shortName: 'Silver',
    summary: 'Volley +3, Angle +1, Placement +1 | Serve −1, Stroke −1',
    deltas: { serve: -1, stroke: -1, volley: 3, angle: 1, placement: 1 },
  },
  {
    id: 'drive',
    name: 'Drive Racket',
    shortName: 'Drive',
    summary: 'Top +3 | Serve −2, Stroke −2',
    deltas: { top: 3, serve: -2, stroke: -2 },
  },
];

export const SHOES = [
  {
    id: 'normal',
    name: 'Normal Shoes',
    shortName: 'Normal',
    summary: 'No modifiers',
    deltas: {},
  },
  {
    id: 'iron',
    name: 'Iron Shoes',
    shortName: 'Iron',
    summary: 'Speed −2, Dash −2, Reaction −2, Stop −2 (training gear)',
    deltas: { speed: -2, dash: -2, reaction: -2, stop: -2 },
  },
  {
    id: 'light',
    name: 'Light Shoes',
    shortName: 'Light',
    summary: 'Speed +2, Dash +2 | Reaction −2, Stop −2',
    deltas: { speed: 2, dash: 2, reaction: -2, stop: -2 },
  },
];

export const RACKET_MAP = {
  normal: RACKETS[0],
  large: RACKETS[1],
  small: RACKETS[2],
  iron: RACKETS[3],
  gold: RACKETS[4],
  silver: RACKETS[5],
  drive: RACKETS[6],
};

export const SHOES_MAP = {
  normal: SHOES[0],
  iron: SHOES[1],
  light: SHOES[2],
};

export const DEFAULT_AVAILABLE_EQUIPMENT = {
  rackets: RACKETS.map((r) => r.id),
  shoes: SHOES.map((s) => s.id),
};

export function normalizeAvailableEquipment(avail) {
  if (!avail) return DEFAULT_AVAILABLE_EQUIPMENT;
  const racketSet = new Set(avail.rackets);
  const shoesSet = new Set(avail.shoes);
  return {
    rackets: RACKETS.map((r) => r.id).filter((id) => racketSet.has(id)),
    shoes: SHOES.map((s) => s.id).filter((id) => shoesSet.has(id)),
  };
}

export function getAvailableEquipmentKey(avail) {
  const norm = normalizeAvailableEquipment(avail);
  return `${norm.rackets.join(',')}|${norm.shoes.join(',')}`;
}

export const STAT_CATEGORIES = [
  {
    id: 'spin',
    label: 'Spin',
    shortLabel: 'SPN',
    colorHex: '#16A34A',
    bgTintHex: '#ECFDF3',
    borderHex: '#86EFAC',
    subStatKeys: ['top', 'slice'],
    maxSum: 20,
  },
  {
    id: 'control',
    label: 'Control',
    shortLabel: 'CTR',
    colorHex: '#2563EB',
    bgTintHex: '#EFF6FF',
    borderHex: '#93C5FD',
    subStatKeys: ['angle', 'placement'],
    maxSum: 20,
  },
  {
    id: 'power',
    label: 'Power',
    shortLabel: 'PWR',
    colorHex: '#DC2626',
    bgTintHex: '#FEF2F2',
    borderHex: '#FCA5A5',
    subStatKeys: ['serve', 'stroke', 'volley'],
    maxSum: 30,
  },
  {
    id: 'speed',
    label: 'Speed',
    shortLabel: 'SPD',
    colorHex: '#D97706',
    bgTintHex: '#FFFBEB',
    borderHex: '#FCD34D',
    subStatKeys: ['speed', 'dash', 'reaction', 'stop'],
    maxSum: 40,
  },
];

export const SUB_STATS = [
  { key: 'top', label: 'Top', category: 'spin', description: 'Topspin arc and forward bounce kick (A shot)' },
  { key: 'slice', label: 'Slice', category: 'spin', description: 'Underspin curve and low-skidding bounce (B shot)' },
  { key: 'angle', label: 'Angle', category: 'control', description: 'Sharpness of cross-court sideline angles' },
  { key: 'placement', label: 'Placement', category: 'control', description: 'Precision near court lines and deep corners' },
  { key: 'serve', label: 'Serve', category: 'power', description: 'Velocity and pushback on service' },
  { key: 'stroke', label: 'Stroke', category: 'power', description: 'Velocity on baseline groundstrokes' },
  { key: 'volley', label: 'Volley', category: 'power', description: 'Punch on mid-air net interceptions' },
  { key: 'speed', label: 'Speed', category: 'speed', description: 'Maximum baseline running velocity' },
  { key: 'dash', label: 'Dash', category: 'speed', description: 'Diving lunge reach and recovery burst' },
  { key: 'reaction', label: 'Reaction', category: 'speed', description: 'Initial acceleration toward incoming balls' },
  { key: 'stop', label: 'Stop', category: 'speed', description: 'Braking control to plant feet without sliding' },
];

export const CHARACTERS = [
  {
    id: 'alex',
    name: 'Alex',
    role: 'Academy Protagonist',
    partner: 'Harry',
    canEquip: true,
    styleNote: 'Strong opening Stroke & Dash with the earliest Spin cap (Lv 9) and balanced 28-pt Lv 99 caps elsewhere.',
    accentHex: '#1D4ED8',
    baseSubStats: {
      top: 1,
      slice: 1,
      angle: 1,
      placement: 1,
      serve: 1,
      stroke: 2,
      volley: 1,
      speed: 1,
      dash: 3,
      reaction: 1,
      stop: 1,
    },
    maxThresholds: {
      spin: 31,
      control: 41,
      power: 39,
      speed: 39,
    },
    lv99CapPoints: {
      spin: 26,
      control: 28,
      power: 28,
      speed: 28,
    },
  },
  {
    id: 'harry',
    name: 'Harry',
    role: 'Doubles Partner',
    partner: 'Alex',
    canEquip: false,
    styleNote: 'Highest baseline Serve power (3) and strong opening across categories, but demands 33 pts to cap Speed.',
    accentHex: '#B91C1C',
    baseSubStats: {
      top: 2,
      slice: 1,
      angle: 2,
      placement: 1,
      serve: 3,
      stroke: 1,
      volley: 1,
      speed: 2,
      dash: 1,
      reaction: 1,
      stop: 1,
    },
    maxThresholds: {
      spin: 43,
      control: 45,
      power: 48,
      speed: 66,
    },
    lv99CapPoints: {
      spin: 29,
      control: 29,
      power: 30,
      speed: 33,
    },
  },
  {
    id: 'nina',
    name: 'Nina',
    role: 'Academy Protagonist',
    partner: 'Kate',
    canEquip: true,
    styleNote: 'Lowest total Lv 99 cap requirement (109 pts), making her the easiest character to push toward 4-stat balance.',
    accentHex: '#15803D',
    baseSubStats: {
      top: 1,
      slice: 1,
      angle: 1,
      placement: 2,
      serve: 1,
      stroke: 1,
      volley: 1,
      speed: 1,
      dash: 1,
      reaction: 2,
      stop: 1,
    },
    maxThresholds: {
      spin: 35,
      control: 32,
      power: 43,
      speed: 36,
    },
    lv99CapPoints: {
      spin: 27,
      control: 26,
      power: 29,
      speed: 27,
    },
  },
  {
    id: 'kate',
    name: 'Kate',
    role: 'Doubles Partner',
    partner: 'Nina',
    canEquip: false,
    styleNote: 'Starts with sharpest Angle (3) and Slice/Serve/Dash bonuses, requiring high investment to cap Control & Speed.',
    accentHex: '#B45309',
    baseSubStats: {
      top: 1,
      slice: 2,
      angle: 3,
      placement: 1,
      serve: 2,
      stroke: 1,
      volley: 1,
      speed: 1,
      dash: 2,
      reaction: 1,
      stop: 1,
    },
    maxThresholds: {
      spin: 43,
      control: 49,
      power: 47,
      speed: 49,
    },
    lv99CapPoints: {
      spin: 29,
      control: 30,
      power: 29,
      speed: 30,
    },
  },
];

export const CHARACTER_MAP = {
  alex: CHARACTERS[0],
  harry: CHARACTERS[1],
  nina: CHARACTERS[2],
  kate: CHARACTERS[3],
};

export const FRONTIER_SCOPES = [
  {
    id: 'alex',
    name: 'Alex',
    shortName: 'Alex',
    roleLabel: 'Academy Protagonist · Partner: Harry',
    memberIds: ['alex'],
    isCombined: false,
    canEquip: true,
    description: CHARACTERS[0].styleNote,
  },
  {
    id: 'harry',
    name: 'Harry',
    shortName: 'Harry',
    roleLabel: 'Doubles Partner · Partner: Alex',
    memberIds: ['harry'],
    isCombined: false,
    canEquip: false,
    description: CHARACTERS[1].styleNote,
  },
  {
    id: 'nina',
    name: 'Nina',
    shortName: 'Nina',
    roleLabel: 'Academy Protagonist · Partner: Kate',
    memberIds: ['nina'],
    isCombined: false,
    canEquip: true,
    description: CHARACTERS[2].styleNote,
  },
  {
    id: 'kate',
    name: 'Kate',
    shortName: 'Kate',
    roleLabel: 'Doubles Partner · Partner: Nina',
    memberIds: ['kate'],
    isCombined: false,
    canEquip: false,
    description: CHARACTERS[3].styleNote,
  },
  {
    id: 'alex_nina',
    name: 'Alex + Nina',
    shortName: 'Alex + Nina',
    roleLabel: 'Main Character Pool',
    memberIds: ['alex', 'nina'],
    isCombined: true,
    canEquip: true,
    description:
      'Combines all Alex and Nina builds across every racket and shoe loadout so either protagonist can dominate the other.',
  },
  {
    id: 'harry_kate',
    name: 'Harry + Kate',
    shortName: 'Harry + Kate',
    roleLabel: 'Doubles Partner Pool',
    memberIds: ['harry', 'kate'],
    isCombined: true,
    canEquip: false,
    description:
      'Combines all Harry and Kate builds (base stats only) so either doubles partner can dominate the other.',
  },
  {
    id: 'all_chars',
    name: 'All 4 Characters',
    shortName: 'All 4',
    roleLabel: 'Full Roster Pool (Alex, Nina, Harry & Kate)',
    memberIds: ['alex', 'nina', 'harry', 'kate'],
    isCombined: true,
    canEquip: true,
    description:
      'Combines every build across all four characters and equipment loadouts to compare main characters directly against doubles partners.',
  },
];

export const FRONTIER_SCOPE_MAP = {
  alex: FRONTIER_SCOPES[0],
  harry: FRONTIER_SCOPES[1],
  nina: FRONTIER_SCOPES[2],
  kate: FRONTIER_SCOPES[3],
  alex_nina: FRONTIER_SCOPES[4],
  harry_kate: FRONTIER_SCOPES[5],
  all_chars: FRONTIER_SCOPES[6],
};

export function getCombinedScopeForCharacter(characterId) {
  return characterId === 'alex' || characterId === 'nina'
    ? 'alex_nina'
    : 'harry_kate';
}

export function isTrivialThreeMaxBuild(categoryAvgs) {
  const avgs = [
    categoryAvgs.spin,
    categoryAvgs.control,
    categoryAvgs.power,
    categoryAvgs.speed,
  ];
  const tens = avgs.filter((a) => a === 10).length;
  const ones = avgs.filter((a) => a === 1).length;
  return tens === 3 && ones === 1;
}

const CRITICAL_PARTNER_VECTORS = {
  95: [
    [8, 9, 2, 1, 9, 8, 9, 8, 8, 8, 9],
    [7, 8, 2, 1, 9, 9, 10, 8, 8, 8, 9],
    [7, 8, 2, 1, 8, 7, 8, 9, 10, 9, 10],
    [6, 7, 2, 1, 9, 8, 9, 9, 10, 9, 10],
    [7, 8, 2, 1, 10, 9, 10, 7, 8, 7, 8],
    [8, 9, 2, 1, 10, 9, 10, 6, 7, 6, 7],
    [6, 7, 2, 1, 10, 9, 10, 8, 8, 8, 9],
    [5, 6, 2, 1, 10, 10, 10, 8, 9, 8, 9],
    [6, 7, 3, 1, 9, 8, 9, 8, 8, 8, 9],
    [4, 6, 2, 1, 10, 9, 10, 9, 9, 9, 9],
    [3, 5, 5, 3, 9, 8, 9, 8, 8, 8, 9],
    [7, 5, 9, 8, 10, 9, 8, 2, 1, 1, 1],
    [6, 5, 10, 10, 9, 8, 7, 2, 1, 1, 1],
    [3, 5, 2, 1, 10, 9, 10, 9, 10, 9, 10],
    [3, 5, 3, 1, 9, 8, 9, 9, 10, 9, 10],
    [3, 5, 4, 2, 10, 9, 10, 7, 8, 7, 8],
    [4, 6, 3, 1, 10, 9, 10, 7, 8, 7, 8],
    [5, 3, 10, 9, 10, 9, 9, 2, 1, 1, 1],
    [2, 4, 2, 1, 10, 10, 10, 9, 10, 9, 10],
    [1, 2, 5, 3, 10, 10, 10, 8, 9, 8, 9],
    [3, 5, 3, 1, 10, 9, 10, 8, 8, 8, 9],
    [4, 2, 10, 10, 10, 9, 9, 2, 1, 1, 1],
    [2, 4, 3, 1, 10, 10, 10, 8, 9, 8, 9],
    [2, 3, 4, 2, 10, 9, 10, 8, 8, 8, 9],
    [1, 2, 3, 2, 10, 10, 10, 9, 9, 9, 10],
    [1, 2, 3, 1, 10, 10, 10, 9, 10, 9, 10],
  ],
  97: [
    [8, 9, 2, 1, 9, 8, 9, 8, 8, 8, 9],
    [7, 8, 2, 1, 9, 9, 10, 8, 8, 8, 9],
    [8, 6, 9, 8, 10, 9, 8, 2, 1, 1, 1],
    [7, 5, 9, 8, 10, 9, 8, 3, 2, 2, 1],
    [7, 5, 10, 10, 9, 8, 7, 2, 1, 1, 1],
    [8, 6, 10, 9, 8, 6, 6, 3, 2, 2, 1],
    [6, 4, 10, 10, 9, 8, 7, 3, 2, 2, 1],
    [3, 5, 5, 3, 9, 8, 9, 8, 8, 8, 9],
    [1, 2, 4, 2, 10, 9, 10, 9, 9, 9, 10],
  ],
  98: [
    [8, 9, 2, 1, 9, 8, 9, 8, 8, 8, 9],
    [8, 6, 9, 8, 10, 9, 8, 2, 1, 1, 1],
    [7, 5, 9, 8, 10, 9, 8, 3, 2, 2, 1],
    [1, 2, 4, 2, 10, 10, 10, 9, 9, 9, 10],
  ],
  99: [
    [8, 6, 9, 8, 10, 9, 8, 2, 1, 1, 1],
    [1, 2, 6, 5, 10, 10, 10, 8, 9, 8, 9],
    [5, 3, 10, 10, 10, 9, 9, 2, 1, 1, 1],
    [1, 2, 4, 2, 10, 10, 10, 9, 10, 9, 10],
  ],
};

function isVectorDominatedByMains(vec, endLevel, avail) {
  const start = Math.max(1, endLevel - 3);
  const mainChars = ['alex', 'nina'];

  for (const c of mainChars) {
    for (let lv = start; lv <= endLevel; lv++) {
      const tot = lv - 1;
      for (const r of avail.rackets) {
        let pSpin = 999;
        for (let p = 0; p <= tot; p++) {
          const v = getExactCategorySubStats(c, 'spin', 5 * p - tot, {
            racket: r,
            shoes: 'normal',
          });
          if (v[0] >= vec[0] && v[1] >= vec[1]) {
            pSpin = p;
            break;
          }
        }
        if (pSpin > tot) continue;

        let pCtrl = 999;
        for (let p = 0; p <= tot - pSpin; p++) {
          const v = getExactCategorySubStats(c, 'control', 5 * p - tot, {
            racket: r,
            shoes: 'normal',
          });
          if (v[0] >= vec[2] && v[1] >= vec[3]) {
            pCtrl = p;
            break;
          }
        }
        if (pSpin + pCtrl > tot) continue;

        let pPwr = 999;
        for (let p = 0; p <= tot - pSpin - pCtrl; p++) {
          const v = getExactCategorySubStats(c, 'power', 5 * p - tot, {
            racket: r,
            shoes: 'normal',
          });
          if (v[0] >= vec[4] && v[1] >= vec[5] && v[2] >= vec[6]) {
            pPwr = p;
            break;
          }
        }
        if (pSpin + pCtrl + pPwr > tot) continue;

        for (const s of avail.shoes) {
          for (let p = 0; p <= tot - pSpin - pCtrl - pPwr; p++) {
            const v = getExactCategorySubStats(c, 'speed', 5 * p - tot, {
              racket: 'normal',
              shoes: s,
            });
            if (
              v[0] >= vec[7] &&
              v[1] >= vec[8] &&
              v[2] >= vec[9] &&
              v[3] >= vec[10]
            ) {
              return true;
            }
          }
        }
      }
    }
  }
  return false;
}

function formatLevelWindowLabel(endLevel) {
  const start = Math.max(1, endLevel - 3);
  return start === endLevel ? 'Lv 1' : `Lv ${start}–${endLevel}`;
}

function formatEndLevelRuns(endLevels) {
  if (endLevels.length === 0) return 'None';
  if (endLevels.length === 99) return 'All ranges (Lv 1..96–99)';
  const runs = [];
  for (const lv of endLevels) {
    const last = runs[runs.length - 1];
    if (last && last.end + 1 === lv) {
      last.end = lv;
    } else {
      runs.push({ start: lv, end: lv });
    }
  }
  return runs
    .map((r) =>
      r.start === r.end
        ? formatLevelWindowLabel(r.start)
        : `${formatLevelWindowLabel(r.start)}..${formatLevelWindowLabel(r.end)}`,
    )
    .join(', ');
}

const VIABILITY_CACHE = new Map();

export function getAllCharsPartnerViabilitySummary(availableEquipment) {
  const norm = normalizeAvailableEquipment(availableEquipment);
  const key = getAvailableEquipmentKey(norm);
  const cached = VIABILITY_CACHE.get(key);
  if (cached) return cached;

  const byEndLevel = {};
  for (let end = 1; end <= 99; end++) {
    byEndLevel[end] = true;
  }

  if (norm.rackets.includes('normal') && norm.shoes.includes('normal')) {
    for (const crit of [95, 97, 98, 99]) {
      const vectors = CRITICAL_PARTNER_VECTORS[crit];
      byEndLevel[crit] = vectors.some(
        (vec) => !isVectorDominatedByMains(vec, crit, norm),
      );
    }
  }

  const viableEnds = [];
  const dominatedEnds = [];
  const segments = [];

  for (let end = 1; end <= 99; end++) {
    const viable = byEndLevel[end];
    if (viable) viableEnds.push(end);
    else dominatedEnds.push(end);

    const startPct = end === 1 ? 0 : ((end - 0.5 - 1) / 98) * 100;
    const endPct = end === 99 ? 100 : ((end + 0.5 - 1) / 98) * 100;
    const last = segments[segments.length - 1];
    if (last && last.viable === viable) {
      last.endPct = endPct;
    } else {
      segments.push({ startPct, endPct, viable });
    }
  }

  const stops = segments
    .map((seg) => {
      const color = seg.viable ? '#16a34a' : '#dc2626';
      return `${color} ${seg.startPct.toFixed(3)}%, ${color} ${seg.endPct.toFixed(3)}%`;
    })
    .join(', ');

  const summary = {
    byEndLevel,
    gradientCss: `linear-gradient(to right, ${stops})`,
    viableLabel: formatEndLevelRuns(viableEnds),
    dominatedLabel: formatEndLevelRuns(dominatedEnds),
  };

  VIABILITY_CACHE.set(key, summary);
  return summary;
}

export function hasNonTrivialPartnerOnAllCharsFrontier(
  endLevel,
  availableEquipment,
) {
  const clamped = Math.max(1, Math.min(99, Math.floor(endLevel)));
  return getAllCharsPartnerViabilitySummary(availableEquipment).byEndLevel[clamped];
}

export const ROM_STAT_THRESHOLDS = {
  alex: {
    top: [2, 5, 8, 11, 13, 16, 19, 23, 28],
    slice: [4, 7, 10, 13, 15, 18, 21, 25, 30],
    angle: [3, 8, 11, 14, 18, 21, 25, 31, 37],
    placement: [4, 9, 13, 16, 20, 23, 28, 33, 40],
    serve: [3, 8, 11, 15, 18, 22, 26, 31, 38],
    stroke: [-3, 2, 6, 9, 13, 17, 21, 27, 34],
    volley: [2, 7, 11, 14, 18, 21, 26, 31, 38],
    speed: [2, 5, 8, 10, 12, 15, 18, 21, 26],
    dash: [-6, -2, 1, 4, 7, 10, 14, 18, 24],
    reaction: [4, 7, 10, 13, 15, 18, 21, 25, 30],
    stop: [3, 8, 11, 15, 18, 22, 26, 31, 38],
  },
  harry: {
    top: [-3, 2, 6, 10, 14, 18, 23, 29, 36],
    slice: [2, 8, 12, 16, 20, 24, 29, 35, 42],
    angle: [-2, 4, 8, 13, 17, 21, 27, 33, 41],
    placement: [3, 9, 13, 17, 21, 25, 30, 36, 44],
    serve: [-8, -2, 3, 8, 12, 17, 23, 29, 38],
    stroke: [1, 7, 11, 15, 19, 24, 29, 35, 43],
    volley: [3, 9, 14, 18, 22, 27, 32, 39, 47],
    speed: [-4, 3, 9, 14, 19, 24, 31, 38, 48],
    dash: [2, 9, 14, 19, 24, 29, 35, 43, 52],
    reaction: [3, 9, 13, 17, 21, 26, 31, 37, 45],
    stop: [6, 14, 20, 26, 32, 38, 45, 54, 65],
  },
  nina: {
    top: [4, 8, 11, 14, 17, 20, 24, 28, 34],
    slice: [3, 7, 9, 12, 15, 17, 21, 25, 30],
    angle: [2, 6, 9, 12, 15, 17, 21, 25, 31],
    placement: [-3, 1, 4, 7, 10, 13, 17, 21, 27],
    serve: [5, 10, 14, 17, 21, 25, 29, 35, 42],
    stroke: [3, 7, 10, 13, 16, 20, 23, 28, 34],
    volley: [2, 6, 9, 12, 15, 18, 22, 26, 32],
    speed: [3, 6, 9, 12, 14, 17, 20, 24, 29],
    dash: [4, 7, 9, 11, 13, 16, 18, 22, 26],
    reaction: [-4, 1, 5, 9, 13, 16, 21, 27, 34],
    stop: [2, 6, 10, 13, 16, 20, 24, 29, 35],
  },
  kate: {
    top: [2, 8, 12, 16, 20, 24, 29, 35, 42],
    slice: [-4, 2, 6, 10, 14, 19, 24, 30, 38],
    angle: [-10, -2, 4, 10, 16, 21, 29, 37, 48],
    placement: [2, 8, 12, 16, 20, 24, 29, 35, 42],
    serve: [-2, 4, 9, 14, 18, 23, 29, 35, 44],
    stroke: [4, 10, 14, 18, 22, 27, 32, 38, 46],
    volley: [2, 7, 11, 15, 19, 22, 27, 33, 40],
    speed: [3, 9, 14, 18, 22, 27, 32, 39, 47],
    dash: [-3, 4, 9, 13, 18, 23, 29, 36, 45],
    reaction: [4, 10, 15, 19, 23, 28, 33, 40, 48],
    stop: [6, 11, 15, 18, 22, 25, 30, 35, 42],
  },
};

export function normalizeEquipmentForCharacter(characterId, equipment) {
  if (!CHARACTER_MAP[characterId].canEquip || !equipment) {
    return DEFAULT_EQUIPMENT;
  }
  return {
    racket: equipment.racket,
    shoes: equipment.shoes,
  };
}

export function getEquipmentDelta(characterId, subStatKey, equipment) {
  const normalized = normalizeEquipmentForCharacter(characterId, equipment);
  const racketDelta = RACKET_MAP[normalized.racket].deltas[subStatKey] ?? 0;
  const shoesDelta = SHOES_MAP[normalized.shoes].deltas[subStatKey] ?? 0;
  return racketDelta + shoesDelta;
}

export function hasNonDefaultEquipment(characterId, equipment) {
  const normalized = normalizeEquipmentForCharacter(characterId, equipment);
  return normalized.racket !== 'normal' || normalized.shoes !== 'normal';
}

export function formatEquipmentLabel(characterId, equipment) {
  const normalized = normalizeEquipmentForCharacter(characterId, equipment);
  if (normalized.racket === 'normal' && normalized.shoes === 'normal') {
    return 'Unequipped (Normal)';
  }
  const parts = [];
  if (normalized.racket !== 'normal') {
    parts.push(RACKET_MAP[normalized.racket].name);
  }
  if (normalized.shoes !== 'normal') {
    parts.push(SHOES_MAP[normalized.shoes].name);
  }
  return parts.join(' · ');
}

export function evaluateExactSubStat(characterId, subStatKey, score, equipment) {
  const raw = Math.max(-127, Math.min(127, score));
  const thresholds = ROM_STAT_THRESHOLDS[characterId][subStatKey];
  let bar = 0;
  for (let i = 0; i < 9; i++) {
    if (raw <= thresholds[i]) break;
    bar++;
  }
  const baseDisplay = bar + 1;
  const delta = getEquipmentDelta(characterId, subStatKey, equipment);
  if (delta === 0) return baseDisplay;
  return Math.max(1, Math.min(10, baseDisplay + delta));
}

export function getExactSubStatsTuple(characterId, score, equipment) {
  return SUB_STATS.map((sub) =>
    evaluateExactSubStat(characterId, sub.key, score, equipment),
  );
}

export function getExactCategorySubStats(characterId, categoryId, score, equipment) {
  const cat = STAT_CATEGORIES.find((c) => c.id === categoryId);
  return cat.subStatKeys.map((key) =>
    evaluateExactSubStat(characterId, key, score, equipment),
  );
}
