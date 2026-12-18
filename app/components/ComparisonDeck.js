import { html } from '../html.js';
import { ArrowLeftRight, Columns3, X } from './Icons.js';
import {
  CHARACTER_MAP,
  SUB_STATS,
  evaluateExactSubStat,
} from '../data/marioTennisStats.js';
import {
  CHARACTER_LOSE_PORTRAIT,
  CHARACTER_WIN_PORTRAIT,
} from '../data/gbcAssets.js';
import { GbcStatScreen } from './GbcStatScreen.js';

function getBaseSubStats(build) {
  if (build.isFixed || !build.scores || !build.characterId) {
    return undefined;
  }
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

function getBuildDisplayName(build, hideRomRefs) {
  if (build.isFixed) {
    return hideRomRefs
      ? (build.plainDisplayName ?? build.displayName ?? 'Character')
      : (build.displayName ?? 'Character');
  }
  return (
    CHARACTER_MAP[build.characterId]?.name ?? build.displayName ?? 'Character'
  );
}

function getBuildCompactTag(build, hideRomRefs) {
  const name = getBuildDisplayName(build, hideRomRefs);
  if (build.isFixed) {
    return build.fixedLevelLabel === 'Lv1' ? `${name} Lv 1` : name;
  }
  return `${name} Lv ${build.level}`;
}

function getBuildFixedLevelLabel(build, hideRomRefs) {
  if (!build.isFixed) return undefined;
  return hideRomRefs ? '' : (build.fixedLevelLabel ?? '');
}

export function ComparisonDeck({
  scopeName,
  pinnedBuilds,
  onRemovePin,
  onSwapWithBaseline,
  onClearPins,
  onPinTopThree,
  canPinTopThree,
  hideRomRefs = false,
}) {
  const baseline = pinnedBuilds[0] ?? null;

  return html`
    <section
      id="compare"
      aria-label="Side-by-Side Build Comparison"
      class="gbc-panel cv-section"
    >
      <div class="gbc-panel-header">
        <div class="compare-title-row">
          <${Columns3} className="icon-md" aria-hidden="true" />
          <h2 class="gbc-panel-title gbc-pixel-text">
            Side-by-Side Build Comparison
          </h2>
        </div>

        <div class="wrap-row-md">
          ${pinnedBuilds.slice(1).map((build, altIdx) => {
            const optionNum = altIdx + 2;
            const buildTag = getBuildCompactTag(build, hideRomRefs);
            const baseTag = getBuildCompactTag(pinnedBuilds[0], hideRomRefs);
            return html`
              <button
                key=${build.id}
                type="button"
                onClick=${() => onSwapWithBaseline(build.id)}
                title="Swap Baseline (${baseTag}) with Option ${optionNum} (${buildTag})"
                aria-label="Swap Baseline with Option ${optionNum} (${buildTag})"
                class="gbc-btn gbc-btn--xs"
              >
                <${ArrowLeftRight}
                  className="icon-sm txt-orange"
                  aria-hidden="true"
                />
                <span>
                  Base ↔ Opt ${optionNum} (${buildTag})
                </span>
              </button>
            `;
          })}
          <span class="font-mono text-xs font-bold tabular-nums text-cream gbc-pixel-text nowrap">
            ${pinnedBuilds.length} / 3 pinned
          </span>
          ${pinnedBuilds.length > 0 &&
          html`
            <button
              type="button"
              onClick=${onClearPins}
              class="gbc-btn gbc-btn--xs"
            >
              Clear All
            </button>
          `}
        </div>
      </div>

      ${pinnedBuilds.length === 0
        ? html`
            <div class="empty-state-panel empty-state-panel--sm">
              <p class="text-sm font-semibold txt-body">
                Pin up to 3 frontier builds or fixed character sheets from the
                tables or roster to compare them side by side inside authentic
                GBC Stat Screens.
              </p>
              ${canPinTopThree &&
              html`
                <button
                  type="button"
                  onClick=${onPinTopThree}
                  class="gbc-btn gbc-btn--cyan gbc-btn--display gbc-pixel-text"
                >
                  Pin Top 3 Builds for ${scopeName}
                </button>
              `}
            </div>
          `
        : html`
            <div class="compare-grid">
              ${pinnedBuilds.map((build, idx) => {
                const isBaseline = idx === 0;
                const totalDelta = baseline
                  ? build.balancedTotal - baseline.balancedTotal
                  : 0;
                const hasVisibleDelta = Math.abs(totalDelta) >= 0.005;

                const reactionPortrait =
                  !isBaseline && baseline && build.characterId
                    ? totalDelta > 1e-9
                      ? CHARACTER_WIN_PORTRAIT[build.characterId]
                      : totalDelta < -1e-9
                        ? CHARACTER_LOSE_PORTRAIT[build.characterId]
                        : undefined
                    : undefined;
                const resolvedPortraitSrc = reactionPortrait ?? build.portraitSrc;

                const arrowDeltas = {};
                if (!isBaseline && baseline) {
                  for (const sub of SUB_STATS) {
                    arrowDeltas[sub.key] =
                      build.subStats[sub.key] - baseline.subStats[sub.key];
                  }
                }

                const subtitle = isBaseline
                  ? 'Baseline'
                  : hasVisibleDelta
                    ? `Option ${idx + 1} · ${totalDelta > 0 ? '+' : ''}${totalDelta.toFixed(2)} vs Base`
                    : `Option ${idx + 1} · Even vs Base`;
                const buildTag = getBuildCompactTag(build, hideRomRefs);

                return html`
                  <${GbcStatScreen}
                    key=${build.id}
                    compact=${true}
                    characterId=${build.characterId}
                    displayName=${build.isFixed
                      ? getBuildDisplayName(build, hideRomRefs)
                      : undefined}
                    portraitSrc=${resolvedPortraitSrc}
                    level=${build.level}
                    levelLabel=${getBuildFixedLevelLabel(build, hideRomRefs)}
                    canEquip=${build.isFixed ? false : undefined}
                    points=${build.points}
                    subStats=${build.subStats}
                    baseSubStats=${getBaseSubStats(build)}
                    equipment=${build.equipment}
                    balancedTotal=${build.balancedTotal}
                    bottomSummaryRight=${build.bottomSummaryRight}
                    arrowDeltas=${!isBaseline ? arrowDeltas : undefined}
                    bannerSubtitle=${subtitle}
                    hideRomRefs=${hideRomRefs}
                    headerAction=${html`
                      <button
                        type="button"
                        onClick=${() => onRemovePin(build.id)}
                        aria-label="Remove ${buildTag} from comparison"
                        class="gbc-compare-close-btn"
                      >
                        <${X} className="icon-sm" aria-hidden="true" />
                      </button>
                    `}
                  />
                `;
              })}
            </div>
          `}
    </section>
  `;
}
