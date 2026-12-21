import { useEffect, useRef, useState } from 'preact/hooks';
import { html } from '../html.js';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  X,
} from './Icons.js';
import {
  CHARACTER_MAP,
  RACKETS,
  RACKET_MAP,
  SHOES,
  SHOES_MAP,
  STAT_CATEGORIES,
  SUB_STATS,
} from '../data/marioTennisStats.js';
import { EXPERT_QUERY_EXAMPLES } from '../utils/buildQueryDsl.js';

export function FilterSortBar({
  isCombined,
  memberIds,
  canEquip,
  availableEquipment,
  startLevel,
  endLevel,
  allCharacterMatchesCount,
  characterCounts,
  allRacketMatchesCount,
  allShoesMatchesCount,
  racketCounts,
  shoesCounts,
  filters,
  onChangeFilters,
  sortBy,
  sortDir,
  onChangeSort,
  onClearFilters,
  hasActiveFilters,
  expertQuery = '',
  onChangeExpertQuery,
  expertQueryStatus,
  resetSignal = 0,
}) {
  const [showSubStatFilters, setShowSubStatFilters] = useState(true);
  const [showExpertQuery, setShowExpertQuery] = useState(false);
  const [showQuerySyntax, setShowQuerySyntax] = useState(false);
  const [draftQuery, setDraftQuery] = useState(expertQuery);
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    setDraftQuery(expertQuery);
  }, [expertQuery]);

  useEffect(() => {
    if (resetSignal > 0) {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      setShowSubStatFilters(true);
      setShowExpertQuery(false);
      setShowQuerySyntax(false);
      setDraftQuery('');
    }
  }, [resetSignal]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const commitExpertQueryNow = (nextText) => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setDraftQuery(nextText);
    if (onChangeExpertQuery && nextText !== expertQuery) {
      onChangeExpertQuery(nextText);
    }
  };

  const handleDraftQueryInput = (nextText) => {
    setDraftQuery(nextText);
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      if (onChangeExpertQuery) {
        onChangeExpertQuery(nextText);
      }
    }, 220);
  };

  const isQueryPending = draftQuery !== expertQuery;
  const querySortActive = Boolean(expertQueryStatus?.hasSort);

  const levels = [];
  for (let lv = startLevel; lv <= endLevel; lv++) {
    levels.push(lv);
  }

  const updateMinAvg = (cat, val) => {
    onChangeFilters({
      ...filters,
      minAvg: {
        ...filters.minAvg,
        [cat]: val,
      },
    });
  };

  const updateMinSubStat = (key, val) => {
    onChangeFilters({
      ...filters,
      minSubStats: {
        ...filters.minSubStats,
        [key]: val,
      },
    });
  };

  const activeSubStatFilters = SUB_STATS.filter(
    (s) => filters.minSubStats[s.key] > 1,
  );

  const clearSubStatFilters = () => {
    const reset = {};
    for (const s of SUB_STATS) reset[s.key] = 1;
    onChangeFilters({
      ...filters,
      minSubStats: reset,
    });
  };

  const sortOptions = [
    { id: 'total', label: 'Balanced Total' },
    { id: 'level', label: 'Level' },
    { id: 'spin', label: 'Spin' },
    { id: 'control', label: 'Control' },
    { id: 'power', label: 'Power' },
    { id: 'speed', label: 'Speed' },
  ];

  return html`
    <div class="gbc-panel filter-panel">
      <!-- Header: Global Filter Reset -->
      <div class="filter-header">
        <span class="filter-title">
          <${SlidersHorizontal} className="icon-sm txt-orange" aria-hidden="true" />
          Filter & Sort Controls
        </span>
        <button
          type="button"
          onClick=${onClearFilters}
          disabled=${!hasActiveFilters}
          class="gbc-btn gbc-btn--xs gbc-btn--filter-clear ${hasActiveFilters ? 'gbc-btn--danger gbc-pixel-text' : ''}"
        >
          <${X} className="icon-xs" aria-hidden="true" />
          Clear All Filters
        </button>
      </div>

      <!-- Row 1: Level Filter + Sort Controls -->
      <div class="filter-row-split">
        <div class="wrap-row-sm">
          <span class="text-xs font-bold txt-body mr-1">Level in Window</span>
          <div class="gbc-segment-group">
            <button
              type="button"
              onClick=${() => onChangeFilters({ ...filters, levelFilter: 'all' })}
              class="gbc-segment-btn ${filters.levelFilter === 'all' ? 'is-active-cyan gbc-pixel-text' : ''}"
            >
              All (${startLevel === endLevel ? `Lv ${startLevel}` : `${startLevel}–${endLevel}`})
            </button>
            ${levels.map(
              (lv) => html`
                <button
                  key=${lv}
                  type="button"
                  onClick=${() => onChangeFilters({ ...filters, levelFilter: lv })}
                  class="gbc-segment-btn font-mono tabular-nums ${filters.levelFilter === lv
                    ? 'is-active-cyan gbc-pixel-text'
                    : ''}"
                >
                  Lv ${lv}
                </button>
              `,
            )}
          </div>
        </div>

        <div class="wrap-row-sm">
          <span class="text-xs font-bold txt-body">Sort by</span>
          <div
            class="gbc-segment-group ${querySortActive ? 'is-query-overridden' : ''}"
            title=${querySortActive
              ? 'Order is currently controlled by your Expert Query sort clause'
              : undefined}
          >
            ${sortOptions.map((option) => {
              const active = !querySortActive && sortBy === option.id;
              return html`
                <button
                  key=${option.id}
                  type="button"
                  onClick=${() => onChangeSort(option.id)}
                  class="gbc-segment-btn ${active ? 'is-active-orange gbc-pixel-text' : ''}"
                >
                  <span>${option.label}</span>
                  ${active &&
                  (sortDir === 'desc'
                    ? html`<${ArrowDown} className="icon-xs" aria-hidden="true" />`
                    : html`<${ArrowUp} className="icon-xs" aria-hidden="true" />`)}
                </button>
              `;
            })}
          </div>
          ${querySortActive &&
          html`
            <span class="font-mono text-11 font-bold txt-warn">
              · Query sort active
            </span>
          `}
        </div>
      </div>

      <!-- Row 2: Character Filter (Combined) & Equipment Filter (Equippable) -->
      ${(isCombined || canEquip) &&
      html`
        <div class="filter-divider-row">
          ${isCombined &&
          html`
            <div class="wrap-row-sm">
              <span class="text-xs font-bold txt-body nowrap">
                Character Filter
              </span>
              <div class="gbc-segment-group">
                <button
                  type="button"
                  onClick=${() =>
                    onChangeFilters({ ...filters, characterFilter: 'all' })}
                  class="gbc-segment-btn font-mono tabular-nums ${filters.characterFilter === 'all'
                    ? 'is-active-cyan gbc-pixel-text'
                    : ''}"
                >
                  All (${allCharacterMatchesCount})
                </button>
                ${memberIds.map(
                  (mId) => html`
                    <button
                      key=${mId}
                      type="button"
                      onClick=${() =>
                        onChangeFilters({ ...filters, characterFilter: mId })}
                      class="gbc-segment-btn font-mono tabular-nums ${filters.characterFilter === mId
                        ? 'is-active-cyan gbc-pixel-text'
                        : ''}"
                    >
                      ${CHARACTER_MAP[mId].name} (${characterCounts[mId] ?? 0})
                    </button>
                  `,
                )}
              </div>
            </div>
          `}

          ${canEquip &&
          html`
            <div class="wrap-row-sm min-w-0">
              <label
                for="filter-racket"
                class="text-xs font-bold txt-body nowrap"
              >
                Racket Filter
              </label>
              <select
                id="filter-racket"
                value=${filters.racket}
                onChange=${(e) =>
                  onChangeFilters({
                    ...filters,
                    racket: e.target.value,
                  })}
                class="gbc-select"
              >
                <option value="all">
                  All Rackets (${allRacketMatchesCount})
                </option>
                ${RACKETS.filter((r) =>
                  availableEquipment.rackets.includes(r.id),
                ).map(
                  (r) => html`
                    <option key=${r.id} value=${r.id}>
                      ${r.name} (${racketCounts[r.id] ?? 0})
                    </option>
                  `,
                )}
              </select>
            </div>

            <div class="wrap-row-sm min-w-0">
              <label
                for="filter-shoes"
                class="text-xs font-bold txt-body nowrap"
              >
                Shoes Filter
              </label>
              <select
                id="filter-shoes"
                value=${filters.shoes}
                onChange=${(e) =>
                  onChangeFilters({
                    ...filters,
                    shoes: e.target.value,
                  })}
                class="gbc-select"
              >
                <option value="all">
                  All Shoes (${allShoesMatchesCount})
                </option>
                ${SHOES.filter((s) =>
                  availableEquipment.shoes.includes(s.id),
                ).map(
                  (s) => html`
                    <option key=${s.id} value=${s.id}>
                      ${s.name} (${shoesCounts[s.id] ?? 0})
                    </option>
                  `,
                )}
              </select>
            </div>

            ${(filters.racket !== 'all' || filters.shoes !== 'all') &&
            html`
              <span class="text-xs font-medium txt-muted">
                ${filters.racket !== 'all' && RACKET_MAP[filters.racket].summary}
                ${filters.racket !== 'all' && filters.shoes !== 'all' && ' · '}
                ${filters.shoes !== 'all' && SHOES_MAP[filters.shoes].summary}
              </span>
            `}
          `}
        </div>
      `}

      <!-- Row 3: Minimum Stat Thresholds -->
      <div class="filter-sliders-grid">
        ${STAT_CATEGORIES.map((cat) => {
          const val = filters.minAvg[cat.id];
          const pct = ((val - 1) / 9) * 100;
          return html`
            <div key=${cat.id} class="slider-field">
              <div class="slider-field-head">
                <label
                  for="min-${cat.id}"
                  class="font-bold"
                  style=${{ color: `var(--stat-${cat.id}-text)` }}
                >
                  Min ${cat.label} Avg
                </label>
                <span class="font-mono font-bold tabular-nums txt-strong">
                  ${val === 1 ? 'Any' : `≥ ${val.toFixed(1)}`}
                </span>
              </div>
              <input
                id="min-${cat.id}"
                type="range"
                min="1"
                max="10"
                step="0.5"
                value=${val}
                onInput=${(e) => updateMinAvg(cat.id, Number(e.target.value))}
                style=${{
                  '--slider-accent': cat.colorHex,
                  background: `linear-gradient(to right, ${cat.colorHex} ${pct}%, var(--stat-track-empty) ${pct}%)`,
                }}
                class="gbc-filter-slider"
              />
            </div>
          `;
        })}

        <div class="slider-field">
          <div class="slider-field-head">
            <label for="min-total-stats" class="font-bold txt-strong">
              Min Balanced Total
            </label>
            <span class="font-mono font-bold tabular-nums txt-strong">
              ${filters.minTotal <= 4 ? 'Any' : `≥ ${filters.minTotal.toFixed(2)}`}
            </span>
          </div>
          ${(() => {
            const totalPct = ((filters.minTotal - 4) / 36) * 100;
            return html`
              <input
                id="min-total-stats"
                type="range"
                min="4"
                max="40"
                step="0.25"
                value=${filters.minTotal}
                onInput=${(e) =>
                  onChangeFilters({
                    ...filters,
                    minTotal: Number(e.target.value),
                  })}
                style=${{
                  '--slider-accent': '#f05800',
                  background: `linear-gradient(to right, #f05800 ${totalPct}%, var(--stat-track-empty) ${totalPct}%)`,
                }}
                class="gbc-filter-slider"
              />
            `;
          })()}
        </div>
      </div>

      <!-- Row 4: Individual Sub-Stat Minimums (all 11 sub-stats) -->
      <div class="filter-substats-section">
        <div class="toolbar-head">
          <button
            type="button"
            onClick=${() => setShowSubStatFilters((prev) => !prev)}
            aria-expanded=${showSubStatFilters}
            class="substat-collapse-btn"
          >
            ${showSubStatFilters
              ? html`<${ChevronDown} className="icon-sm" aria-hidden="true" />`
              : html`<${ChevronRight} className="icon-sm" aria-hidden="true" />`}
            <span>Minimum Individual Sub-Stats (1–10)</span>
            ${activeSubStatFilters.length > 0 &&
            html`
              <span class="font-mono text-11 font-bold txt-cyan">
                · ${activeSubStatFilters.length} active (${activeSubStatFilters
                  .map((s) => `${s.label}≥${filters.minSubStats[s.key]}`)
                  .join(', ')})
              </span>
            `}
          </button>

          ${activeSubStatFilters.length > 0 &&
          html`
            <button
              type="button"
              onClick=${clearSubStatFilters}
              class="gbc-btn gbc-btn--subreset"
            >
              Reset Sub-Stats
            </button>
          `}
        </div>

        ${showSubStatFilters &&
        html`
          <div class="substat-filters-grid">
            ${STAT_CATEGORIES.map((cat) => {
              const catSubStats = SUB_STATS.filter((s) => s.category === cat.id);
              return html`
                <div key=${cat.id} class="substat-group-box">
                  <div
                    class="substat-group-title"
                    style=${{ color: `var(--stat-${cat.id}-text)` }}
                  >
                    ${cat.label}
                  </div>
                  ${catSubStats.map((sub) => {
                    const val = filters.minSubStats[sub.key];
                    const pct = ((val - 1) / 9) * 100;
                    return html`
                      <div key=${sub.key} class="substat-slider-item">
                        <div class="substat-slider-head">
                          <label
                            for="min-sub-${sub.key}"
                            class="font-bold txt-body"
                            title=${sub.description}
                          >
                            ${sub.label}
                          </label>
                          <span
                            class="font-mono font-bold tabular-nums ${val > 1
                              ? 'txt-orange'
                              : 'txt-subtle'}"
                          >
                            ${val === 1 ? 'Any' : `≥ ${val}`}
                          </span>
                        </div>
                        <input
                          id="min-sub-${sub.key}"
                          type="range"
                          min="1"
                          max="10"
                          step="1"
                          value=${val}
                          onInput=${(e) =>
                            updateMinSubStat(sub.key, Number(e.target.value))}
                          style=${{
                            '--slider-accent': cat.colorHex,
                            background: `linear-gradient(to right, ${cat.colorHex} ${pct}%, var(--stat-track-empty) ${pct}%)`,
                          }}
                          class="gbc-filter-slider"
                        />
                      </div>
                    `;
                  })}
                </div>
              `;
            })}
          </div>
        `}
      </div>

      <!-- Row 5: Expert Arbitrary Filter Query (DSL) — Folded by Default -->
      <div class="filter-substats-section">
        <div class="toolbar-head">
          <button
            type="button"
            onClick=${() => setShowExpertQuery((prev) => !prev)}
            aria-expanded=${showExpertQuery}
            class="substat-collapse-btn"
          >
            ${showExpertQuery
              ? html`<${ChevronDown} className="icon-sm" aria-hidden="true" />`
              : html`<${ChevronRight} className="icon-sm" aria-hidden="true" />`}
            <span>Expert Filter Query (DSL)</span>
            ${expertQueryStatus &&
            !expertQueryStatus.isEmpty &&
            (expertQueryStatus.ok
              ? html`
                  <span class="font-mono text-11 font-bold tabular-nums txt-cyan">
                    · ${expertQueryStatus.shownCount} of ${expertQueryStatus.preQueryCount}
                    ${expertQueryStatus.hasSort ? ' · Custom Sort' : ''}
                    ${expertQueryStatus.limit !== null
                      ? ` · Top ${expertQueryStatus.limit}`
                      : ''}
                  </span>
                `
              : html`
                  <span class="font-mono text-11 font-bold txt-danger">
                    · Syntax error (col ${expertQueryStatus.errorCol ?? 1})
                  </span>
                `)}
          </button>

          ${draftQuery.length > 0 &&
          html`
            <button
              type="button"
              onClick=${() => commitExpertQueryNow('')}
              class="gbc-btn gbc-btn--subreset"
            >
              Clear Query
            </button>
          `}
        </div>

        ${showExpertQuery &&
        html`
          <div class="expert-query-drawer">
            <div class="expert-query-input-wrap">
              <label for="expert-filter-query" class="sr-only">
                Expert build filter query
              </label>
              <textarea
                id="expert-filter-query"
                rows="2"
                value=${draftQuery}
                onInput=${(e) => handleDraftQueryInput(e.target.value)}
                onBlur=${() => {
                  if (draftQuery !== expertQuery) {
                    commitExpertQueryNow(draftQuery);
                  }
                }}
                onKeyDown=${(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    commitExpertQueryNow(e.currentTarget.value);
                  }
                }}
                placeholder="e.g. top >= 8 and stroke >= 9 order by serve + stroke desc limit 15"
                spellcheck="false"
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                class="expert-query-textarea font-mono ${!isQueryPending &&
                expertQueryStatus &&
                !expertQueryStatus.isEmpty &&
                !expertQueryStatus.ok
                  ? 'has-error'
                  : ''}"
              />
            </div>

            <div class="expert-query-meta-bar">
              <div class="expert-query-status tabular-nums">
                ${isQueryPending
                  ? html`
                      <span class="font-mono text-11 font-semibold txt-warn">
                        Waiting for typing pause...
                      </span>
                    `
                  : expertQueryStatus && !expertQueryStatus.isEmpty
                    ? expertQueryStatus.ok
                      ? html`
                          <span class="font-mono text-11 font-bold txt-gain">
                            ${expertQueryStatus.hasPredicate
                              ? `Matched ${expertQueryStatus.matchedCount} of ${expertQueryStatus.preQueryCount} builds`
                              : `Selected ${expertQueryStatus.preQueryCount} builds`}
                            ${expertQueryStatus.hasSort ? ' · Custom sort active' : ''}
                            ${expertQueryStatus.limit !== null
                              ? ` · Limit ${expertQueryStatus.limit} (${expertQueryStatus.shownCount} shown)`
                              : ''}
                          </span>
                        `
                      : html`
                          <span class="font-mono text-11 font-bold txt-danger">
                            ${expertQueryStatus.error}
                            ${expertQueryStatus.isRetainingFallback &&
                            html`
                              <span class="font-normal txt-muted">
                                {' '}(showing previous valid results)
                              </span>
                            `}
                          </span>
                        `
                    : html`
                        <span class="text-11 txt-muted">
                          Stacks with filters above and auto-runs after pause. Ctrl/Cmd+Enter applies immediately.
                        </span>
                      `}
              </div>

              <div class="wrap-row-xs">
                <button
                  type="button"
                  onClick=${() => setShowQuerySyntax((prev) => !prev)}
                  aria-expanded=${showQuerySyntax}
                  class="quick-range-btn"
                >
                  ${showQuerySyntax ? 'Hide Syntax' : 'Syntax & Examples'}
                </button>
              </div>
            </div>

            ${showQuerySyntax &&
            html`
              <div class="expert-query-help">
                <div class="expert-query-examples">
                  <span class="text-11 font-bold txt-body">Examples:</span>
                  <div class="wrap-row-xs">
                    ${EXPERT_QUERY_EXAMPLES.map(
                      (ex) => html`
                        <button
                          key=${ex.label}
                          type="button"
                          onClick=${() => commitExpertQueryNow(ex.query)}
                          title=${ex.query}
                          class="quick-range-btn"
                        >
                          ${ex.label}
                        </button>
                      `,
                    )}
                  </div>
                </div>

                <div class="expert-query-ref-grid font-mono text-11">
                  <div>
                    <strong class="txt-strong">Sub-Stats (1–10):</strong>${' '}
                    <span class="txt-muted">
                      top, slice, angle, placement, serve, stroke, volley, speed (spd), dash, reaction, stop
                    </span>
                  </div>
                  <div>
                    <strong class="txt-strong">Group Avgs & Sums:</strong>${' '}
                    <span class="txt-muted">
                      spin, control (ctrl), power (pwr), speed_avg · spin_sum, control_sum, power_sum, speed_sum
                    </span>
                  </div>
                  <div>
                    <strong class="txt-strong">Build & Gear:</strong>${' '}
                    <span class="txt-muted">
                      total (/40), total_stats (/110), level, char (alex, nina, harry, kate), racket, shoes, nontrivial, can_equip, has_gear, spin_pts..speed_pts
                    </span>
                  </div>
                  <div>
                    <strong class="txt-strong">Clauses & Math:</strong>${' '}
                    <span class="txt-muted">
                      [where] expr [order by | sort expr [asc|desc], ...] [limit N] · and, or, not, in (...), min, max, sum, avg, abs, round, floor, ceil, clamp, if
                    </span>
                  </div>
                </div>
              </div>
            `}
          </div>
        `}
      </div>
    </div>
  `;
}
