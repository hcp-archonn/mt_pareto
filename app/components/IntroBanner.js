import { html } from '../html.js';
import { ArrowDownRight, BookOpen } from './Icons.js';

export function IntroBanner() {
  return html`
    <section
      id="intro"
      aria-label="Introduction and How to Read Numbers"
      class="gbc-panel"
    >
      <div class="gbc-panel-header gbc-panel-header--compact">
        <span class="gbc-panel-title gbc-panel-title--sm gbc-pixel-text">
          About This Explorer
        </span>
        <a href="#mechanics" class="intro-header-cta">
          <${BookOpen} className="icon-sm txt-orange" aria-hidden="true" />
          <span>Full Mechanics, Thresholds & Curves</span>
          <${ArrowDownRight} className="icon-sm txt-subtle" aria-hidden="true" />
        </a>
      </div>

      <div class="intro-body">
        <p class="intro-lead">
          In <em>Mario Tennis</em> (Game Boy Color), raising one stat group when
          you level up causes the other three groups to <strong>decay</strong>,
          so no single build can max every stat. This tool lists every${' '}
          <strong>non-dominated (Pareto frontier)</strong> build for your chosen
          character, equipment, and level range—meaning every build shown cannot
          be strictly beaten across all 11 sub-stats by any other valid build.
          You can also${' '}
          <a href="#checker" class="inline-link">build & test your own setup</a>,${' '}
          <a href="#compare" class="inline-link">compare up to 3 builds side by side</a>,
          or${' '}
          <a href="#roster" class="inline-link">inspect all 100 in-game characters</a>.
        </p>

        <div class="intro-key-grid">
          <div class="intro-key-card">
            <div class="intro-key-title">
              Balanced Total (<span class="font-mono">/40</span>)
            </div>
            <p class="intro-key-desc">
              Sum of the 4 stat group averages (each${' '}
              <span class="font-mono font-semibold">1.0–10.0</span>). Higher
              means stronger all-around stats; specialists can still qualify
              with a lower total.
            </p>
          </div>

          <div class="intro-key-card">
            <div class="intro-key-title">
              Point Split (<span class="font-mono">Spn/Ctr/Pwr/Spd</span>)
            </div>
            <p class="intro-key-desc">
              Level-up points invested in Spin, Control, Power, and Speed (adding
              up to <span class="font-mono font-semibold">Level − 1</span>).
            </p>
          </div>

          <div class="intro-key-card">
            <div class="intro-key-title">
              Stat Averages & Bars (<span class="font-mono">1–10</span>)
            </div>
            <p class="intro-key-desc">
              Each column shows a group's average (<span class="font-mono font-semibold">/10</span>) and sub-stat sum; expanding a row opens the full 1–10 in-game stat bars.
            </p>
          </div>
        </div>
      </div>
    </section>
  `;
}
