import { html } from '../html.js';
import { BRAND_ICON } from '../data/gbcAssets.js';

export function LoadingModal({
  visible,
  scopeName,
  startLevel,
  endLevel,
  progress,
  statusText,
}) {
  if (!visible) return null;

  const clampedPct = Math.max(0, Math.min(100, Math.round(progress || 0)));
  const rangeLabel =
    startLevel === endLevel ? `Lv ${endLevel}` : `Lv ${startLevel}–${endLevel}`;

  return html`
    <div
      class="loading-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loading-modal-title"
      aria-busy="true"
    >
      <div class="gbc-panel loading-modal">
        <div class="gbc-panel-header gbc-panel-header--compact">
          <h2 id="loading-modal-title" class="gbc-panel-title gbc-pixel-text">
            Loading...
          </h2>
          <span class="gbc-header-pill tabular-nums">${clampedPct}%</span>
        </div>

        <div class="loading-modal-body">
          <div class="loading-modal-hero">
            <img
              src=${BRAND_ICON}
              alt=""
              aria-hidden="true"
              width="40"
              height="40"
              referrerPolicy="no-referrer"
              class="loading-modal-star pixelated"
            />
            <div class="loading-modal-copy">
              <p class="loading-modal-heading">
                Computing Pareto frontier for ${scopeName} (${rangeLabel})
              </p>
              <p class="loading-modal-status">
                ${statusText || 'Evaluating non-dominated stat distributions...'}
              </p>
            </div>
          </div>

          <div
            class="loading-progress-track"
            role="progressbar"
            aria-valuenow=${clampedPct}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              class="loading-progress-fill"
              style=${{ width: `${Math.max(6, clampedPct)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  `;
}
