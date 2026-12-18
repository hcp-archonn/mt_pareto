import { html } from '../html.js';
import { STAT_CATEGORIES } from '../data/marioTennisStats.js';

const PIP_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function SegmentedPipBar({
  value,
  category,
  delta,
  compact = false,
}) {
  const cat = STAT_CATEGORIES.find((c) => c.id === category);
  const clamped = Math.max(0, Math.min(10, value));

  return html`
    <div class="stat-meter-row">
      <div
        class="stat-meter-track ${compact ? 'is-compact' : ''}"
        role="img"
        aria-label="${cat.label} level ${clamped} of 10"
      >
        ${PIP_INDICES.map((idx) => {
          const filled = idx < clamped;
          return html`
            <span
              key=${idx}
              class="stat-meter-pip ${compact ? 'is-compact' : ''} ${filled ? 'is-filled' : ''}"
              style=${filled ? { backgroundColor: cat.colorHex } : undefined}
            />
          `;
        })}
      </div>
      <span class="stat-meter-val font-mono tabular-nums txt-strong">
        ${clamped}
      </span>
      ${typeof delta === 'number' &&
      html`
        <span
          aria-hidden=${delta === 0}
          class="stat-meter-delta font-mono tabular-nums ${delta > 0
            ? 'txt-gain'
            : delta < 0
              ? 'txt-danger'
              : 'is-zero'}"
        >
          ${delta > 0 ? `+${delta}` : delta < 0 ? delta : ''}
        </span>
      `}
    </div>
  `;
}

export function CategoryProgressCell({ category, sum, maxSum, avg }) {
  const cat = STAT_CATEGORIES.find((c) => c.id === category);
  const pct = Math.max(0, Math.min(100, (sum / maxSum) * 100));

  return html`
    <div
      class="stat-cell-progress"
      title="${cat.label}: ${avg.toFixed(2)}/10 average (${sum}/${maxSum} total across sub-stats)"
    >
      <div class="stat-cell-head">
        <span class="stat-cell-avg font-mono tabular-nums txt-strong">
          ${avg.toFixed(1)}
        </span>
        <span class="stat-cell-sum font-mono tabular-nums txt-subtle">
          ${sum}/${maxSum}
        </span>
      </div>
      <div class="stat-cell-track">
        <div
          class="stat-cell-fill"
          style=${{
            width: `${pct.toFixed(1)}%`,
            backgroundColor: cat.colorHex,
          }}
        />
      </div>
    </div>
  `;
}
