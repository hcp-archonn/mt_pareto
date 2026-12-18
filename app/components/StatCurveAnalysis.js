import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import katex from 'katex';
import { html } from '../html.js';
import {
  CHARACTERS,
  CHARACTER_MAP,
  DEFAULT_EQUIPMENT,
  ROM_STAT_THRESHOLDS,
  STAT_CATEGORIES,
  SUB_STATS,
  evaluateExactSubStat,
} from '../data/marioTennisStats.js';
import { CHARACTER_PORTRAIT_16 } from '../data/gbcAssets.js';
import { AlertTriangle, ChevronDown } from './Icons.js';

export const MASTER_TEMPLATE_K = [0, 6, 10, 14, 18, 22, 27, 33, 40];
const MASTER_TEMPLATE_DIFFS = [6, 4, 4, 4, 4, 5, 6, 7];

const SPECIAL_TEMPLATE_KEY = '__template__';
const SPECIAL_CUSTOM_KEY = '__custom__';

const GAME_T0_MIN = -10;
const GAME_T0_MAX = 6;
const GAME_T8_MIN = 24;
const GAME_T8_MAX = 65;

const GLOBAL_AXIS_MIN = -15;
const GLOBAL_AXIS_MAX = 70;
const GLOBAL_AXIS_TICKS = [-10, 0, 10, 20, 30, 40, 50, 60, 70];

const SUB_STAT_META_MAP = Object.fromEntries(SUB_STATS.map((s) => [s.key, s]));

function formatSigned(n) {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return '0';
}

function formatNum(n) {
  return n < 0 ? `−${Math.abs(n)}` : `${n}`;
}

function formatSeam(n) {
  const rounded = Math.round(n * 100) / 100;
  return rounded < 0 ? `−${Math.abs(rounded)}` : `${rounded}`;
}

function clampInt(val, min, max) {
  const num = Math.round(Number(val));
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, num));
}

export function evaluateForwardMasterK(i) {
  if (i <= 2) return -i * i + 7 * i;
  if (i <= 5) return 4 * i + 2;
  return 0.5 * i * i - 0.5 * i + 12;
}

export function evaluateContinuousSubStat(t0, diff, score) {
  const raw = Math.max(-127, Math.min(127, score));
  const z = (40 * (raw - t0)) / diff;
  const continuousBar = evaluateContinuousBarCurveAtRealX(t0, diff, raw);

  let phaseId = 'early';
  if (raw <= t0) phaseId = 'base';
  else if (z >= 40) phaseId = 'max';
  else if (z < 10) phaseId = 'early';
  else if (z < 22) phaseId = 'middle';
  else phaseId = 'late';

  const bar =
    raw <= t0
      ? 1
      : raw > t0 + diff
        ? 10
        : Math.max(1, Math.min(10, Math.ceil(continuousBar) - 1));

  return {
    raw,
    z,
    phaseId,
    continuousBar,
    bar,
  };
}

function evaluateContinuousBarCurveAtRealX(t0, diff, realX) {
  const z = (40 * (realX - t0)) / diff;
  if (z <= -8) return 1;
  if (z >= 40) return 10;
  let i;
  if (z < 10) {
    i = 3.5 - 0.5 * Math.sqrt(Math.max(0, 49 - 4 * z));
  } else if (z < 22) {
    i = (z - 2) / 4;
  } else {
    i = 0.5 + Math.sqrt(Math.max(0, 2 * z - 23.75));
  }
  return Math.max(1, Math.min(10, 2 + i));
}

function MathTex({ tex, display = false, className = '' }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    if (!ref.current) return;
    katex.render(tex, ref.current, {
      displayMode: display,
      throwOnError: false,
      strict: false,
    });
  }, [tex, display]);

  return html`<span ref=${ref} class="curve-katex ${className}" />`;
}

const PHASE_META = [
  {
    id: 'early',
    label: 'Early Phase (Accelerating)',
    rangeTex: '0 < z < 10 \\;\\cdot\\; 0 < i < 2',
    slopePct: '15% → 10% per bar',
  },
  {
    id: 'middle',
    label: 'Middle Phase (Linear Core)',
    rangeTex: '10 \\le z < 22 \\;\\cdot\\; 2 \\le i < 5',
    slopePct: 'Steady 10% per bar',
  },
  {
    id: 'late',
    label: 'Late Phase (Diminishing Returns)',
    rangeTex: '22 \\le z < 40 \\;\\cdot\\; 5 \\le i < 8',
    slopePct: '12.5% → 15% → 17.5% per bar',
  },
];

export function StatCurveAnalysis({ hideRomRefs, resetSignal = 0 }) {
  const [charId, setCharId] = useState('alex');
  const [subStatKey, setSubStatKey] = useState('stroke');
  const [lastGameSubStatKey, setLastGameSubStatKey] = useState('stroke');
  const [customT0, setCustomT0] = useState(0);
  const [customT8, setCustomT8] = useState(40);
  const [viewMode, setViewMode] = useState('bar');
  const [showLinearBaseline, setShowLinearBaseline] = useState(false);
  const [score, setScore] = useState(15);
  const [showResearchNote, setShowResearchNote] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isBodyHidden, setIsBodyHidden] = useState(true);

  const svgRef = useRef(null);
  const isDraggingRef = useRef(false);
  const collapseRafRef = useRef(0);
  const collapseTimerRef = useRef(null);

  const clearCollapseTimers = () => {
    if (collapseRafRef.current) {
      cancelAnimationFrame(collapseRafRef.current);
      collapseRafRef.current = 0;
    }
    if (collapseTimerRef.current !== null) {
      clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  };

  useEffect(() => clearCollapseTimers, []);

  useEffect(() => {
    if (resetSignal === 0) return;
    clearCollapseTimers();
    setCharId('alex');
    setSubStatKey('stroke');
    setLastGameSubStatKey('stroke');
    setCustomT0(0);
    setCustomT8(40);
    setViewMode('bar');
    setShowLinearBaseline(false);
    setScore(15);
    setShowResearchNote(false);
    setIsExpanded(false);
    setIsBodyHidden(true);
  }, [resetSignal]);

  const handleTogglePanel = () => {
    clearCollapseTimers();
    if (!isExpanded) {
      setIsBodyHidden(false);
      collapseRafRef.current = requestAnimationFrame(() => {
        collapseRafRef.current = requestAnimationFrame(() => {
          collapseRafRef.current = 0;
          setIsExpanded(true);
        });
      });
    } else {
      setIsExpanded(false);
      collapseTimerRef.current = setTimeout(() => {
        collapseTimerRef.current = null;
        setIsBodyHidden(true);
      }, 260);
    }
  };

  const handleCollapseTransitionEnd = (e) => {
    if (
      !isExpanded &&
      e.target === e.currentTarget &&
      e.propertyName === 'grid-template-rows'
    ) {
      clearCollapseTimers();
      setIsBodyHidden(true);
    }
  };

  const isTemplate = subStatKey === SPECIAL_TEMPLATE_KEY;
  const isCustom = subStatKey === SPECIAL_CUSTOM_KEY;
  const isSpecial = isTemplate || isCustom;

  const charMeta = CHARACTER_MAP[charId];
  const subMeta = isSpecial ? null : SUB_STAT_META_MAP[subStatKey];

  const { t0, t8, thresholds } = useMemo(() => {
    if (isTemplate) {
      return {
        t0: 0,
        t8: 40,
        thresholds: [...MASTER_TEMPLATE_K],
      };
    }
    if (isCustom) {
      const d = customT8 - customT0;
      return {
        t0: customT0,
        t8: customT8,
        thresholds: MASTER_TEMPLATE_K.map((k) => customT0 + Math.floor((d * k) / 40)),
      };
    }
    const arr = ROM_STAT_THRESHOLDS[charId][subStatKey];
    return {
      t0: arr[0],
      t8: arr[8],
      thresholds: arr,
    };
  }, [isTemplate, isCustom, customT0, customT8, charId, subStatKey]);

  const diffT8T0 = t8 - t0;
  const clampedScore = Math.max(GLOBAL_AXIS_MIN, Math.min(GLOBAL_AXIS_MAX, score));

  const generatedThresholds = useMemo(
    () => MASTER_TEMPLATE_K.map((k) => t0 + Math.floor((diffT8T0 * k) / 40)),
    [t0, diffT8T0],
  );

  const preStartScore = t0 - (diffT8T0 * 8) / 40;
  const seam2Score = t0 + (diffT8T0 * 10) / 40;
  const seam5Score = t0 + (diffT8T0 * 22) / 40;

  const evalResult = useMemo(
    () => evaluateContinuousSubStat(t0, diffT8T0, clampedScore),
    [t0, diffT8T0, clampedScore],
  );

  const discreteRuleBar = useMemo(() => {
    if (!isSpecial) {
      return evaluateExactSubStat(charId, subStatKey, clampedScore, DEFAULT_EQUIPMENT);
    }
    let bar = 1;
    for (let idx = 0; idx < thresholds.length; idx++) {
      if (clampedScore > thresholds[idx]) bar++;
      else break;
    }
    return bar;
  }, [isSpecial, charId, subStatKey, clampedScore, thresholds]);

  const handleSelectCharTab = (nextCharId) => {
    setCharId(nextCharId);
    if (isSpecial) {
      setSubStatKey(lastGameSubStatKey);
    }
  };

  const handleSelectSubStatDropdown = (nextKey) => {
    setSubStatKey(nextKey);
    if (nextKey !== SPECIAL_TEMPLATE_KEY && nextKey !== SPECIAL_CUSTOM_KEY) {
      setLastGameSubStatKey(nextKey);
    }
  };

  const handleSelectMatrixCell = (nextCharId, nextSubKey) => {
    setCharId(nextCharId);
    setSubStatKey(nextSubKey);
    setLastGameSubStatKey(nextSubKey);
  };

  // SVG Plot Geometry (640 x 326)
  const SVG_W = 640;
  const SVG_H = 326;
  const PAD = { top: 28, right: 38, bottom: 46, left: 50 };
  const PLOT_W = SVG_W - PAD.left - PAD.right;
  const PLOT_H = SVG_H - PAD.top - PAD.bottom;

  const xForScore = (x) =>
    PAD.left + ((x - GLOBAL_AXIS_MIN) / (GLOBAL_AXIS_MAX - GLOBAL_AXIS_MIN)) * PLOT_W;
  const yForBar = (b) => PAD.top + ((10 - b) / 9) * PLOT_H;

  const xForIndex = (i) => PAD.left + (i / 8) * PLOT_W;
  const yForThreshold = (th) =>
    PAD.top + ((GLOBAL_AXIS_MAX - th) / (GLOBAL_AXIS_MAX - GLOBAL_AXIS_MIN)) * PLOT_H;

  const updateScoreFromPointer = (clientX, clientY) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    let nextX;
    if (viewMode === 'bar') {
      const relX = ((clientX - rect.left) / rect.width) * SVG_W;
      const ratio = Math.max(0, Math.min(1, (relX - PAD.left) / PLOT_W));
      nextX = Math.round(GLOBAL_AXIS_MIN + ratio * (GLOBAL_AXIS_MAX - GLOBAL_AXIS_MIN));
    } else {
      const relY = ((clientY - rect.top) / rect.height) * SVG_H;
      const ratio = Math.max(0, Math.min(1, (relY - PAD.top) / PLOT_H));
      nextX = Math.round(GLOBAL_AXIS_MAX - ratio * (GLOBAL_AXIS_MAX - GLOBAL_AXIS_MIN));
    }
    setScore(Math.max(GLOBAL_AXIS_MIN, Math.min(GLOBAL_AXIS_MAX, nextX)));
  };

  const handleSvgPointerDown = (e) => {
    isDraggingRef.current = true;
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
    }
    updateScoreFromPointer(e.clientX, e.clientY);
  };

  const handleSvgPointerMove = (e) => {
    if (!isDraggingRef.current) return;
    updateScoreFromPointer(e.clientX, e.clientY);
  };

  const handleSvgPointerUp = () => {
    isDraggingRef.current = false;
  };

  // Precompute SVG data for Bar Curve bar(x)
  const barChartData = useMemo(() => {
    // Draw discrete staircase directly from x > t_i (steps rise at exact thresholds t_i)
    let startBar = 1;
    for (let idx = 0; idx < thresholds.length; idx++) {
      if (GLOBAL_AXIS_MIN > thresholds[idx]) startBar++;
      else break;
    }
    const stepCommands = [
      `M ${xForScore(GLOBAL_AXIS_MIN).toFixed(1)} ${yForBar(startBar).toFixed(1)}`,
    ];
    let currentBar = startBar;
    for (let idx = 0; idx < thresholds.length; idx++) {
      const th = thresholds[idx];
      if (th <= GLOBAL_AXIS_MIN) continue;
      if (th >= GLOBAL_AXIS_MAX) break;
      const nextBar = idx + 2;
      if (nextBar > currentBar) {
        const px = xForScore(th).toFixed(1);
        stepCommands.push(`L ${px} ${yForBar(currentBar).toFixed(1)}`);
        stepCommands.push(`L ${px} ${yForBar(nextBar).toFixed(1)}`);
        currentBar = nextBar;
      }
    }
    stepCommands.push(
      `L ${xForScore(GLOBAL_AXIS_MAX).toFixed(1)} ${yForBar(currentBar).toFixed(1)}`,
    );

    const sampleSet = new Set();
    const steps = 170;
    for (let idx = 0; idx <= steps; idx++) {
      sampleSet.add(
        GLOBAL_AXIS_MIN + (idx / steps) * (GLOBAL_AXIS_MAX - GLOBAL_AXIS_MIN),
      );
    }
    for (const crit of [preStartScore, t0, seam2Score, seam5Score, t8]) {
      if (crit >= GLOBAL_AXIS_MIN && crit <= GLOBAL_AXIS_MAX) {
        sampleSet.add(crit);
      }
    }
    const sortedSamples = Array.from(sampleSet).sort((a, b) => a - b);
    const curveCommands = sortedSamples.map((x, idx) => {
      const yVal = evaluateContinuousBarCurveAtRealX(t0, diffT8T0, x);
      return `${idx === 0 ? 'M' : 'L'} ${xForScore(x).toFixed(1)} ${yForBar(yVal).toFixed(1)}`;
    });

    const linStart = Math.max(GLOBAL_AXIS_MIN, t0 - diffT8T0 / 8);
    const linEnd = Math.min(GLOBAL_AXIS_MAX, t8);
    const linY1 = Math.max(1, Math.min(10, 2 + (8 * (linStart - t0)) / diffT8T0));
    const linY2 = Math.max(1, Math.min(10, 2 + (8 * (linEnd - t0)) / diffT8T0));

    const thresholdNodes = thresholds.map((th, i) => ({
      barAfter: i + 2,
      threshold: th,
      x: xForScore(th),
      yAfter: yForBar(i + 2),
    }));

    return {
      stepPath: stepCommands.join(' '),
      curvePath: curveCommands.join(' '),
      linearX1: xForScore(linStart),
      linearY1: yForBar(linY1),
      linearX2: xForScore(linEnd),
      linearY2: yForBar(linY2),
      thresholdNodes,
    };
  }, [thresholds, t0, t8, diffT8T0, preStartScore, seam2Score, seam5Score]);

  // Precompute SVG data for Threshold Curve th(i)
  const thresholdChartData = useMemo(() => {
    const curveCommands = [];
    const samples = 96;
    for (let sIdx = 0; sIdx <= samples; sIdx++) {
      const i = (sIdx / samples) * 8;
      const thVal = t0 + (diffT8T0 * evaluateForwardMasterK(i)) / 40;
      curveCommands.push(
        `${sIdx === 0 ? 'M' : 'L'} ${xForIndex(i).toFixed(1)} ${yForThreshold(thVal).toFixed(1)}`,
      );
    }
    const points = thresholds.map((th, i) => ({
      i,
      bar: i + 2,
      th,
      x: xForIndex(i),
      y: yForThreshold(th),
    }));
    return {
      curvePath: curveCommands.join(' '),
      points,
      linearX1: xForIndex(0),
      linearY1: yForThreshold(t0),
      linearX2: xForIndex(8),
      linearY2: yForThreshold(t8),
    };
  }, [t0, t8, diffT8T0, thresholds]);

  const activeSubjectLabel = isTemplate
    ? 'Template (t₀=0, t₈=40)'
    : isCustom
      ? `Custom (t₀=${formatNum(t0)}, t₈=${formatNum(t8)})`
      : `${charMeta.name} · ${subMeta.label}`;

  const lv1JumpScore = 0;
  const midJumpScore = Math.round(t0 + diffT8T0 * 0.45);
  const capJumpScore = Math.min(GLOBAL_AXIS_MAX, t8 + 1);

  const activePhaseSummary =
    evalResult.phaseId === 'base'
      ? {
          label: 'At Base Floor',
          rangeTex: 'x \\le t_0',
        }
      : evalResult.phaseId === 'max'
        ? {
            label: 'Curve Capped at 10.00',
            rangeTex: 'x \\ge t_8 \\;\\cdot\\; z \\ge 40',
          }
        : {
            label: PHASE_META.find((p) => p.id === evalResult.phaseId).label,
            rangeTex: PHASE_META.find((p) => p.id === evalResult.phaseId).rangeTex,
          };

  const preEarlyLeftX = Math.max(PAD.left, xForScore(Math.max(GLOBAL_AXIS_MIN, preStartScore)));
  const t0ClampedX = Math.max(PAD.left, Math.min(PAD.left + PLOT_W, xForScore(t0)));
  const seam2ClampedX = Math.max(PAD.left, Math.min(PAD.left + PLOT_W, xForScore(seam2Score)));
  const seam5ClampedX = Math.max(PAD.left, Math.min(PAD.left + PLOT_W, xForScore(seam5Score)));
  const t8ClampedX = Math.max(PAD.left, Math.min(PAD.left + PLOT_W, xForScore(t8)));

  const scoreNoun = hideRomRefs ? 'progress score' : 'decay score';
  const scoreNounTitle = hideRomRefs ? 'Progress Score' : 'Decay Score';
  const liveGenTex = `t_i = ${t0} + \\left\\lfloor \\frac{${diffT8T0}\\, k_i}{40} \\right\\rfloor`;

  return html`
    <section
      id="curves"
      aria-label="Stat Curve Analysis"
      class="gbc-panel cv-section"
    >
      <div class="gbc-panel-header gbc-panel-header--accordion ${isBodyHidden && !isExpanded ? 'is-collapsed' : ''}">
        <h2 class="gbc-panel-heading-reset">
          <button
            type="button"
            aria-expanded=${isExpanded}
            aria-controls="curves-panel-body"
            onClick=${handleTogglePanel}
            class="gbc-panel-header-btn"
          >
            <span class="gbc-panel-title gbc-pixel-text">
              Stat Curve Analysis: The Hidden Formula
            </span>
            <span class="curve-header-aside">
              <span class="curve-math-badge">
                <${AlertTriangle} className="icon-xs curve-math-warn-icon" aria-hidden="true" />
                <span class="curve-warn-full">Warning: Heavy Math Ahead!</span>
                <span class="curve-warn-mid">Heavy Math Ahead!</span>
                <span class="curve-warn-short">Math!</span>
              </span>
              <${ChevronDown}
                className=${`icon-md curve-panel-chevron ${isExpanded ? 'is-open' : ''}`}
                aria-hidden="true"
              />
            </span>
          </button>
        </h2>
      </div>

      <div
        id="curves-panel-body"
        aria-hidden=${!isExpanded}
        onTransitionEnd=${handleCollapseTransitionEnd}
        class="curve-collapse-outer ${isExpanded ? 'is-open' : ''} ${isBodyHidden ? 'is-hidden' : ''}"
      >
        <div class="curve-collapse-inner">
          <div class="curve-body">
        <!-- Promoted Introductory Section (Directly on panel, matching Guide style) -->
        <div class="curve-intro-section">
          <h3 class="guide-subheading">
            Two-Parameter Thresholds & the Continuous Three-Phase Spline
          </h3>

          <div class="curve-intro-copy">
            <p>
              In the Guide above, every unequipped sub-stat bar <${MathTex} tex=${String.raw`\text{bar}(x)`} /> comes from
              comparing an integer ${scoreNoun} <${MathTex} tex="x" /> against 9 thresholds (<${MathTex} tex="t_0" /> through <${MathTex} tex="t_8" />).
              Inspecting all 44 rows together reveals that those (4 chars × 11 sub-stats × 9 thresholds)
              396 thresholds are not independent numbers: every row collapses to just its opening
              threshold <${MathTex} tex="t_0" /> (bar 2) and final threshold <${MathTex} tex="t_8" /> (bar 10),
              scaled across one shared 9-step template <${MathTex} tex="k = [0, 6, 10, 14, 18, 22, 27, 33, 40]" />:
            </p>

            <div class="guide-formula-box curve-intro-formula">
              <${MathTex}
                display=${true}
                tex=${String.raw`t_i = t_0 + \left\lfloor \frac{(t_8 - t_0)\, k_i}{40} \right\rfloor \;\;(0 \le i \le 8)`}
              />
            </div>

            <p>
              Whenever <${MathTex} tex="t_0" /> is negative, Level 1 (<${MathTex} tex="x = 0" />)
              already clears early thresholds, giving starting bonuses of 2 or 3.
              Read out of 40, <${MathTex} tex="k" /> maps cleanly onto percentages of <${MathTex} tex="t_8 - t_0" />: <strong>0%, 15%, 25%, 35%, 45%, 55%, 67.5%, 82.5%, and 100%</strong> (step
              widths of 15%, 10%, 10%, 10%, 10%, 12.5%, 15%, and 17.5%). Because spending 1 level-up
              point raises a category’s score by <${MathTex} tex="+4" /> relative to unchosen stats,
              narrower early and middle steps let mid-tier bars unlock quickly while wider late
              steps make bars 9 and 10 noticeably costlier per point—producing the S-curve on the
              Bar Curve plot below. While speculative, the clearest explanation is that Camelot
              selected those percentage targets directly when balancing stat pacing, and
              the <${MathTex} tex="k/40" /> integer formulation—much like${hideRomRefs ? ' the stored threshold tables in the game' : " the threshold tables stored in the game's ROM"}—is
              simply an implementation detail.
            </p>

            <p>
              The step gaps in <${MathTex} tex="k" /> narrow early (<${MathTex} tex=${String.raw`+6 \to +4`} />), hold flat across the middle (<${MathTex} tex="+4, +4, +4, +4" />),
              and widen near the cap (<${MathTex} tex=${String.raw`+5 \to +6 \to +7`} />)—an asymmetric three-stage progression.
              To turn those 9 discrete points into a smooth, invertible curve covering all 10 bars
              (since <${MathTex} tex="t_i" /> is the score <${MathTex} tex="x" /> must strictly exceed to unlock
              bar <${MathTex} tex="2 + i" />, putting bar 1 at <${MathTex} tex="i = -1" /> and bar 2 at <${MathTex} tex="i = 0" />),
              we fit a <strong>continuous three-phase spline</strong> <${MathTex} tex=${String.raw`\overline{k}(i)`} /> (using
              an overline for continuous model functions, distinct from the discrete <${MathTex} tex="k_i" />, <${MathTex} tex="t_i" />,
              and <${MathTex} tex=${String.raw`\text{bar}(x)`} />): an opening quadratic (<${MathTex} tex="-i^2 + 7i" />) for <${MathTex} tex=${String.raw`-1 \le i \le 2`} /> (anchoring
              bar 1 at <${MathTex} tex=${String.raw`\overline{k}(-1) = -8`} /> so the spline ramps smoothly up to bar 2 at <${MathTex} tex="t_0" />),
              a linear core (<${MathTex} tex="4i + 2" />) for <${MathTex} tex=${String.raw`2 < i \le 5`} />,
              and a late quadratic (<${MathTex} tex=${String.raw`\tfrac{1}{2}i^2 - \tfrac{1}{2}i + 12`} />) for <${MathTex} tex=${String.raw`5 < i \le 8`} />.
              At every integer <${MathTex} tex=${String.raw`0 \le i \le 8`} />, <${MathTex} tex=${String.raw`\overline{k}(i) = k_i`} /> exactly,
              so scaling <${MathTex} tex=${String.raw`\overline{k}(i)`} /> onto <${MathTex} tex="[t_0, t_8]" /> gives the continuous threshold curve <${MathTex} tex=${String.raw`\overline{t}(i)`} />,
              whose floor recovers every discrete threshold <${MathTex} tex="t_i" />.
            </p>

            <p>
              To go the opposite direction—from a score <${MathTex} tex="x" /> directly to its stat bar—we
              first rescale (normalize) <${MathTex} tex="x" /> from each sub-stat’s own <${MathTex} tex="[t_0, t_8]" /> range
              onto the shared <${MathTex} tex="[0, 40]" /> template scale of <${MathTex} tex=${String.raw`\overline{k}`} /> by
              defining <${MathTex} tex=${String.raw`z = \frac{40(x - t_0)}{t_8 - t_0}`} />. Under this normalized score <${MathTex} tex="z" />, <${MathTex} tex="z = 0" /> corresponds
              to <${MathTex} tex="x = t_0" /> (where <${MathTex} tex=${String.raw`\overline{\text{bar}}(t_0) = 2`} />, while
              discrete <${MathTex} tex=${String.raw`\text{bar}(t_0)`} /> stays <${MathTex} tex="1" /> until <${MathTex} tex="x" /> strictly
              exceeds <${MathTex} tex="t_0" />), <${MathTex} tex="z = 40" /> corresponds to <${MathTex} tex="x = t_8" /> (bar 10),
              and <${MathTex} tex="z = -8" /> marks where the spline leaves bar 1 (<${MathTex} tex="i = -1" />). Passing <${MathTex} tex="z" /> into
              the inverted spline <${MathTex} tex=${String.raw`\overline{k}^{-1}(z)`} /> yields the continuous bar index <${MathTex} tex="i" />,
              so <${MathTex} tex=${String.raw`2 + \overline{k}^{-1}(z)`} /> gives the continuous bar curve <${MathTex} tex=${String.raw`\overline{\text{bar}}(x)`} /> (clamped
              to <${MathTex} tex="[1, 10]" />). Using ceiling-minus-one (<${MathTex} tex=${String.raw`\lceil \overline{\text{bar}}(x) \rceil - 1`} />)
              rather than floor handles exact-integer thresholds where <${MathTex} tex="x = t_i" /> has not strictly
              passed <${MathTex} tex="t_i" /> yet, reproducing the exact discrete bar <${MathTex} tex=${String.raw`\text{bar}(x)`} /> across
              all 4 characters and every sub-stat:
            </p>

            <div class="guide-formula-box curve-bridge-formula">
              <div class="curve-formula-row">
                <${MathTex}
                  display=${true}
                  tex=${String.raw`\overline{t}(i) = t_0 + \frac{t_8 - t_0}{40}\,\overline{k}(i)`}
                />
                <${MathTex}
                  display=${true}
                  tex=${String.raw`t_i = \lfloor \overline{t}(i) \rfloor \;\;(0 \le i \le 8)`}
                />
              </div>
              <div class="curve-formula-row">
                <${MathTex}
                  display=${true}
                  tex=${String.raw`z = \frac{40(x - t_0)}{t_8 - t_0}`}
                />
                <${MathTex}
                  display=${true}
                  tex=${String.raw`\overline{\text{bar}}(x) = \operatorname{clamp}\!\big(2 + \overline{k}^{-1}(z),\, 1,\, 10\big)`}
                />
              </div>
              <div class="curve-formula-row">
                <${MathTex}
                  display=${true}
                  tex=${String.raw`\text{bar}(x) = \begin{cases} 1, & x \le t_0 \\ \lceil \overline{\text{bar}}(x) \rceil - 1, & t_0 < x \le t_8 \\ 10, & x > t_8 \end{cases}`}
                />
              </div>
            </div>
          </div>

          <div class="curve-footnote-wrap">
            <button
              type="button"
              aria-expanded=${showResearchNote}
              onClick=${() => setShowResearchNote((prev) => !prev)}
              class="curve-footnote-toggle"
            >
              <span>Why three phases instead of a single closed-form curve?</span>
              <${ChevronDown}
                className=${`icon-sm curve-footnote-chevron ${showResearchNote ? 'is-open' : ''}`}
                aria-hidden="true"
              />
            </button>
            ${showResearchNote
              ? html`
                  <div class="curve-footnote-body">
                    Because only 7 interior integer values sit between 0 and 40 in <${MathTex} tex="k" />,
                    multiple smooth skewed S-curves (such as Log-normal CDF, Hill, Weibull,
                    and Gompertz curves) fit those points within roughly 0.11–0.20 units
                    and match the exact same integers <${MathTex} tex="k" /> after rounding. With no larger dataset
                    to distinguish among them, a single "true" closed-form curve cannot be
                    uniquely identified. Modeling the early, middle, and late phases explicitly
                    captures the design's three-stage pacing directly while remaining 100% exact.
                  </div>
                `
              : null}
          </div>
        </div>

        <!-- Two-Zone Interactive Sandbox -->
        <div class="curve-sandbox">
          <!-- Left Zone: Controls + Interactive SVG Plot -->
          <div class="curve-stage-col">
            <h3 class="guide-subheading">
              Interactive Bar & Threshold Explorer
            </h3>

            <div class="curve-controls-bar">
              <div
                role="tablist"
                aria-label="Select character for curve explorer"
                class="curve-char-tabs"
              >
                ${CHARACTERS.map((c) => {
                  const isActive = !isSpecial && c.id === charId;
                  return html`
                    <button
                      key=${c.id}
                      type="button"
                      role="tab"
                      aria-selected=${isActive}
                      onClick=${() => handleSelectCharTab(c.id)}
                      class="guide-thresh-tab ${isActive ? 'is-active' : ''}"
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
                  `;
                })}
              </div>

              <div class="curve-select-group">
                <label for="curve-substat-select" class="curve-select-label">
                  Sub-Stat:
                </label>
                <select
                  id="curve-substat-select"
                  value=${subStatKey}
                  onChange=${(e) => handleSelectSubStatDropdown(e.target.value)}
                  class="curve-select"
                >
                  ${STAT_CATEGORIES.map(
                    (cat) => html`
                      <optgroup key=${cat.id} label=${cat.label}>
                        ${cat.subStatKeys.map((key) => {
                          const meta = SUB_STAT_META_MAP[key];
                          const arr = ROM_STAT_THRESHOLDS[charId][key];
                          return html`
                            <option key=${key} value=${key}>
                              ${meta.label} (t₀=${formatNum(arr[0])}, t₈=${formatNum(arr[8])})
                            </option>
                          `;
                        })}
                      </optgroup>
                    `,
                  )}
                  <optgroup label="Special">
                    <option value=${SPECIAL_TEMPLATE_KEY}>
                      Template (t₀=0, t₈=40)
                    </option>
                    <option value=${SPECIAL_CUSTOM_KEY}>
                      Custom (t₀, t₈)
                    </option>
                  </optgroup>
                </select>
              </div>
            </div>

            ${isCustom
              ? html`
                  <div class="curve-custom-bar">
                    <div class="curve-custom-field">
                      <label for="curve-custom-t0" class="curve-custom-label">
                        <${MathTex} tex="t_0" /> (${formatNum(GAME_T0_MIN)} to ${GAME_T0_MAX}):
                        ${' '}<strong class="font-mono">${formatNum(customT0)}</strong>
                      </label>
                      <div class="curve-custom-inputs">
                        <input
                          id="curve-custom-t0"
                          type="range"
                          min=${GAME_T0_MIN}
                          max=${GAME_T0_MAX}
                          step="1"
                          value=${customT0}
                          onInput=${(e) =>
                            setCustomT0(clampInt(e.target.value, GAME_T0_MIN, GAME_T0_MAX))}
                          class="curve-custom-range"
                        />
                        <input
                          type="number"
                          aria-label="Custom t0 value"
                          min=${GAME_T0_MIN}
                          max=${GAME_T0_MAX}
                          step="1"
                          value=${customT0}
                          onChange=${(e) =>
                            setCustomT0(clampInt(e.target.value, GAME_T0_MIN, GAME_T0_MAX))}
                          class="curve-custom-num font-mono"
                        />
                      </div>
                    </div>

                    <div class="curve-custom-field">
                      <label for="curve-custom-t8" class="curve-custom-label">
                        <${MathTex} tex="t_8" /> (${GAME_T8_MIN} to ${GAME_T8_MAX}):
                        ${' '}<strong class="font-mono">${customT8}</strong>
                      </label>
                      <div class="curve-custom-inputs">
                        <input
                          id="curve-custom-t8"
                          type="range"
                          min=${GAME_T8_MIN}
                          max=${GAME_T8_MAX}
                          step="1"
                          value=${customT8}
                          onInput=${(e) =>
                            setCustomT8(clampInt(e.target.value, GAME_T8_MIN, GAME_T8_MAX))}
                          class="curve-custom-range"
                        />
                        <input
                          type="number"
                          aria-label="Custom t8 value"
                          min=${GAME_T8_MIN}
                          max=${GAME_T8_MAX}
                          step="1"
                          value=${customT8}
                          onChange=${(e) =>
                            setCustomT8(clampInt(e.target.value, GAME_T8_MIN, GAME_T8_MAX))}
                          class="curve-custom-num font-mono"
                        />
                      </div>
                    </div>
                  </div>
                `
              : null}

            <div class="curve-mode-bar">
              <div
                role="tablist"
                aria-label="Curve visualization mode"
                class="curve-view-tabs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected=${viewMode === 'bar'}
                  onClick=${() => setViewMode('bar')}
                  class="curve-view-tab ${viewMode === 'bar' ? 'is-active' : ''}"
                >
                  Bar Curves <${MathTex} tex=${String.raw`\text{bar}(x)`} /> & <${MathTex} tex=${String.raw`\overline{\text{bar}}(x)`} />
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected=${viewMode === 'threshold'}
                  onClick=${() => setViewMode('threshold')}
                  class="curve-view-tab ${viewMode === 'threshold' ? 'is-active' : ''}"
                >
                  Thresholds <${MathTex} tex="t_i" /> & <${MathTex} tex=${String.raw`\overline{t}(i)`} />
                </button>
              </div>

              <label class="curve-baseline-toggle">
                <input
                  type="checkbox"
                  checked=${showLinearBaseline}
                  onChange=${(e) => setShowLinearBaseline(e.target.checked)}
                />
                <span>Show Linear Baseline</span>
              </label>
            </div>

            <div class="curve-chart-frame">
              <svg
                ref=${svgRef}
                viewBox=${`0 0 ${SVG_W} ${SVG_H}`}
                role="img"
                aria-label=${
                  viewMode === 'bar'
                    ? `${activeSubjectLabel} discrete bar(x) and continuous spline against ${scoreNoun} x`
                    : `${activeSubjectLabel} discrete thresholds t_i and continuous curve across indices 0 through 8`
                }
                class="curve-svg ${viewMode === 'bar' ? 'is-interactive-x' : 'is-interactive-y'}"
                onPointerDown=${handleSvgPointerDown}
                onPointerMove=${handleSvgPointerMove}
                onPointerUp=${handleSvgPointerUp}
                onPointerCancel=${handleSvgPointerUp}
              >
                ${viewMode === 'bar'
                  ? html`
                      <g key="mode-bar">
                        <!-- Subtle pre-t0 continuation band down to bar=1 -->
                        <rect
                          x=${preEarlyLeftX}
                          y=${PAD.top}
                          width=${Math.max(0, t0ClampedX - preEarlyLeftX)}
                          height=${PLOT_H}
                          class="curve-band-pre"
                        />
                        <!-- Phase tint regions -->
                        <rect
                          x=${t0ClampedX}
                          y=${PAD.top}
                          width=${Math.max(0, seam2ClampedX - t0ClampedX)}
                          height=${PLOT_H}
                          class="curve-band-early"
                        />
                        <rect
                          x=${seam2ClampedX}
                          y=${PAD.top}
                          width=${Math.max(0, seam5ClampedX - seam2ClampedX)}
                          height=${PLOT_H}
                          class="curve-band-mid"
                        />
                        <rect
                          x=${seam5ClampedX}
                          y=${PAD.top}
                          width=${Math.max(0, t8ClampedX - seam5ClampedX)}
                          height=${PLOT_H}
                          class="curve-band-late"
                        />

                        <!-- Phase labels at top of chart -->
                        <text
                          x=${(t0ClampedX + seam2ClampedX) / 2}
                          y=${PAD.top + 14}
                          text-anchor="middle"
                          class="curve-phase-tag"
                        >
                          EARLY
                        </text>
                        <text
                          x=${(seam2ClampedX + seam5ClampedX) / 2}
                          y=${PAD.top + 14}
                          text-anchor="middle"
                          class="curve-phase-tag"
                        >
                          MIDDLE
                        </text>
                        <text
                          x=${(seam5ClampedX + t8ClampedX) / 2}
                          y=${PAD.top + 14}
                          text-anchor="middle"
                          class="curve-phase-tag"
                        >
                          LATE
                        </text>

                        <!-- Horizontal Y-axis gridlines (Bars 1..10) -->
                        ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((b) => {
                          const y = yForBar(b);
                          return html`
                            <g key=${b}>
                              <line
                                x1=${PAD.left}
                                y1=${y}
                                x2=${SVG_W - PAD.right}
                                y2=${y}
                                class="curve-gridline"
                              />
                              <text
                                x=${PAD.left - 8}
                                y=${y + 3.5}
                                text-anchor="end"
                                class="curve-axis-label"
                              >
                                ${b}
                              </text>
                            </g>
                          `;
                        })}

                        <!-- Vertical fixed X gridlines -->
                        ${GLOBAL_AXIS_TICKS.map((tickX) => {
                          const xPos = xForScore(tickX);
                          return html`
                            <g key=${tickX}>
                              <line
                                x1=${xPos}
                                y1=${PAD.top}
                                x2=${xPos}
                                y2=${PAD.top + PLOT_H}
                                class=${tickX === 0 ? 'curve-zero-line' : 'curve-gridline'}
                              />
                              <line
                                x1=${xPos}
                                y1=${PAD.top + PLOT_H}
                                x2=${xPos}
                                y2=${PAD.top + PLOT_H + 5}
                                class="curve-tick-mark"
                              />
                              <text
                                x=${xPos}
                                y=${PAD.top + PLOT_H + 17}
                                text-anchor="middle"
                                class="curve-axis-label"
                              >
                                ${formatNum(tickX)}
                              </text>
                            </g>
                          `;
                        })}

                        <text
                          x=${xForScore(0) + 4}
                          y=${PAD.top + PLOT_H - 6}
                          class="curve-zero-label"
                        >
                          Lv 1 (x=0)
                        </text>

                        <!-- Seam vertical markers (t0, z=10, z=22, t8) -->
                        <line
                          x1=${t0ClampedX}
                          y1=${PAD.top}
                          x2=${t0ClampedX}
                          y2=${PAD.top + PLOT_H}
                          class="curve-seam-line"
                        />
                        <line
                          x1=${seam2ClampedX}
                          y1=${PAD.top}
                          x2=${seam2ClampedX}
                          y2=${PAD.top + PLOT_H}
                          class="curve-seam-line"
                        />
                        <line
                          x1=${seam5ClampedX}
                          y1=${PAD.top}
                          x2=${seam5ClampedX}
                          y2=${PAD.top + PLOT_H}
                          class="curve-seam-line"
                        />
                        <line
                          x1=${t8ClampedX}
                          y1=${PAD.top}
                          x2=${t8ClampedX}
                          y2=${PAD.top + PLOT_H}
                          class="curve-seam-line"
                        />

                        <!-- Plot border -->
                        <rect
                          x=${PAD.left}
                          y=${PAD.top}
                          width=${PLOT_W}
                          height=${PLOT_H}
                          fill="none"
                          class="curve-plot-box"
                        />

                        <!-- Optional linear baseline -->
                        ${showLinearBaseline
                          ? html`
                              <line
                                x1=${barChartData.linearX1}
                                y1=${barChartData.linearY1}
                                x2=${barChartData.linearX2}
                                y2=${barChartData.linearY2}
                                class="curve-linear-line"
                              />
                            `
                          : null}

                        <!-- Continuous 3-phase inverse curve (smooth across pre-t0 into Early) -->
                        <path
                          d=${barChartData.curvePath}
                          class="curve-smooth-path"
                        />

                        <!-- Discrete 1-10 step staircase -->
                        <path
                          d=${barChartData.stepPath}
                          class="curve-step-path"
                        />

                        <!-- Threshold jump dots + live cursor (strictly on top) -->
                        <g class="curve-dots-layer">
                          ${barChartData.thresholdNodes.map(
                            (node) => html`
                              <circle
                                key=${node.barAfter}
                                cx=${node.x}
                                cy=${node.yAfter}
                                r="3"
                                class="curve-threshold-dot"
                              />
                            `,
                          )}
                          <line
                            x1=${xForScore(clampedScore)}
                            y1=${PAD.top}
                            x2=${xForScore(clampedScore)}
                            y2=${PAD.top + PLOT_H}
                            class="curve-cursor-line"
                          />
                          <circle
                            cx=${xForScore(clampedScore)}
                            cy=${yForBar(evalResult.continuousBar)}
                            r="4.5"
                            class="curve-cursor-continuous"
                          />
                          <circle
                            cx=${xForScore(clampedScore)}
                            cy=${yForBar(discreteRuleBar)}
                            r="5.5"
                            class="curve-cursor-dot"
                          />
                        </g>

                        <text
                          x=${PAD.left + PLOT_W / 2}
                          y=${SVG_H - 6}
                          text-anchor="middle"
                          class="curve-axis-title"
                        >
                          ${scoreNounTitle} x (fixed scale across all sub-stats · click or drag horizontally to scrub)
                        </text>
                        <text
                          x="14"
                          y=${PAD.top + PLOT_H / 2}
                          text-anchor="middle"
                          transform=${`rotate(-90 14 ${PAD.top + PLOT_H / 2})`}
                          class="curve-axis-title"
                        >
                          Stat Bar (1–10)
                        </text>
                      </g>
                    `
                  : html`
                      <g key="mode-threshold">
                        <!-- View B: Threshold Curve t_c(i) & discrete t_i for active (t0, t8) -->
                        <rect
                          x=${xForIndex(0)}
                          y=${PAD.top}
                          width=${xForIndex(2) - xForIndex(0)}
                          height=${PLOT_H}
                          class="curve-band-early"
                        />
                        <rect
                          x=${xForIndex(2)}
                          y=${PAD.top}
                          width=${xForIndex(5) - xForIndex(2)}
                          height=${PLOT_H}
                          class="curve-band-mid"
                        />
                        <rect
                          x=${xForIndex(5)}
                          y=${PAD.top}
                          width=${xForIndex(8) - xForIndex(5)}
                          height=${PLOT_H}
                          class="curve-band-late"
                        />

                        <text
                          x=${(xForIndex(0) + xForIndex(2)) / 2}
                          y=${PAD.top + 14}
                          text-anchor="middle"
                          class="curve-phase-tag"
                        >
                          EARLY (−i²+7i)
                        </text>
                        <text
                          x=${(xForIndex(2) + xForIndex(5)) / 2}
                          y=${PAD.top + 14}
                          text-anchor="middle"
                          class="curve-phase-tag"
                        >
                          MIDDLE (4i+2)
                        </text>
                        <text
                          x=${(xForIndex(5) + xForIndex(8)) / 2}
                          y=${PAD.top + 14}
                          text-anchor="middle"
                          class="curve-phase-tag"
                        >
                          LATE (½i²−½i+12)
                        </text>

                        <!-- Horizontal fixed Y gridlines (-10..70) -->
                        ${GLOBAL_AXIS_TICKS.map((thTick) => {
                          const y = yForThreshold(thTick);
                          return html`
                            <g key=${thTick}>
                              <line
                                x1=${PAD.left}
                                y1=${y}
                                x2=${SVG_W - PAD.right}
                                y2=${y}
                                class=${thTick === 0 ? 'curve-zero-line' : 'curve-gridline'}
                              />
                              <text
                                x=${PAD.left - 8}
                                y=${y + 3.5}
                                text-anchor="end"
                                class="curve-axis-label"
                              >
                                ${formatNum(thTick)}
                              </text>
                            </g>
                          `;
                        })}

                        <text
                          x=${PAD.left + 6}
                          y=${yForThreshold(0) - 5}
                          class="curve-zero-label"
                        >
                          Lv 1 (t=0)
                        </text>

                        <!-- Vertical index phase seams -->
                        <line
                          x1=${xForIndex(2)}
                          y1=${PAD.top}
                          x2=${xForIndex(2)}
                          y2=${PAD.top + PLOT_H}
                          class="curve-seam-line"
                        />
                        <line
                          x1=${xForIndex(5)}
                          y1=${PAD.top}
                          x2=${xForIndex(5)}
                          y2=${PAD.top + PLOT_H}
                          class="curve-seam-line"
                        />

                        <!-- Plot border -->
                        <rect
                          x=${PAD.left}
                          y=${PAD.top}
                          width=${PLOT_W}
                          height=${PLOT_H}
                          fill="none"
                          class="curve-plot-box"
                        />

                        ${showLinearBaseline
                          ? html`
                              <line
                                x1=${thresholdChartData.linearX1}
                                y1=${thresholdChartData.linearY1}
                                x2=${thresholdChartData.linearX2}
                                y2=${thresholdChartData.linearY2}
                                class="curve-linear-line"
                              />
                            `
                          : null}

                        <!-- Curve line strictly behind threshold dots -->
                        <path
                          d=${thresholdChartData.curvePath}
                          class="curve-smooth-path"
                        />

                        <!-- Horizontal live test score bar -->
                        <line
                          x1=${PAD.left}
                          y1=${yForThreshold(clampedScore)}
                          x2=${PAD.left + PLOT_W}
                          y2=${yForThreshold(clampedScore)}
                          class="curve-cursor-line"
                        />
                        <text
                          x=${PAD.left + PLOT_W - 4}
                          y=${clampedScore > 63
                            ? yForThreshold(clampedScore) + 12
                            : yForThreshold(clampedScore) - 5}
                          text-anchor="end"
                          class="curve-cursor-label"
                        >
                          x=${formatSigned(clampedScore)}
                        </text>

                        <!-- Threshold dots strictly in front of the curve -->
                        <g class="curve-dots-layer">
                          ${thresholdChartData.points.map(
                            (pt) => html`
                              <g key=${pt.i}>
                                <circle
                                  cx=${pt.x}
                                  cy=${pt.y}
                                  r="5"
                                  class=${clampedScore > pt.th
                                    ? 'curve-threshold-dot-cleared'
                                    : 'curve-cursor-dot'}
                                />
                                <text
                                  x=${pt.x}
                                  y=${pt.y - 10}
                                  text-anchor="middle"
                                  class="curve-point-val"
                                >
                                  ${formatNum(pt.th)}
                                </text>
                                <text
                                  x=${pt.x}
                                  y=${PAD.top + PLOT_H + 17}
                                  text-anchor="middle"
                                  class="curve-axis-label"
                                >
                                  i=${pt.i} (→${pt.bar})
                                </text>
                              </g>
                            `,
                          )}
                        </g>

                        <text
                          x=${PAD.left + PLOT_W / 2}
                          y=${SVG_H - 6}
                          text-anchor="middle"
                          class="curve-axis-title"
                        >
                          Threshold Index i (Unlocks Bar i + 2 · click or drag vertically to move x)
                        </text>
                        <text
                          x="14"
                          y=${PAD.top + PLOT_H / 2}
                          text-anchor="middle"
                          transform=${`rotate(-90 14 ${PAD.top + PLOT_H / 2})`}
                          class="curve-axis-title"
                        >
                          Threshold tᵢ / t̄(i)
                        </text>
                      </g>
                    `}
              </svg>

              <div class="curve-legend">
                ${viewMode === 'bar'
                  ? html`
                      <span class="curve-legend-item">
                        <span class="curve-swatch curve-swatch--step" aria-hidden="true"></span>
                        <span>Discrete <${MathTex} tex=${String.raw`\text{bar}(x)`} /> Steps</span>
                      </span>
                      <span class="curve-legend-item">
                        <span class="curve-swatch curve-swatch--smooth" aria-hidden="true"></span>
                        <span>Continuous <${MathTex} tex=${String.raw`\overline{\text{bar}}(x)`} /> Spline</span>
                      </span>
                      <span class="curve-legend-item">
                        <span class="curve-swatch curve-swatch--threshold-hollow" aria-hidden="true"></span>
                        <span>Threshold Jumps (<${MathTex} tex="t_0" />–<${MathTex} tex="t_8" />)</span>
                      </span>
                    `
                  : html`
                      <span class="curve-legend-item">
                        <span class="curve-swatch curve-swatch--smooth" aria-hidden="true"></span>
                        <span>Continuous <${MathTex} tex=${String.raw`\overline{t}(i)`} /> Spline</span>
                      </span>
                      <span class="curve-legend-item">
                        <span class="curve-swatch curve-swatch--dot" aria-hidden="true"></span>
                        <span>Discrete Thresholds (<${MathTex} tex="t_0" />–<${MathTex} tex="t_8" />)</span>
                      </span>
                    `}
                ${showLinearBaseline
                  ? html`
                      <span class="curve-legend-item">
                        <span class="curve-swatch curve-swatch--linear" aria-hidden="true"></span>
                        <span>Linear Reference</span>
                      </span>
                    `
                  : null}
              </div>
            </div>

            <!-- Step Gap Strip -->
            <div class="curve-diffs-strip">
              <span class="text-11 font-bold txt-strong nowrap">
                Template Step Gaps (Δk):
              </span>
              <div class="curve-diffs-cells font-mono">
                ${MASTER_TEMPLATE_DIFFS.map((diff, idx) => {
                  const phaseClass =
                    idx < 2 ? 'is-early' : idx < 5 ? 'is-mid' : 'is-late';
                  return html`
                    <span key=${idx} class="curve-diff-cell ${phaseClass}">
                      <span>+${diff}</span>
                      <span class="curve-diff-sub">(${idx + 2}→${idx + 3})</span>
                    </span>
                  `;
                })}
              </div>
            </div>
          </div>

          <!-- Right Zone: Live Scrubber & KaTeX Equations Inspector -->
          <div class="curve-inspector-col">
            <!-- Interactive Score Scrubber -->
            <div class="curve-inspector-card">
              <div class="curve-inspector-head">
                <label for="curve-score-slider" class="text-xs font-bold txt-strong">
                  Test Score <${MathTex} tex="x" />:${' '}
                  <span class="font-mono">${formatSigned(clampedScore)}</span>
                </label>
                <div class="curve-quick-jumps">
                  <button
                    type="button"
                    onClick=${() => setScore(lv1JumpScore)}
                    class="curve-jump-btn"
                  >
                    Lv 1 (0)
                  </button>
                  <button
                    type="button"
                    onClick=${() => setScore(midJumpScore)}
                    class="curve-jump-btn"
                  >
                    Mid
                  </button>
                  <button
                    type="button"
                    onClick=${() => setScore(capJumpScore)}
                    class="curve-jump-btn"
                  >
                    Cap (${formatSigned(capJumpScore)})
                  </button>
                </div>
              </div>

              ${(() => {
                const span = GLOBAL_AXIS_MAX - GLOBAL_AXIS_MIN;
                const r0 = (t0 - GLOBAL_AXIS_MIN) / span;
                const r2 = (seam2Score - GLOBAL_AXIS_MIN) / span;
                const r5 = (seam5Score - GLOBAL_AXIS_MIN) / span;
                const r8 = (t8 - GLOBAL_AXIS_MIN) / span;
                const needsStagger =
                  r2 - r0 < 0.14 || r5 - r2 < 0.16 || r8 - r5 < 0.14;
                const tightSeams = r5 - r2 < 0.16;
                const notches = [
                  {
                    id: 't0',
                    kind: 'endpoint',
                    text: formatNum(t0),
                    ratio: r0,
                    shiftClass: '',
                    title: `Opening threshold t₀ (z = 0): x = ${formatNum(t0)}`,
                  },
                  {
                    id: 'seam2',
                    kind: 'seam',
                    text: formatSeam(seam2Score),
                    ratio: r2,
                    shiftClass: tightSeams ? 'is-tight-left' : '',
                    title: `Early → Middle phase transition (z = 10): x = ${formatSeam(seam2Score)}`,
                  },
                  {
                    id: 'seam5',
                    kind: 'seam',
                    text: formatSeam(seam5Score),
                    ratio: r5,
                    shiftClass: tightSeams ? 'is-tight-right' : '',
                    title: `Middle → Late phase transition (z = 22): x = ${formatSeam(seam5Score)}`,
                  },
                  {
                    id: 't8',
                    kind: 'endpoint',
                    text: formatNum(t8),
                    ratio: r8,
                    shiftClass: '',
                    title: `Final threshold t₈ (z = 40): x = ${formatNum(t8)}`,
                  },
                ];

                return html`
                  <div class="curve-slider-box">
                    <div class="curve-slider-track-wrap">
                      <input
                        id="curve-score-slider"
                        type="range"
                        min=${GLOBAL_AXIS_MIN}
                        max=${GLOBAL_AXIS_MAX}
                        step="1"
                        value=${clampedScore}
                        onInput=${(e) => setScore(Number(e.target.value))}
                        class="curve-slider"
                      />
                      ${notches.map((notch) =>
                        notch.ratio >= 0 && notch.ratio <= 1
                          ? html`
                              <span
                                key=${notch.id}
                                class="curve-slider-notch-tick ${notch.kind === 'endpoint' ? 'is-endpoint' : 'is-seam'}"
                                style=${{ left: `calc(8px + (100% - 16px) * ${notch.ratio})` }}
                                title=${notch.title}
                                aria-hidden="true"
                              />
                            `
                          : null,
                      )}
                    </div>

                    <div class="curve-slider-notch-row font-mono ${needsStagger ? 'is-staggered' : ''}">
                      ${notches.map((notch) =>
                        notch.ratio >= 0 && notch.ratio <= 1
                          ? html`
                              <span
                                key=${notch.id}
                                class="curve-slider-notch-val ${notch.kind === 'endpoint' ? 'is-endpoint' : 'is-seam'} ${notch.shiftClass}"
                                style=${{ left: `calc(8px + (100% - 16px) * ${notch.ratio})` }}
                                title=${notch.title}
                              >
                                ${notch.text}
                              </span>
                            `
                          : null,
                      )}
                    </div>

                    <div class="curve-slider-bounds font-mono">
                      <span>${formatSigned(GLOBAL_AXIS_MIN)}</span>
                      <span class="curve-bounds-endpoints">
                        <${MathTex} tex=${`t_0 = ${t0} \\;\\cdot\\; t_8 = ${t8}`} />
                      </span>
                      <span>${formatSigned(GLOBAL_AXIS_MAX)}</span>
                    </div>
                  </div>
                `;
              })()}

              <div class="curve-readout-grid">
                <div class="curve-readout-cell">
                  <div class="curve-readout-label">
                    <${MathTex} tex="z" /> (Normalized <${MathTex} tex="x" />)
                  </div>
                  <div class="curve-readout-val font-mono">
                    ${evalResult.z.toFixed(2)}
                  </div>
                </div>
                <div class="curve-readout-cell">
                  <div class="curve-readout-label">
                    Continuous <${MathTex} tex=${String.raw`\overline{\text{bar}}(x)`} />
                  </div>
                  <div class="curve-readout-val font-mono">
                    ${evalResult.continuousBar.toFixed(2)}
                  </div>
                </div>
                <div class="curve-readout-cell">
                  <div class="curve-readout-label">
                    Discrete <${MathTex} tex=${String.raw`\text{bar}(x)`} />
                  </div>
                  <div class="curve-readout-val font-mono txt-strong">
                    ${discreteRuleBar}/10
                  </div>
                </div>
              </div>

              <div class="curve-phase-status">
                <span class="font-bold txt-strong">${activePhaseSummary.label}</span>
                <span class="text-11 txt-muted">
                  <${MathTex} tex=${activePhaseSummary.rangeTex} />
                </span>
              </div>
            </div>

            <!-- Live Three-Phase Rendered Formulas Card -->
            <div class="curve-inspector-card">
              <h3 class="guide-subheading">Three-Phase Piecewise Equations</h3>

              <div class="guide-formula-box curve-math-banner">
                <div class="curve-formula-row">
                  <${MathTex}
                    display=${true}
                    tex=${String.raw`\overline{k}(i) = \begin{cases} -i^2 + 7i, & -1 \le i \le 2 \\ 4i + 2, & 2 < i \le 5 \\ \tfrac{1}{2}i^2 - \tfrac{1}{2}i + 12, & 5 < i \le 8 \end{cases}`}
                  />
                </div>
                <div class="curve-formula-row">
                  <${MathTex}
                    display=${true}
                    tex=${String.raw`\overline{k}^{-1}(z) = \begin{cases} 3.5 - 0.5\sqrt{49 - 4z}, & -8 \le z < 10 \\ \dfrac{z - 2}{4}, & 10 \le z < 22 \\ 0.5 + \sqrt{2z - 23.75}, & 22 \le z \le 40 \end{cases}`}
                  />
                </div>
              </div>

              <div class="curve-phase-list">
                ${PHASE_META.map((p) => {
                  const isActive = evalResult.phaseId === p.id;
                  return html`
                    <div
                      key=${p.id}
                      class="curve-phase-row ${isActive ? 'is-active' : ''}"
                    >
                      <div class="curve-phase-row-top">
                        <span class="font-bold text-xs txt-strong">${p.label}</span>
                        <span class="text-11 txt-muted">
                          <${MathTex} tex=${p.rangeTex} />
                        </span>
                      </div>
                      <div class="text-11 txt-muted">
                        Step widths: ${p.slopePct} of <${MathTex} tex="t_8 - t_0" />
                      </div>
                    </div>
                  `;
                })}
              </div>
            </div>

            <!-- Selected Sub-Stat Threshold Generator Card -->
            <div class="curve-inspector-card">
              <h3 class="guide-subheading">
                ${activeSubjectLabel} Threshold Generator
              </h3>
              <div class="guide-formula-box curve-math-banner">
                <${MathTex} display=${true} tex=${liveGenTex} />
              </div>
              <div class="curve-thresh-chips">
                ${generatedThresholds.map(
                  (t, i) => html`
                    <span
                      key=${i}
                      class="curve-thresh-chip ${clampedScore > t ? 'is-cleared' : ''}"
                      title=${`Bar ${i + 2}: t_${i} = ${formatNum(t)} (k_${i} = ${MASTER_TEMPLATE_K[i]})`}
                    >
                      <span class="curve-thresh-k">→${i + 2} · k=${MASTER_TEMPLATE_K[i]}</span>
                      <span class="curve-thresh-v">${formatNum(t)}</span>
                    </span>
                  `,
                )}
              </div>
              <p class="text-11 txt-muted leading-snug">
                Thresholds light up green as your test score <${MathTex} tex="x" /> passes them
                (<${MathTex} tex="x > t_i" />). Compare these generated values with the${' '}
                <a href="#mechanics" class="inline-link">Guide’s threshold table</a> above.
              </p>
            </div>
          </div>
        </div>

        <!-- Complete 44-Pair Matrix -->
        <div class="guide-example-box">
          <div>
            <h3 class="guide-subheading">
              All 44 Sub-Stats Compressed to <${MathTex} tex="(t_0, t_8)" /> Pairs
            </h3>
            <p class="text-11 txt-muted mt-05">
              Every row’s 9 ${hideRomRefs ? 'stored thresholds' : 'ROM thresholds'} derive from
              its starting threshold <${MathTex} tex="t_0" />, final threshold <${MathTex} tex="t_8" />,
              and the shared template <${MathTex} tex="k" />. Negative <${MathTex} tex="t_0" /> grants
              a Level 1 bonus above 1. Click any cell to inspect its curve above.
            </p>
          </div>

          <div class="guide-caps-table-wrap">
            <table class="data-table data-table--fit text-xs curve-matrix-table">
              <thead>
                <tr class="table-head-caps">
                  <th class="th-caps th-caps--first">Sub-Stat</th>
                  ${CHARACTERS.map(
                    (c) => html`
                      <th key=${c.id} class="th-caps text-right">
                        <span class="curve-matrix-charhead">
                          <img
                            src=${CHARACTER_PORTRAIT_16[c.id]}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            class="cell-portrait-20 pixelated"
                          />
                          <span>${c.name}</span>
                        </span>
                      </th>
                    `,
                  )}
                </tr>
              </thead>
              <tbody>
                ${SUB_STATS.map(
                  (sub) => html`
                    <tr key=${sub.key}>
                      <td class="td-caps td-caps--first font-bold nowrap">
                        <span style=${{ color: `var(--stat-${sub.category}-text)` }}>
                          ${sub.label}
                        </span>
                      </td>
                      ${CHARACTERS.map((c) => {
                        const arr = ROM_STAT_THRESHOLDS[c.id][sub.key];
                        const cellT0 = arr[0];
                        const cellT8 = arr[8];
                        const lv1 = c.baseSubStats[sub.key];
                        const isSelected = !isSpecial && c.id === charId && sub.key === subStatKey;
                        return html`
                          <td
                            key=${c.id}
                            class="td-caps text-right font-mono tabular-nums"
                          >
                            <button
                              type="button"
                              onClick=${() => handleSelectMatrixCell(c.id, sub.key)}
                              class="curve-matrix-btn ${isSelected ? 'is-selected' : ''}"
                              title=${`Inspect ${c.name} ${sub.label}: t0=${formatNum(cellT0)}, t8=${formatNum(cellT8)}, Lv 1=${lv1}`}
                            >
                              (${formatNum(cellT0)}, ${formatNum(cellT8)})
                            </button>
                          </td>
                        `;
                      })}
                    </tr>
                  `,
                )}
              </tbody>
            </table>
          </div>
        </div>
          </div>
        </div>
      </div>
    </section>
  `;
}
