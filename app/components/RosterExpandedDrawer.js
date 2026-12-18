import { useMemo, useState } from 'preact/hooks';
import { html } from '../html.js';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Columns3,
  SlidersHorizontal,
} from './Icons.js';
import {
  CHARACTER_MAP,
  RACKET_MAP,
  SHOES_MAP,
  STAT_CATEGORIES,
  SUB_STATS,
} from '../data/marioTennisStats.js';
import {
  AI_STRATEGY_DESCRIPTIONS,
  ENGINE_STAT_TABLES,
  ROSTER_BASELINE,
  decodeShotTraits,
} from '../data/rosterCharacters.js';
import {
  CHARACTER_PORTRAIT_16,
  RACKET_ICON,
  SHOES_ICON,
  getRosterPortraitUrl,
} from '../data/gbcAssets.js';
import { evaluateBuildAtLevel } from '../utils/paretoSolver.js';
import {
  MAX_EXPLICIT_ALLOCATIONS,
  findStoryHeroMatches,
} from '../utils/rosterMatcher.js';
import { GbcStatScreen } from './GbcStatScreen.js';

const INITIAL_MATCH_LIMIT = 20;

const SHORT_SUBSTAT_LABELS = {
  top: 'Top',
  slice: 'Slc',
  angle: 'Ang',
  placement: 'Plc',
  serve: 'Srv',
  stroke: 'Str',
  volley: 'Vol',
  speed: 'Spd',
  dash: 'Dsh',
  reaction: 'Rct',
  stop: 'Stp',
};

const STORY_HERO_ID_BY_ROM_ID = {
  0: 'alex',
  1: 'nina',
  2: 'harry',
  3: 'kate',
};

function formatHex4(val) {
  return '$' + val.toString(16).padStart(4, '0');
}

function formatRangeOrValue(range) {
  return range[0] === range[1] ? `${range[0]}` : `${range[0]}–${range[1]}`;
}

function formatPct(val, base) {
  return Math.round((val / base) * 100);
}

export function RosterExpandedDrawer({
  char,
  oneBasedScale,
  hideRomRefs,
  pinnedIds = [],
  onTogglePin,
  onSetAsCustom,
}) {
  const [showAllMatches, setShowAllMatches] = useState(false);
  const [sortBy, setSortBy] = useState('level');
  const [sortDir, setSortDir] = useState('asc');

  const traits = decodeShotTraits(char.shotTraits);
  const offset = oneBasedScale ? 1 : 0;
  const portrait24 = getRosterPortraitUrl(char.id, char.name, 24);
  const storyHeroId = STORY_HERO_ID_BY_ROM_ID[char.id];

  const uiSubStats = useMemo(() => {
    const map = {};
    for (const s of SUB_STATS) {
      map[s.key] = char.rawSubStats[s.key] + 1;
    }
    return map;
  }, [char.rawSubStats]);

  const uiSubStatSum = useMemo(() => {
    let sum = 0;
    for (const s of SUB_STATS) sum += char.rawSubStats[s.key] + 1;
    return sum;
  }, [char.rawSubStats]);

  const uiBalancedTotal = useMemo(() => {
    let total = 0;
    for (const cat of STAT_CATEGORIES) {
      let catSum = 0;
      for (const k of cat.subStatKeys) catSum += char.rawSubStats[k] + 1;
      total += catSum / cat.subStatKeys.length;
    }
    return total;
  }, [char.rawSubStats]);

  const matchResult = useMemo(
    () => findStoryHeroMatches(char.rawSubStats),
    [char.rawSubStats],
  );

  const enrichedMatches = useMemo(
    () =>
      matchResult.matches.map((m, origIdx) => ({
        ...m,
        origIdx,
        netDiff: m.diffs.reduce((sum, d) => sum + d, 0),
      })),
    [matchResult.matches],
  );

  const sortedMatches = useMemo(() => {
    const mult = sortDir === 'asc' ? 1 : -1;
    const subIdx = SUB_STATS.findIndex((s) => s.key === sortBy);
    return [...enrichedMatches].sort((a, b) => {
      let diff = 0;
      if (sortBy === 'hero') {
        diff = CHARACTER_MAP[a.characterId].name.localeCompare(
          CHARACTER_MAP[b.characterId].name,
        );
      } else if (sortBy === 'level') {
        diff = a.level - b.level;
      } else if (sortBy === 'netDiff') {
        diff = a.netDiff - b.netDiff;
      } else if (subIdx !== -1) {
        diff = a.subStats[subIdx] - b.subStats[subIdx];
        if (diff === 0) diff = a.netDiff - b.netDiff;
      }
      if (diff !== 0) return diff * mult;
      return a.origIdx - b.origIdx;
    });
  }, [enrichedMatches, sortBy, sortDir]);

  const handleChangeSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'hero' || field === 'level' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (field) => {
    if (sortBy !== field) return null;
    return sortDir === 'asc'
      ? html`<${ArrowUp} className="icon-xs sort-arrow" aria-hidden="true" />`
      : html`<${ArrowDown} className="icon-xs sort-arrow" aria-hidden="true" />`;
  };

  const visibleMatches = useMemo(
    () =>
      showAllMatches
        ? sortedMatches
        : sortedMatches.slice(0, INITIAL_MATCH_LIMIT),
    [sortedMatches, showAllMatches],
  );

  const visibleMatchBuilds = useMemo(
    () =>
      visibleMatches.map((m) => {
        const ptsArr = m.sampleAllocations[0] ?? [0, 0, 0, 0];
        const pts = {
          spin: ptsArr[0],
          control: ptsArr[1],
          power: ptsArr[2],
          speed: ptsArr[3],
        };
        return {
          ...evaluateBuildAtLevel(m.characterId, m.level, pts, {
            racket: m.racketId,
            shoes: m.shoesId,
          }),
          id: m.id,
        };
      }),
    [visibleMatches],
  );

  const adjReachHeight = char.reachH - 16;
  const smashLaunchSpeed = char.smashJump + 0x0200;
  const rawSpeed = Math.max(0, Math.min(9, char.rawSubStats.speed));
  const rawDepthSpeed = Math.max(
    0,
    Math.min(9, char.rawSubStats.speed + char.speedBonus),
  );
  const rawDash = Math.max(0, Math.min(9, char.rawSubStats.dash));
  const rawStop = Math.max(0, Math.min(9, char.rawSubStats.stop));
  const rawReaction = Math.max(0, Math.min(9, char.rawSubStats.reaction));
  const rawAngle = Math.max(0, Math.min(9, char.rawSubStats.angle));
  const rawPlacement = Math.max(0, Math.min(9, char.rawSubStats.placement));
  const stratInfo = AI_STRATEGY_DESCRIPTIONS[char.strategy] ?? {
    label: String(char.strategy),
    detail: 'Custom strategy',
  };

  const plainStratLabel = stratInfo.label.replace(/^\d+\s*·\s*/, '');

  const resolvedDisplayName = hideRomRefs ? char.plainName : char.name;
  const resolvedRoleLabel = hideRomRefs
    ? char.plainRoleLabel
    : char.roleLabel;
  const cleanUnlockText =
    char.unlockCondition && hideRomRefs
      ? char.unlockCondition
          .replace(/\s*\(\$[0-9a-f]+\)/gi, '')
          .replace(/\s*sets\s+FLAG_[A-Z0-9_]+\s*\(\d+\)\s*&\s*/g, ' ')
          .replace(/FLAG_[A-Z0-9_]+\s*\(\d+\)\s*&\s*/g, '')
          .replace(/\(Omitted from [^)]+\)/g, '')
          .replace(/\s{2,}/g, ' ')
          .trim()
      : char.unlockCondition;
  const cleanPartnerText =
    char.doublesPartner && hideRomRefs
      ? char.doublesPartner
          .replace(/\$[0-9a-f]+\s*(?:·\s*)?/gi, '')
          .replace(/\s*\(\)/g, '')
          .trim()
      : char.doublesPartner;
  const cleanIdentityText = hideRomRefs
    ? char.identityTarget.replace(/\s*\(\$[0-9a-f]+[^)]*\)/gi, '').trim()
    : char.identityTarget;

  const fixedBuild = useMemo(
    () => ({
      id: `roster-${char.id}`,
      isFixed: true,
      rosterCharId: char.id,
      characterId: storyHeroId ?? null,
      displayName: char.name,
      plainDisplayName: char.plainName,
      portraitSrc: portrait24.src,
      level: 1,
      fixedLevelLabel: char.isDynamicHero ? 'Lv1' : char.hexId,
      canEquip: false,
      points: char.isDynamicHero
        ? { spin: 0, control: 0, power: 0, speed: 0 }
        : undefined,
      subStats: uiSubStats,
      balancedTotal: uiBalancedTotal,
      bottomSummaryRight: `SUM ${uiSubStatSum}/110`,
    }),
    [
      char.id,
      char.name,
      char.plainName,
      char.isDynamicHero,
      char.hexId,
      storyHeroId,
      portrait24.src,
      uiSubStats,
      uiBalancedTotal,
      uiSubStatSum,
    ],
  );

  const isFixedPinned = pinnedIds.includes(fixedBuild.id);
  const fixedPinDisabled = !isFixedPinned && pinnedIds.length >= 3;

  return html`
    <tr class="drawer-row">
      <td colSpan="21" class="drawer-cell">
        <div class="drawer-sticky drawer-sticky--lg">
          <${GbcStatScreen}
            characterId=${storyHeroId}
            displayName=${resolvedDisplayName}
            portraitSrc=${portrait24.src}
            level=${1}
            levelLabel=${hideRomRefs ? '' : char.isDynamicHero ? 'Lv1' : char.hexId}
            canEquip=${false}
            points=${char.isDynamicHero
              ? { spin: 0, control: 0, power: 0, speed: 0 }
              : undefined}
            subStats=${uiSubStats}
            balancedTotal=${uiBalancedTotal}
            bottomSummaryRight="SUM ${uiSubStatSum}/110"
            hideRomRefs=${hideRomRefs}
            bannerSubtitle=${hideRomRefs
              ? char.isDynamicHero
                ? 'Level 1 Starting Bars'
                : `${resolvedRoleLabel} · Fixed Character Stats`
              : char.isDynamicHero
                ? `${char.hexId} · Level 1 Starting Bars (1–10 UI scale)`
                : `${resolvedRoleLabel} · Fixed ROM Bars (1–10 UI scale)`}
            bannerCompareAction=${onTogglePin
              ? {
                  isPinned: isFixedPinned,
                  disabled: fixedPinDisabled,
                  onToggle: () => onTogglePin(fixedBuild),
                  title: fixedPinDisabled
                    ? 'Maximum 3 builds can be compared at once'
                    : isFixedPinned
                      ? `Remove ${resolvedDisplayName} from comparison`
                      : `Pin ${resolvedDisplayName} to side-by-side comparison`,
                }
              : undefined}
          />

          ${(char.storyRank ||
            cleanUnlockText ||
            cleanPartnerText ||
            char.drillInstructor ||
            char.identityVerdict !== 'Canonical') &&
          html`
            <div class="drawer-meta-grid">
              ${char.storyRank &&
              html`
                <div>
                  <div class="drawer-meta-kicker">
                    Story Role ${char.storyOptional ? '(Optional)' : ''}
                  </div>
                  <div class="drawer-meta-val">
                    ${char.storyClass ? `${char.storyClass} · ` : ''}${char.storyRank}${char.matchMode ? ` (${char.matchMode})` : ''}
                  </div>
                </div>
              `}
              ${cleanPartnerText &&
              html`
                <div>
                  <div class="drawer-meta-kicker">Doubles Partner</div>
                  <div class="drawer-meta-val">${cleanPartnerText}</div>
                </div>
              `}
              ${cleanUnlockText &&
              html`
                <div>
                  <div class="drawer-meta-kicker">Unlock Trigger</div>
                  <div class="drawer-meta-val">${cleanUnlockText}</div>
                </div>
              `}
              ${char.drillInstructor &&
              html`
                <div>
                  <div class="drawer-meta-kicker">Training Coach</div>
                  <div class="drawer-meta-val">${char.drillInstructor}</div>
                </div>
              `}
              <div>
                <div class="drawer-meta-kicker">
                  ${hideRomRefs
                    ? 'Appearance / Character Match'
                    : 'Sprite & Stat Identity'}
                </div>
                <div class="drawer-meta-val">
                  ${char.identityVerdict} → ${cleanIdentityText}${!hideRomRefs && char.remappedBaseId
                    ? ` (Pal $${char.paletteIndex.toString(16).padStart(2, '0')})`
                    : ''}
                </div>
              </div>
            </div>
          `}

          ${!hideRomRefs &&
          char.note &&
          html`
            <p class="drawer-note-box">
              <span class="font-bold txt-strong">ROM Note: </span>
              ${char.note}
            </p>
          `}

          <!-- Physics, Match-Engine Lookups & Shot Traits -->
          <div class="drawer-physics-grid">
            <!-- Box 1: Hitbox & Reach Geometry -->
            <div class="drawer-card">
              <div class="drawer-card-title">
                ${hideRomRefs
                  ? 'Body Size, Reach & Jump'
                  : 'Physics, Reach & Hurtbox Geometry'}
              </div>
              ${hideRomRefs
                ? html`
                    <div class="drawer-kv-grid">
                      <span>Vertical Reach:</span>
                      <span
                        class="font-mono text-right tabular-nums ${char.reachH !== ROSTER_BASELINE.reachH
                          ? 'font-bold txt-orange'
                          : 'txt-strong'}"
                      >
                        ${formatPct(char.reachH, ROSTER_BASELINE.reachH)}% of standard
                      </span>
                      <span>Effective Swing Height:</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ${formatPct(adjReachHeight, ROSTER_BASELINE.reachH - 16)}%
                      </span>
                      <span>Lateral Reach:</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ${formatPct(char.reachX, ROSTER_BASELINE.reachX)}% (${formatPct(Math.floor(char.reachX * 1.25), ROSTER_BASELINE.reachX)}% diving)
                      </span>
                      <span>Body Hitbox (W × H):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatPct(char.reachX, ROSTER_BASELINE.reachX)}% × ${formatPct(adjReachHeight, ROSTER_BASELINE.reachH - 16)}%
                      </span>
                      <span>Jump-Smash Launch:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatPct(char.smashJump, ROSTER_BASELINE.smashJump)}% of standard
                      </span>
                      <span>Dive Lunge Speed:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatPct(char.dive, ROSTER_BASELINE.dive)}% of standard
                      </span>
                      <span>Forward/Back Speed Tier:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${char.speedBonus > 0 ? `+${char.speedBonus} tier` : 'Standard'}
                      </span>
                    </div>
                  `
                : html`
                    <div class="drawer-kv-grid">
                      <span>Vertical reach (reach_h):</span>
                      <span
                        class="font-mono text-right tabular-nums ${char.reachH !== ROSTER_BASELINE.reachH
                          ? 'font-bold txt-orange'
                          : 'txt-strong'}"
                      >
                        ${char.reachH} (${formatHex4(char.reachH)})
                      </span>
                      <span>wCharReachHeight (h−16):</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ${adjReachHeight}
                      </span>
                      <span>Vertical contact (±2×h):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ±${adjReachHeight * 2}
                      </span>
                      <span>Lateral contact (reach_x):</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ±${char.reachX} (${Math.floor(char.reachX * 1.25)} dive)
                      </span>
                      <span>Swing trigger range (1.5×x):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ±${Math.floor(char.reachX * 1.5)}
                      </span>
                      <span>Body hurtbox (W × H × D):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ±${Math.floor(char.reachX / 2)} × ${adjReachHeight} × 16
                      </span>
                      <span>Smash launch (+$0200):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${smashLaunchSpeed} (${formatHex4(smashLaunchSpeed)})
                      </span>
                      <span>Dive lunge speed:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${char.dive} (${formatHex4(char.dive)})
                      </span>
                    </div>
                  `}
            </div>

            <!-- Box 2: Derived Engine Speed & Aim Tables -->
            <div class="drawer-card">
              <div class="drawer-card-title">
                ${hideRomRefs
                  ? 'Movement & Aim Profile'
                  : 'Match-Engine Lookups (char_07.asm)'}
              </div>
              ${char.isDynamicHero &&
              html`
                <p class="text-11 txt-muted leading-relaxed">
                  Movement, acceleration, braking, turn speed, and aim scales
                  update dynamically from${' '}
                  <span class="font-bold txt-strong">
                    ${char.name}'s${' '}
                    ${hideRomRefs
                      ? 'current 1–10 stat bars'
                      : 'current 0–9 stat bars'}
                  </span>${' '}
                  (Lv 1 values shown below; Lv 99 caps depend on build):
                </p>
              `}
              ${hideRomRefs
                ? html`
                    <div class="drawer-kv-grid">
                      <span>Max Lateral Speed:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatPct(ENGINE_STAT_TABLES.maxSpeedByStat[rawSpeed], ENGINE_STAT_TABLES.maxSpeedByStat[9])}% of cap (Spd ${rawSpeed + 1}/10)
                      </span>
                      <span>Max Forward/Back Speed:</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ${formatPct(ENGINE_STAT_TABLES.maxSpeedByStat[rawDepthSpeed], ENGINE_STAT_TABLES.maxSpeedByStat[9])}% of cap (Tier ${rawDepthSpeed + 1}/10)
                      </span>
                      <span>Acceleration (Dash):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatPct(ENGINE_STAT_TABLES.accelByStat[rawDash], ENGINE_STAT_TABLES.accelByStat[9])}% of cap (Dash ${rawDash + 1}/10)
                      </span>
                      <span>Braking / Stop (Stop):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatPct(ENGINE_STAT_TABLES.decelByStat[rawStop], ENGINE_STAT_TABLES.decelByStat[9])}% of cap (Stop ${rawStop + 1}/10)
                      </span>
                      <span>Turn Speed (Reaction):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatPct(ENGINE_STAT_TABLES.facingEaseRateByStat[rawReaction], ENGINE_STAT_TABLES.facingEaseRateByStat[9])}% of cap (Rct ${rawReaction + 1}/10)
                      </span>
                      <span>Max Shot Angle (Angle):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${Math.round((ENGINE_STAT_TABLES.aimOffsetScaleByStat[rawAngle] / 256) * 100)}% width
                      </span>
                      <span>Shot Variance (Placement):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${ENGINE_STAT_TABLES.aimJitterScaleByStat[rawPlacement]}/12 (lower = tighter)
                      </span>
                    </div>
                  `
                : html`
                    <div class="drawer-kv-grid">
                      <span>Max Lateral Speed (wCharMaxSpeedX):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatHex4(ENGINE_STAT_TABLES.maxSpeedByStat[rawSpeed])} (bar ${rawSpeed + offset})
                      </span>
                      <span>Max Depth Speed (+Spd Bonus):</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ${formatHex4(ENGINE_STAT_TABLES.maxSpeedByStat[rawDepthSpeed])} (idx ${rawDepthSpeed})
                      </span>
                      <span>Acceleration (Dash):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatHex4(ENGINE_STAT_TABLES.accelByStat[rawDash])}
                      </span>
                      <span>Deceleration (Stop):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${formatHex4(ENGINE_STAT_TABLES.decelByStat[rawStop])}
                      </span>
                      <span>Turn Ease Rate (Reaction):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        $${ENGINE_STAT_TABLES.facingEaseRateByStat[rawReaction].toString(16).padStart(2, '0')} / frame
                      </span>
                      <span>Aim Spread Scale (Angle):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${ENGINE_STAT_TABLES.aimOffsetScaleByStat[rawAngle]}/256 (${Math.round((ENGINE_STAT_TABLES.aimOffsetScaleByStat[rawAngle] / 256) * 100)}%)
                      </span>
                      <span>Aim Jitter Scale (Placement):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${ENGINE_STAT_TABLES.aimJitterScaleByStat[rawPlacement]} (lower = tighter)
                      </span>
                    </div>
                  `}
            </div>

            <!-- Box 3: Shot Traits & AI Block -->
            <div class="drawer-card">
              <div class="drawer-card-title">
                ${hideRomRefs
                  ? 'Special Shots & AI Playstyle'
                  : 'Shot Traits & AI Defaults'}
              </div>
              ${hideRomRefs
                ? html`
                    <div class="drawer-kv-grid">
                      <span>Custom Lob Arc:</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ${traits.hasCustomLob ? 'Yes (Unique Lob)' : 'Standard'}
                      </span>
                      <span>Custom Drop Arc:</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ${traits.hasCustomDrop ? 'Yes (Unique Drop)' : 'Standard'}
                      </span>
                      <span>AI Court Positioning:</span>
                      <span class="text-right font-bold txt-strong">
                        ${plainStratLabel}
                      </span>
                      <span>AI Difficulty / Class Tier:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        Diff ${char.difficulty} · Tier ${char.tier}
                      </span>
                      <span>Swing Recovery Delay (Near / Far):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${char.delayNear}f / ${char.delayFar}f
                      </span>
                      <span>Ball Tracking / Open-Court Aim:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${char.tracking}f · ${Math.round((char.aimAway / 256) * 100)}%
                      </span>
                    </div>
                  `
                : html`
                    <div class="drawer-kv-grid">
                      <span>Shot Traits word (+$19):</span>
                      <span class="font-mono text-right tabular-nums font-bold txt-strong">
                        ${traits.hex}
                      </span>
                      <span>wLobPlacementIndex (+$1a b0):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${traits.hasCustomLob ? '1 (Alt Lob Row/Arc)' : '0 (Standard)'}
                      </span>
                      <span>wDropPlacementIndex (+$1a b1):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${traits.hasCustomDrop ? '1 (Alt Drop Row/Arc)' : '0 (Standard)'}
                      </span>
                      <span>AI Strategy (+$0f):</span>
                      <span class="text-right font-bold txt-strong">
                        ${stratInfo.label}
                      </span>
                      <span>Default Difficulty / Tier:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        Diff ${char.difficulty} · Tier ${char.tier}
                      </span>
                      <span>Delay Near / Far (frames):</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${char.delayNear}f / ${char.delayFar}f
                      </span>
                      <span>Tracking / Aim-Away:</span>
                      <span class="font-mono text-right tabular-nums txt-strong">
                        ${char.tracking}f · ${char.aimAway}/256 (${Math.round((char.aimAway / 256) * 100)}%)
                      </span>
                    </div>
                  `}
            </div>
          </div>

          <!-- Matching / Closest Story Hero Builds -->
          <div class="drawer-matches-panel">
            <div class="drawer-matches-head">
              <div>
                <div class="wrap-row-sm text-xs font-bold txt-strong">
                  <span>
                    ${matchResult.isExact
                      ? 'Exact Story Hero Matches'
                      : `Closest Story Hero Builds (Gap = ${matchResult.minDistance})`}
                  </span>
                  <span aria-hidden="true" class="txt-faint font-normal">·</span>
                  <span class="font-bold ${matchResult.isExact ? 'txt-gain' : 'txt-warn'}">
                    ${matchResult.isExact
                      ? 'Exact 11-Stat Match Found'
                      : hideRomRefs
                        ? `No Exact Match · Closest Difference = ${matchResult.minDistance}`
                        : `No Exact Match · Best L1 Diff = ${matchResult.minDistance}`}
                  </span>
                </div>
                <p class="mt-05 text-11 txt-muted">
                  ${matchResult.isExact
                    ? `All Story Hero builds across Levels 1–99 and equipment loadouts that produce ${resolvedDisplayName}'s exact 11 sub-stat bars.`
                    : hideRomRefs
                      ? 'Closest possible match across all Story Heroes (Alex, Nina, Harry, Kate), Levels 1–99, and gear. Signed (+/−) badges show where each sub-stat differs.'
                      : 'Minimum element-wise L1 distance ∑|build[i] − character[i]| across all Story Heroes (Alex, Nina, Harry, Kate), Levels 1–99, and equipment. Signed diffs (+/−) highlight each sub-stat gap.'}
                </p>
              </div>
              <span class="text-11 font-mono font-semibold tabular-nums txt-body">
                ${matchResult.matches.length} level/gear match${matchResult.matches.length === 1 ? '' : 'es'} · ${matchResult.totalAllocationCount.toLocaleString()} point allocation${matchResult.totalAllocationCount === 1 ? '' : 's'}
              </span>
            </div>

            <div class="table-scroll-bare">
              <table class="data-table text-xs">
                <thead>
                  <tr class="table-head-sub">
                    <th class="th-match th-match--first">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('hero')}
                        class="table-th-btn"
                      >
                        Hero${renderSortIcon('hero')}
                      </button>
                    </th>
                    <th class="th-match">Gear</th>
                    <th class="th-match text-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('level')}
                        class="table-th-btn"
                      >
                        Level${renderSortIcon('level')}
                      </button>
                    </th>
                    <th class="th-match col-sep-right">
                      Points (Spn/Ctr/Pwr/Spd)
                    </th>
                    ${SUB_STATS.map((sub, idx) => {
                      const isEndOfGroup =
                        idx === 1 || idx === 3 || idx === 6 || idx === 10;
                      return html`
                        <th
                          key=${sub.key}
                          class="th-match th-match--stat ${isEndOfGroup ? 'col-sep-right' : ''}"
                        >
                          <button
                            type="button"
                            onClick=${() => handleChangeSort(sub.key)}
                            title=${sub.description}
                            style=${{ color: `var(--stat-${sub.category}-text)` }}
                            class="table-th-btn table-th-btn--stat"
                          >
                            ${SHORT_SUBSTAT_LABELS[sub.key]}${renderSortIcon(sub.key)}
                          </button>
                        </th>
                      `;
                    })}
                    <th class="th-match text-right col-sep-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('netDiff')}
                        title=${hideRomRefs
                          ? 'Signed sum of all 11 sub-stat differences compared to this character (+ = net higher, - = net lower)'
                          : 'Signed sum ∑(build[i] − target[i]) across all 11 sub-stats (+ = net higher, - = net lower)'}
                        class="table-th-btn"
                      >
                        ${hideRomRefs ? 'Net' : 'Net Δ'}${renderSortIcon('netDiff')}
                      </button>
                    </th>
                    <th class="th-match th-match--last text-right nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  ${visibleMatches.map((m, mIdx) => {
                    const heroProfile = CHARACTER_MAP[m.characterId];
                    const matchBuild = visibleMatchBuilds[mIdx];
                    const isPinned = pinnedIds.includes(matchBuild.id);
                    const pinDisabled = !isPinned && pinnedIds.length >= 3;
                    const pts = matchBuild.points;

                    return html`
                      <tr key=${m.id} class="match-row ${isPinned ? 'is-pinned' : ''}">
                        <td class="td-match td-match--first font-bold txt-strong">
                          <div class="inline-row-sm">
                            <img
                              src=${CHARACTER_PORTRAIT_16[m.characterId]}
                              alt=""
                              aria-hidden="true"
                              width="20"
                              height="20"
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              class="cell-portrait-20 pixelated"
                            />
                            <span class="nowrap">${heroProfile.name}</span>
                          </div>
                        </td>
                        <td class="td-match txt-body">
                          ${heroProfile.canEquip
                            ? html`
                                <div
                                  class="equip-stack"
                                  title=${`${RACKET_MAP[m.racketId].name} + ${SHOES_MAP[m.shoesId].name}`}
                                >
                                  <div class="equip-line">
                                    <img
                                      src=${RACKET_ICON[m.racketId]}
                                      alt=""
                                      aria-hidden="true"
                                      width="16"
                                      height="16"
                                      loading="lazy"
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      class="cell-icon-16 pixelated"
                                    />
                                    <span class="text-xs font-bold txt-strong nowrap">
                                      ${RACKET_MAP[m.racketId].shortName}
                                    </span>
                                  </div>
                                  <div class="equip-line">
                                    <img
                                      src=${SHOES_ICON[m.shoesId]}
                                      alt=""
                                      aria-hidden="true"
                                      width="16"
                                      height="16"
                                      loading="lazy"
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      class="cell-icon-16 pixelated"
                                    />
                                    <span class="text-11 font-medium txt-subtle nowrap">
                                      ${SHOES_MAP[m.shoesId].shortName}
                                    </span>
                                  </div>
                                </div>
                              `
                            : html`
                                <span class="text-xs font-bold txt-muted nowrap">
                                  Base Stats
                                </span>
                              `}
                        </td>
                        <td class="td-match text-right font-mono font-bold tabular-nums txt-strong nowrap">
                          Lv ${m.level}
                        </td>
                        <td class="td-match col-sep-right font-mono text-11 tabular-nums txt-body">
                          ${m.allocationCount <= MAX_EXPLICIT_ALLOCATIONS
                            ? html`
                                <span>
                                  ${m.sampleAllocations
                                    .map((alloc) => alloc.join('/'))
                                    .join(' · ')}
                                </span>
                              `
                            : html`
                                <div class="cell-stack-tight">
                                  <span>
                                    ${formatRangeOrValue(m.ranges.spin)} /${' '}
                                    ${formatRangeOrValue(m.ranges.control)} /${' '}
                                    ${formatRangeOrValue(m.ranges.power)} /${' '}
                                    ${formatRangeOrValue(m.ranges.speed)}
                                  </span>
                                  <span class="text-10 txt-subtle">
                                    ${m.allocationCount.toLocaleString()} combos (Σ=${m.level - 1}, e.g. ${m.sampleAllocations[0].join('/')})
                                  </span>
                                </div>
                              `}
                        </td>
                        ${SUB_STATS.map((sub, idx) => {
                          const isEndOfGroup =
                            idx === 1 || idx === 3 || idx === 6 || idx === 10;
                          const displayVal =
                            m.subStats[idx] - (oneBasedScale ? 0 : 1);
                          const d = m.diffs[idx];
                          return html`
                            <td
                              key=${sub.key}
                              class="td-match td-match--stat font-mono tabular-nums ${isEndOfGroup ? 'col-sep-right' : ''} ${d === 0
                                ? 'txt-body'
                                : d > 0
                                  ? 'roster-diff-pos'
                                  : 'roster-diff-neg'}"
                            >
                              <div class="cell-stack-tight">
                                <span>${displayVal}</span>
                                ${d !== 0 &&
                                html`
                                  <span class="text-9">
                                    ${d > 0 ? `+${d}` : d}
                                  </span>
                                `}
                              </div>
                            </td>
                          `;
                        })}
                        <td
                          class="td-match text-right font-mono font-bold tabular-nums col-sep-right ${m.netDiff > 0
                            ? 'txt-gain'
                            : m.netDiff < 0
                              ? 'txt-danger'
                              : m.distance === 0
                                ? 'txt-gain'
                                : 'txt-body'}"
                        >
                          ${m.netDiff > 0 ? `+${m.netDiff}` : m.netDiff}
                        </td>
                        <td class="td-match td-match--last text-right">
                          <div class="row-actions-group">
                            ${onTogglePin &&
                            html`
                              <button
                                type="button"
                                disabled=${pinDisabled}
                                onClick=${() => onTogglePin(matchBuild)}
                                aria-pressed=${isPinned}
                                title=${pinDisabled
                                  ? 'Maximum 3 builds can be compared at once'
                                  : isPinned
                                    ? 'Remove from comparison'
                                    : 'Pin to side-by-side comparison'}
                                class="gbc-btn gbc-btn--row-action ${isPinned
                                  ? 'gbc-btn--cyan gbc-pixel-text'
                                  : ''}"
                              >
                                ${isPinned
                                  ? html`
                                      <${Check} className="icon-xs" aria-hidden="true" />
                                      <span>Pinned</span>
                                    `
                                  : html`
                                      <${Columns3} className="icon-xs" aria-hidden="true" />
                                      <span>Compare</span>
                                    `}
                              </button>
                            `}
                            ${onSetAsCustom &&
                            html`
                              <button
                                type="button"
                                onClick=${() => onSetAsCustom(matchBuild)}
                                title=${`Load ${heroProfile.name} Lv ${m.level} (${pts.spin}/${pts.control}/${pts.power}/${pts.speed}) into Custom Build Checker`}
                                class="gbc-btn gbc-btn--row-action"
                              >
                                <${SlidersHorizontal} className="icon-xs" aria-hidden="true" />
                                <span>Customize</span>
                              </button>
                            `}
                          </div>
                        </td>
                      </tr>
                    `;
                  })}
                </tbody>
              </table>
            </div>

            ${matchResult.matches.length > INITIAL_MATCH_LIMIT &&
            html`
              <div class="drawer-matches-foot">
                <span class="text-11 font-semibold txt-muted">
                  Showing ${visibleMatches.length} of ${matchResult.matches.length} matching level/equipment configurations
                </span>
                <button
                  type="button"
                  onClick=${(e) => {
                    e.stopPropagation();
                    setShowAllMatches((prev) => !prev);
                  }}
                  class="gbc-btn gbc-btn--sm"
                >
                  ${showAllMatches
                    ? `Show First ${INITIAL_MATCH_LIMIT}`
                    : `Show All ${matchResult.matches.length} Level Entries`}
                </button>
              </div>
            `}
          </div>
        </div>
      </td>
    </tr>
  `;
}
