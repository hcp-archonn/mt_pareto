import { html, Fragment } from '../html.js';
import { ChevronLeft, ChevronRight } from './Icons.js';
import {
  CHARACTERS,
  CHARACTER_MAP,
  DEFAULT_AVAILABLE_EQUIPMENT,
  FRONTIER_SCOPES,
  FRONTIER_SCOPE_MAP,
  RACKETS,
  SHOES,
  STAT_CATEGORIES,
  getAllCharsPartnerViabilitySummary,
  isTrivialThreeMaxBuild,
} from '../data/marioTennisStats.js';
import {
  CHARACTER_PORTRAIT_16,
  RACKET_ICON,
  SHOES_ICON,
} from '../data/gbcAssets.js';

const PRESET_END_LEVELS = [
  { label: 'Lv 1 only', endLevel: 1 },
  { label: 'Lv 1–4', endLevel: 4 },
  { label: 'Lv 37–40', endLevel: 40 },
  { label: 'Lv 61–64', endLevel: 64 },
  { label: 'Lv 96–99', endLevel: 99 },
];

export function WorkspaceToolbar({
  scopeId,
  onSelectScope,
  endLevel,
  onChangeEndLevel,
  availableEquipment,
  onChangeAvailableEquipment,
  frontierResult,
  filteredCount,
  hideRomRefs,
}) {
  const scopeMeta = FRONTIER_SCOPE_MAP[scopeId];
  const combinedScopes = FRONTIER_SCOPES.filter((s) => s.isCombined);
  const startLevel = Math.max(1, endLevel - 3);
  const priorLevelsCount = endLevel - startLevel;
  const peakBalanced =
    frontierResult.builds.length > 0 ? frontierResult.builds[0].balancedTotal : 0;

  const levelCounts = [];
  for (let lv = startLevel; lv <= endLevel; lv++) {
    levelCounts.push({
      level: lv,
      count: frontierResult.builds.filter((b) => b.level === lv).length,
    });
  }

  const earlierLevelsUsed = levelCounts
    .filter((item) => item.level < endLevel && item.count > 0)
    .map((item) => item.level);
  const earlierLevelsWithBuilds = earlierLevelsUsed.length;
  const earlierLevelsNote =
    priorLevelsCount === 0
      ? '(Lv 1 max)'
      : earlierLevelsWithBuilds === 0
        ? `of ${priorLevelsCount} prior`
        : earlierLevelsUsed.length >= 2 &&
            earlierLevelsUsed[earlierLevelsUsed.length - 1] -
              earlierLevelsUsed[0] ===
              earlierLevelsUsed.length - 1
          ? `of ${priorLevelsCount} (Lv ${earlierLevelsUsed[0]}–${earlierLevelsUsed[earlierLevelsUsed.length - 1]})`
          : `of ${priorLevelsCount} (Lv ${earlierLevelsUsed.join(', ')})`;

  const survivingRackets = new Set();
  const survivingShoes = new Set();
  const memberBuildCounts = {
    alex: 0,
    harry: 0,
    nina: 0,
    kate: 0,
  };
  let crossCharacterTies = 0;
  let nonTrivialPartnerCount = 0;

  for (const b of frontierResult.builds) {
    const charsInBuild = new Set();
    for (const v of b.variants) {
      survivingRackets.add(v.equipment.racket);
      survivingShoes.add(v.equipment.shoes);
      charsInBuild.add(v.characterId);
    }
    for (const cId of charsInBuild) {
      memberBuildCounts[cId]++;
    }
    if (charsInBuild.size > 1) {
      crossCharacterTies++;
    }
    if (
      (charsInBuild.has('harry') || charsInBuild.has('kate')) &&
      !isTrivialThreeMaxBuild(b.categoryAvgs)
    ) {
      nonTrivialPartnerCount++;
    }
  }

  const hasZeroPlayableLoadouts =
    availableEquipment.rackets.length === 0 ||
    availableEquipment.shoes.length === 0;

  const isAllChars = scopeId === 'all_chars';
  const viabilitySummary = isAllChars
    ? getAllCharsPartnerViabilitySummary(availableEquipment)
    : null;
  const partnerViableAtRange = viabilitySummary
    ? viabilitySummary.byEndLevel[endLevel]
    : false;

  const allRacketsEnabled = availableEquipment.rackets.length === RACKETS.length;
  const allShoesEnabled = availableEquipment.shoes.length === SHOES.length;
  const isAllGearEnabled = allRacketsEnabled && allShoesEnabled;
  const isNormalOnly =
    availableEquipment.rackets.length === 1 &&
    availableEquipment.rackets[0] === 'normal' &&
    availableEquipment.shoes.length === 1 &&
    availableEquipment.shoes[0] === 'normal';

  const handleToggleRacket = (id) => {
    const exists = availableEquipment.rackets.includes(id);
    const nextRackets = exists
      ? availableEquipment.rackets.filter((r) => r !== id)
      : [...availableEquipment.rackets, id];
    onChangeAvailableEquipment({
      ...availableEquipment,
      rackets: nextRackets,
    });
  };

  const handleToggleShoes = (id) => {
    const exists = availableEquipment.shoes.includes(id);
    const nextShoes = exists
      ? availableEquipment.shoes.filter((s) => s !== id)
      : [...availableEquipment.shoes, id];
    onChangeAvailableEquipment({
      ...availableEquipment,
      shoes: nextShoes,
    });
  };

  return html`
    <section
      aria-label="Character and Level Window Controls"
      class="gbc-panel"
    >
      <div class="gbc-panel-header">
        <div class="toolbar-title-wrap">
          <h1 class="gbc-panel-title gbc-panel-title--hero gbc-pixel-text">
            Mario Tennis (GBC) Pareto Frontier Explorer
          </h1>
        </div>
        <p class="gbc-header-pill">
          ${hideRomRefs
            ? 'Lv 1–99 · 4 Stat Groups · 11 Sub-Stats'
            : 'Exact ROM Threshold Engine · Lv 1–99 · Max 40.00 Balanced'}
        </p>
      </div>

      <div class="toolbar-grid">
        <!-- Left: Character & Combined Role Pool Selection -->
        <div class="toolbar-col">
          <div class="toolbar-head">
            <span class="toolbar-label">Select Character or Pool</span>
            <span class="toolbar-sublabel">${scopeMeta.roleLabel}</span>
          </div>

          <div class="stack-sm">
            <div
              role="tablist"
              aria-label="Single Characters"
              class="char-tabs-grid"
            >
              ${CHARACTERS.map((char) => {
                const isSelected = char.id === scopeId;
                return html`
                  <button
                    key=${char.id}
                    type="button"
                    role="tab"
                    aria-selected=${isSelected}
                    onClick=${() => onSelectScope(char.id)}
                    class="char-tab-btn ${isSelected ? 'is-selected gbc-pixel-text' : ''}"
                  >
                    <img
                      src=${CHARACTER_PORTRAIT_16[char.id]}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      class="char-tab-img pixelated"
                    />
                    <span>${char.name}</span>
                  </button>
                `;
              })}
            </div>

            <div class="combined-pools-row">
              <span class="combined-pools-label">Combined Pools:</span>
              <div
                role="tablist"
                aria-label="Combined Role Frontiers"
                class="combined-tabs-bar"
              >
                ${combinedScopes.map((cs) => {
                  const isSelected = cs.id === scopeId;
                  return html`
                    <button
                      key=${cs.id}
                      type="button"
                      role="tab"
                      aria-selected=${isSelected}
                      onClick=${() => onSelectScope(cs.id)}
                      class="combined-tab-btn ${isSelected ? 'is-selected gbc-pixel-text' : ''}"
                    >
                      <span>${cs.id === 'all_chars' ? 'All 4' : cs.name}</span>
                      ${cs.id !== 'all_chars' &&
                      html`
                        <span class="combined-tab-tag ${isSelected ? 'is-selected' : ''}">
                          (${cs.canEquip ? 'Main' : 'Partner'})
                        </span>
                      `}
                    </button>
                  `;
                })}
              </div>
            </div>
          </div>

          <div class="toolbar-desc">
            ${scopeMeta.description}
          </div>

          <div class="caps-block">
            <div class="caps-note">
              Points in one category (without gear) needed to reach 10/10 on
              all its sub-stats at${' '}
              <strong class="txt-strong">Lv ${endLevel}</strong> (of${' '}
              <span class="font-mono font-semibold txt-strong">
                ${endLevel - 1}
              </span>${' '}
              available):
            </div>
            ${scopeMeta.memberIds.map((mId) => {
              const member = CHARACTER_MAP[mId];
              const ptsAvailable = Math.max(0, endLevel - 1);
              const capEntries = STAT_CATEGORIES.map((cat) => {
                const needed = Math.ceil(
                  (member.maxThresholds[cat.id] + endLevel - 1) / 5,
                );
                const earliestLevel =
                  Math.ceil(member.maxThresholds[cat.id] / 4) + 1;
                return {
                  cat,
                  needed,
                  earliestLevel,
                  reachable: needed <= ptsAvailable,
                };
              });
              const anyReachable = capEntries.some((e) => e.reachable);
              const earliestOverall = capEntries.reduce((best, cur) =>
                cur.earliestLevel < best.earliestLevel ? cur : best,
              );

              return html`
                <div key=${mId} class="caps-row">
                  <span class="caps-row-label">
                    ${scopeMeta.isCombined
                      ? `${member.name} Lv ${endLevel} Caps:`
                      : `Lv ${endLevel} Base Caps:`}
                  </span>
                  ${!anyReachable
                    ? html`
                        <span class="caps-unreachable">
                          Cannot max any group yet at Lv ${endLevel} (earliest
                          base 10/10:${' '}
                          <strong style=${{ color: `var(--stat-${earliestOverall.cat.id}-text)` }}>
                            ${earliestOverall.cat.label}
                          </strong>${' '}
                          at Lv ${earliestOverall.earliestLevel})
                        </span>
                      `
                    : capEntries.map(
                        (entry, idx) => html`
                          <${Fragment} key=${entry.cat.id}>
                            ${idx > 0 &&
                            html`<span aria-hidden="true" class="txt-faint">·</span>`}
                            <span
                              class="font-mono font-semibold tabular-nums ${entry.reachable ? '' : 'txt-faint'}"
                              style=${entry.reachable
                                ? { color: `var(--stat-${entry.cat.id}-text)` }
                                : undefined}
                              title=${entry.reachable
                                ? `${entry.needed} points in ${entry.cat.label} maxes all ${entry.cat.label} sub-stats at Lv ${endLevel} (unequipped)`
                                : `Not enough points to max ${entry.cat.label} at Lv ${endLevel} without gear (earliest at Lv ${entry.earliestLevel})`}
                            >
                              ${entry.cat.label}${' '}
                              ${entry.reachable
                                ? `${entry.needed}pt`
                                : `Lv ${entry.earliestLevel}+`}
                            </span>
                          </${Fragment}>
                        `,
                      )}
                </div>
              `;
            })}
          </div>
        </div>

        <!-- Right: Consecutive 4-Level Range Picker -->
        <div class="toolbar-col">
          <div class="toolbar-head">
            <label for="end-level-slider" class="toolbar-label">
              Level Range (4 Levels)
            </label>
            <div class="toolbar-level-meta">
              ${isAllChars &&
              html`
                <span
                  class="font-mono text-11 font-bold tabular-nums ${partnerViableAtRange
                    ? 'txt-gain'
                    : 'txt-danger'}"
                >
                  ${nonTrivialPartnerCount > 0
                    ? `${nonTrivialPartnerCount} nontrivial partner${nonTrivialPartnerCount === 1 ? '' : 's'}`
                    : '0 nontrivial partners'}
                </span>
              `}
              <span class="level-window-badge tabular-nums gbc-pixel-text">
                ${startLevel === endLevel
                  ? 'Lv 1 only'
                  : `Lv ${startLevel} – Lv ${endLevel}`}
              </span>
            </div>
          </div>

          <div class="level-slider-row">
            <button
              type="button"
              onClick=${() => onChangeEndLevel(Math.max(1, endLevel - 1))}
              disabled=${endLevel <= 1}
              aria-label="Decrease target level by 1"
              class="stepper-btn"
            >
              <${ChevronLeft} className="icon-md" aria-hidden="true" />
            </button>

            <div class="slider-track-col">
              <input
                id="end-level-slider"
                type="range"
                min="1"
                max="99"
                value=${endLevel}
                onInput=${(e) =>
                  onChangeEndLevel(Number(e.target.value), { debounce: true })}
                onChange=${(e) =>
                  onChangeEndLevel(Number(e.target.value), { debounce: false })}
                style=${viabilitySummary
                  ? { background: viabilitySummary.gradientCss }
                  : undefined}
                class=${viabilitySummary
                  ? 'gbc-range-slider'
                  : 'gbc-range-slider--plain'}
              />
              <div class="slider-ticks tabular-nums">
                <span>Lv 1</span>
                <span>Lv 25</span>
                <span>Lv 50</span>
                <span>Lv 75</span>
                <span>Lv 96–99</span>
              </div>
              ${viabilitySummary &&
              html`
                <div class="viability-legend">
                  <span class="inline-row-sm">
                    <span
                      class="legend-swatch legend-swatch--green"
                      aria-hidden="true"
                    />
                    <span>
                      Nontrivial partners (${viabilitySummary.viableLabel})
                    </span>
                  </span>
                  <span class="inline-row-sm">
                    <span
                      class="legend-swatch legend-swatch--red"
                      aria-hidden="true"
                    />
                    <span>
                      Only trivial max-3 ties (${viabilitySummary.dominatedLabel})
                    </span>
                  </span>
                </div>
              `}
            </div>

            <button
              type="button"
              onClick=${() => onChangeEndLevel(Math.min(99, endLevel + 1))}
              disabled=${endLevel >= 99}
              aria-label="Increase target level by 1"
              class="stepper-btn"
            >
              <${ChevronRight} className="icon-md" aria-hidden="true" />
            </button>
          </div>

          <div class="quick-ranges-row">
            <span class="text-xs font-bold txt-body">Quick ranges:</span>
            <div class="wrap-row-sm">
              ${PRESET_END_LEVELS.map((preset) => {
                const active = preset.endLevel === endLevel;
                return html`
                  <button
                    key=${preset.endLevel}
                    type="button"
                    onClick=${() => onChangeEndLevel(preset.endLevel)}
                    class="quick-range-btn tabular-nums ${active ? 'is-active gbc-pixel-text' : ''}"
                  >
                    ${preset.label}
                  </button>
                `;
              })}
            </div>
          </div>

          <p class="toolbar-foot-note">
            ${isAllChars
              ? 'Evaluates all four characters across the enabled equipment below, highlighting where nontrivial Harry and Kate builds still survive.'
              : scopeMeta.isCombined
                ? scopeMeta.canEquip
                  ? 'Evaluates all Alex and Nina builds across the enabled racket × shoe combinations so either protagonist can dominate the other.'
                  : 'Evaluates all Harry and Kate base-stat builds together (partners cannot equip gear) so either partner can dominate the other.'
                : scopeMeta.canEquip
                  ? 'Frontier evaluates all enabled racket × shoe combinations together; unchecking unavailable gear reveals replacement builds.'
                  : 'Doubles partners cannot equip rackets or shoes in Story Mode, so their frontier uses base stats only.'}
          </p>
        </div>
      </div>

      <!-- Available Equipment Checklist with Pixel Sprites -->
      ${scopeMeta.canEquip &&
      html`
        <div class="equip-pool-panel">
          <div class="toolbar-head">
            <div class="wrap-row-sm align-baseline">
              <span class="toolbar-label">
                Available Equipment (Frontier Pool)
              </span>
              <span class="font-mono text-11 font-semibold tabular-nums txt-muted">
                ${availableEquipment.rackets.length}/${RACKETS.length} Rackets ·${' '}
                ${availableEquipment.shoes.length}/${SHOES.length} Shoes (${availableEquipment.rackets.length * availableEquipment.shoes.length} loadouts)
              </span>
            </div>
            <div class="wrap-row-xs">
              <button
                type="button"
                disabled=${isAllGearEnabled}
                onClick=${() => onChangeAvailableEquipment(DEFAULT_AVAILABLE_EQUIPMENT)}
                class="gbc-btn gbc-btn--sm"
              >
                Select All Gear
              </button>
              <button
                type="button"
                disabled=${isNormalOnly}
                onClick=${() =>
                  onChangeAvailableEquipment({
                    rackets: ['normal'],
                    shoes: ['normal'],
                  })}
                class="gbc-btn gbc-btn--sm"
              >
                Normal Only
              </button>
            </div>
          </div>

          <div class="equip-pool-rows">
            <div class="equip-pool-group">
              <span class="equip-pool-group-label">Rackets</span>
              <div class="wrap-row-xs">
                ${RACKETS.map((r) => {
                  const checked = availableEquipment.rackets.includes(r.id);
                  return html`
                    <label
                      key=${r.id}
                      title=${r.summary}
                      class="equip-chip ${checked ? '' : 'is-unchecked'}"
                    >
                      <input
                        type="checkbox"
                        checked=${checked}
                        onChange=${() => handleToggleRacket(r.id)}
                        class="checkbox-orange"
                      />
                      <img
                        src=${RACKET_ICON[r.id]}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        class="equip-chip-img pixelated ${checked ? '' : 'is-muted'}"
                      />
                      <span>${r.shortName}</span>
                    </label>
                  `;
                })}
              </div>
            </div>

            <div class="equip-pool-group">
              <span class="equip-pool-group-label">Shoes</span>
              <div class="wrap-row-xs">
                ${SHOES.map((s) => {
                  const checked = availableEquipment.shoes.includes(s.id);
                  return html`
                    <label
                      key=${s.id}
                      title=${s.summary}
                      class="equip-chip ${checked ? '' : 'is-unchecked'}"
                    >
                      <input
                        type="checkbox"
                        checked=${checked}
                        onChange=${() => handleToggleShoes(s.id)}
                        class="checkbox-orange"
                      />
                      <img
                        src=${SHOES_ICON[s.id]}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        class="equip-chip-img pixelated ${checked ? '' : 'is-muted'}"
                      />
                      <span>${s.shortName}</span>
                    </label>
                  `;
                })}
              </div>
            </div>
          </div>

          ${hasZeroPlayableLoadouts &&
          html`
            <p class="text-xs font-semibold txt-danger">
              No complete equipment loadout is enabled for Alex or Nina (select at least one racket and one pair of shoes).
            </p>
          `}
        </div>
      `}

      <!-- Summary KPI Strip -->
      <div class="kpi-strip">
        <div class="kpi-cell">
          <div class="kpi-label">Builds on Frontier</div>
          <div class="kpi-value tabular-nums">
            ${frontierResult.builds.length.toLocaleString()}${' '}
            <span class="kpi-sub">
              (${filteredCount.toLocaleString()} shown)
            </span>
          </div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Peak Balanced Total</div>
          <div class="kpi-value kpi-value--accent tabular-nums">
            ${peakBalanced.toFixed(2)}<span class="kpi-sub"> / 40</span>
          </div>
        </div>
        <div
          class="kpi-cell"
          title="How many levels below the window cap still have optimal builds that avoid stat decay"
        >
          <div class="kpi-label">Lower Levels on Frontier</div>
          <div class="kpi-value tabular-nums">
            ${earlierLevelsWithBuilds}${' '}
            <span class="kpi-sub">${earlierLevelsNote}</span>
          </div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">
            ${scopeMeta.isCombined
              ? 'Survivors by Character'
              : 'Equipment on Frontier'}
          </div>
          <div class="kpi-value kpi-value--sm tabular-nums">
            ${isAllChars
              ? html`
                  <div class="kpi-allchars-lines">
                    <span>
                      Alex ${memberBuildCounts.alex.toLocaleString()} · Nina${' '}
                      ${memberBuildCounts.nina.toLocaleString()}
                    </span>
                    <span class="txt-body font-semibold">
                      Harry ${memberBuildCounts.harry.toLocaleString()} · Kate${' '}
                      ${memberBuildCounts.kate.toLocaleString()}${' '}
                      <span class="font-normal txt-subtle">
                        (${nonTrivialPartnerCount} nontrivial)
                      </span>
                    </span>
                  </div>
                `
              : scopeMeta.isCombined
                ? html`
                    ${CHARACTER_MAP[scopeMeta.memberIds[0]].name}${' '}
                    ${memberBuildCounts[scopeMeta.memberIds[0]].toLocaleString()} ·${' '}
                    ${CHARACTER_MAP[scopeMeta.memberIds[1]].name}${' '}
                    ${memberBuildCounts[scopeMeta.memberIds[1]].toLocaleString()}${' '}
                    <span class="kpi-sub">(${crossCharacterTies} ties)</span>
                  `
                : scopeMeta.canEquip
                  ? html`
                      <span class="text-lg">
                        ${survivingRackets.size}R · ${survivingShoes.size}S${' '}
                        <span class="kpi-sub">
                          (${frontierResult.evaluatedUniqueStates.toLocaleString()} states)
                        </span>
                      </span>
                    `
                  : html`
                      <span class="text-lg">
                        Base Only${' '}
                        <span class="kpi-sub">
                          (${frontierResult.evaluatedUniqueStates.toLocaleString()} states)
                        </span>
                      </span>
                    `}
          </div>
        </div>
      </div>
    </section>
  `;
}
