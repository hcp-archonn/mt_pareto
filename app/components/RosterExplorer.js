import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { html, Fragment } from '../html.js';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Search,
} from './Icons.js';
import {
  AI_STRATEGY_DESCRIPTIONS,
  ROSTER_BASELINE,
  ROSTER_CHARACTERS,
  decodeShotTraits,
} from '../data/rosterCharacters.js';
import { STAT_CATEGORIES, SUB_STATS } from '../data/marioTennisStats.js';
import { QUESTION_PORTRAIT_24, getRosterPortraitUrl } from '../data/gbcAssets.js';
import { getMinStoryHeroL1Distance } from '../utils/rosterMatcher.js';
import { RosterExpandedDrawer } from './RosterExpandedDrawer.js';

const TABS = [
  {
    id: 'exhibition',
    label: 'Exhibition Roster',
    count: ROSTER_CHARACTERS.filter(
      (c) =>
        c.category === 'story_hero' ||
        c.category === 'academy' ||
        c.category === 'mario_world',
    ).length,
  },
  {
    id: 'story_singles',
    label: 'Story Singles',
    count: ROSTER_CHARACTERS.filter((c) => c.singlesOrder !== null).length,
  },
  {
    id: 'story_doubles',
    label: 'Story Doubles',
    count: ROSTER_CHARACTERS.filter((c) => c.doublesOrder !== null).length,
  },
  {
    id: 'story_hero',
    label: 'Story Heroes',
    count: ROSTER_CHARACTERS.filter((c) => c.category === 'story_hero').length,
  },
  {
    id: 'academy',
    label: 'Exhibition (Academy, Pros, Originals)',
    count: ROSTER_CHARACTERS.filter((c) => c.category === 'academy').length,
  },
  {
    id: 'mario_world',
    label: 'Mario World',
    count: ROSTER_CHARACTERS.filter((c) => c.category === 'mario_world').length,
  },
  {
    id: 'rankers_varsity',
    label: 'Rankers & Varsity',
    plainLabel: 'Junior, Senior & Varsity',
    count: ROSTER_CHARACTERS.filter(
      (c) => c.category === 'rankers' || c.category === 'varsity',
    ).length,
  },
  {
    id: 'drills',
    label: 'Drill Instructors',
    count: ROSTER_CHARACTERS.filter((c) => c.category === 'drills').length,
  },
  {
    id: 'dream',
    label: 'Dream Match',
    count: ROSTER_CHARACTERS.filter((c) => c.category === 'dream').length,
  },
  {
    id: 'all',
    label: 'All 100 ROM Slots',
    plainLabel: 'All Characters',
    count: ROSTER_CHARACTERS.length,
  },
];

const INITIAL_ROW_LIMIT = 40;

const SHORT_LABELS = {
  top: 'Top',
  slice: 'Slc',
  angle: 'Ang',
  placement: 'Plc',
  serve: 'Srv',
  stroke: 'Str',
  volley: 'Vol',
  speed: 'Spd',
  dash: 'Dsh',
  reaction: 'Rct',
  stop: 'Stp',
};

function formatHex4(val) {
  return '$' + val.toString(16).padStart(4, '0');
}

function getSubStatSum(raw, oneBased) {
  let sum = 0;
  for (const s of SUB_STATS) {
    sum += raw[s.key] + (oneBased ? 1 : 0);
  }
  return sum;
}

function getBalancedAvgSum(raw, oneBased) {
  const offset = oneBased ? 1 : 0;
  let total = 0;
  for (const cat of STAT_CATEGORIES) {
    let catSum = 0;
    for (const k of cat.subStatKeys) {
      catSum += raw[k] + offset;
    }
    total += catSum / cat.subStatKeys.length;
  }
  return total;
}

function hasNotableTraitOrPhysics(c) {
  return (
    c.reachH !== ROSTER_BASELINE.reachH ||
    c.reachX !== ROSTER_BASELINE.reachX ||
    c.smashJump !== ROSTER_BASELINE.smashJump ||
    c.dive !== ROSTER_BASELINE.dive ||
    c.speedBonus !== ROSTER_BASELINE.speedBonus ||
    (c.shotTraits & 0xff00) !== 0 ||
    c.strategy !== 1
  );
}

function formatRelativePct(val, base) {
  return `${Math.round((val / base) * 100)}%`;
}

export function RosterExplorer({
  pinnedIds = [],
  onTogglePin,
  onSetAsCustom,
  hideRomRefs,
  resetSignal = 0,
}) {
  const [activeTab, setActiveTab] = useState('exhibition');
  const [oneBasedScale, setOneBasedScale] = useState(true);
  const [onlyNotable, setOnlyNotable] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [showAllRows, setShowAllRows] = useState(false);
  const [minL1ById, setMinL1ById] = useState(null);
  const sectionRef = useRef(null);
  const l1RequestedRef = useRef(false);
  const l1TimerRef = useRef(null);

  const effectiveOneBasedScale = hideRomRefs ? true : oneBasedScale;
  const isStoryTab =
    activeTab === 'story_singles' || activeTab === 'story_doubles';

  const triggerL1Computation = () => {
    if (l1RequestedRef.current) return;
    l1RequestedRef.current = true;
    l1TimerRef.current = setTimeout(() => {
      l1TimerRef.current = null;
      const map = {};
      for (const c of ROSTER_CHARACTERS) {
        map[c.id] = getMinStoryHeroL1Distance(c.rawSubStats);
      }
      setMinL1ById(map);
    }, 0);
  };

  useEffect(() => {
    if (resetSignal === 0) return;
    setActiveTab('exhibition');
    setOneBasedScale(true);
    setOnlyNotable(false);
    setSearchQuery('');
    setSortBy('id');
    setSortDir('asc');
    setExpandedIds(new Set());
    setShowAllRows(false);
  }, [resetSignal]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      triggerL1Computation();
      return () => {
        if (l1TimerRef.current !== null) clearTimeout(l1TimerRef.current);
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          triggerL1Computation();
        }
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (l1TimerRef.current !== null) clearTimeout(l1TimerRef.current);
    };
  }, []);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setShowAllRows(false);
    if (tabId === 'story_singles' || tabId === 'story_doubles') {
      setSortBy('storyOrder');
      setSortDir('asc');
    } else if (sortBy === 'storyOrder') {
      setSortBy('id');
      setSortDir('asc');
    }
  };

  const handleChangeSort = (field) => {
    if (field === 'l1') triggerL1Computation();
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir(
        field === 'id' ||
          field === 'name' ||
          field === 'l1' ||
          field === 'storyOrder'
          ? 'asc'
          : 'desc',
      );
    }
  };

  const handleToggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = ROSTER_CHARACTERS.filter((c) => {
      if (activeTab === 'exhibition') {
        if (
          c.category !== 'story_hero' &&
          c.category !== 'academy' &&
          c.category !== 'mario_world'
        ) {
          return false;
        }
      } else if (activeTab === 'story_singles') {
        if (c.singlesOrder === null) return false;
      } else if (activeTab === 'story_doubles') {
        if (c.doublesOrder === null) return false;
      } else if (activeTab === 'rankers_varsity') {
        if (c.category !== 'rankers' && c.category !== 'varsity') return false;
      } else if (activeTab !== 'all' && c.category !== activeTab) {
        return false;
      }

      if (onlyNotable && !hasNotableTraitOrPhysics(c)) {
        return false;
      }

      if (q.length > 0) {
        const traits = decodeShotTraits(c.shotTraits);
        const haystack =
          `${c.name} ${c.plainName} ${c.hexId} ${c.enumName} ${c.roleLabel} ${c.plainRoleLabel} ${c.storyClass ?? ''} ${c.storyRank ?? ''} ${c.doublesPartner ?? ''} ${c.identityTarget} ${c.drillInstructor ?? ''} ${traits.shortLabel} ${traits.hex} ${c.note}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      let diff = 0;
      if (sortBy === 'storyOrder') {
        const aOrd =
          activeTab === 'story_singles'
            ? (a.singlesOrder ?? 999)
            : activeTab === 'story_doubles'
              ? (a.doublesOrder ?? 999)
              : a.id;
        const bOrd =
          activeTab === 'story_singles'
            ? (b.singlesOrder ?? 999)
            : activeTab === 'story_doubles'
              ? (b.doublesOrder ?? 999)
              : b.id;
        diff = aOrd - bOrd;
      } else if (sortBy === 'id') {
        diff = a.id - b.id;
      } else if (sortBy === 'name') {
        const aName = hideRomRefs ? a.plainName : a.name;
        const bName = hideRomRefs ? b.plainName : b.name;
        diff = aName.localeCompare(bName);
      } else if (sortBy === 'total') {
        diff =
          getSubStatSum(a.rawSubStats, effectiveOneBasedScale) -
          getSubStatSum(b.rawSubStats, effectiveOneBasedScale);
      } else if (sortBy === 'balanced') {
        diff =
          getBalancedAvgSum(a.rawSubStats, effectiveOneBasedScale) -
          getBalancedAvgSum(b.rawSubStats, effectiveOneBasedScale);
      } else if (sortBy === 'l1') {
        diff = (minL1ById?.[a.id] ?? 999) - (minL1ById?.[b.id] ?? 999);
      } else if (
        sortBy === 'reachH' ||
        sortBy === 'reachX' ||
        sortBy === 'smashJump' ||
        sortBy === 'dive' ||
        sortBy === 'speedBonus'
      ) {
        diff = a[sortBy] - b[sortBy];
      } else {
        diff = a.rawSubStats[sortBy] - b.rawSubStats[sortBy];
      }

      if (diff !== 0) return diff * mult;
      return a.id - b.id;
    });
  }, [
    activeTab,
    onlyNotable,
    searchQuery,
    sortBy,
    sortDir,
    effectiveOneBasedScale,
    hideRomRefs,
    minL1ById,
  ]);

  const visibleEntries = showAllRows
    ? filteredAndSorted
    : filteredAndSorted.slice(0, INITIAL_ROW_LIMIT);

  const renderSortIcon = (field) => {
    if (sortBy !== field) return null;
    return sortDir === 'asc'
      ? html`<${ArrowUp} className="icon-xs sort-arrow" aria-hidden="true" />`
      : html`<${ArrowDown} className="icon-xs sort-arrow" aria-hidden="true" />`;
  };

  return html`
    <section
      ref=${sectionRef}
      id="roster"
      aria-label="Full Character Roster Stats, Physics and Shot Traits"
      class="gbc-panel cv-section"
    >
      <div class="gbc-panel-header">
        <div>
          <h2 class="gbc-panel-title gbc-pixel-text">
            Full Character Roster, Physics & Shot Traits
          </h2>
        </div>
        <p class="gbc-header-pill">
          ${hideRomRefs
            ? '100 Exhibition, Story, Drill & Unused Characters'
            : 'ROM StoryCharacterRecords_02 ($00–$63) & Hero Templates'}
        </p>
      </div>

      <div class="roster-controls">
        <!-- Category Tabs -->
        <div class="filter-row-split">
          <div
            role="tablist"
            aria-label="Roster categories"
            class="roster-tablist"
          >
            ${TABS.map((tab) => {
              const active = activeTab === tab.id;
              const tabLabel =
                hideRomRefs && tab.plainLabel ? tab.plainLabel : tab.label;
              return html`
                <button
                  key=${tab.id}
                  type="button"
                  role="tab"
                  aria-selected=${active}
                  onClick=${() => handleSelectTab(tab.id)}
                  class="roster-tab-btn ${active ? 'is-active-cyan gbc-pixel-text' : ''}"
                >
                  <span>${tabLabel}</span>${' '}
                  <span
                    class="font-mono text-11 tabular-nums ${active ? 'text-cream' : 'txt-subtle'}"
                  >
                    (${tab.count})
                  </span>
                </button>
              `;
            })}
          </div>

          ${!hideRomRefs &&
          html`
            <div class="wrap-row-sm">
              <span class="text-xs font-bold txt-body">Bar scale:</span>
              <div
                role="group"
                aria-label="Stat bar display scale"
                class="gbc-segment-group gbc-segment-group--tight"
              >
                <button
                  type="button"
                  onClick=${() => setOneBasedScale(true)}
                  class="gbc-segment-btn ${oneBasedScale ? 'is-active-orange gbc-pixel-text' : ''}"
                >
                  UI (1–10)
                </button>
                <button
                  type="button"
                  onClick=${() => setOneBasedScale(false)}
                  class="gbc-segment-btn ${!oneBasedScale ? 'is-active-orange gbc-pixel-text' : ''}"
                >
                  ROM Raw (0–9)
                </button>
              </div>
            </div>
          `}
        </div>

        <!-- Search & Notable Outliers Filter -->
        <div class="filter-row-split">
          <div class="roster-search-cluster">
            <div class="roster-search-box">
              <${Search}
                className="icon-sm roster-search-icon"
                aria-hidden="true"
              />
              <input
                type="text"
                value=${searchQuery}
                onInput=${(e) => setSearchQuery(e.target.value)}
                placeholder=${hideRomRefs
                  ? 'Search character, role, or trait...'
                  : 'Search character, $hex, or trait...'}
                aria-label="Search roster characters"
                class="roster-search-input"
              />
            </div>

            <label class="roster-check-chip">
              <input
                type="checkbox"
                checked=${onlyNotable}
                onChange=${(e) => setOnlyNotable(e.target.checked)}
                class="checkbox-orange"
              />
              <span>Non-default physics / traits / AI strategy only</span>
            </label>

            ${isStoryTab &&
            html`
              <button
                type="button"
                onClick=${() => handleChangeSort('storyOrder')}
                class="gbc-btn ${sortBy === 'storyOrder' ? 'gbc-btn--orange gbc-pixel-text' : ''}"
              >
                <span>Story Order</span>
                ${renderSortIcon('storyOrder')}
              </button>
            `}
          </div>

          <span class="text-xs font-medium txt-body">
            Showing${' '}
            <span class="font-mono font-bold txt-strong tabular-nums">
              ${visibleEntries.length}
            </span>${' '}
            of${' '}
            <span class="font-mono font-bold txt-strong tabular-nums">
              ${filteredAndSorted.length}
            </span>${' '}
            entries ·${' '}
            ${hideRomRefs
              ? 'Click any row for speed, reach & match details'
              : 'Click any row for hitbox & engine lookups'}
          </span>
        </div>

        ${(activeTab === 'exhibition' || isStoryTab) &&
        html`
          <p class="text-11 txt-muted leading-snug">
            ${activeTab === 'exhibition'
              ? `Exhibition playable cast (Story Heroes, Academy pros & Mario World) plus unused Kevin${hideRomRefs ? ' (never unlocked)' : ' ($14, never unlocked)'}. Island Open pros (${hideRomRefs ? 'Sean through A. Coz' : '$0d–$13'}) also appear as Story Mode opponents.`
              : activeTab === 'story_singles'
                ? 'Story Mode Singles ladder ordered from Junior → Senior → Varsity → Island Open → Castle Court Dream Match. Practice opponents unlock at each class and are optional.'
                : 'Story Mode Doubles pairs (Lead + Partner per match) ordered from Junior → Senior → Varsity → Island Open → Castle Court Dream Match. Practice pairs unlock at each class and are optional.'}
          </p>
        `}
      </div>

      ${filteredAndSorted.length === 0
        ? html`
            <div class="roster-empty-msg">
              No characters match your current filter. Try clearing the search
              box or switching to${' '}
              <button
                type="button"
                onClick=${() => {
                  handleSelectTab('exhibition');
                  setOnlyNotable(false);
                  setSearchQuery('');
                }}
                class="inline-link-btn"
              >
                Exhibition Roster
              </button>
              .
            </div>
          `
        : html`
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr class="table-head-roster-banner">
                    <th colSpan="2" class="th-banner th-banner--first col-sep-right">
                      Character
                    </th>
                    <th class="th-banner text-right col-sep-right">Sum</th>
                    <th class="th-banner text-right col-sep-right">Hero</th>
                    <th
                      colSpan="2"
                      class="th-banner text-center col-sep-right"
                      style=${{ color: 'var(--stat-spin-text)' }}
                    >
                      Spin
                    </th>
                    <th
                      colSpan="2"
                      class="th-banner text-center col-sep-right"
                      style=${{ color: 'var(--stat-control-text)' }}
                    >
                      Control
                    </th>
                    <th
                      colSpan="3"
                      class="th-banner text-center col-sep-right"
                      style=${{ color: 'var(--stat-power-text)' }}
                    >
                      Power
                    </th>
                    <th
                      colSpan="4"
                      class="th-banner text-center col-sep-right"
                      style=${{ color: 'var(--stat-speed-text)' }}
                    >
                      Speed
                    </th>
                    <th colSpan="6" class="th-banner th-banner--last">
                      Physics, Reach & Shot Traits
                    </th>
                  </tr>

                  <tr class="table-head-roster-cols">
                    <th class="th-roster th-roster--first">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('id')}
                        class="table-th-btn"
                      >
                        ${hideRomRefs ? '#' : 'ID'}${renderSortIcon('id')}
                      </button>
                    </th>
                    <th class="th-roster th-roster--name col-sep-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('name')}
                        class="table-th-btn"
                      >
                        Name${renderSortIcon('name')}
                      </button>
                    </th>
                    <th class="th-roster text-right col-sep-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('total')}
                        title="Sum of all 11 sub-stat bars (plus Balanced Total /40)"
                        class="table-th-btn"
                      >
                        Tot${renderSortIcon('total')}
                      </button>
                    </th>
                    <th class="th-roster text-right col-sep-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('l1')}
                        title=${hideRomRefs
                          ? 'How close any Story Hero build can get across all 11 sub-stats (0 = exact match)'
                          : 'Minimum L1 distance ∑|build[i] − character[i]| across all Story Hero builds (0 = exact match)'}
                        class="table-th-btn"
                      >
                        ${hideRomRefs ? 'Gap' : 'L1'}${renderSortIcon('l1')}
                      </button>
                    </th>

                    ${SUB_STATS.map((sub, idx) => {
                      const isEndOfGroup =
                        idx === 1 || idx === 3 || idx === 6 || idx === 10;
                      return html`
                        <th
                          key=${sub.key}
                          class="th-roster th-roster--stat ${isEndOfGroup ? 'col-sep-right' : ''}"
                        >
                          <button
                            type="button"
                            onClick=${() => handleChangeSort(sub.key)}
                            title=${sub.description}
                            style=${{ color: `var(--stat-${sub.category}-text)` }}
                            class="table-th-btn table-th-btn--stat"
                          >
                            ${SHORT_LABELS[sub.key]}${renderSortIcon(sub.key)}
                          </button>
                        </th>
                      `;
                    })}

                    <th class="th-roster text-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('reachH')}
                        title=${hideRomRefs
                          ? 'Vertical reach & body height relative to standard (100%)'
                          : 'Vertical reach / body height param (default $0080 = 128)'}
                        class="table-th-btn"
                      >
                        Rch H${renderSortIcon('reachH')}
                      </button>
                    </th>
                    <th class="th-roster text-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('reachX')}
                        title=${hideRomRefs
                          ? 'Lateral reach & body width relative to standard (100%)'
                          : 'Lateral reach / body width param (default $00a0 = 160)'}
                        class="table-th-btn"
                      >
                        Rch X${renderSortIcon('reachX')}
                      </button>
                    </th>
                    <th class="th-roster text-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('smashJump')}
                        title=${hideRomRefs
                          ? 'Jump-smash leap height relative to standard (100%)'
                          : 'Jump-smash launch speed base (default $0800 = 2048)'}
                        class="table-th-btn"
                      >
                        Smash${renderSortIcon('smashJump')}
                      </button>
                    </th>
                    <th class="th-roster text-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('dive')}
                        title=${hideRomRefs
                          ? 'Dive lunge speed relative to standard (100%)'
                          : 'Dive lunge speed (default $000c = 12)'}
                        class="table-th-btn"
                      >
                        Dive${renderSortIcon('dive')}
                      </button>
                    </th>
                    <th class="th-roster text-right">
                      <button
                        type="button"
                        onClick=${() => handleChangeSort('speedBonus')}
                        title=${hideRomRefs
                          ? 'Extra forward/backward speed tier bonus'
                          : 'CHARREC_SPEED_BONUS (+$2b): depth-only speed tier offset'}
                        class="table-th-btn"
                      >
                        Spd+${renderSortIcon('speedBonus')}
                      </button>
                    </th>
                    <th class="th-roster th-roster--last">Traits / AI</th>
                  </tr>
                </thead>

                <tbody class="text-xs">
                  ${visibleEntries.map((char) => {
                    const isExpanded = expandedIds.has(char.id);
                    const traits = decodeShotTraits(char.shotTraits);
                    const totalBars = getSubStatSum(
                      char.rawSubStats,
                      effectiveOneBasedScale,
                    );
                    const balancedAvg = getBalancedAvgSum(
                      char.rawSubStats,
                      effectiveOneBasedScale,
                    );
                    const offset = effectiveOneBasedScale ? 1 : 0;
                    const reachHModified = char.reachH !== ROSTER_BASELINE.reachH;
                    const reachXModified = char.reachX !== ROSTER_BASELINE.reachX;
                    const smashModified =
                      char.smashJump !== ROSTER_BASELINE.smashJump;
                    const diveModified = char.dive !== ROSTER_BASELINE.dive;
                    const speedBonusModified = char.speedBonus !== 0;
                    const stratModified = char.strategy !== 1;
                    const portrait = getRosterPortraitUrl(char.id, char.name, 16);
                    const rawStratLabel =
                      AI_STRATEGY_DESCRIPTIONS[char.strategy]?.label ??
                      `Strat ${char.strategy}`;
                    const displayStratLabel = hideRomRefs
                      ? rawStratLabel.replace(/^\d+\s*·\s*/, '')
                      : rawStratLabel;

                    const storyStep =
                      activeTab === 'story_singles'
                        ? char.singlesOrder
                        : activeTab === 'story_doubles'
                          ? char.doublesOrder
                          : null;
                    const displayName = hideRomRefs ? char.plainName : char.name;
                    const displayRole = hideRomRefs
                      ? char.plainRoleLabel
                      : char.roleLabel;

                    return html`
                      <${Fragment} key=${char.id}>
                        <tr
                          onClick=${() => handleToggleExpand(char.id)}
                          class="table-row-clickable ${isExpanded ? 'is-expanded' : ''}"
                        >
                          <td class="td-roster td-roster--first font-mono text-11 font-semibold tabular-nums txt-muted">
                            <div class="inline-row-sm nowrap">
                              ${isExpanded
                                ? html`<${ChevronDown} className="icon-sm txt-cyan" aria-hidden="true" />`
                                : html`<${ChevronRight} className="icon-sm txt-faint" aria-hidden="true" />`}
                              <span>
                                ${isStoryTab && sortBy === 'storyOrder' && storyStep !== null
                                  ? hideRomRefs
                                    ? `#${String(storyStep).padStart(2, '0')}`
                                    : `#${String(storyStep).padStart(2, '0')} · ${char.hexId}`
                                  : hideRomRefs
                                    ? String(char.id).padStart(2, '0')
                                    : char.hexId}
                              </span>
                            </div>
                          </td>

                          <td class="td-roster col-sep-right">
                            <div class="cell-media-row">
                              <img
                                src=${portrait.src}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                onError=${(e) => {
                                  e.currentTarget.src = QUESTION_PORTRAIT_24;
                                }}
                                class="cell-portrait-28 pixelated"
                              />
                              <div class="cell-stack">
                                <span class="font-bold txt-strong nowrap">
                                  ${displayName}
                                </span>
                                <span class="text-10 font-medium txt-subtle nowrap">
                                  ${displayRole}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td class="td-roster text-right font-mono tabular-nums col-sep-right">
                            <div class="cell-stack-tight">
                              <span class="font-bold txt-strong">${totalBars}</span>
                              <span class="text-10 font-medium txt-subtle">
                                ${char.isDynamicHero ? 'Lv 1' : balancedAvg.toFixed(1)}
                              </span>
                            </div>
                          </td>

                          ${(() => {
                            const minL1 = minL1ById ? minL1ById[char.id] : null;
                            return html`
                              <td
                                class="td-roster text-right font-mono tabular-nums col-sep-right nowrap ${minL1 === null
                                  ? 'txt-subtle'
                                  : minL1 === 0
                                    ? 'font-bold txt-gain'
                                    : minL1 <= 3
                                      ? 'font-bold txt-cyan'
                                      : 'txt-body'}"
                                title=${minL1 === null
                                  ? 'Calculating closest Story Hero match...'
                                  : minL1 === 0
                                    ? 'Exact 11-substat Story Hero match exists (L1 = 0)'
                                    : `Minimum L1 distance ∑|build[i] − character[i]| = ${minL1} across all Story Hero builds`}
                              >
                                ${minL1 === null ? '…' : minL1}
                              </td>
                            `;
                          })()}

                          ${SUB_STATS.map((sub, idx) => {
                            const val = char.rawSubStats[sub.key] + offset;
                            const maxVal = effectiveOneBasedScale ? 10 : 9;
                            const isEndOfGroup =
                              idx === 1 || idx === 3 || idx === 6 || idx === 10;
                            return html`
                              <td
                                key=${sub.key}
                                class="td-roster td-roster--stat font-mono tabular-nums ${isEndOfGroup ? 'col-sep-right' : ''} ${val >= maxVal
                                  ? 'font-bold txt-orange'
                                  : val >= (effectiveOneBasedScale ? 8 : 7)
                                    ? 'font-bold txt-strong'
                                    : 'txt-muted'}"
                              >
                                ${val}
                              </td>
                            `;
                          })}

                          <td
                            class="td-roster text-right font-mono tabular-nums nowrap ${reachHModified
                              ? char.reachH > ROSTER_BASELINE.reachH
                                ? 'font-bold txt-gain'
                                : 'font-bold txt-warn'
                              : 'txt-subtle'}"
                            title=${hideRomRefs
                              ? `Vertical reach: ${formatRelativePct(char.reachH, ROSTER_BASELINE.reachH)} of standard`
                              : `wCharReachHeight = ${char.reachH - 16} (${formatHex4(char.reachH)})`}
                          >
                            ${hideRomRefs
                              ? formatRelativePct(char.reachH, ROSTER_BASELINE.reachH)
                              : char.reachH}
                          </td>

                          <td
                            class="td-roster text-right font-mono tabular-nums nowrap ${reachXModified
                              ? 'font-bold txt-blue-stat'
                              : 'txt-subtle'}"
                            title=${hideRomRefs
                              ? `Lateral reach: ${formatRelativePct(char.reachX, ROSTER_BASELINE.reachX)} of standard`
                              : `wCharReachX = ${char.reachX} (${formatHex4(char.reachX)})`}
                          >
                            ${hideRomRefs
                              ? formatRelativePct(char.reachX, ROSTER_BASELINE.reachX)
                              : char.reachX}
                          </td>

                          <td
                            class="td-roster text-right font-mono tabular-nums nowrap ${smashModified
                              ? char.smashJump > ROSTER_BASELINE.smashJump
                                ? 'font-bold txt-gain'
                                : 'font-bold txt-danger'
                              : 'txt-subtle'}"
                            title=${hideRomRefs
                              ? `Jump-smash power: ${formatRelativePct(char.smashJump, ROSTER_BASELINE.smashJump)} of standard`
                              : `wCharSmashJumpSpeed = ${formatHex4(char.smashJump + 0x0200)}`}
                          >
                            ${hideRomRefs
                              ? formatRelativePct(
                                  char.smashJump,
                                  ROSTER_BASELINE.smashJump,
                                )
                              : formatHex4(char.smashJump)}
                          </td>

                          <td
                            class="td-roster text-right font-mono tabular-nums nowrap ${diveModified
                              ? char.dive > ROSTER_BASELINE.dive
                                ? 'font-bold txt-blue-stat'
                                : 'font-bold txt-danger'
                              : 'txt-subtle'}"
                          >
                            ${hideRomRefs
                              ? formatRelativePct(char.dive, ROSTER_BASELINE.dive)
                              : char.dive}
                          </td>

                          <td
                            class="td-roster text-right font-mono tabular-nums nowrap ${speedBonusModified
                              ? 'font-bold txt-gain'
                              : 'txt-faint'}"
                          >
                            ${char.speedBonus > 0 ? `+${char.speedBonus}` : '0'}
                          </td>

                          <td class="td-roster td-roster--last nowrap">
                            <div class="cell-stack-tight">
                              <span
                                class=${traits.hasCustomLob || traits.hasCustomDrop
                                  ? 'font-bold txt-strong'
                                  : 'font-medium txt-muted'}
                              >
                                ${hideRomRefs
                                  ? traits.hasCustomLob
                                    ? 'Custom Lob'
                                    : traits.hasCustomDrop
                                      ? 'Custom Drop'
                                      : char.isDynamicHero
                                        ? 'Story Hero'
                                        : 'Standard'
                                  : traits.hasCustomLob
                                    ? 'Lob Alt ($0180)'
                                    : traits.hasCustomDrop
                                      ? 'Drop Alt ($0280)'
                                      : char.isDynamicHero
                                        ? 'Hero ($0000)'
                                        : 'Standard ($0080)'}
                              </span>
                              ${stratModified &&
                              html`
                                <span class="text-10 font-medium txt-subtle">
                                  AI: ${displayStratLabel}
                                </span>
                              `}
                            </div>
                          </td>
                        </tr>

                        ${isExpanded &&
                        html`
                          <${RosterExpandedDrawer}
                            char=${char}
                            oneBasedScale=${effectiveOneBasedScale}
                            hideRomRefs=${hideRomRefs}
                            pinnedIds=${pinnedIds}
                            onTogglePin=${onTogglePin}
                            onSetAsCustom=${onSetAsCustom}
                          />
                        `}
                      </${Fragment}>
                    `;
                  })}
                </tbody>
              </table>
            </div>
          `}

      ${filteredAndSorted.length > INITIAL_ROW_LIMIT &&
      html`
        <div class="table-footer-bar table-footer-bar--roster">
          <span class="text-xs font-semibold txt-body">
            Showing ${visibleEntries.length} of ${filteredAndSorted.length} characters
          </span>
          <button
            type="button"
            onClick=${() => setShowAllRows((prev) => !prev)}
            class="gbc-btn gbc-btn--xs"
          >
            ${showAllRows
              ? `Show First ${INITIAL_ROW_LIMIT}`
              : `Show All ${filteredAndSorted.length} Entries`}
          </button>
        </div>
      `}

      <!-- Column Explanations & Shot Trait Deep-Dive -->
      ${hideRomRefs
        ? html`
            <div class="guide-footer-grid">
              <div class="stack-md">
                <h3 class="guide-subheading">Special Shot Traits</h3>
                <p class="text-xs txt-body leading-relaxed">
                  The four Story Heroes never unlock extra shot-arc flags as they
                  level up—only two characters in the entire game actually use
                  alternate ball trajectories:
                </p>
                <div class="stack-sm text-xs">
                  <div class="guide-card">
                    <div class="font-bold txt-strong">
                      Custom Lob Arc · A. Coz
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      Whenever A. Coz hits a lob, the game uses a separate lob
                      spin and ball-flight table rather than the standard arc
                      shared by every other character.
                    </p>
                  </div>
                  <div class="guide-card">
                    <div class="font-bold txt-strong">
                      Custom Drop Shot Arc · Spike
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      Whenever Spike hits a drop shot, the game switches to an
                      alternate drop-shot spin and flight path. All other
                      playable and opponent characters use standard lob and drop
                      arcs.
                    </p>
                  </div>
                </div>
              </div>

              <div class="stack-md">
                <h3 class="guide-subheading">
                  Column Guide: Reach, Body Size, Smash, Dive & Gap
                </h3>
                <div class="guide-card-list text-xs">
                  <div class="guide-card-list-item">
                    <div class="font-bold txt-strong">
                      Reach H & Reach X — Swing Reach & Character Size
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      There is no hidden “size” stat—racket reach and body
                      collision box share the same dimensions. Characters with
                      larger reach (like Donkey Kong, Bowser, Waluigi, and
                      Harry) cover more court on swings <em>and</em> have a
                      bigger target box for body shots, while Baby Mario is the
                      smallest.
                    </p>
                  </div>
                  <div class="guide-card-list-item">
                    <div class="font-bold txt-strong">
                      Smash Jump, Dive & Spd+
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      <strong>Smash</strong> shows how high a character leaps
                      during jump smashes (Alex and Nina leap highest; Bowser
                      and Harry jump lowest). <strong>Dive</strong> measures
                      diving lunge speed (Emily dives 50% faster than standard).${' '}
                      <strong>Spd+</strong> is a rare forward/back speed boost
                      used only by one drill opponent.
                    </p>
                  </div>
                  <div class="guide-card-list-item">
                    <div class="font-bold txt-strong">
                      Gap (Closest Story Hero Match) & 11 Sub-Stats
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      <strong>Gap</strong> shows how close any leveled Story Hero
                      build (Alex, Nina, Harry, or Kate with any gear) can get
                      to that character's 11 sub-stat bars. A <strong>0</strong>${' '}
                      means an exact stat-for-stat replica is possible. Click
                      any row to see those matching builds plus speed, turn,
                      aim, and AI details.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          `
        : html`
            <div class="guide-footer-grid">
              <div class="stack-md">
                <h3 class="guide-subheading">
                  What Do the Shot Traits (<code>CHARREC_SHOT_TRAITS</code>) Actually Do?
                </h3>
                <p class="text-xs txt-body leading-relaxed">
                  Each character record stores a 16-bit${' '}
                  <code>wCharShotTraits</code> bitfield at offset <code>+$19</code>.
                  While <code>ShotTraitMasks_02</code> defines all 16 single-bit
                  flags for level-based unlocks (<code>STATARCH_TRAIT_UNLOCKS</code>),
                  all four Story Hero archetypes end immediately with${' '}
                  <code>$ff</code>, so Story Heroes unlock 0 traits and stay at${' '}
                  <code>$0000</code>. Across the entire 100-character ROM table,
                  only three bits ever appear:
                </p>

                <div class="stack-sm text-xs">
                  <div class="guide-card">
                    <div class="font-bold txt-strong font-mono">
                      $0100 (High Byte Bit 0) → Custom Lob Placement · A. Coz ($13, $0180)
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      <code>LoadCharacterAttributes</code> copies bit 0 of the
                      high byte into <code>wLobPlacementIndex = 1</code>. When A.
                      Coz hits a lob, <code>ShotPlacementLob</code> reads row 1
                      of <code>ShotPlacementDataLob_07</code> (alternate lob
                      topspin/sidespin) and <code>ShotBallPathLob</code> selects
                      trajectory block 1 via <code>BallPosBlockOffsetsLob_24</code>${' '}
                      in <code>BallPosDataLob_24</code> (distinct flight arc/depth
                      table). Every other character uses row/block 0.
                    </p>
                  </div>

                  <div class="guide-card">
                    <div class="font-bold txt-strong font-mono">
                      $0200 (High Byte Bit 1) → Custom Drop Shot Placement · Spike ($10, $0280)
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      <code>LoadCharacterAttributes</code> copies bit 1 of the
                      high byte into <code>wDropPlacementIndex = 1</code>. When
                      Spike hits a drop shot, <code>ShotPlacementDrop</code>${' '}
                      reads row 1 of <code>ShotPlacementDataDrop_07</code>${' '}
                      (alternate drop spin) and <code>ShotBallPathDrop</code>${' '}
                      indexes block 1 via <code>BallPosBlockOffsetsDrop_24</code>${' '}
                      in <code>BallPosDataDrop_24</code>.
                    </p>
                  </div>

                  <div class="guide-card">
                    <div class="font-bold txt-body font-mono">
                      $0080 (Low Byte Bit 7) → Vestigial No-Op Check (All $04–$63 Roster Rows)
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      Every preset row in <code>StoryCharacterRecords_02</code>${' '}
                      sets bit 7 (<code>$0080</code>). At the top of${' '}
                      <code>StartCharSwing</code> (<code>char_states_08.asm</code>),
                      the game runs <code>ld a, [wCharShotTraits] / bit 7, a / call PredictBallLateralOffset</code>—but${' '}
                      <code>PredictBallLateralOffset</code> immediately
                      overwrites <code>A</code> and flags without branching on
                      Z. Thus <code>$0080</code> has zero effect in the shipped
                      ROM.
                    </p>
                  </div>
                </div>
              </div>

              <div class="stack-md">
                <h3 class="guide-subheading">
                  Column Guide: Physics, “Character Size”, Speed Bonus & AI
                </h3>
                <div class="guide-card-list text-xs">
                  <div class="guide-card-list-item">
                    <div class="font-bold txt-strong">
                      Reach H & Reach X — How “Character Size” Actually Works
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      There is no separate “character size” stat. Instead,
                      physical size and swing reach share <code>reach_h</code>${' '}
                      (default <code>$0080 = 128</code>, stored as${' '}
                      <code>wCharReachHeight = reach_h − 16</code>) and${' '}
                      <code>reach_x</code> (default <code>$00a0 = 160</code>):
                      racket contact checks${' '}
                      <code>|relHeight| ${'<'} 2×wCharReachHeight</code> and${' '}
                      <code>|relX| ${'<'} wCharReachX</code> (<code>1.25×</code>${' '}
                      diving), while body-hit collisions test${' '}
                      <code>|relHeight| ${'<'} wCharReachHeight</code> and${' '}
                      <code>2×|relX| ${'<'} wCharReachX</code>. Larger reach (DK,
                      Bowser, Waluigi, Harry) reaches further <em>and</em> has a
                      larger body hurtbox; Baby Mario (<code>112</code>) has the
                      smallest vertical reach & hurtbox.
                    </p>
                  </div>

                  <div class="guide-card-list-item">
                    <div class="font-bold txt-strong">
                      Smash Jump (<code>+$14</code>) & Dive (<code>+$16</code>)
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      <strong>Smash</strong> sets airborne launch speed (<code>wCharSmashJumpSpeed = smash_jump + $0200</code>)
                      during jump smashes (Alex <code>$0999</code> and Nina${' '}
                      <code>$0933</code> leap highest; Bowser <code>$0780</code>${' '}
                      and Harry <code>$0799</code> leap lowest).${' '}
                      <strong>Dive</strong> (<code>wCharDiveSpeed</code>,
                      default <code>12</code>) sets diving lunge burst
                      velocity—Emily (<code>18</code>) dives 50% faster than
                      anyone else.
                    </p>
                  </div>

                  <div class="guide-card-list-item">
                    <div class="font-bold txt-strong">
                      Spd+ (<code>CHARREC_SPEED_BONUS</code>, <code>+$2b</code>)
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      Added <em>only</em> to raw <code>Speed</code> (clamped
                      0–9) when computing forward/backward max speed (<code>wCharMaxSpeedDepth</code>),
                      leaving lateral speed (<code>wCharMaxSpeedX</code>)
                      untouched. Zero on every playable character; only${' '}
                      <code>Drill Stroke Match 2 ($44)</code> uses${' '}
                      <code>+4</code>.
                    </p>
                  </div>

                  <div class="guide-card-list-item">
                    <div class="font-bold txt-strong">
                      L1 (Story Hero Closeness) & 11 Sub-Stats / AI Parameters
                    </div>
                    <p class="mt-1 txt-muted leading-relaxed">
                      <strong>L1</strong> is the minimum element-wise distance${' '}
                      <code>∑|build[i] − character[i]|</code> across all Story
                      Hero builds (Alex, Nina, Harry, Kate; Levels 1–99; all
                      valid gear)—<code>0</code> means an exact 11-stat replica
                      exists. Roster entries <code>$04–$63</code> store fixed
                      0–9 bars (<code>1–10</code> in UI) indexing speed, accel,
                      decel, turn rate, aim spread, and aim jitter. Clicking any
                      row shows all matching/closest Story Hero builds,
                      segmented sub-stat bars, and AI strategy (<code>0–7</code>),
                      reaction delays, tracking frames, and aim-away chance.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          `}
    </section>
  `;
}
