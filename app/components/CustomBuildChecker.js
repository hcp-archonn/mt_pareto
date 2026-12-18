import { useEffect, useMemo, useState } from 'preact/hooks';
import { html, Fragment } from '../html.js';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Columns3,
  RefreshCw,
} from './Icons.js';
import {
  CHARACTER_MAP,
  DEFAULT_EQUIPMENT,
  FRONTIER_SCOPE_MAP,
  RACKETS,
  RACKET_MAP,
  SHOES,
  SHOES_MAP,
  STAT_CATEGORIES,
  SUB_STATS,
  evaluateExactSubStat,
  formatEquipmentLabel,
  getExactCategorySubStats,
  normalizeEquipmentForCharacter,
} from '../data/marioTennisStats.js';
import {
  CHARACTER_PORTRAIT_16,
  RACKET_ICON,
  SHOES_ICON,
} from '../data/gbcAssets.js';
import { checkCustomBuildAgainstFrontier } from '../utils/paretoSolver.js';
import { CategoryProgressCell } from './StatMeter.js';
import { GbcStatScreen } from './GbcStatScreen.js';

const DEFAULT_POINTS = {
  spin: 24,
  control: 25,
  power: 25,
  speed: 24,
};

export function CustomBuildChecker({
  frontierResult,
  availableEquipment,
  pinnedIds,
  onTogglePin,
  onSyncExplorerToCustom,
  customLoadRequest = null,
  hideRomRefs = false,
  isLoading = false,
  resetSignal = 0,
}) {
  const [characterId, setCharacterId] = useState('alex');
  const [equipment, setEquipment] = useState(DEFAULT_EQUIPMENT);
  const [level, setLevel] = useState(99);
  const [points, setPoints] = useState(DEFAULT_POINTS);
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [expandedDomIds, setExpandedDomIds] = useState(() => new Set());
  const [showAllDominating, setShowAllDominating] = useState(false);

  useEffect(() => {
    if (resetSignal === 0) return;
    setCharacterId('alex');
    setEquipment(DEFAULT_EQUIPMENT);
    setLevel(99);
    setPoints(DEFAULT_POINTS);
    setHoveredCategory(null);
    setExpandedDomIds(new Set());
    setShowAllDominating(false);
  }, [resetSignal]);

  useEffect(() => {
    if (!customLoadRequest) return;
    setCharacterId(customLoadRequest.characterId);
    setEquipment(
      normalizeEquipmentForCharacter(
        customLoadRequest.characterId,
        customLoadRequest.equipment,
      ),
    );
    setLevel(customLoadRequest.level);
    setPoints({ ...customLoadRequest.points });
    setHoveredCategory(null);
    setExpandedDomIds(new Set());
    setShowAllDominating(false);
  }, [customLoadRequest]);

  const activeProfile = CHARACTER_MAP[characterId];
  const frontierScopeMeta = FRONTIER_SCOPE_MAP[frontierResult.scopeId];

  const activeEquipment = useMemo(
    () => normalizeEquipmentForCharacter(characterId, equipment),
    [characterId, equipment],
  );

  const handleSelectCharacter = (nextId) => {
    setCharacterId(nextId);
    if (!CHARACTER_MAP[nextId].canEquip) {
      setEquipment(DEFAULT_EQUIPMENT);
    }
    setExpandedDomIds(new Set());
    setShowAllDominating(false);
  };

  const handleLevelChange = (nextLevelRaw) => {
    const clamped = Math.max(1, Math.min(99, Math.floor(nextLevelRaw || 1)));
    setLevel(clamped);
    setExpandedDomIds(new Set());
    setShowAllDominating(false);
  };

  const handlePointDirectChange = (cat, nextVal) => {
    const clamped = Math.max(0, Math.min(98, Math.floor(nextVal || 0)));
    setPoints((prev) => ({
      ...prev,
      [cat]: clamped,
    }));
  };

  const handleIncrementCategory = (cat) => {
    setPoints((prev) => {
      const sum = prev.spin + prev.control + prev.power + prev.speed;
      const req = Math.max(0, level - 1);
      if (sum >= req) return prev;
      return {
        ...prev,
        [cat]: prev[cat] + 1,
      };
    });
  };

  const handleDecrementCategory = (cat) => {
    setPoints((prev) => ({
      ...prev,
      [cat]: Math.max(0, prev[cat] - 1),
    }));
  };

  const handleEvenSplit = () => {
    const total = Math.max(0, level - 1);
    const base = Math.floor(total / 4);
    const rem = total % 4;
    setPoints({
      spin: base + (rem > 0 ? 1 : 0),
      control: base + (rem > 1 ? 1 : 0),
      power: base + (rem > 2 ? 1 : 0),
      speed: base,
    });
    setHoveredCategory(null);
  };

  const handleZeroPoints = () => {
    setPoints({ spin: 0, control: 0, power: 0, speed: 0 });
    setHoveredCategory(null);
  };

  const toggleExpandDom = (id) => {
    setExpandedDomIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const checkResult = useMemo(
    () =>
      checkCustomBuildAgainstFrontier(
        characterId,
        level,
        points,
        activeEquipment,
        frontierResult,
        availableEquipment,
      ),
    [characterId, level, points, activeEquipment, frontierResult, availableEquipment],
  );

  const handleSyncWithExplorer = () => {
    if (!checkResult.isValid) return;
    onSyncExplorerToCustom(characterId, level);
  };

  const requiredPts = Math.max(0, level - 1);
  const allocatedSum =
    points.spin + points.control + points.power + points.speed;
  const remainingPts = requiredPts - allocatedSum;

  const activePreviewCategory = remainingPts > 0 ? hoveredCategory : null;

  const liveGbcSnapshot = useMemo(() => {
    const displayedPoints = activePreviewCategory
      ? {
          ...points,
          [activePreviewCategory]: points[activePreviewCategory] + 1,
        }
      : { ...points };

    const restScores = {
      spin: 5 * points.spin - allocatedSum,
      control: 5 * points.control - allocatedSum,
      power: 5 * points.power - allocatedSum,
      speed: 5 * points.speed - allocatedSum,
    };

    const effectiveDecayBase = activePreviewCategory
      ? allocatedSum + 1
      : allocatedSum;
    const effectiveScores = {
      spin: 5 * displayedPoints.spin - effectiveDecayBase,
      control: 5 * displayedPoints.control - effectiveDecayBase,
      power: 5 * displayedPoints.power - effectiveDecayBase,
      speed: 5 * displayedPoints.speed - effectiveDecayBase,
    };

    const finalSubStats = {};
    const baseSubStats = {};
    const arrowDeltas = {};

    for (const sub of SUB_STATS) {
      const restVal = evaluateExactSubStat(
        characterId,
        sub.key,
        restScores[sub.category],
        activeEquipment,
      );
      const effScore = effectiveScores[sub.category];
      const baseVal = evaluateExactSubStat(characterId, sub.key, effScore);
      const finalVal = evaluateExactSubStat(
        characterId,
        sub.key,
        effScore,
        activeEquipment,
      );

      baseSubStats[sub.key] = baseVal;
      finalSubStats[sub.key] = finalVal;

      if (activePreviewCategory) {
        arrowDeltas[sub.key] = finalVal - restVal;
      }
    }

    let balancedTotal = 0;
    for (const cat of STAT_CATEGORIES) {
      let cSum = 0;
      for (const k of cat.subStatKeys) cSum += finalSubStats[k];
      balancedTotal += cSum / cat.subStatKeys.length;
    }

    return {
      displayedPoints,
      finalSubStats,
      baseSubStats,
      arrowDeltas: activePreviewCategory ? arrowDeltas : undefined,
      balancedTotal,
    };
  }, [
    characterId,
    points,
    allocatedSum,
    activeEquipment,
    activePreviewCategory,
  ]);

  const categoryCapHints = useMemo(() => {
    const hints = {};
    for (const cat of STAT_CATEGORIES) {
      const p = points[cat.id];
      let peakSumAtLevel = -1;
      let capPtsAtLevel = 0;
      for (let q = 0; q <= requiredPts; q++) {
        const vals = getExactCategorySubStats(
          characterId,
          cat.id,
          5 * q - requiredPts,
          activeEquipment,
        );
        const sum = vals.reduce((a, b) => a + b, 0);
        if (sum > peakSumAtLevel) {
          peakSumAtLevel = sum;
          capPtsAtLevel = q;
        }
      }

      const curSum = getExactCategorySubStats(
        characterId,
        cat.id,
        5 * p - allocatedSum,
        activeEquipment,
      ).reduce((a, b) => a + b, 0);

      let nextGainK = null;
      let nextGainBars = 0;
      if (remainingPts > 0) {
        for (let k = 1; k <= remainingPts; k++) {
          const nextSum = getExactCategorySubStats(
            characterId,
            cat.id,
            5 * (p + k) - (allocatedSum + k),
            activeEquipment,
          ).reduce((a, b) => a + b, 0);
          if (nextSum > curSum) {
            nextGainK = k;
            nextGainBars = nextSum - curSum;
            break;
          }
        }
      }

      let nextShiftK = null;
      let nextShiftBars = 0;
      if (remainingPts === 0 && p < capPtsAtLevel) {
        for (let k = 1; k <= capPtsAtLevel - p; k++) {
          const nextSum = getExactCategorySubStats(
            characterId,
            cat.id,
            5 * (p + k) - requiredPts,
            activeEquipment,
          ).reduce((a, b) => a + b, 0);
          if (nextSum > curSum) {
            nextShiftK = k;
            nextShiftBars = nextSum - curSum;
            break;
          }
        }
      }

      const sparePts = Math.max(0, p - capPtsAtLevel);
      const isAtFinalCap = remainingPts <= 0 && p >= capPtsAtLevel;
      const isOverCap = sparePts > 0 && remainingPts <= 0;

      let statusText = '';
      let tooltip = '';
      if (isOverCap) {
        statusText = `Max @${capPtsAtLevel} (+${sparePts} spare)`;
        tooltip = `${cat.label} already peaks at ${capPtsAtLevel} pts for Lv ${level} with current gear; ${sparePts} pt${sparePts === 1 ? '' : 's'} can move elsewhere without losing any ${cat.label} bar.`;
      } else if (isAtFinalCap) {
        statusText = `Maxed (${capPtsAtLevel}pt cap)`;
        tooltip = `${cat.label} is at its Lv ${level} ceiling (${peakSumAtLevel}/${cat.maxSum} bars) for current gear.`;
      } else if (remainingPts > 0) {
        if (nextGainK === 1) {
          statusText = `+1 → +${nextGainBars} bar${nextGainBars === 1 ? '' : 's'}`;
          tooltip = `Spending +1 point on ${cat.label} raises its sum by +${nextGainBars} (Lv ${level} cap: ${capPtsAtLevel}pt).`;
        } else if (nextGainK !== null) {
          statusText = `Next bar: +${nextGainK}pt`;
          tooltip = `Needs +${nextGainK} more points in ${cat.label} to raise a bar by +${nextGainBars} (Lv ${level} cap: ${capPtsAtLevel}pt).`;
        } else {
          statusText = `No gain (${remainingPts} left)`;
          tooltip = `Remaining ${remainingPts} point${remainingPts === 1 ? '' : 's'} cannot raise any ${cat.label} sub-stat further with current gear.`;
        }
      } else if (remainingPts < 0) {
        statusText = `Cap @${capPtsAtLevel}pt`;
        tooltip = `${cat.label} peaks at ${capPtsAtLevel} pts for Lv ${level} with current gear.`;
      } else if (nextShiftK !== null) {
        statusText = `Next +${nextShiftK}pt (cap ${capPtsAtLevel})`;
        tooltip = `Moving +${nextShiftK} point${nextShiftK === 1 ? '' : 's'} into ${cat.label} raises +${nextShiftBars} bar${nextShiftBars === 1 ? '' : 's'} (Lv ${level} cap: ${capPtsAtLevel}pt).`;
      } else {
        statusText = `Cap @${capPtsAtLevel}pt`;
        tooltip = `${cat.label} peaks at ${capPtsAtLevel} pts for Lv ${level} with current gear.`;
      }

      hints[cat.id] = {
        capPtsAtLevel,
        sparePts,
        isOverCap,
        isAtFinalCap,
        nextGainK,
        nextGainBars,
        statusText,
        tooltip,
      };
    }
    return hints;
  }, [characterId, level, points, allocatedSum, requiredPts, remainingPts, activeEquipment]);

  const hoveredPeekHint = useMemo(() => {
    if (!activePreviewCategory) return undefined;
    const cat = STAT_CATEGORIES.find((c) => c.id === activePreviewCategory);
    const h = categoryCapHints[activePreviewCategory];
    if (!cat || !h) return undefined;
    if (h.nextGainK === 1) {
      return `${cat.label.toUpperCase()}: +1 ADDS +${h.nextGainBars} BAR${h.nextGainBars === 1 ? '' : 'S'} (CAP ${h.capPtsAtLevel}PT)`;
    }
    if (h.nextGainK !== null) {
      return `${cat.label.toUpperCase()}: +1 ADDS 0 BARS · NEXT IN +${h.nextGainK} PTS`;
    }
    return `${cat.label.toUpperCase()}: NO BAR GAIN IN ${remainingPts} LEFT (CAP ${h.capPtsAtLevel}PT)`;
  }, [activePreviewCategory, categoryCapHints, remainingPts]);

  const visibleDominating = showAllDominating
    ? checkResult.dominatingBuilds
    : checkResult.dominatingBuilds.slice(0, 20);

  const equipmentLabel = formatEquipmentLabel(characterId, activeEquipment);
  const isCombinedTarget = frontierScopeMeta.isCombined;
  const frontierLevelLabel =
    frontierResult.startLevel === frontierResult.endLevel
      ? `Lv ${frontierResult.endLevel} only`
      : `Lv ${frontierResult.startLevel}–${frontierResult.endLevel}`;
  const customSyncLevelLabel =
    level === 1 ? 'Lv 1 only' : `Lv ${Math.max(1, level - 3)}–${level}`;
  const allGearEnabled =
    availableEquipment.rackets.length === RACKETS.length &&
    availableEquipment.shoes.length === SHOES.length;
  const pinWinner = checkResult.isCandidateInFrontier
    ? (checkResult.matchingFrontierBuild ?? checkResult.customBuild)
    : checkResult.customBuild;

  return html`
    <section
      id="checker"
      aria-label="Custom Build Frontier Checker"
      class="gbc-panel cv-section"
    >
      <div class="gbc-panel-header">
        <div>
          <h2 class="gbc-panel-title gbc-pixel-text">
            Custom Build Frontier Checker
          </h2>
        </div>

        <button
          type="button"
          disabled=${!checkResult.isValid}
          onClick=${handleSyncWithExplorer}
          title=${checkResult.isValid
            ? `Set Explorer to ${activeProfile.name} Only${activeProfile.canEquip ? ' · All Equipment' : ''} · ${customSyncLevelLabel}`
            : remainingPts > 0
              ? 'Allocate all remaining stat points to sync Explorer to this custom build'
              : remainingPts < 0
                ? 'Reduce allocated stat points (over level budget) to sync Explorer to this custom build'
                : checkResult.validationError ??
                  'Enter a valid custom build to sync Explorer'}
          class="gbc-btn gbc-btn--wrap"
        >
          <${RefreshCw} className="icon-sm txt-orange" aria-hidden="true" />
          <span class="tabular-nums wrap-anywhere">
            Sync with Explorer (${activeProfile.name} Only · ${customSyncLevelLabel}${activeProfile.canEquip ? ' · All Gear' : ''})
          </span>
        </button>
      </div>

      <!-- Compact Active Explorer Frontier Readout & Quick Point Actions -->
      <div class="checker-subbar">
        <div class="wrap-row-sm text-xs txt-body">
          <span class="font-bold">Checking against Explorer Frontier:</span>
          <span class="checker-target-pill font-mono font-bold txt-strong">
            ${frontierScopeMeta.isCombined
              ? frontierScopeMeta.name
              : `${frontierScopeMeta.name} Only`} · ${frontierLevelLabel}${frontierScopeMeta.canEquip
              ? allGearEnabled
                ? ' · All Gear'
                : ` · ${availableEquipment.rackets.length}/${RACKETS.length} Rackets, ${availableEquipment.shoes.length}/${SHOES.length} Shoes`
              : ''}
          </span>
        </div>

        <div class="wrap-row-sm">
          <button
            type="button"
            onClick=${handleEvenSplit}
            class="gbc-btn gbc-btn--xs gbc-btn--minw tabular-nums"
          >
            Even Split (${requiredPts} pts)
          </button>
          <button
            type="button"
            disabled=${allocatedSum === 0}
            onClick=${handleZeroPoints}
            class="gbc-btn gbc-btn--xs"
          >
            Reset Points (0)
          </button>
        </div>
      </div>

      <!-- Main Stage: Centerpiece Interactive GBC Stat Screen + Frontier Verdict -->
      <div class="checker-stage">
        <div class="checker-guide-strip">
          <span>
            Click portrait/name, gear tiles, level, or corner numbers to edit
            directly. Hover level for <strong class="font-mono txt-strong">−/+</strong>,
            hover corner numbers for <strong class="font-mono txt-strong">−1</strong>,
            and hover any stat card to preview <strong class="txt-strong">+1</strong> (click to spend).
          </span>
          <span class="checker-spent-counter font-mono font-bold tabular-nums txt-strong">
            ${allocatedSum} / ${requiredPts} pts spent (At rest: Lv ${allocatedSum + 1} stats)
          </span>
        </div>

        <${GbcStatScreen}
          characterId=${characterId}
          level=${level}
          points=${liveGbcSnapshot.displayedPoints}
          subStats=${liveGbcSnapshot.finalSubStats}
          baseSubStats=${liveGbcSnapshot.baseSubStats}
          equipment=${activeEquipment}
          balancedTotal=${liveGbcSnapshot.balancedTotal}
          activeCategory=${activePreviewCategory}
          arrowDeltas=${liveGbcSnapshot.arrowDeltas}
          remainingPoints=${remainingPts}
          hideRomRefs=${hideRomRefs}
          resetSignal=${resetSignal}
          onChangeCharacter=${handleSelectCharacter}
          onChangeEquipment=${setEquipment}
          onChangeLevel=${handleLevelChange}
          onChangeCategoryPoints=${handlePointDirectChange}
          onIncrementCategory=${handleIncrementCategory}
          onDecrementCategory=${handleDecrementCategory}
          onHoverCategory=${setHoveredCategory}
          peekHintText=${hoveredPeekHint}
        />

        <!-- Compact Breakpoint & Cap Micro-Strip -->
        <div
          class="checker-cap-strip"
          aria-label="Category next-bar breakpoints and gear caps"
        >
          ${STAT_CATEGORIES.map((cat) => {
            const h = categoryCapHints[cat.id];
            const isHovered = activePreviewCategory === cat.id;
            return html`
              <div
                key=${cat.id}
                title=${h.tooltip}
                class="checker-cap-chip ${h.isOverCap
                  ? 'is-warn'
                  : h.isAtFinalCap
                    ? 'is-capped'
                    : ''} ${isHovered ? 'is-active' : ''}"
              >
                <span
                  class="checker-cap-label"
                  style=${{ color: `var(--stat-${cat.id}-text)` }}
                >
                  ${cat.shortLabel}
                </span>
                <span class="checker-cap-status">${h.statusText}</span>
              </div>
            `;
          })}
        </div>

        <!-- Status Verdict Banner -->
        ${remainingPts > 0
          ? html`
              <div class="verdict-banner verdict-banner--info">
                <div class="verdict-lead">
                  <${AlertTriangle} className="icon-md txt-cyan" aria-hidden="true" />
                  <span class="verdict-text">
                    Allocate${' '}
                    <strong class="font-mono font-bold">
                      ${remainingPts} more point${remainingPts === 1 ? '' : 's'}
                    </strong>${' '}
                    on the GBC stat screen above to evaluate this Lv ${level} build against${' '}
                    <strong>${frontierScopeMeta.name}</strong> (${frontierLevelLabel}${!checkResult.isCandidateInFrontier ? ', cross-pool' : ''}; currently displaying Lv ${allocatedSum + 1} rest stats for ${points.spin}/${points.control}/${points.power}/${points.speed}).
                  </span>
                </div>
                <button
                  type="button"
                  onClick=${handleEvenSplit}
                  class="gbc-btn gbc-btn--xs"
                >
                  Even Split (${requiredPts} pts)
                </button>
              </div>
            `
          : !checkResult.isValid || !checkResult.customBuild
            ? html`
                <div class="verdict-banner verdict-banner--warn">
                  <div class="verdict-lead">
                    <${AlertTriangle} className="icon-md txt-warn" aria-hidden="true" />
                    <span class="verdict-text font-medium">${checkResult.validationError}</span>
                  </div>
                </div>
              `
            : frontierResult.builds.length === 0 && isLoading
              ? html`
                  <div class="verdict-banner verdict-banner--info">
                    <div class="verdict-lead">
                      <span class="verdict-text">
                        Computing <strong>${frontierScopeMeta.name}</strong> (${frontierLevelLabel}) frontier — your custom build verdict will update as soon as it finishes.
                      </span>
                    </div>
                  </div>
                `
            : frontierResult.builds.length === 0
              ? html`
                  <div class="verdict-banner verdict-banner--warn">
                    <div class="verdict-lead">
                      <${AlertTriangle} className="icon-lg txt-warn" aria-hidden="true" />
                      <span class="verdict-text">
                        The current Explorer frontier (<strong>${frontierScopeMeta.name}</strong>)
                        has no builds because no complete racket + shoes loadout is enabled in
                        Available Equipment above. Click <strong>Sync with Explorer</strong> to
                        switch Explorer to ${activeProfile.name} Only with all gear enabled.
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled=${!pinnedIds.includes(checkResult.customBuild.id) && pinnedIds.length >= 3}
                      onClick=${() => onTogglePin(checkResult.customBuild)}
                      class="gbc-btn ${pinnedIds.includes(checkResult.customBuild.id)
                        ? 'gbc-btn--cyan gbc-pixel-text'
                        : ''}"
                    >
                      ${pinnedIds.includes(checkResult.customBuild.id)
                        ? html`
                            <${Check} className="icon-sm" aria-hidden="true" />
                            <span>Pinned</span>
                          `
                        : html`
                            <${Columns3} className="icon-sm" aria-hidden="true" />
                            <span>Pin Custom</span>
                          `}
                    </button>
                  </div>
                `
              : checkResult.isOnFrontier
                ? html`
                    <div class="verdict-banner verdict-banner--success">
                      <div class="verdict-lead">
                        <${CheckCircle2} className="icon-lg txt-gain" aria-hidden="true" />
                        <div>
                          <span class="font-display text-sm font-bold">
                            ${checkResult.isCandidateInFrontier
                              ? `On the ${frontierScopeMeta.name} Frontier`
                              : `Undominated by the ${frontierScopeMeta.name} Frontier`}
                          </span>
                          <span class="verdict-sub">
                            ${checkResult.isCandidateInFrontier
                              ? `No build in ${frontierScopeMeta.name} (${frontierLevelLabel}) strictly dominates ${activeProfile.name} · ${equipmentLabel} (Balanced ${liveGbcSnapshot.balancedTotal.toFixed(2)}/40).`
                              : `${activeProfile.name} · Lv ${level}${activeProfile.canEquip ? ` · ${equipmentLabel}` : ''} sits outside the current Explorer pool (${frontierScopeMeta.name} · ${frontierLevelLabel}), and no build in that frontier strictly beats all 11 sub-stats (Balanced ${liveGbcSnapshot.balancedTotal.toFixed(2)}/40).`}
                          </span>
                        </div>
                      </div>

                      ${pinWinner &&
                      html`
                        <div class="wrap-row-md">
                          ${checkResult.matchingFrontierBuild &&
                          (checkResult.isCandidateInFrontier
                            ? checkResult.matchingFrontierBuild.level < level &&
                              html`
                                <span class="font-mono text-xs font-bold">
                                  Identical sub-stats already reachable at Lv ${checkResult.matchingFrontierBuild.level}
                                </span>
                              `
                            : html`
                                <span class="font-mono text-xs font-bold">
                                  Matches ${CHARACTER_MAP[checkResult.matchingFrontierBuild.characterId].name} Lv ${checkResult.matchingFrontierBuild.level} in Explorer
                                </span>
                              `)}
                          <button
                            type="button"
                            disabled=${!pinnedIds.includes(pinWinner.id) && pinnedIds.length >= 3}
                            onClick=${() => onTogglePin(pinWinner)}
                            class="gbc-btn ${pinnedIds.includes(pinWinner.id)
                              ? 'gbc-btn--cyan gbc-pixel-text'
                              : ''}"
                          >
                            ${pinnedIds.includes(pinWinner.id)
                              ? html`
                                  <${Check} className="icon-sm" aria-hidden="true" />
                                  <span>Pinned</span>
                                `
                              : html`
                                  <${Columns3} className="icon-sm" aria-hidden="true" />
                                  <span>
                                    ${checkResult.isCandidateInFrontier
                                      ? 'Pin to Compare'
                                      : 'Pin Custom'}
                                  </span>
                                `}
                          </button>
                        </div>
                      `}
                    </div>
                  `
                : html`
                    <div class="verdict-banner verdict-banner--danger">
                      <div class="verdict-lead">
                        <${AlertTriangle} className="icon-lg txt-danger" aria-hidden="true" />
                        <div>
                          <span class="font-display text-sm font-bold">
                            ${checkResult.isCandidateInFrontier
                              ? `Not on the ${frontierScopeMeta.name} Frontier`
                              : `Dominated by the ${frontierScopeMeta.name} Frontier`}${' '}
                            — Dominated by ${checkResult.dominatingBuilds.length} Build${checkResult.dominatingBuilds.length === 1 ? '' : 's'}
                          </span>
                          <span class="verdict-sub">
                            Every build listed below in ${frontierScopeMeta.name} (${frontierLevelLabel})
                            matches or beats your custom build (${activeProfile.name} · Lv ${level}${activeProfile.canEquip ? ` · ${equipmentLabel}` : ''})
                            in all 11 sub-stats and is strictly higher in at least one.
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled=${!pinnedIds.includes(checkResult.customBuild.id) && pinnedIds.length >= 3}
                        onClick=${() => onTogglePin(checkResult.customBuild)}
                        class="gbc-btn ${pinnedIds.includes(checkResult.customBuild.id)
                          ? 'gbc-btn--cyan gbc-pixel-text'
                          : ''}"
                      >
                        ${pinnedIds.includes(checkResult.customBuild.id)
                          ? html`
                              <${Check} className="icon-sm" aria-hidden="true" />
                              <span>Pinned</span>
                            `
                          : html`
                              <${Columns3} className="icon-sm" aria-hidden="true" />
                              <span>Pin Custom</span>
                            `}
                      </button>
                    </div>
                  `}

        <!-- Dominating Frontier Slice Table -->
        ${checkResult.isValid &&
        checkResult.customBuild &&
        checkResult.dominatingBuilds.length > 0 &&
        html`
          <div class="dom-table-panel">
            <div class="dom-table-head">
              <span class="font-display text-xs font-bold txt-strong">
                Stronger Frontier Builds (${checkResult.dominatingBuilds.length} build${checkResult.dominatingBuilds.length === 1 ? '' : 's'})
              </span>
              <span class="text-xs font-medium txt-muted">
                Click any row to compare sub-stat gains (↑)
              </span>
            </div>

            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr class="table-head-dom">
                    <th class="th-cell th-cell--rank-sm">#</th>
                    <th class="th-cell th-cell--sm">Level</th>
                    ${isCombinedTarget && html`<th class="th-cell th-cell--sm">Char</th>`}
                    ${frontierScopeMeta.canEquip && html`<th class="th-cell th-cell--sm">Gear</th>`}
                    <th class="th-cell th-cell--sm">
                      <div class="th-stack">
                        <span>Balanced Total</span>
                        <span class="th-sub">Spn/Ctr/Pwr/Spd pts</span>
                      </div>
                    </th>
                    ${STAT_CATEGORIES.map(
                      (cat) => html`
                        <th key=${cat.id} class="th-cell th-cell--sm">
                          <div class="th-stack">
                            <span style=${{ color: `var(--stat-${cat.id}-text)` }}>
                              ${cat.label}
                            </span>
                            <span class="th-sub">
                              Avg/10 · Sum/${cat.maxSum}
                            </span>
                          </div>
                        </th>
                      `,
                    )}
                    <th class="th-cell th-cell--sm th-cell--actions">Compare</th>
                  </tr>
                </thead>
                <tbody>
                  ${visibleDominating.map((dom, idx) => {
                    const isExpanded = expandedDomIds.has(dom.id);
                    const isPinned = pinnedIds.includes(dom.id);
                    const pinDisabled = !isPinned && pinnedIds.length >= 3;
                    const totalGain =
                      dom.balancedTotal - checkResult.customBuild.balancedTotal;
                    const otherDomChars = isCombinedTarget
                      ? Array.from(
                          new Set(dom.variants.map((v) => v.characterId)),
                        ).filter((id) => id !== dom.characterId)
                      : [];
                    const otherDomNames = otherDomChars
                      .map((id) => CHARACTER_MAP[id].name)
                      .join(', ');

                    const domBaseSubStats = {};
                    const domArrows = {};
                    if (isExpanded) {
                      for (const sub of SUB_STATS) {
                        domBaseSubStats[sub.key] = evaluateExactSubStat(
                          dom.characterId,
                          sub.key,
                          dom.scores[sub.category],
                        );
                        domArrows[sub.key] =
                          dom.subStats[sub.key] -
                          checkResult.customBuild.subStats[sub.key];
                      }
                    }

                    return html`
                      <${Fragment} key=${dom.id}>
                        <tr
                          onClick=${() => toggleExpandDom(dom.id)}
                          class="table-row-clickable ${isExpanded ? 'is-expanded' : ''}"
                        >
                          <td class="td-cell td-cell--sm td-cell--rank">
                            <div class="rank-cell-inner font-mono tabular-nums txt-muted">
                              ${isExpanded
                                ? html`<${ChevronDown} className="icon-sm txt-cyan" aria-hidden="true" />`
                                : html`<${ChevronRight} className="icon-sm txt-faint" aria-hidden="true" />`}
                              <span>${idx + 1}</span>
                            </div>
                          </td>
                          <td class="td-cell td-cell--sm">
                            <span class="font-mono text-sm font-bold tabular-nums txt-strong nowrap">
                              Lv ${dom.level}
                            </span>
                          </td>
                          ${isCombinedTarget &&
                          html`
                            <td
                              class="td-cell td-cell--sm"
                              title=${otherDomChars.length > 0
                                ? `${CHARACTER_MAP[dom.characterId].name} (also ${otherDomNames})`
                                : CHARACTER_MAP[dom.characterId].name}
                            >
                              <div class="cell-media-row cell-media-row--compact">
                                <img
                                  src=${CHARACTER_PORTRAIT_16[dom.characterId]}
                                  alt=""
                                  aria-hidden="true"
                                  width="20"
                                  height="20"
                                  referrerPolicy="no-referrer"
                                  class="cell-portrait-20 pixelated"
                                />
                                <div class="cell-stack">
                                  <span class="text-xs font-bold txt-strong nowrap">
                                    ${CHARACTER_MAP[dom.characterId].name}
                                  </span>
                                  ${otherDomChars.length > 0 &&
                                  html`
                                    <span class="text-10 font-medium txt-subtle nowrap">
                                      ${otherDomChars.length === 1
                                        ? `+${CHARACTER_MAP[otherDomChars[0]].name}`
                                        : `+${otherDomChars.length} chars`}
                                    </span>
                                  `}
                                </div>
                              </div>
                            </td>
                          `}
                          ${frontierScopeMeta.canEquip &&
                          html`
                            <td class="td-cell td-cell--sm">
                              ${CHARACTER_MAP[dom.characterId].canEquip
                                ? html`
                                    <div
                                      class="equip-stack"
                                      title=${`${RACKET_MAP[dom.equipment.racket].name} + ${SHOES_MAP[dom.equipment.shoes].name}`}
                                    >
                                      <div class="equip-line">
                                        <img
                                          src=${RACKET_ICON[dom.equipment.racket]}
                                          alt=""
                                          aria-hidden="true"
                                          width="16"
                                          height="16"
                                          referrerPolicy="no-referrer"
                                          class="cell-icon-16 pixelated"
                                        />
                                        <span class="text-xs font-bold txt-strong nowrap">
                                          ${RACKET_MAP[dom.equipment.racket].shortName}
                                        </span>
                                      </div>
                                      <div class="equip-line">
                                        <img
                                          src=${SHOES_ICON[dom.equipment.shoes]}
                                          alt=""
                                          aria-hidden="true"
                                          width="16"
                                          height="16"
                                          referrerPolicy="no-referrer"
                                          class="cell-icon-16 pixelated"
                                        />
                                        <span class="text-11 font-medium txt-subtle nowrap">
                                          ${SHOES_MAP[dom.equipment.shoes].shortName}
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
                          `}
                          <td class="td-cell td-cell--sm">
                            <div class="cell-stack">
                              <div class="dom-total-row">
                                <span class="font-mono text-sm font-bold tabular-nums txt-strong">
                                  ${dom.balancedTotal.toFixed(2)}<span class="text-10 font-medium txt-faint">/40</span>
                                </span>
                                <span class="font-mono text-11 font-bold tabular-nums txt-gain">
                                  +${totalGain.toFixed(2)}
                                </span>
                              </div>
                              <span class="font-mono text-11 font-medium tabular-nums txt-muted nowrap">
                                ${dom.points.spin}/${dom.points.control}/${dom.points.power}/${dom.points.speed}
                              </span>
                            </div>
                          </td>
                          ${STAT_CATEGORIES.map(
                            (cat) => html`
                              <td key=${cat.id} class="td-cell td-cell--sm">
                                <${CategoryProgressCell}
                                  category=${cat.id}
                                  sum=${dom.categorySums[cat.id]}
                                  maxSum=${cat.maxSum}
                                  avg=${dom.categoryAvgs[cat.id]}
                                />
                              </td>
                            `,
                          )}
                          <td
                            class="td-cell td-cell--sm td-cell--actions"
                            onClick=${(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled=${pinDisabled}
                              onClick=${() => onTogglePin(dom)}
                              class="gbc-btn ${isPinned ? 'gbc-btn--cyan gbc-pixel-text' : ''}"
                            >
                              ${isPinned
                                ? html`
                                    <${Check} className="icon-sm" aria-hidden="true" />
                                    <span>Pinned</span>
                                  `
                                : html`
                                    <${Columns3} className="icon-sm" aria-hidden="true" />
                                    <span>Compare</span>
                                  `}
                            </button>
                          </td>
                        </tr>

                        ${isExpanded &&
                        html`
                          <tr class="drawer-row">
                            <td
                              colSpan=${8 + (isCombinedTarget ? 1 : 0) + (frontierScopeMeta.canEquip ? 1 : 0)}
                              class="drawer-cell"
                            >
                              <div class="drawer-sticky drawer-sticky--sm">
                                <${GbcStatScreen}
                                  characterId=${dom.characterId}
                                  level=${dom.level}
                                  points=${dom.points}
                                  subStats=${dom.subStats}
                                  baseSubStats=${domBaseSubStats}
                                  equipment=${dom.equipment}
                                  balancedTotal=${dom.balancedTotal}
                                  arrowDeltas=${domArrows}
                                  bannerSubtitle="+${totalGain.toFixed(2)} Balanced vs Custom"
                                  hideRomRefs=${hideRomRefs}
                                />
                              </div>
                            </td>
                          </tr>
                        `}
                      </${Fragment}>
                    `;
                  })}
                </tbody>
              </table>
            </div>

            ${checkResult.dominatingBuilds.length > 20 &&
            html`
              <div class="table-footer-bar table-footer-bar--dom">
                <span class="text-xs font-semibold txt-body">
                  Showing ${visibleDominating.length} of ${checkResult.dominatingBuilds.length} dominating builds
                </span>
                <button
                  type="button"
                  onClick=${() => setShowAllDominating((prev) => !prev)}
                  class="gbc-btn gbc-btn--xs gbc-btn--panel"
                >
                  ${showAllDominating
                    ? 'Show Top 20'
                    : `Show All ${checkResult.dominatingBuilds.length}`}
                </button>
              </div>
            `}
          </div>
        `}
      </div>
    </section>
  `;
}
