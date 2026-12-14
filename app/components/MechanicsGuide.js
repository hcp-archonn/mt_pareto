import { useEffect, useState } from 'preact/hooks';
import { html } from '../html.js';
import {
  CHARACTERS,
  CHARACTER_MAP,
  DEFAULT_AVAILABLE_EQUIPMENT,
  DEFAULT_EQUIPMENT,
  RACKETS,
  RACKET_MAP,
  ROM_STAT_THRESHOLDS,
  SHOES,
  STAT_CATEGORIES,
  SUB_STATS,
  evaluateExactSubStat,
  getAllCharsPartnerViabilitySummary,
} from '../data/marioTennisStats.js';
import {
  CHARACTER_PORTRAIT_16,
  RACKET_ICON,
  SHOES_ICON,
} from '../data/gbcAssets.js';

const DEFAULT_PARTNER_VIABILITY = getAllCharsPartnerViabilitySummary(
  DEFAULT_AVAILABLE_EQUIPMENT,
);

const formatGearDeltas = (deltas) => {
  const entries = SUB_STATS.filter((s) => (deltas[s.key] ?? 0) !== 0).map(
    (s) => {
      const val = deltas[s.key];
      return {
        key: s.key,
        label: s.label,
        val,
        text: `${s.label} ${val > 0 ? `+${val}` : `−${Math.abs(val)}`}`,
      };
    },
  );
  return entries;
};

const EXAMPLE_CHAR_ID = 'alex';
const EXAMPLE_LEVEL = 61;
const EXAMPLE_TOTAL_PTS = EXAMPLE_LEVEL - 1;
const EXAMPLE_CAT_ID = 'power';
const EXAMPLE_CAT_PTS = 18;
const EXAMPLE_OTHER_PTS = EXAMPLE_TOTAL_PTS - EXAMPLE_CAT_PTS;
const EXAMPLE_RACKET_ID = 'gold';
const EXAMPLE_EQUIPMENT = { racket: EXAMPLE_RACKET_ID, shoes: 'normal' };

const EXAMPLE_CHAR = CHARACTER_MAP[EXAMPLE_CHAR_ID];
const EXAMPLE_CAT = STAT_CATEGORIES.find((c) => c.id === EXAMPLE_CAT_ID);
const EXAMPLE_RACKET = RACKET_MAP[EXAMPLE_RACKET_ID];
const EXAMPLE_UNCLAMPED_SCORE = 5 * EXAMPLE_CAT_PTS - EXAMPLE_TOTAL_PTS;
const EXAMPLE_RAW_SCORE = Math.max(-127, Math.min(127, EXAMPLE_UNCLAMPED_SCORE));

const EXAMPLE_SUBSTATS = EXAMPLE_CAT.subStatKeys.map((key) => {
  const meta = SUB_STATS.find((s) => s.key === key);
  const thresholds = ROM_STAT_THRESHOLDS[EXAMPLE_CHAR_ID][key];
  const passedCount = thresholds.filter((t) => EXAMPLE_RAW_SCORE > t).length;
  const firstMiss = thresholds.find((t) => EXAMPLE_RAW_SCORE <= t);
  const baseBar = evaluateExactSubStat(
    EXAMPLE_CHAR_ID,
    key,
    EXAMPLE_RAW_SCORE,
    DEFAULT_EQUIPMENT,
  );
  const delta = EXAMPLE_RACKET.deltas[key] ?? 0;
  const unclampedFinal = baseBar + delta;
  const finalBar = evaluateExactSubStat(
    EXAMPLE_CHAR_ID,
    key,
    EXAMPLE_RAW_SCORE,
    EXAMPLE_EQUIPMENT,
  );
  return {
    key,
    label: meta.label,
    thresholds,
    passedCount,
    firstMiss,
    baseBar,
    delta,
    unclampedFinal,
    finalBar,
    wasClamped: unclampedFinal !== finalBar,
  };
});

const EXAMPLE_BASE_SUM = EXAMPLE_SUBSTATS.reduce((acc, s) => acc + s.baseBar, 0);
const EXAMPLE_FINAL_SUM = EXAMPLE_SUBSTATS.reduce((acc, s) => acc + s.finalBar, 0);
const EXAMPLE_FINAL_AVG = (EXAMPLE_FINAL_SUM / EXAMPLE_SUBSTATS.length).toFixed(1);

const formatSigned = (n) => (n > 0 ? `+${n}` : `${n < 0 ? `−${Math.abs(n)}` : '0'}`);
const formatThreshold = (n) => (n < 0 ? `−${Math.abs(n)}` : `${n}`);

export function MechanicsGuide({ hideRomRefs, resetSignal = 0 }) {
  const [thresholdCharId, setThresholdCharId] = useState('alex');

  useEffect(() => {
    if (resetSignal === 0) return;
    setThresholdCharId('alex');
  }, [resetSignal]);

  const thresholdChar = CHARACTER_MAP[thresholdCharId];
  const thresholdTable = ROM_STAT_THRESHOLDS[thresholdCharId];

  return html`
    <section
      id="mechanics"
      aria-label="Guide, Numbers Explained, Stat Caps and Credits"
      class="gbc-panel"
    >
      <div class="gbc-panel-header">
        <h2 class="gbc-panel-title gbc-pixel-text">
          Guide: How Stats, Decay & the Frontier Work
        </h2>
        <span class="text-11 font-mono text-cream">
          Mechanics · Metrics · Lv 1 Bonuses & Lv 99 Caps · Credits
        </span>
      </div>

      <div class="guide-body">
        <div class="guide-two-col">
          <!-- Left: Full Explanation of Mechanics & Numbers -->
          <div class="stack-md text-sm txt-body leading-relaxed">
            <h3 class="guide-subheading">
              Why Four Consecutive Levels Define the Frontier
            </h3>

            ${hideRomRefs
              ? html`
                  <p>
                    In <em>Mario Tennis</em> (Game Boy Color), leveling up
                    grants 1 stat point per level from Lv 1 to Lv 99 (up to 98
                    points total) across four categories:${' '}
                    <strong style=${{ color: 'var(--stat-spin-text)' }}>Spin</strong>,${' '}
                    <strong style=${{ color: 'var(--stat-control-text)' }}>Control</strong>,${' '}
                    <strong style=${{ color: 'var(--stat-power-text)' }}>Power</strong>, and${' '}
                    <strong style=${{ color: 'var(--stat-speed-text)' }}>Speed</strong>.
                    Every time you spend a point on one category, that group
                    moves toward its next bar thresholds while the three
                    unchosen categories slip backward slightly (stat decay).
                  </p>
                `
              : html`
                  <p>
                    In <em>Mario Tennis</em> (Game Boy Color), leveling up
                    grants 1 allocation point per level from Lv 1 to Lv 99
                    across four stat categories:${' '}
                    <strong style=${{ color: 'var(--stat-spin-text)' }}>Spin</strong>,${' '}
                    <strong style=${{ color: 'var(--stat-control-text)' }}>Control</strong>,${' '}
                    <strong style=${{ color: 'var(--stat-power-text)' }}>Power</strong>, and${' '}
                    <strong style=${{ color: 'var(--stat-speed-text)' }}>Speed</strong>.
                    Inside <code class="text-xs">RecomputeCharacterStats</code>,
                    each category's signed decay score is computed and compared
                    against 9 per-substat ROM thresholds:
                  </p>

                  <div class="guide-formula-box">
                    raw = clamp(5 × points_spent − (level − 1), −127, +127) →
                    count(raw ${'>'} threshold) + 1
                  </div>
                `}

            <p>
              Specifically, investing 1 point raises that category's internal
              progress score by${' '}
              <span class="font-mono font-bold txt-gain">+4</span> while every
              unchosen category drops by${' '}
              <span class="font-mono font-bold txt-danger">−1</span>. Because
              raising all four categories once over four consecutive levels
              changes every group's score by${' '}
              <span class="font-mono font-bold txt-strong">
                +4 − 1 − 1 − 1 = +1
              </span>
              , any build from 4 or more levels earlier is strictly matched or
              beaten by a build at your target level.
            </p>

            <p>
              Builds from <strong>1, 2, or 3 levels earlier</strong> cannot
              always be recreated at the target level without losing a bar in
              another category, so they remain non-dominated on the Pareto
              frontier (giving windows like <strong>Lv 96–99</strong>, or shorter${' '}
              <strong>Lv 1 only</strong> / <strong>Lv 1–2</strong> /${' '}
              <strong>Lv 1–3</strong> near Level 1). For <strong>Alex</strong>${' '}
              and <strong>Nina</strong>,${' '}
              ${!hideRomRefs
                ? html`<code>ApplyEquipmentStatDeltas</code> adds `
                : 'equipped '}
              rackets and shoes adjust the final 1–10 bars (clamped between 1
              and 10), and unchecking unavailable gear automatically
              recalculates the best replacement builds.
            </p>

            <div class="guide-card guide-card--lg text-xs stack-sm">
              <div class="font-bold txt-strong">
                Frontier Metrics & Filtering Rules
              </div>
              <ul class="guide-bullets txt-muted">
                <li>
                  <strong>Balanced Total (out of 40.00):</strong> Sum of the 4
                  stat-group averages (<code>Spin Avg + Control Avg + Power Avg + Speed Avg</code>).
                  Gives Spin (2 sub-stats), Control (2), Power (3), and Speed
                  (4) equal weight out of 10 each.
                </li>
                <li>
                  <strong>Group Avg (e.g. 8.3/10) & Sum (e.g. 25/30):</strong>${' '}
                  Mean bar height inside a single stat group alongside the raw
                  total of its bars (out of 20 for Spin/Control, 30 for Power,
                  40 for Speed).
                </li>
                <li>
                  <strong>Point Split (Spn/Ctr/Pwr/Spd):</strong> How many
                  level-up points were spent in each group; their sum always
                  equals <code>Level − 1</code>.
                </li>
                <li>
                  <strong>Pareto Optimal:</strong> A build is kept on the
                  frontier only if no other build in the selected scope beats or
                  matches it on all 11 sub-stats and strictly beats it on at
                  least one (exact 11-substat ties are grouped together).
                </li>
                <li>
                  <strong>Nontrivial Partners (All 4 Pool):</strong> In the${' '}
                  <strong>All 4</strong> pool, Harry and Kate (who cannot equip
                  gear) are flagged <em>trivial</em> whenever a qualifying build
                  simply maxes three full stat groups to <code>10/10</code> and
                  dumps the fourth—since equipped Alex and Nina dominate or tie
                  nearly every well-rounded line at high levels. With all gear
                  enabled, nontrivial partner builds appear in${' '}
                  <span class="font-mono font-semibold txt-strong">
                    ${DEFAULT_PARTNER_VIABILITY.viableLabel}
                  </span>${' '}
                  and vanish in${' '}
                  <span class="font-mono font-semibold txt-strong">
                    ${DEFAULT_PARTNER_VIABILITY.dominatedLabel}
                  </span>.
                </li>
              </ul>
            </div>
          </div>

          <!-- Right: Level 1 Base Sub-Stats & Lv 99 Cap Requirements Table -->
          <div class="stack-md">
            <div class="guide-subheading">
              Level 1 Starting Bonuses & Lv 99 Cap Requirements
            </div>
            <div class="guide-caps-table-wrap">
              <table class="data-table data-table--fit text-xs">
                <thead>
                  <tr class="table-head-caps">
                    <th class="th-caps th-caps--first">Character</th>
                    <th class="th-caps">Lv 1 Bonuses (${'>'}1)</th>
                    ${STAT_CATEGORIES.map(
                      (cat) => html`
                        <th
                          key=${cat.id}
                          class="th-caps text-right"
                          style=${{ color: `var(--stat-${cat.id}-text)` }}
                        >
                          ${cat.shortLabel}
                        </th>
                      `,
                    )}
                    <th class="th-caps th-caps--last text-right nowrap">
                      Lv 99 Cap Sum
                    </th>
                  </tr>
                </thead>
                <tbody>
                  ${CHARACTERS.map((char) => {
                    const capSum =
                      char.lv99CapPoints.spin +
                      char.lv99CapPoints.control +
                      char.lv99CapPoints.power +
                      char.lv99CapPoints.speed;
                    const lv1Bonuses = SUB_STATS.filter(
                      (s) => char.baseSubStats[s.key] > 1,
                    ).map((s) => `${s.label} ${char.baseSubStats[s.key]}`);

                    return html`
                      <tr key=${char.id}>
                        <td class="td-caps td-caps--first font-bold txt-strong nowrap">
                          <div class="flex-row-sm">
                            <img
                              src=${CHARACTER_PORTRAIT_16[char.id]}
                              alt=""
                              aria-hidden="true"
                              referrerPolicy="no-referrer"
                              class="cell-portrait-20 pixelated"
                            />
                            <span>${char.name}</span>
                          </div>
                        </td>
                        <td class="td-caps text-11 font-semibold txt-body">
                          ${lv1Bonuses.join(', ')}
                        </td>
                        <td class="td-caps text-right font-mono font-semibold tabular-nums txt-body">
                          ${char.lv99CapPoints.spin}pt
                        </td>
                        <td class="td-caps text-right font-mono font-semibold tabular-nums txt-body">
                          ${char.lv99CapPoints.control}pt
                        </td>
                        <td class="td-caps text-right font-mono font-semibold tabular-nums txt-body">
                          ${char.lv99CapPoints.power}pt
                        </td>
                        <td class="td-caps text-right font-mono font-semibold tabular-nums txt-body">
                          ${char.lv99CapPoints.speed}pt
                        </td>
                        <td class="td-caps td-caps--last text-right font-mono font-bold tabular-nums txt-strong nowrap">
                          ${capSum} / 98
                        </td>
                      </tr>
                    `;
                  })}
                </tbody>
              </table>
            </div>
            <p class="text-xs font-medium txt-muted leading-relaxed">
              Every unmentioned Level 1 sub-stat starts at <strong>1</strong>. At
              Level 99, every character requires 109–121 total points to max all
              four categories without equipment—more than the 98 level-up points
              available—so every maxed build involves a real trade-off.
            </p>
          </div>
        </div>

        <!-- Worked Example: Thresholds & Equipment in Practice -->
        <div class="guide-example-box">
          <div class="guide-example-head">
            <h3 class="guide-subheading">
              ${hideRomRefs
                ? 'Worked Example: Bar Thresholds in Practice'
                : 'Worked Example: ROM Thresholds & Gear Clamping in Practice'}
            </h3>
            <span class="text-11 font-mono txt-subtle">
              ${EXAMPLE_CHAR.name} · Lv ${EXAMPLE_LEVEL} · ${EXAMPLE_CAT.label} (${EXAMPLE_CAT_PTS} pts) · ${EXAMPLE_RACKET.name}
            </span>
          </div>

          <div class="guide-example-scenario">
            <span class="guide-example-pill">
              <img
                src=${CHARACTER_PORTRAIT_16[EXAMPLE_CHAR_ID]}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                class="cell-portrait-20 pixelated"
              />
              <span>${EXAMPLE_CHAR.name} (Lv ${EXAMPLE_LEVEL})</span>
            </span>
            <span class="guide-example-pill guide-example-pill--power">
              ${EXAMPLE_CAT.label}: ${EXAMPLE_CAT_PTS} / ${EXAMPLE_TOTAL_PTS} pts
            </span>
            <span class="guide-example-pill">
              Other 3 stats: ${EXAMPLE_OTHER_PTS} pts
            </span>
            <span class="guide-example-pill">
              <img
                src=${RACKET_ICON[EXAMPLE_RACKET_ID]}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                class="equip-chip-img pixelated"
              />
              <span>${EXAMPLE_RACKET.name}</span>
            </span>
          </div>

          <div class="guide-example-steps">
            <!-- Step 1 -->
            <div class="guide-example-step">
              <div class="guide-step-title">
                <span class="guide-step-num">1</span>
                <span>
                  ${hideRomRefs
                    ? `Compute ${EXAMPLE_CAT.label}'s Net Progress Score`
                    : `Compute ${EXAMPLE_CAT.label}'s Signed Decay Score`}
                </span>
              </div>
              <p class="text-xs txt-body leading-relaxed">
                At <strong>Lv ${EXAMPLE_LEVEL}</strong>, ${EXAMPLE_CHAR.name} has
                spent <strong>${EXAMPLE_TOTAL_PTS}</strong> total level-up points:
                ${' '}<strong>${EXAMPLE_CAT_PTS}</strong> in${' '}
                <strong style=${{ color: 'var(--stat-power-text)' }}>${EXAMPLE_CAT.label}</strong>
                ${' '}and <strong>${EXAMPLE_OTHER_PTS}</strong> across Spin,
                Control, and Speed. Each Power point adds${' '}
                <span class="font-mono font-bold txt-gain">+4</span> while each
                point elsewhere decays Power by${' '}
                <span class="font-mono font-bold txt-danger">−1</span>:
              </p>
              <div class="guide-formula-box">
                ${hideRomRefs
                  ? html`
                      progress = (${EXAMPLE_CAT_PTS} × +4) + (${EXAMPLE_OTHER_PTS} × −1)
                      = 72 − ${EXAMPLE_OTHER_PTS} =${' '}
                      <span class="txt-gain">${formatSigned(EXAMPLE_RAW_SCORE)}</span>
                      ${' '}(or 5 × ${EXAMPLE_CAT_PTS} − ${EXAMPLE_TOTAL_PTS} =${' '}
                      <span class="txt-gain">${formatSigned(EXAMPLE_RAW_SCORE)}</span>)
                    `
                  : html`
                      raw = clamp(5 × ${EXAMPLE_CAT_PTS} − (${EXAMPLE_LEVEL} − 1), −127, +127)
                      = clamp(90 − ${EXAMPLE_TOTAL_PTS}, −127, +127) =${' '}
                      <span class="txt-gain">${formatSigned(EXAMPLE_RAW_SCORE)}</span>
                    `}
              </div>
            </div>

            <!-- Step 2 -->
            <div class="guide-example-step">
              <div class="guide-step-title">
                <span class="guide-step-num">2</span>
                <span>
                  ${hideRomRefs
                    ? `Check How Many of the 9 Bar Thresholds ${formatSigned(EXAMPLE_RAW_SCORE)} Beats`
                    : `Compare raw = ${formatSigned(EXAMPLE_RAW_SCORE)} Against ROM_STAT_THRESHOLDS.${EXAMPLE_CHAR_ID}`}
                </span>
              </div>
              <p class="text-xs txt-body leading-relaxed">
                ${hideRomRefs
                  ? html`
                      Every sub-stat starts at bar <strong>1</strong> and gains${' '}
                      <strong>+1</strong> for each of its 9 thresholds that the${' '}
                      <span class="font-mono font-bold">${formatSigned(EXAMPLE_RAW_SCORE)}</span>${' '}
                      score strictly exceeds. (For example, Stroke’s first
                      threshold is <span class="font-mono">−3</span>, which is
                      already beaten at Lv 1’s score of <span class="font-mono">0</span>—why
                      Alex begins with Stroke 2!)
                    `
                  : html`
                      For each ${EXAMPLE_CAT.label} sub-stat, count entries where${' '}
                      <code class="text-xs">raw ${'>'} threshold[i]</code> (strictly
                      greater), then add 1. Notice Stroke’s${' '}
                      <code class="text-xs">threshold[0] = −3</code> is already
                      beaten at Lv 1 (<code class="text-xs">raw = 0</code>), which
                      produces Alex’s Lv 1 Stroke bonus of 2.
                    `}
              </p>

              <div class="guide-substat-grid">
                ${EXAMPLE_SUBSTATS.map(
                  (sub) => html`
                    <div key=${sub.key} class="guide-substat-card">
                      <div class="guide-substat-head">
                        <span class="font-bold text-xs txt-strong">
                          ${sub.label}
                        </span>
                        <span class="font-mono text-11 txt-muted">
                          ${sub.passedCount}/9 passed → base${' '}
                          <strong class="txt-strong">${sub.baseBar}</strong>
                        </span>
                      </div>
                      <div
                        class="guide-threshold-strip"
                        aria-label=${`${sub.label} thresholds: ${sub.thresholds.join(', ')}`}
                      >
                        ${sub.thresholds.map((th, idx) => {
                          const passed = EXAMPLE_RAW_SCORE > th;
                          const isFirstMiss =
                            !passed &&
                            idx > 0 &&
                            EXAMPLE_RAW_SCORE > sub.thresholds[idx - 1];
                          return html`
                            ${isFirstMiss
                              ? html`<span
                                  class="guide-threshold-cutoff"
                                  title=${`Cutoff at ${formatSigned(EXAMPLE_RAW_SCORE)}`}
                                >|</span>`
                              : null}
                            <span
                              key=${idx}
                              class=${`guide-threshold-chip ${
                                passed
                                  ? 'guide-threshold-chip--pass'
                                  : 'guide-threshold-chip--miss'
                              }`}
                            >
                              ${th < 0 ? `−${Math.abs(th)}` : th}
                            </span>
                          `;
                        })}
                      </div>
                      <div class="text-11 font-mono txt-subtle">
                        ${formatSigned(EXAMPLE_RAW_SCORE)} ${'>'} ${sub.thresholds[sub.passedCount - 1]},
                        stops at ≤ ${sub.firstMiss} ⇒ 1 + ${sub.passedCount} =${' '}
                        <strong class="txt-strong">${sub.baseBar}</strong>
                      </div>
                    </div>
                  `,
                )}
              </div>

              <div class="guide-example-legend">
                <span>
                  <span class="guide-threshold-chip guide-threshold-chip--pass">
                    26
                  </span>${' '}
                  Cleared (${formatSigned(EXAMPLE_RAW_SCORE)} ${'>'} threshold)
                </span>
                <span>
                  <span class="guide-threshold-cutoff">|</span> Cutoff at score${' '}
                  <span class="font-mono font-bold">${formatSigned(EXAMPLE_RAW_SCORE)}</span>
                </span>
                <span>
                  <span class="guide-threshold-chip guide-threshold-chip--miss">
                    31
                  </span>${' '}
                  Not yet reached (${formatSigned(EXAMPLE_RAW_SCORE)} ≤ threshold)
                </span>
              </div>
            </div>

            <!-- Step 3 -->
            <div class="guide-example-step">
              <div class="guide-step-title">
                <span class="guide-step-num">3</span>
                <span>
                  ${hideRomRefs
                    ? `Apply ${EXAMPLE_RACKET.name} Modifiers & 1–10 Bar Cap`
                    : `Run ApplyEquipmentStatDeltas (${EXAMPLE_RACKET.name}) & Clamp [1, 10]`}
                </span>
              </div>
              <p class="text-xs txt-body leading-relaxed">
                ${hideRomRefs
                  ? html`
                      Equipping the <strong>${EXAMPLE_RACKET.name}</strong> adds
                      <span class="font-mono font-semibold"> Serve +2, Stroke +2, Volley −1</span>
                      ${' '}(Normal Shoes add <span class="font-mono">0</span>),
                      and every bar is capped between <strong>1</strong> and${' '}
                      <strong>10</strong>:
                    `
                  : html`
                      <code class="text-xs">ApplyEquipmentStatDeltas</code> adds${' '}
                      <code class="text-xs">RACKET_MAP.gold.deltas</code>
                      ${' '}(<code class="text-xs">serve: +2, stroke: +2, volley: −1</code>;
                      Normal Shoes <code class="text-xs">+0</code>) to the
                      unequipped bars and clamps to${' '}
                      <code class="text-xs">[1, 10]</code>:
                    `}
              </p>

              <div class="guide-gear-rows">
                ${EXAMPLE_SUBSTATS.map(
                  (sub) => html`
                    <div key=${sub.key} class="guide-gear-card">
                      <div class="font-bold text-xs txt-strong">${sub.label}</div>
                      <div class="guide-gear-math">
                        <span>${sub.baseBar}</span>
                        <span
                          class=${sub.delta >= 0 ? 'txt-gain font-bold' : 'txt-danger font-bold'}
                        >
                          ${sub.delta >= 0 ? `+ ${sub.delta}` : `− ${Math.abs(sub.delta)}`}
                        </span>
                        <span>=</span>
                        ${sub.wasClamped
                          ? html`
                              <span class="txt-subtle">${sub.unclampedFinal} →</span>
                              <span class="guide-final-badge">${sub.finalBar}/10</span>
                            `
                          : html`
                              <span class="guide-final-badge">${sub.finalBar}/10</span>
                            `}
                      </div>
                      <div class="text-11 txt-muted">
                        ${sub.wasClamped
                          ? 'Hits 10-bar ceiling (clamped from 11)'
                          : sub.delta < 0
                            ? 'Racket penalty lowers bar by 1'
                            : 'Reaches 10 cleanly with boost'}
                      </div>
                    </div>
                  `,
                )}
              </div>

              <div class="guide-example-summary">
                <span class="txt-body">
                  <strong>Unequipped Power:</strong>${' '}
                  <span class="font-mono">
                    ${EXAMPLE_SUBSTATS.map((s) => s.baseBar).join('/')} (Sum ${EXAMPLE_BASE_SUM}/30)
                  </span>
                </span>
                <span class="txt-strong font-semibold">
                  Final Power w/ ${EXAMPLE_RACKET.shortName}:${' '}
                  <span class="font-mono">
                    ${EXAMPLE_SUBSTATS.map((s) => s.finalBar).join('/')} · Sum ${EXAMPLE_FINAL_SUM}/30 · Avg ${EXAMPLE_FINAL_AVG}/10
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Equipment Modifiers & Effective Caps -->
        <div class="guide-example-box">
          <div class="guide-example-head">
            <h3 class="guide-subheading">
              Equipment Modifiers & Effective Cap Reductions
            </h3>
            <span class="text-11 font-mono txt-subtle">
              Applies to Alex & Nina · Final bars clamped 1–10
            </span>
          </div>

          <p class="text-xs txt-body leading-relaxed">
            Beyond boosting or penalizing sub-stats by <strong>1–3 bars</strong>,
            positive equipment modifiers lower the points needed to hit${' '}
            <strong>10/10</strong>—freeing those extra level-up points for other
            categories. At Lv 99, for example, <strong>Large Racket</strong>${' '}
            drops Nina’s Control cap from <strong>26 to 24 pts</strong>,${' '}
            <strong>Small Racket</strong> cuts her Power (<strong>29 → 27</strong>)
            and Spin (<strong>27 → 26</strong>) as well as Alex’s Spin (<strong>26 → 25</strong>),
            and negative penalties cap affected sub-stats below 10.
          </p>

          <div class="guide-equip-grid">
            <div class="guide-equip-group">
              <div class="guide-equip-subhead">Rackets (${RACKETS.length})</div>
              <div class="guide-caps-table-wrap">
                <table class="data-table data-table--fit text-xs">
                  <thead>
                    <tr class="table-head-caps">
                      <th class="th-caps th-caps--first">Racket</th>
                      <th class="th-caps th-caps--last">Sub-Stat Modifiers</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${RACKETS.map((r) => {
                      const entries = formatGearDeltas(r.deltas);
                      return html`
                        <tr key=${r.id}>
                          <td class="td-caps td-caps--first font-bold txt-strong nowrap">
                            <div class="flex-row-sm">
                              <img
                                src=${RACKET_ICON[r.id]}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                class="equip-chip-img pixelated"
                              />
                              <span>${r.shortName}</span>
                            </div>
                          </td>
                          <td class="td-caps td-caps--last font-mono text-11">
                            ${entries.length === 0
                              ? html`<span class="txt-subtle">No modifiers (0)</span>`
                              : entries.map(
                                  (e, i) => html`
                                    ${i > 0
                                      ? html`<span class="txt-faint">, </span>`
                                      : null}
                                    <span
                                      class=${e.val > 0
                                        ? 'txt-gain font-bold'
                                        : 'txt-danger font-bold'}
                                    >
                                      ${e.text}
                                    </span>
                                  `,
                                )}
                          </td>
                        </tr>
                      `;
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="guide-equip-group">
              <div class="guide-equip-subhead">Shoes (${SHOES.length})</div>
              <div class="guide-caps-table-wrap">
                <table class="data-table data-table--fit text-xs">
                  <thead>
                    <tr class="table-head-caps">
                      <th class="th-caps th-caps--first">Shoes</th>
                      <th class="th-caps th-caps--last">Sub-Stat Modifiers</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${SHOES.map((s) => {
                      const entries = formatGearDeltas(s.deltas);
                      return html`
                        <tr key=${s.id}>
                          <td class="td-caps td-caps--first font-bold txt-strong nowrap">
                            <div class="flex-row-sm">
                              <img
                                src=${SHOES_ICON[s.id]}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                class="equip-chip-img pixelated"
                              />
                              <span>${s.shortName}</span>
                            </div>
                          </td>
                          <td class="td-caps td-caps--last font-mono text-11">
                            ${entries.length === 0
                              ? html`<span class="txt-subtle">No modifiers (0)</span>`
                              : entries.map(
                                  (e, i) => html`
                                    ${i > 0
                                      ? html`<span class="txt-faint">, </span>`
                                      : null}
                                    <span
                                      class=${e.val > 0
                                        ? 'txt-gain font-bold'
                                        : 'txt-danger font-bold'}
                                    >
                                      ${e.text}
                                    </span>
                                  `,
                                )}
                          </td>
                        </tr>
                      `;
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <!-- Per-Character Thresholds Reference -->
        <div class="guide-example-box">
          <div class="guide-thresh-head">
            <div>
              <h3 class="guide-subheading">
                ${hideRomRefs
                  ? `All Bar Thresholds: ${thresholdChar.name} (Bars 2–10)`
                  : `ROM_STAT_THRESHOLDS.${thresholdCharId} (Bars 2–10)`}
              </h3>
              <p class="text-11 txt-muted mt-05">
                ${hideRomRefs
                  ? 'Score strictly above each threshold unlocks that bar (without equipment).'
                  : 'Exact 9-entry byte thresholds per sub-stat; bar = count(raw > t) + 1.'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Select character threshold table"
              class="guide-thresh-tabs"
            >
              ${CHARACTERS.map(
                (c) => html`
                  <button
                    key=${c.id}
                    type="button"
                    role="tab"
                    aria-selected=${c.id === thresholdCharId}
                    onClick=${() => setThresholdCharId(c.id)}
                    class="guide-thresh-tab ${c.id === thresholdCharId ? 'is-active' : ''}"
                  >
                    <img
                      src=${CHARACTER_PORTRAIT_16[c.id]}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      class="cell-portrait-20 pixelated"
                    />
                    <span>${c.name}</span>
                  </button>
                `,
              )}
            </div>
          </div>

          <div class="guide-caps-table-wrap">
            <table class="data-table data-table--fit text-xs">
              <thead>
                <tr class="table-head-caps">
                  <th class="th-caps th-caps--first">Sub-Stat</th>
                  <th class="th-thresh">Lv 1</th>
                  ${Array.from(
                    { length: 9 },
                    (_, i) => html`<th key=${i} class="th-thresh">→${i + 2}</th>`,
                  )}
                  <th class="th-caps th-caps--last text-right nowrap">
                    Lv 99 Base Cap
                  </th>
                </tr>
              </thead>
              <tbody>
                ${SUB_STATS.map((sub) => {
                  const arr = thresholdTable[sub.key];
                  const lv1Val = thresholdChar.baseSubStats[sub.key];
                  const capPts = Math.ceil((arr[8] + 99) / 5);
                  return html`
                    <tr key=${sub.key}>
                      <td class="td-caps td-caps--first font-bold nowrap">
                        <span style=${{ color: `var(--stat-${sub.category}-text)` }}>
                          ${sub.label}
                        </span>
                      </td>
                      <td class="td-thresh font-bold txt-strong">${lv1Val}</td>
                      ${arr.map((t, i) => {
                        const alreadyClearedAtLv1 = t < 0;
                        return html`
                          <td
                            key=${i}
                            class="td-thresh ${alreadyClearedAtLv1
                              ? 'txt-gain font-bold'
                              : 'txt-body'}"
                            title=${alreadyClearedAtLv1
                              ? `Already beaten at Lv 1 (score 0 > ${formatThreshold(t)})`
                              : `Score > ${formatThreshold(t)} unlocks bar ${i + 2}`}
                          >
                            ${formatThreshold(t)}
                          </td>
                        `;
                      })}
                      <td
                        class="td-caps td-caps--last text-right font-mono font-semibold tabular-nums txt-muted nowrap"
                        title=${`${sub.label} reaches 10/10 at Lv 99 with ${capPts} ${sub.category} pts (score > ${formatThreshold(arr[8])})`}
                      >
                        ${capPts}pt
                      </td>
                    </tr>
                  `;
                })}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Credits & Thanks -->
        <div class="guide-credits-box">
          <h3 class="guide-subheading">Credits & Resources</h3>
          <p class="text-xs txt-muted leading-relaxed">
            Built with community reverse-engineering and sprite preservation for${' '}
            <em>Mario Tennis</em> (Game Boy Color, Camelot / Nintendo):
          </p>
          <ul class="credits-grid">
            <li class="credit-card">
              <div class="font-bold txt-strong">
                <a
                  href="https://github.com/gerbiljames/mario-tennis-gbc-disasm/"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="credit-link"
                >
                  mario-tennis-gbc-disasm
                </a>
              </div>
              <p class="mt-05 text-11 txt-muted">
                Exact per-stat growth thresholds, decay math, equipment
                modifiers, movement/aim tables, and full 100-slot character
                physics data.
              </p>
            </li>
            <li class="credit-card">
              <div class="font-bold txt-strong">
                <a
                  href="https://gamefaqs.gamespot.com/boards/375072-mario-tennis/72833985"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="credit-link"
                >
                  FatRatKnight's Stat Research
                </a>
              </div>
              <p class="mt-05 text-11 txt-muted">
                Foundational GameFAQs stat-mechanics documentation and early
                equipment/leveling tables that inspired this explorer.
              </p>
            </li>
            <li class="credit-card">
              <div class="font-bold txt-strong">
                Mario Tennis (GBC) Sprites
              </div>
              <p class="mt-05 text-11 txt-muted">
                Authentic Game Boy Color portraits, equipment icons, and
                stat-card styling modeled after Camelot's original status
                screen.
              </p>
            </li>
            <li class="credit-card credit-card--verifiers">
              <div>
                <div class="font-bold txt-strong">
                  Independent Pareto Verifiers
                </div>
                <p class="mt-05 text-11 txt-muted">
                  Readable, standalone brute-force scripts that independently
                  recompute exact 11-substat frontier counts to cross-check this
                  app.
                </p>
              </div>
              <div class="stack-xs text-11 font-mono">
                <div class="wrap-row-credits">
                  <span class="font-sans font-semibold txt-body">Python:</span>
                  <a
                    href="./assets/pareto/verify_pareto.py"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="credit-link"
                  >
                    verify_pareto.py
                  </a>
                  <span class="txt-faint">·</span>
                  <a
                    href="https://godbolt.org/z/ejW5x4rK1"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="credit-link"
                  >
                    Run on Godbolt (PyPy)
                  </a>
                </div>
                <div class="wrap-row-credits">
                  <span class="font-sans font-semibold txt-body">Rust:</span>
                  <a
                    href="./assets/pareto/verify_pareto.rs"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="credit-link"
                  >
                    verify_pareto.rs
                  </a>
                  <span class="txt-faint">·</span>
                  <a
                    href="https://play.rust-lang.org/?version=stable&mode=release&edition=2024&gist=af189a055b4318dcccae355295b08c42"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="credit-link"
                  >
                    Run on Rust Playground
                  </a>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>
  `;
}
