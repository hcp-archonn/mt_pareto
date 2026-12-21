import { useEffect, useState } from 'preact/hooks';
import { html, Fragment } from '../html.js';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Columns3,
  SlidersHorizontal,
} from './Icons.js';
import {
  CHARACTER_MAP,
  RACKET_MAP,
  SHOES_MAP,
  STAT_CATEGORIES,
  SUB_STATS,
  evaluateExactSubStat,
  formatEquipmentLabel,
} from '../data/marioTennisStats.js';
import {
  CHARACTER_PORTRAIT_16,
  RACKET_ICON,
  SHOES_ICON,
} from '../data/gbcAssets.js';
import { CategoryProgressCell } from './StatMeter.js';
import { GbcStatScreen } from './GbcStatScreen.js';

const INITIAL_VISIBLE_LIMIT = 30;
const PAGE_BATCH_SIZE = 100;

function computeUnequippedSubStats(build) {
  const base = {};
  for (const sub of SUB_STATS) {
    base[sub.key] = evaluateExactSubStat(
      build.characterId,
      sub.key,
      build.scores[sub.category],
    );
  }
  return base;
}

export function FrontierTable({
  scopeName,
  isCombined,
  canEquip,
  isProtagonistOnlyScope,
  missingRackets,
  missingShoes,
  onResetAvailableEquipment,
  characterFilter,
  racketFilter,
  shoesFilter,
  levelFilter,
  querySortActive = false,
  queryLimitActive = null,
  queryPredicateActive = false,
  builds,
  endLevel,
  expandResetKey = '',
  pinnedIds,
  onTogglePin,
  onSetAsCustom,
  sortBy,
  sortDir,
  onChangeSort,
  onClearFilters,
  hideRomRefs,
  isLoading = false,
  resetSignal = 0,
}) {
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_VISIBLE_LIMIT);
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  useEffect(() => {
    setVisibleLimit(INITIAL_VISIBLE_LIMIT);
  }, [builds, resetSignal]);

  useEffect(() => {
    setExpandedIds(new Set());
  }, [expandResetKey, resetSignal]);

  const handleToggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const visibleBuilds = builds.slice(0, visibleLimit);
  const remainingCount = builds.length - visibleBuilds.length;
  const nextBatchCount = Math.min(PAGE_BATCH_SIZE, remainingCount);
  const colSpan = 8 + (isCombined ? 1 : 0) + (canEquip ? 1 : 0);

  const renderSortIcon = (field) => {
    if (querySortActive || sortBy !== field) return null;
    return sortDir === 'desc'
      ? html`<${ArrowDown} className="icon-xs sort-arrow" aria-hidden="true" />`
      : html`<${ArrowUp} className="icon-xs sort-arrow" aria-hidden="true" />`;
  };

  const activeGearSummaryParts = [];
  if (isCombined && characterFilter !== 'all') {
    activeGearSummaryParts.push(CHARACTER_MAP[characterFilter].name);
  }
  if (canEquip && racketFilter !== 'all') {
    activeGearSummaryParts.push(RACKET_MAP[racketFilter].name);
  }
  if (canEquip && shoesFilter !== 'all') {
    activeGearSummaryParts.push(SHOES_MAP[shoesFilter].name);
  }

  if (isProtagonistOnlyScope && (missingRackets || missingShoes)) {
    const missingParts =
      missingRackets && missingShoes
        ? 'rackets or shoes'
        : missingRackets
          ? 'rackets'
          : 'shoes';
    return html`
      <div class="gbc-panel empty-state-panel">
        <p class="empty-state-title">
          No ${missingParts} enabled in the Available Equipment pool
        </p>
        <p class="empty-state-desc empty-state-desc--lg">
          The ${scopeName} frontier only includes protagonists who require both
          a racket and a pair of shoes, so there are currently no valid builds
          to compute. Enable at least one racket and one pair of shoes, or
          reset the equipment pool.
        </p>
        <button
          type="button"
          onClick=${onResetAvailableEquipment}
          class="gbc-btn gbc-btn--cyan gbc-btn--display gbc-pixel-text mt-1"
        >
          Reset Equipment Pool
        </button>
      </div>
    `;
  }

  if (builds.length === 0 && isLoading) {
    return html`
      <div class="gbc-panel empty-state-panel">
        <p class="empty-state-title">
          Computing ${scopeName} Pareto frontier...
        </p>
        <p class="empty-state-desc">
          Evaluating non-dominated stat distributions across your selected
          levels and equipment.
        </p>
      </div>
    `;
  }

  if (builds.length === 0) {
    return html`
      <div class="gbc-panel empty-state-panel">
        <p class="empty-state-title">
          No Pareto frontier builds match your current filters
        </p>
        <p class="empty-state-desc">
          ${queryPredicateActive
            ? 'Your Expert Query and active filters matched zero builds. Adjust the query expression or clear filters to bring configurations back into view.'
            : 'Try clearing the equipment filter or lowering one of the minimum stat thresholds to bring non-dominated configurations back into view.'}
        </p>
        <button
          type="button"
          onClick=${onClearFilters}
          class="gbc-btn gbc-btn--orange gbc-btn--display gbc-pixel-text mt-1"
        >
          Clear All Filters
        </button>
      </div>
    `;
  }

  return html`
    <div class="gbc-panel">
      <div class="table-subbar">
        <div class="wrap-row-sm">
          <span class="font-bold txt-strong">
            Showing ${visibleBuilds.length} of ${builds.length} non-dominated builds
          </span>
          ${activeGearSummaryParts.length > 0 &&
          html`
            <span aria-hidden="true" class="txt-faint">·</span>
            <span class="font-bold txt-cyan">
              Filtered: ${activeGearSummaryParts.join(' · ')}
            </span>
          `}
          ${(queryPredicateActive || querySortActive || queryLimitActive !== null) &&
          html`
            <span aria-hidden="true" class="txt-faint">·</span>
            <span class="font-bold txt-orange">
              Query${querySortActive ? ' Sort' : ''}${queryLimitActive !== null
                ? ` Top ${queryLimitActive}`
                : ''}
            </span>
          `}
        </div>
        <span class="font-medium txt-muted">
          Click any row to open the GBC Stat Screen
        </span>
      </div>

      <div class="table-scroll">
        <table class="data-table data-table--frontier">
          <thead>
            <tr class="table-head-main">
              <th class="th-cell th-cell--compact th-cell--rank-compact">#</th>
              <th class="th-cell th-cell--compact">
                <button
                  type="button"
                  onClick=${() => onChangeSort('level')}
                  class="table-th-btn"
                >
                  Level${renderSortIcon('level')}
                </button>
              </th>
              ${isCombined && html`<th class="th-cell th-cell--compact">Char</th>`}
              ${canEquip && html`<th class="th-cell th-cell--compact">Gear</th>`}
              <th class="th-cell th-cell--compact">
                <div class="th-stack">
                  <button
                    type="button"
                    onClick=${() => onChangeSort('total')}
                    title="Balanced Total: sum of the 4 stat group averages (max 40.00), with Spin/Control/Power/Speed point split below"
                    class="table-th-btn"
                  >
                    Balanced Total${renderSortIcon('total')}
                  </button>
                  <span class="th-sub">Spn/Ctr/Pwr/Spd pts</span>
                </div>
              </th>
              ${STAT_CATEGORIES.map(
                (cat) => html`
                  <th key=${cat.id} class="th-cell th-cell--compact">
                    <div class="th-stack">
                      <button
                        type="button"
                        onClick=${() => onChangeSort(cat.id)}
                        title="${cat.label}: group average (/10) and total across sub-stats (/${cat.maxSum})"
                        class="table-th-btn table-th-btn--stat"
                        style=${{ color: `var(--stat-${cat.id}-text)` }}
                      >
                        <span>${cat.label}</span>
                        ${renderSortIcon(cat.id)}
                      </button>
                      <span class="th-sub">
                        Avg/10 · Sum/${cat.maxSum}
                      </span>
                    </div>
                  </th>
                `,
              )}
              <th class="th-cell th-cell--compact th-cell--actions-compact nowrap">
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            ${visibleBuilds.map((build, idx) => {
              const isExpanded = expandedIds.has(build.id);
              const isPinned = pinnedIds.includes(build.id);
              const pinDisabled = !isPinned && pinnedIds.length >= 3;
              const levelOffset = endLevel - build.level;

              return html`
                <${Fragment} key=${build.id}>
                  <tr
                    onClick=${() => handleToggleExpand(build.id)}
                    class="table-row-clickable ${isExpanded
                      ? 'is-expanded'
                      : isPinned
                        ? 'is-pinned'
                        : ''}"
                  >
                    <td class="td-cell td-cell--compact td-cell--rank-compact">
                      <div class="rank-cell-inner rank-cell-inner--compact font-mono tabular-nums txt-muted">
                        ${isExpanded
                          ? html`<${ChevronDown} className="icon-sm txt-cyan" aria-hidden="true" />`
                          : html`<${ChevronRight} className="icon-sm txt-faint" aria-hidden="true" />`}
                        <span>${idx + 1}</span>
                      </div>
                    </td>

                    <td
                      class="td-cell td-cell--compact"
                      title=${levelOffset === 0
                        ? `Target level (Lv ${build.level})`
                        : `${levelOffset} level${levelOffset > 1 ? 's' : ''} earlier than Lv ${endLevel}`}
                    >
                      <div class="cell-stack">
                        <span class="font-mono text-sm font-bold tabular-nums txt-strong nowrap">
                          Lv ${build.level}
                        </span>
                        <span class="text-10 font-medium txt-subtle nowrap">
                          ${levelOffset === 0
                            ? 'Target'
                            : `−${levelOffset} Lv`}
                        </span>
                      </div>
                    </td>

                    ${isCombined &&
                    (() => {
                      const otherChars = Array.from(
                        new Set(build.variants.map((v) => v.characterId)),
                      ).filter((id) => id !== build.characterId);
                      const otherNames = otherChars
                        .map((id) => CHARACTER_MAP[id].name)
                        .join(', ');
                      return html`
                        <td
                          class="td-cell td-cell--compact"
                          title=${otherChars.length > 0
                            ? `${CHARACTER_MAP[build.characterId].name} (also ${otherNames})`
                            : CHARACTER_MAP[build.characterId].name}
                        >
                          <div class="cell-media-row cell-media-row--compact">
                            <img
                              src=${CHARACTER_PORTRAIT_16[build.characterId]}
                              alt=""
                              aria-hidden="true"
                              width="20"
                              height="20"
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              class="cell-portrait-20 pixelated"
                            />
                            <div class="cell-stack">
                              <span class="text-xs font-bold txt-strong nowrap">
                                ${CHARACTER_MAP[build.characterId].name}
                              </span>
                              ${otherChars.length > 0 &&
                              html`
                                <span class="text-10 font-medium txt-subtle nowrap">
                                  ${otherChars.length === 1
                                    ? `+${CHARACTER_MAP[otherChars[0]].name}`
                                    : `+${otherChars.length} chars`}
                                </span>
                              `}
                            </div>
                          </div>
                        </td>
                      `;
                    })()}

                    ${canEquip &&
                    html`
                      <td class="td-cell td-cell--compact">
                        ${CHARACTER_MAP[build.characterId].canEquip
                          ? html`
                              <div
                                class="equip-stack"
                                title=${`${RACKET_MAP[build.equipment.racket].name} + ${SHOES_MAP[build.equipment.shoes].name}${build.variants.length > 1 ? ` (+${build.variants.length - 1} tied variant${build.variants.length > 2 ? 's' : ''})` : ''}`}
                              >
                                <div class="equip-line">
                                  <img
                                    src=${RACKET_ICON[build.equipment.racket]}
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
                                    ${RACKET_MAP[build.equipment.racket].shortName}
                                  </span>
                                </div>
                                <div class="equip-line">
                                  <img
                                    src=${SHOES_ICON[build.equipment.shoes]}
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
                                    ${SHOES_MAP[build.equipment.shoes].shortName}${build.variants.length > 1
                                      ? ` · +${build.variants.length - 1}`
                                      : ''}
                                  </span>
                                </div>
                              </div>
                            `
                          : html`
                              <div class="cell-stack">
                                <span class="text-xs font-bold txt-muted nowrap">
                                  Base Stats
                                </span>
                                ${build.variants.length > 1 &&
                                html`
                                  <span class="text-10 txt-subtle nowrap">
                                    +${build.variants.length - 1} tie
                                  </span>
                                `}
                              </div>
                            `}
                      </td>
                    `}

                    <td class="td-cell td-cell--compact">
                      <div class="cell-stack">
                        <span class="font-mono text-sm font-bold tabular-nums txt-strong nowrap">
                          ${build.balancedTotal.toFixed(2)}<span class="text-10 font-medium txt-faint">/40</span>
                        </span>
                        <span class="font-mono text-11 font-medium tabular-nums txt-muted nowrap">
                          ${build.points.spin}/${build.points.control}/${build.points.power}/${build.points.speed}
                        </span>
                      </div>
                    </td>

                    ${STAT_CATEGORIES.map(
                      (cat) => html`
                        <td key=${cat.id} class="td-cell td-cell--compact">
                          <${CategoryProgressCell}
                            category=${cat.id}
                            sum=${build.categorySums[cat.id]}
                            maxSum=${cat.maxSum}
                            avg=${build.categoryAvgs[cat.id]}
                          />
                        </td>
                      `,
                    )}

                    <td
                      class="td-cell td-cell--compact td-cell--actions-compact"
                      onClick=${(e) => e.stopPropagation()}
                    >
                      <div class="row-actions-group">
                        <button
                          type="button"
                          disabled=${pinDisabled}
                          onClick=${() => onTogglePin(build)}
                          aria-pressed=${isPinned}
                          title=${pinDisabled
                            ? 'Maximum 3 builds can be compared at once'
                            : isPinned
                              ? 'Remove from comparison'
                              : 'Pin to side-by-side comparison'}
                          class="gbc-btn gbc-btn--row-action ${isPinned ? 'gbc-btn--cyan gbc-pixel-text' : ''}"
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
                        <button
                          type="button"
                          onClick=${() => onSetAsCustom(build)}
                          title=${`Load ${CHARACTER_MAP[build.characterId].name} Lv ${build.level} (${build.points.spin}/${build.points.control}/${build.points.power}/${build.points.speed}) into Custom Build Checker`}
                          class="gbc-btn gbc-btn--row-action"
                        >
                          <${SlidersHorizontal} className="icon-xs" aria-hidden="true" />
                          <span>Customize</span>
                        </button>
                      </div>
                    </td>
                  </tr>

                  ${isExpanded &&
                  html`
                    <tr class="drawer-row">
                      <td colSpan=${colSpan} class="drawer-cell">
                        <div class="drawer-sticky">
                          ${(build.alsoAtLevels.length > 1 || !hideRomRefs) &&
                          html`
                            <div class="drawer-meta-bar">
                              ${build.alsoAtLevels.length > 1 &&
                              html`
                                <span class="font-mono text-11 font-semibold txt-body">
                                  Also reachable at Lv${' '}
                                  ${build.alsoAtLevels
                                    .filter((lv) => lv !== build.level)
                                    .join(', ')}
                                </span>
                              `}
                              ${!hideRomRefs &&
                              html`
                                <span
                                  class="font-mono text-11 font-semibold tabular-nums txt-muted"
                                  title="Net ROM category score: 5 × points_spent − (level − 1)"
                                >
                                  Decay Scores (5p−(Lv−1)): Spin ${build.scores.spin >= 0 ? `+${build.scores.spin}` : build.scores.spin} · Control ${build.scores.control >= 0 ? `+${build.scores.control}` : build.scores.control} · Power ${build.scores.power >= 0 ? `+${build.scores.power}` : build.scores.power} · Speed ${build.scores.speed >= 0 ? `+${build.scores.speed}` : build.scores.speed}
                                </span>
                              `}
                            </div>
                          `}

                          ${build.variants.length > 1 &&
                          html`
                            <div class="drawer-tie-box">
                              <span class="font-bold txt-strong">
                                Exact stat line also achievable with:${' '}
                              </span>
                              <span class="font-mono font-medium">
                                ${build.variants
                                  .filter(
                                    (v) =>
                                      v.characterId !== build.characterId ||
                                      v.equipment.racket !== build.equipment.racket ||
                                      v.equipment.shoes !== build.equipment.shoes,
                                  )
                                  .map((v) => {
                                    const levelAlloc =
                                      levelFilter === 'all'
                                        ? null
                                        : (v.levelAllocations.find(
                                            (la) => la.level === levelFilter,
                                          ) ?? null);
                                    const vLevel = levelAlloc
                                      ? levelAlloc.level
                                      : v.level;
                                    const vPoints = levelAlloc
                                      ? levelAlloc.points
                                      : v.points;
                                    const gearStr = canEquip
                                      ? CHARACTER_MAP[v.characterId].canEquip
                                        ? ` · ${formatEquipmentLabel(v.characterId, v.equipment)}`
                                        : ' · Base Stats'
                                      : '';
                                    return `${CHARACTER_MAP[v.characterId].name}${gearStr} (Lv ${vLevel}: ${vPoints.spin}/${vPoints.control}/${vPoints.power}/${vPoints.speed})`;
                                  })
                                  .join(' · ')}
                              </span>
                            </div>
                          `}

                          <${GbcStatScreen}
                            characterId=${build.characterId}
                            level=${build.level}
                            points=${build.points}
                            subStats=${build.subStats}
                            baseSubStats=${computeUnequippedSubStats(build)}
                            equipment=${build.equipment}
                            balancedTotal=${build.balancedTotal}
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

      ${builds.length > INITIAL_VISIBLE_LIMIT &&
      html`
        <div class="table-footer-bar">
          <span class="text-xs font-semibold txt-body">
            Showing ${visibleBuilds.length.toLocaleString()} of ${builds.length.toLocaleString()} frontier builds
          </span>
          <div class="wrap-row-xs">
            ${remainingCount > 0 &&
            html`
              <button
                type="button"
                onClick=${() =>
                  setVisibleLimit((prev) =>
                    remainingCount <= 150 ? builds.length : prev + PAGE_BATCH_SIZE,
                  )}
                class="gbc-btn gbc-btn--compare gbc-btn--allow-wrap"
              >
                ${remainingCount <= 150
                  ? `Show All ${builds.length.toLocaleString()} Builds`
                  : `Show ${nextBatchCount} More`}
              </button>
            `}
            ${visibleLimit > INITIAL_VISIBLE_LIMIT &&
            html`
              <button
                type="button"
                onClick=${() => setVisibleLimit(INITIAL_VISIBLE_LIMIT)}
                class="gbc-btn gbc-btn--compare gbc-btn--allow-wrap"
              >
                Show Top ${INITIAL_VISIBLE_LIMIT}
              </button>
            `}
          </div>
        </div>
      `}
    </div>
  `;
}
