import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { html } from './html.js';
import {
  CHARACTER_MAP,
  DEFAULT_AVAILABLE_EQUIPMENT,
  FRONTIER_SCOPE_MAP,
  RACKETS,
  SHOES,
  SUB_STATS,
  normalizeAvailableEquipment,
  normalizeEquipmentForCharacter,
} from './data/marioTennisStats.js';
import {
  computeScopeFrontier,
  resolveBuildForFilters,
} from './utils/paretoSolver.js';
import { TopBar } from './components/TopBar.js';
import { IntroBanner } from './components/IntroBanner.js';
import { WorkspaceToolbar } from './components/WorkspaceToolbar.js';
import { FilterSortBar } from './components/FilterSortBar.js';
import { FrontierTable } from './components/FrontierTable.js';
import { CustomBuildChecker } from './components/CustomBuildChecker.js';
import { ComparisonDeck } from './components/ComparisonDeck.js';
import { RosterExplorer } from './components/RosterExplorer.js';
import { StatCurveAnalysis } from './components/StatCurveAnalysis.js';
import { MechanicsGuide } from './components/MechanicsGuide.js';
import { CreditsSection } from './components/CreditsSection.js';
import { LoadingModal } from './components/LoadingModal.js';

const CLIENT_FRONTIER_CACHE = new Map();
const MAX_CLIENT_FRONTIER_CACHE = 200;

function getFrontierCacheKey(scopeId, endLevel, availableEquipment) {
  const clampedEnd = Math.max(1, Math.min(99, Math.floor(endLevel)));
  const scopeMeta = FRONTIER_SCOPE_MAP[scopeId];
  const normAvail = normalizeAvailableEquipment(availableEquipment);
  const equipKey = scopeMeta.canEquip
    ? `${normAvail.rackets.join(',')}|${normAvail.shoes.join(',')}`
    : 'noequip';
  return `${scopeId}-${clampedEnd}-${equipKey}`;
}

function setClientFrontierCache(key, value) {
  if (CLIENT_FRONTIER_CACHE.has(key)) {
    CLIENT_FRONTIER_CACHE.delete(key);
  }
  CLIENT_FRONTIER_CACHE.set(key, value);
  while (CLIENT_FRONTIER_CACHE.size > MAX_CLIENT_FRONTIER_CACHE) {
    const oldestKey = CLIENT_FRONTIER_CACHE.keys().next().value;
    if (oldestKey === undefined) break;
    CLIENT_FRONTIER_CACHE.delete(oldestKey);
  }
}

const DEFAULT_FILTERS = {
  levelFilter: 'all',
  characterFilter: 'all',
  racket: 'all',
  shoes: 'all',
  minAvg: {
    spin: 1,
    control: 1,
    power: 1,
    speed: 1,
  },
  minSubStats: {
    top: 1,
    slice: 1,
    angle: 1,
    placement: 1,
    serve: 1,
    stroke: 1,
    volley: 1,
    speed: 1,
    dash: 1,
    reaction: 1,
    stop: 1,
  },
  minTotal: 4,
};

export default function App() {
  const [scopeId, setScopeId] = useState('alex');
  const [endLevel, setEndLevel] = useState(99);
  const [availableEquipment, setAvailableEquipment] = useState(
    DEFAULT_AVAILABLE_EQUIPMENT,
  );
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState('total');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [pinnedBuilds, setPinnedBuilds] = useState([]);
  const [hideRomRefs, setHideRomRefs] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return window.localStorage.getItem('mt_gbc_dark_mode') === '1';
    } catch {
      return false;
    }
  });

  const [frontierResult, setFrontierResult] = useState(() => ({
    scopeId: 'alex',
    characterId: 'alex',
    startLevel: 96,
    endLevel: 99,
    evaluatedUniqueStates: 0,
    builds: [],
  }));
  const [isComputing, setIsComputing] = useState(true);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadStatus, setLoadStatus] = useState('Preparing stat tables...');
  const [computeTrigger, setComputeTrigger] = useState(0);
  const [resetRevision, setResetRevision] = useState(0);
  const [customLoadRequest, setCustomLoadRequest] = useState(null);

  const workerRef = useRef(null);
  const workerBusyRef = useRef(false);
  const activeRequestIdRef = useRef(0);
  const inFlightKeyRef = useRef(null);
  const resolvedKeyRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const modalTimerRef = useRef(null);
  const nextComputeDelayRef = useRef(0);
  const customLoadSeqRef = useRef(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem('mt_gbc_dark_mode', darkMode ? '1' : '0');
    } catch {
      // Ignore storage access errors in restricted frames
    }
  }, [darkMode]);

  const scopeMeta = FRONTIER_SCOPE_MAP[scopeId];

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
      if (modalTimerRef.current !== null) {
        clearTimeout(modalTimerRef.current);
      }
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const clampedEnd = Math.max(1, Math.min(99, Math.floor(endLevel)));
    const jobKey = getFrontierCacheKey(scopeId, clampedEnd, availableEquipment);
    const requestedDelay = nextComputeDelayRef.current;
    nextComputeDelayRef.current = 0;

    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const cached = CLIENT_FRONTIER_CACHE.get(jobKey);
    if (cached) {
      setClientFrontierCache(jobKey, cached);
      if (modalTimerRef.current !== null) {
        clearTimeout(modalTimerRef.current);
        modalTimerRef.current = null;
      }
      if (workerBusyRef.current && workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
        workerBusyRef.current = false;
      }
      activeRequestIdRef.current++;
      inFlightKeyRef.current = null;
      resolvedKeyRef.current = jobKey;
      setFrontierResult(cached);
      setIsComputing(false);
      setShowLoadingModal(false);
      setLoadProgress(100);
      return;
    }

    if (resolvedKeyRef.current === jobKey && !workerBusyRef.current) {
      return;
    }

    if (workerBusyRef.current && inFlightKeyRef.current === jobKey) {
      return;
    }

    const runMainThreadFallback = (reqId) => {
      if (activeRequestIdRef.current !== reqId) return;
      try {
        const result = computeScopeFrontier(
          scopeId,
          clampedEnd,
          availableEquipment,
          (progress, status) => {
            if (activeRequestIdRef.current !== reqId) return;
            setLoadProgress(progress);
            if (status) setLoadStatus(status);
          },
        );
        if (activeRequestIdRef.current !== reqId) return;
        setClientFrontierCache(jobKey, result);
        resolvedKeyRef.current = jobKey;
        inFlightKeyRef.current = null;
        workerBusyRef.current = false;
        if (modalTimerRef.current !== null) {
          clearTimeout(modalTimerRef.current);
          modalTimerRef.current = null;
        }
        setFrontierResult(result);
        setIsComputing(false);
        setShowLoadingModal(false);
        setLoadProgress(100);
      } catch {
        if (activeRequestIdRef.current !== reqId) return;
        inFlightKeyRef.current = null;
        workerBusyRef.current = false;
        if (modalTimerRef.current !== null) {
          clearTimeout(modalTimerRef.current);
          modalTimerRef.current = null;
        }
        setIsComputing(false);
        setShowLoadingModal(false);
      }
    };

    const launchJob = () => {
      if (modalTimerRef.current !== null) {
        clearTimeout(modalTimerRef.current);
        modalTimerRef.current = null;
      }
      const reqId = ++activeRequestIdRef.current;
      inFlightKeyRef.current = jobKey;
      setIsComputing(true);
      setLoadProgress(5);
      setLoadStatus('Evaluating non-dominated stat distributions...');

      modalTimerRef.current = setTimeout(() => {
        if (activeRequestIdRef.current === reqId) {
          setShowLoadingModal(true);
        }
      }, 60);

      if (typeof Worker !== 'undefined') {
        try {
          if (workerBusyRef.current && workerRef.current) {
            workerRef.current.terminate();
            workerRef.current = null;
            workerBusyRef.current = false;
          }
          if (!workerRef.current) {
            workerRef.current = new Worker(
              new URL('./workers/paretoWorker.js', import.meta.url),
              { type: 'module' },
            );
          }
          const worker = workerRef.current;
          workerBusyRef.current = true;

          worker.onmessage = (event) => {
            const data = event.data || {};
            if (data.requestId !== activeRequestIdRef.current) return;

            if (data.type === 'progress') {
              setLoadProgress(data.progress);
              if (data.status) setLoadStatus(data.status);
            } else if (data.type === 'result') {
              workerBusyRef.current = false;
              inFlightKeyRef.current = null;
              resolvedKeyRef.current = jobKey;
              if (modalTimerRef.current !== null) {
                clearTimeout(modalTimerRef.current);
                modalTimerRef.current = null;
              }
              setClientFrontierCache(jobKey, data.result);
              setFrontierResult(data.result);
              setIsComputing(false);
              setShowLoadingModal(false);
              setLoadProgress(100);
            } else if (data.type === 'error') {
              workerBusyRef.current = false;
              setTimeout(() => runMainThreadFallback(reqId), 0);
            }
          };

          worker.onerror = () => {
            if (workerRef.current === worker) {
              worker.terminate();
              workerRef.current = null;
            }
            workerBusyRef.current = false;
            setTimeout(() => runMainThreadFallback(reqId), 0);
          };

          worker.postMessage({
            requestId: reqId,
            scopeId,
            endLevel: clampedEnd,
            availableEquipment,
          });
          return;
        } catch {
          workerBusyRef.current = false;
        }
      }

      setTimeout(() => runMainThreadFallback(reqId), 16);
    };

    if (requestedDelay > 0) {
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        launchJob();
      }, requestedDelay);
    } else {
      launchJob();
    }
  }, [scopeId, endLevel, availableEquipment, computeTrigger]);

  const handleSelectScope = (nextScopeId) => {
    const nextMeta = FRONTIER_SCOPE_MAP[nextScopeId];
    nextComputeDelayRef.current = 0;
    setScopeId(nextScopeId);
    setFilters((prev) => ({
      ...prev,
      characterFilter: 'all',
      racket: nextMeta.canEquip ? prev.racket : 'all',
      shoes: nextMeta.canEquip ? prev.shoes : 'all',
    }));
    setExpandedIds(new Set());
  };

  const handleChangeEndLevel = (nextEnd, options = {}) => {
    const clamped = Math.max(1, Math.min(99, nextEnd));
    nextComputeDelayRef.current = options.debounce ? 140 : 0;
    if (clamped === endLevel) {
      if (!options.debounce && debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        setComputeTrigger((c) => c + 1);
      }
      return;
    }
    setEndLevel(clamped);
    setExpandedIds(new Set());
    const nextStart = Math.max(1, clamped - 3);
    if (
      filters.levelFilter !== 'all' &&
      (filters.levelFilter < nextStart || filters.levelFilter > clamped)
    ) {
      setFilters((prev) => ({ ...prev, levelFilter: 'all' }));
    }
  };

  const handleChangeAvailableEquipment = (nextAvail) => {
    const normalized = normalizeAvailableEquipment(nextAvail);
    nextComputeDelayRef.current = 0;
    setAvailableEquipment(normalized);
    setFilters((prev) => ({
      ...prev,
      racket:
        prev.racket !== 'all' && !normalized.rackets.includes(prev.racket)
          ? 'all'
          : prev.racket,
      shoes:
        prev.shoes !== 'all' && !normalized.shoes.includes(prev.shoes)
          ? 'all'
          : prev.shoes,
    }));
    setExpandedIds(new Set());
  };

  const handleChangeSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleResetAll = () => {
    nextComputeDelayRef.current = 0;
    setScopeId('alex');
    setEndLevel(99);
    setAvailableEquipment(DEFAULT_AVAILABLE_EQUIPMENT);
    setFilters(DEFAULT_FILTERS);
    setSortBy('total');
    setSortDir('desc');
    setExpandedIds(new Set());
    setPinnedBuilds([]);
    setCustomLoadRequest(null);
    setResetRevision((r) => r + 1);
  };

  const handleSetAsCustom = (build) => {
    customLoadSeqRef.current += 1;
    setCustomLoadRequest({
      seq: customLoadSeqRef.current,
      characterId: build.characterId,
      level: build.level,
      points: { ...build.points },
      equipment: normalizeEquipmentForCharacter(
        build.characterId,
        build.equipment,
      ),
    });
    document
      .getElementById('checker')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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

  const handleTogglePin = (build) => {
    setPinnedBuilds((prev) => {
      const exists = prev.some((b) => b.id === build.id);
      if (exists) {
        return prev.filter((b) => b.id !== build.id);
      }
      if (prev.length >= 3) return prev;
      return [...prev, build];
    });
  };

  const handleSwapWithBaseline = (id) => {
    setPinnedBuilds((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx <= 0) return prev;
      const next = [...prev];
      const oldBaseline = next[0];
      next[0] = next[idx];
      next[idx] = oldBaseline;
      return next;
    });
  };

  const handleSyncExplorerToCustom = (charId, customLevel) => {
    const clampedLevel = Math.max(1, Math.min(99, Math.floor(customLevel)));
    const nextMeta = FRONTIER_SCOPE_MAP[charId];
    const nextStart = Math.max(1, clampedLevel - 3);
    nextComputeDelayRef.current = 0;
    setScopeId(charId);
    setEndLevel(clampedLevel);
    setAvailableEquipment(DEFAULT_AVAILABLE_EQUIPMENT);
    setFilters((prev) => ({
      ...prev,
      characterFilter: 'all',
      racket: nextMeta.canEquip ? prev.racket : 'all',
      shoes: nextMeta.canEquip ? prev.shoes : 'all',
      levelFilter:
        prev.levelFilter !== 'all' &&
        (prev.levelFilter < nextStart || prev.levelFilter > clampedLevel)
          ? 'all'
          : prev.levelFilter,
    }));
    setExpandedIds(new Set());
  };

  const {
    characterCounts,
    allCharacterMatchesCount,
    racketCounts,
    allRacketMatchesCount,
    shoesCounts,
    allShoesMatchesCount,
  } = useMemo(() => {
    const cCounts = {
      alex: 0,
      harry: 0,
      nina: 0,
      kate: 0,
    };
    const rCounts = {};
    const sCounts = {};
    for (const r of RACKETS) rCounts[r.id] = 0;
    for (const s of SHOES) sCounts[s.id] = 0;

    const effectiveChar = scopeMeta.isCombined ? filters.characterFilter : 'all';
    const effectiveRacket = scopeMeta.canEquip ? filters.racket : 'all';
    const effectiveShoes = scopeMeta.canEquip ? filters.shoes : 'all';
    const activeLevel = filters.levelFilter;
    let anyCharCount = 0;
    let anyRacketCount = 0;
    let anyShoesCount = 0;

    for (const b of frontierResult.builds) {
      const matchedChars = new Set();
      const matchedRackets = new Set();
      const matchedShoes = new Set();

      for (const v of b.variants) {
        if (activeLevel !== 'all' && !v.alsoAtLevels.includes(activeLevel)) {
          continue;
        }
        if (
          (effectiveRacket === 'all' || v.equipment.racket === effectiveRacket) &&
          (effectiveShoes === 'all' || v.equipment.shoes === effectiveShoes)
        ) {
          matchedChars.add(v.characterId);
        }
        if (
          (effectiveChar === 'all' || v.characterId === effectiveChar) &&
          (effectiveShoes === 'all' || v.equipment.shoes === effectiveShoes)
        ) {
          matchedRackets.add(v.equipment.racket);
        }
        if (
          (effectiveChar === 'all' || v.characterId === effectiveChar) &&
          (effectiveRacket === 'all' || v.equipment.racket === effectiveRacket)
        ) {
          matchedShoes.add(v.equipment.shoes);
        }
      }

      if (matchedChars.size > 0) anyCharCount++;
      if (matchedRackets.size > 0) anyRacketCount++;
      if (matchedShoes.size > 0) anyShoesCount++;
      for (const cId of matchedChars) cCounts[cId]++;
      for (const rId of matchedRackets) rCounts[rId]++;
      for (const sId of matchedShoes) sCounts[sId]++;
    }

    return {
      characterCounts: cCounts,
      allCharacterMatchesCount: anyCharCount,
      racketCounts: rCounts,
      allRacketMatchesCount: anyRacketCount,
      shoesCounts: sCounts,
      allShoesMatchesCount: anyShoesCount,
    };
  }, [
    frontierResult.builds,
    scopeMeta.isCombined,
    scopeMeta.canEquip,
    filters.levelFilter,
    filters.characterFilter,
    filters.racket,
    filters.shoes,
  ]);

  const filteredAndSortedBuilds = useMemo(() => {
    const effectiveChar = scopeMeta.isCombined ? filters.characterFilter : 'all';
    const effectiveRacket = scopeMeta.canEquip ? filters.racket : 'all';
    const effectiveShoes = scopeMeta.canEquip ? filters.shoes : 'all';

    const resolved = [];
    for (const raw of frontierResult.builds) {
      const build = resolveBuildForFilters(
        raw,
        effectiveChar,
        effectiveRacket,
        effectiveShoes,
        filters.levelFilter,
      );
      if (!build) continue;
      if (build.balancedTotal < filters.minTotal) continue;
      if (build.categoryAvgs.spin < filters.minAvg.spin) continue;
      if (build.categoryAvgs.control < filters.minAvg.control) continue;
      if (build.categoryAvgs.power < filters.minAvg.power) continue;
      if (build.categoryAvgs.speed < filters.minAvg.speed) continue;
      if (
        SUB_STATS.some(
          (sub) => build.subStats[sub.key] < filters.minSubStats[sub.key],
        )
      ) {
        continue;
      }
      resolved.push(build);
    }

    const mult = sortDir === 'desc' ? -1 : 1;

    return resolved.sort((a, b) => {
      let diff = 0;
      if (sortBy === 'total') {
        diff = a.balancedTotal - b.balancedTotal;
      } else if (sortBy === 'level') {
        diff = a.level - b.level;
      } else {
        diff = a.categorySums[sortBy] - b.categorySums[sortBy];
      }
      if (diff !== 0) return diff * mult;
      return b.balancedTotal - a.balancedTotal || a.level - b.level;
    });
  }, [
    frontierResult.builds,
    scopeMeta.isCombined,
    scopeMeta.canEquip,
    filters,
    sortBy,
    sortDir,
  ]);

  const hasActiveFilters =
    filters.levelFilter !== 'all' ||
    (scopeMeta.isCombined && filters.characterFilter !== 'all') ||
    filters.racket !== 'all' ||
    filters.shoes !== 'all' ||
    filters.minTotal > 4 ||
    filters.minAvg.spin > 1 ||
    filters.minAvg.control > 1 ||
    filters.minAvg.power > 1 ||
    filters.minAvg.speed > 1 ||
    SUB_STATS.some((sub) => filters.minSubStats[sub.key] > 1);

  const pinnedIds = useMemo(
    () => pinnedBuilds.map((b) => b.id),
    [pinnedBuilds],
  );

  const handlePinTopThree = () => {
    setPinnedBuilds(filteredAndSortedBuilds.slice(0, 3));
  };

  return html`
    <div id="top" class="app-shell gbc-court-backdrop">
      <${TopBar}
        onResetAll=${handleResetAll}
        hideRomRefs=${hideRomRefs}
        onToggleHideRomRefs=${setHideRomRefs}
        darkMode=${darkMode}
        onToggleDarkMode=${() => setDarkMode((prev) => !prev)}
      />

      <main class="app-main">
        <${IntroBanner} />

        <${WorkspaceToolbar}
          scopeId=${scopeId}
          onSelectScope=${handleSelectScope}
          endLevel=${endLevel}
          onChangeEndLevel=${handleChangeEndLevel}
          availableEquipment=${availableEquipment}
          onChangeAvailableEquipment=${handleChangeAvailableEquipment}
          frontierResult=${frontierResult}
          filteredCount=${filteredAndSortedBuilds.length}
          hideRomRefs=${hideRomRefs}
        />

        <section
          id="frontier"
          aria-label="Pareto Frontier Explorer"
          class="stack-lg"
        >
          <${FilterSortBar}
            isCombined=${scopeMeta.isCombined}
            memberIds=${scopeMeta.memberIds}
            canEquip=${scopeMeta.canEquip}
            availableEquipment=${availableEquipment}
            startLevel=${frontierResult.startLevel}
            endLevel=${frontierResult.endLevel}
            allCharacterMatchesCount=${allCharacterMatchesCount}
            characterCounts=${characterCounts}
            allRacketMatchesCount=${allRacketMatchesCount}
            allShoesMatchesCount=${allShoesMatchesCount}
            racketCounts=${racketCounts}
            shoesCounts=${shoesCounts}
            filters=${filters}
            onChangeFilters=${setFilters}
            sortBy=${sortBy}
            sortDir=${sortDir}
            onChangeSort=${handleChangeSort}
            onClearFilters=${handleClearFilters}
            hasActiveFilters=${hasActiveFilters}
            resetSignal=${resetRevision}
          />

          <${FrontierTable}
            scopeName=${scopeMeta.name}
            isCombined=${scopeMeta.isCombined}
            canEquip=${scopeMeta.canEquip}
            isProtagonistOnlyScope=${scopeMeta.memberIds.every(
              (id) => CHARACTER_MAP[id].canEquip,
            )}
            missingRackets=${availableEquipment.rackets.length === 0}
            missingShoes=${availableEquipment.shoes.length === 0}
            onResetAvailableEquipment=${() =>
              handleChangeAvailableEquipment(DEFAULT_AVAILABLE_EQUIPMENT)}
            characterFilter=${scopeMeta.isCombined ? filters.characterFilter : 'all'}
            racketFilter=${scopeMeta.canEquip ? filters.racket : 'all'}
            shoesFilter=${scopeMeta.canEquip ? filters.shoes : 'all'}
            levelFilter=${filters.levelFilter}
            builds=${filteredAndSortedBuilds}
            endLevel=${frontierResult.endLevel}
            expandedIds=${expandedIds}
            onToggleExpand=${handleToggleExpand}
            pinnedIds=${pinnedIds}
            onTogglePin=${handleTogglePin}
            onSetAsCustom=${handleSetAsCustom}
            sortBy=${sortBy}
            sortDir=${sortDir}
            onChangeSort=${handleChangeSort}
            onClearFilters=${handleClearFilters}
            hideRomRefs=${hideRomRefs}
            isLoading=${isComputing}
            resetSignal=${resetRevision}
          />
        </section>

        <${CustomBuildChecker}
          frontierResult=${frontierResult}
          availableEquipment=${availableEquipment}
          pinnedIds=${pinnedIds}
          onTogglePin=${handleTogglePin}
          onSyncExplorerToCustom=${handleSyncExplorerToCustom}
          customLoadRequest=${customLoadRequest}
          hideRomRefs=${hideRomRefs}
          isLoading=${isComputing}
          resetSignal=${resetRevision}
        />

        <${ComparisonDeck}
          scopeName=${scopeMeta.name}
          pinnedBuilds=${pinnedBuilds}
          onRemovePin=${(id) =>
            setPinnedBuilds((prev) => prev.filter((b) => b.id !== id))}
          onSwapWithBaseline=${handleSwapWithBaseline}
          onClearPins=${() => setPinnedBuilds([])}
          onPinTopThree=${handlePinTopThree}
          canPinTopThree=${filteredAndSortedBuilds.length > 0}
          hideRomRefs=${hideRomRefs}
        />

        <${RosterExplorer}
          pinnedIds=${pinnedIds}
          onTogglePin=${handleTogglePin}
          onSetAsCustom=${handleSetAsCustom}
          hideRomRefs=${hideRomRefs}
          resetSignal=${resetRevision}
        />

        <${MechanicsGuide}
          hideRomRefs=${hideRomRefs}
          resetSignal=${resetRevision}
        />

        <${StatCurveAnalysis}
          hideRomRefs=${hideRomRefs}
          resetSignal=${resetRevision}
        />

        <${CreditsSection} />
      </main>

      <footer class="app-footer">
        Mario Tennis (GBC) Pareto Frontier Explorer · Optimal Builds Across
        Characters, Equipment & Levels
      </footer>

      <${LoadingModal}
        visible=${showLoadingModal}
        scopeName=${scopeMeta.name}
        startLevel=${Math.max(1, endLevel - 3)}
        endLevel=${endLevel}
        progress=${loadProgress}
        statusText=${loadStatus}
      />
    </div>
  `;
}
