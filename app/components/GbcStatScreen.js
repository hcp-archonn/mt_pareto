import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { html } from '../html.js';
import { Check, Columns3 } from './Icons.js';
import {
  CHARACTERS,
  CHARACTER_MAP,
  DEFAULT_EQUIPMENT,
  RACKETS,
  RACKET_MAP,
  SHOES,
  SHOES_MAP,
  STAT_CATEGORIES,
  SUB_STATS,
  getEquipmentDelta,
  normalizeEquipmentForCharacter,
} from '../data/marioTennisStats.js';
import {
  CHARACTER_PORTRAIT_16,
  CHARACTER_PORTRAIT_24,
  QUESTION_PORTRAIT_24,
  RACKET_ICON,
  SHOES_ICON,
} from '../data/gbcAssets.js';

function PixelArrowUp() {
  return html`
    <svg
      viewBox="0 0 9 11"
      class="gbc-pixel-arrow pixelated"
      aria-label="Increase"
    >
      <path d="M4 0h1v1h1v1h1v1h1v2H6v5H3V5H1V3h1V2h1V1h1z" fill="#000000" />
      <path d="M4 1h1v1h1v1h1v1H5v5H4V4H2V3h1V2h1z" fill="#ffffff" />
    </svg>
  `;
}

function PixelArrowDown() {
  return html`
    <svg
      viewBox="0 0 9 11"
      class="gbc-pixel-arrow pixelated"
      aria-label="Decrease"
    >
      <path d="M3 0h3v6h2v2H7v1H6v1H5v1H4v-1H3V9H2V8H1V6h2z" fill="#000000" />
      <path d="M4 1h1v6h2v1H6v1H5v1H4V9H3V8H2V7h2z" fill="#2888ff" />
    </svg>
  `;
}

const PIP_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const FLASH_PIP_SELECTOR =
  '.gbc-pip-boost-red, .gbc-pip-boost-blue, .gbc-pip-penalty';
const FLASH_CYCLE_MS = 700;

function syncPipElement(el) {
  if (typeof el.getAnimations === 'function') {
    const anims = el.getAnimations();
    for (let i = 0; i < anims.length; i++) {
      const anim = anims[i];
      if (
        anim.animationName &&
        anim.animationName.startsWith('gbc-pip-flash-') &&
        anim.startTime !== 0
      ) {
        anim.startTime = 0;
      }
    }
    return;
  }
  const now =
    typeof performance !== 'undefined' ? performance.now() : Date.now();
  el.style.animationDelay = `-${Math.floor(now) % FLASH_CYCLE_MS}ms`;
}

function syncGbcPipAnimations(rootEl) {
  if (!rootEl) return;
  const pips = rootEl.querySelectorAll(FLASH_PIP_SELECTOR);
  for (let i = 0; i < pips.length; i++) {
    syncPipElement(pips[i]);
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener(
    'animationstart',
    (e) => {
      if (
        typeof e.animationName === 'string' &&
        e.animationName.startsWith('gbc-pip-flash-') &&
        e.target instanceof Element
      ) {
        syncPipElement(e.target);
      }
    },
    true,
  );
}

export function GbcStatScreen({
  characterId,
  displayName,
  portraitSrc,
  level = 1,
  levelLabel,
  canEquip: canEquipProp,
  points,
  subStats,
  baseSubStats,
  equipment,
  balancedTotal,
  activeCategory = null,
  onSelectCategory,
  arrowDeltas,
  remainingPoints,
  bottomSummaryRight,
  bannerSubtitle,
  compact = false,
  headerAction,
  hideRomRefs = false,
  resetSignal = 0,
  onChangeCharacter,
  onChangeEquipment,
  onChangeLevel,
  onChangeCategoryPoints,
  onIncrementCategory,
  onDecrementCategory,
  onHoverCategory,
  peekHintText,
  bannerCompareAction,
}) {
  const charMeta = characterId ? CHARACTER_MAP[characterId] : undefined;
  const resolvedName = displayName ?? charMeta?.name ?? 'Character';
  const resolvedPortrait =
    portraitSrc ??
    (characterId ? CHARACTER_PORTRAIT_24[characterId] : QUESTION_PORTRAIT_24);
  const resolvedCanEquip = canEquipProp ?? charMeta?.canEquip ?? false;
  const resolvedLevelLabel = levelLabel !== undefined ? levelLabel : `Lv${level}`;

  const normEquip =
    characterId && resolvedCanEquip
      ? normalizeEquipmentForCharacter(
          characterId,
          equipment ?? DEFAULT_EQUIPMENT,
        )
      : DEFAULT_EQUIPMENT;

  const racketMeta = RACKET_MAP[normEquip.racket];
  const shoesMeta = SHOES_MAP[normEquip.shoes];
  const hasGearEquipped =
    resolvedCanEquip &&
    (normEquip.racket !== 'normal' || normEquip.shoes !== 'normal');
  const totalSubStatSum = SUB_STATS.reduce(
    (sum, s) => sum + Math.max(1, Math.min(10, subStats[s.key])),
    0,
  );

  const screenRef = useRef(null);
  const headerRef = useRef(null);
  const levelInputRef = useRef(null);
  const cornerInputRef = useRef(null);

  const [openMenu, setOpenMenu] = useState(null);
  const [levelHovered, setLevelHovered] = useState(false);
  const [editingLevel, setEditingLevel] = useState(false);
  const [draftLevel, setDraftLevel] = useState(String(level));

  const [hoveredCornerCat, setHoveredCornerCat] = useState(null);
  const [editingCat, setEditingCat] = useState(null);
  const [draftCatPts, setDraftCatPts] = useState('0');

  useLayoutEffect(() => {
    if (!hasGearEquipped && !baseSubStats) return;
    syncGbcPipAnimations(screenRef.current);
  }, [hasGearEquipped, subStats, baseSubStats, activeCategory]);

  useEffect(() => {
    if (resetSignal === 0) return;
    setOpenMenu(null);
    setLevelHovered(false);
    setEditingLevel(false);
    setHoveredCornerCat(null);
    setEditingCat(null);
  }, [resetSignal]);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e) => {
      if (
        headerRef.current &&
        (!(e.target instanceof Node) || !headerRef.current.contains(e.target))
      ) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    if (editingLevel && levelInputRef.current) {
      levelInputRef.current.focus();
      levelInputRef.current.select();
    }
  }, [editingLevel]);

  useEffect(() => {
    if (editingCat && cornerInputRef.current) {
      cornerInputRef.current.focus();
      cornerInputRef.current.select();
    }
  }, [editingCat]);

  const startEditingLevel = () => {
    if (!onChangeLevel) return;
    setOpenMenu(null);
    setDraftLevel(String(level));
    setEditingLevel(true);
  };

  const commitLevelEdit = () => {
    if (!onChangeLevel) {
      setEditingLevel(false);
      return;
    }
    const parsed = parseInt(draftLevel.trim(), 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(1, Math.min(99, parsed));
      onChangeLevel(clamped);
    }
    setEditingLevel(false);
  };

  const startEditingCat = (catId) => {
    if (!onChangeCategoryPoints) return;
    const current = points?.[catId] ?? 0;
    setOpenMenu(null);
    setDraftCatPts(String(current));
    setEditingCat(catId);
    onHoverCategory?.(null);
  };

  const commitCatEdit = () => {
    if (!editingCat || !onChangeCategoryPoints) {
      setEditingCat(null);
      return;
    }
    const parsed = parseInt(draftCatPts.trim(), 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(0, Math.min(98, parsed));
      onChangeCategoryPoints(editingCat, clamped);
    }
    setEditingCat(null);
  };

  const isAllocationInteractive = Boolean(
    onIncrementCategory || onDecrementCategory || onChangeCategoryPoints,
  );
  const canIncrementByCardClick = Boolean(
    onIncrementCategory &&
      typeof remainingPoints === 'number' &&
      remainingPoints > 0,
  );

  const leftBoxMod =
    typeof remainingPoints === 'number'
      ? remainingPoints < 0
        ? 'is-red'
        : remainingPoints > 0 && !activeCategory
          ? 'is-cyan'
          : ''
      : '';

  return html`
    <div ref=${screenRef} class="gbc-screen ${compact ? 'is-compact' : ''}">
      <!-- Top Row: Portrait Frame + Orange GBC Dialog Banner -->
      <div ref=${headerRef} class="gbc-screen-top">
        <div class="gbc-portrait-wrap">
          ${onChangeCharacter
            ? html`
                <button
                  type="button"
                  onClick=${() =>
                    setOpenMenu((prev) =>
                      prev === 'character' ? null : 'character',
                    )}
                  aria-haspopup="listbox"
                  aria-expanded=${openMenu === 'character'}
                  aria-label="Switch character (current: ${resolvedName})"
                  title="Click to switch character"
                  class="gbc-portrait-box gbc-portrait-btn ${openMenu === 'character' ? 'is-open' : ''}"
                >
                  <img
                    src=${resolvedPortrait}
                    alt=${resolvedName}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError=${(e) => {
                      e.currentTarget.src = QUESTION_PORTRAIT_24;
                    }}
                    class="gbc-portrait-img pixelated"
                  />
                </button>
              `
            : html`
                <div class="gbc-portrait-box">
                  <img
                    src=${resolvedPortrait}
                    alt=${resolvedName}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError=${(e) => {
                      e.currentTarget.src = QUESTION_PORTRAIT_24;
                    }}
                    class="gbc-portrait-img pixelated"
                  />
                </div>
              `}

          ${onChangeCharacter &&
          openMenu === 'character' &&
          html`
            <div
              role="listbox"
              aria-label="Select character"
              class="gbc-dropdown-menu"
            >
              ${CHARACTERS.map((char) => {
                const isSelected = char.id === characterId;
                return html`
                  <button
                    key=${char.id}
                    type="button"
                    role="option"
                    aria-selected=${isSelected}
                    onClick=${() => {
                      onChangeCharacter(char.id);
                      setOpenMenu(null);
                    }}
                    class="gbc-dropdown-option ${isSelected ? 'is-selected' : ''}"
                  >
                    <img
                      src=${CHARACTER_PORTRAIT_16[char.id]}
                      alt=""
                      aria-hidden="true"
                      width="24"
                      height="24"
                      referrerPolicy="no-referrer"
                      class="gbc-menu-thumb pixelated"
                    />
                    <div class="gbc-menu-copy">
                      <div
                        class="gbc-menu-title ${isSelected ? 'gbc-pixel-text' : ''}"
                      >
                        ${char.name}
                      </div>
                      <div class="gbc-menu-sub">
                        ${char.canEquip
                          ? 'Protagonist · Can Equip'
                          : 'Partner · Base Stats Only'}
                      </div>
                    </div>
                  </button>
                `;
              })}
            </div>
          `}
        </div>

        <!-- Orange GBC Dialog Banner -->
        ${compact
          ? html`
              <div class="gbc-banner gbc-banner--compact">
                <div class="gbc-banner-compact-row">
                  <div class="gbc-banner-compact-name">
                    <span class="gbc-name-compact gbc-pixel-text">
                      ${resolvedName}
                    </span>
                    ${resolvedLevelLabel &&
                    html`
                      <span class="gbc-lvl-compact gbc-pixel-text tabular-nums">
                        ${resolvedLevelLabel}
                      </span>
                    `}
                  </div>

                  <div class="gbc-banner-right">
                    ${resolvedCanEquip
                      ? html`
                          <div class="gbc-gear-pair">
                            <div
                              class="gbc-equip-tile-static"
                              title="${racketMeta.name}: ${racketMeta.summary}"
                            >
                              <img
                                src=${RACKET_ICON[normEquip.racket]}
                                alt=${racketMeta.name}
                                decoding="async"
                                referrerPolicy="no-referrer"
                                class="gbc-gear-icon-sm pixelated"
                              />
                            </div>
                            <div
                              class="gbc-equip-tile-static"
                              title="${shoesMeta.name}: ${shoesMeta.summary}"
                            >
                              <img
                                src=${SHOES_ICON[normEquip.shoes]}
                                alt=${shoesMeta.name}
                                decoding="async"
                                referrerPolicy="no-referrer"
                                class="gbc-gear-icon-sm pixelated"
                              />
                            </div>
                          </div>
                        `
                      : html`
                          <span
                            title="Base stats only (cannot equip rackets or shoes)"
                            class="gbc-base-badge gbc-base-badge--sm gbc-pixel-text"
                          >
                            ${characterId || hideRomRefs ? 'BASE' : 'FIXED'}
                          </span>
                        `}
                    ${headerAction}
                  </div>
                </div>

                ${bannerSubtitle &&
                html`
                  <span class="gbc-banner-sub gbc-pixel-text">
                    ${bannerSubtitle}
                  </span>
                `}
              </div>
            `
          : html`
              <div class="gbc-banner">
                <div class="gbc-banner-left">
                  <div class="gbc-banner-name-row">
                    ${onChangeCharacter
                      ? html`
                          <button
                            type="button"
                            onClick=${() =>
                              setOpenMenu((prev) =>
                                prev === 'character' ? null : 'character',
                              )}
                            aria-haspopup="listbox"
                            aria-expanded=${openMenu === 'character'}
                            title="Click to switch character"
                            class="gbc-name-trigger gbc-pixel-text"
                          >
                            <span>${resolvedName}</span>
                            <span aria-hidden="true" class="gbc-caret">▾</span>
                          </button>
                        `
                      : html`
                          <span class="gbc-name-static gbc-pixel-text">
                            ${resolvedName}
                          </span>
                        `}

                    ${onChangeLevel
                      ? html`
                          <div
                            class="gbc-level-edit-wrap"
                            onMouseLeave=${() => setLevelHovered(false)}
                          >
                            ${editingLevel
                              ? html`
                                  <div class="gbc-level-input-box">
                                    <span class="gbc-level-input-prefix gbc-pixel-text">
                                      Lv
                                    </span>
                                    <input
                                      ref=${levelInputRef}
                                      type="number"
                                      min="1"
                                      max="99"
                                      value=${draftLevel}
                                      aria-label="Character level"
                                      onInput=${(e) =>
                                        setDraftLevel(e.target.value)}
                                      onBlur=${commitLevelEdit}
                                      onKeyDown=${(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          commitLevelEdit();
                                        } else if (e.key === 'Escape') {
                                          e.preventDefault();
                                          setEditingLevel(false);
                                        }
                                      }}
                                      class="gbc-level-input tabular-nums"
                                    />
                                  </div>
                                `
                              : html`
                                  <button
                                    type="button"
                                    onClick=${startEditingLevel}
                                    onMouseEnter=${() => setLevelHovered(true)}
                                    title="Click to edit level (1–99), or use −/+ buttons"
                                    class="gbc-level-pill-btn gbc-pixel-text tabular-nums"
                                  >
                                    ${resolvedLevelLabel}
                                  </button>

                                  <div
                                    aria-hidden=${!levelHovered}
                                    class="gbc-level-steppers ${levelHovered
                                      ? 'is-visible'
                                      : 'is-hidden'}"
                                  >
                                    <button
                                      type="button"
                                      disabled=${level <= 1}
                                      tabIndex=${levelHovered ? 0 : -1}
                                      onClick=${() =>
                                        onChangeLevel(Math.max(1, level - 1))}
                                      aria-label="Decrease level by 1"
                                      class="gbc-mini-step-btn"
                                    >
                                      −
                                    </button>
                                    <button
                                      type="button"
                                      disabled=${level >= 99}
                                      tabIndex=${levelHovered ? 0 : -1}
                                      onClick=${() =>
                                        onChangeLevel(Math.min(99, level + 1))}
                                      aria-label="Increase level by 1"
                                      class="gbc-mini-step-btn"
                                    >
                                      +
                                    </button>
                                  </div>
                                `}
                          </div>
                        `
                      : resolvedLevelLabel
                        ? html`
                            <span class="gbc-lvl-static gbc-pixel-text tabular-nums">
                              ${resolvedLevelLabel}
                            </span>
                          `
                        : null}
                  </div>

                  ${bannerSubtitle &&
                  html`
                    <span class="gbc-banner-sub gbc-pixel-text mt-05">
                      ${bannerSubtitle}
                    </span>
                  `}
                </div>

                <!-- Equipment Tiles -->
                <div class="gbc-banner-right">
                  ${resolvedCanEquip
                    ? html`
                        <div class="gbc-gear-pair">
                          <!-- Racket Tile -->
                          <div class="gbc-gear-rel">
                            ${onChangeEquipment
                              ? html`
                                  <button
                                    type="button"
                                    onClick=${() =>
                                      setOpenMenu((prev) =>
                                        prev === 'racket' ? null : 'racket',
                                      )}
                                    aria-haspopup="listbox"
                                    aria-expanded=${openMenu === 'racket'}
                                    title="${racketMeta.name}: ${racketMeta.summary} (Click to change)"
                                    class="gbc-equip-btn ${openMenu === 'racket' ? 'is-open' : ''}"
                                  >
                                    <img
                                      src=${RACKET_ICON[normEquip.racket]}
                                      alt=${racketMeta.name}
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      class="gbc-gear-icon pixelated"
                                    />
                                    <span class="gbc-gear-label gbc-pixel-text">
                                      ${racketMeta.shortName}
                                    </span>
                                    <span aria-hidden="true" class="gbc-caret-sm">
                                      ▾
                                    </span>
                                  </button>
                                `
                              : html`
                                  <div
                                    class="gbc-equip-tile-static gbc-equip-tile-static--labeled"
                                    title="${racketMeta.name}: ${racketMeta.summary}"
                                  >
                                    <img
                                      src=${RACKET_ICON[normEquip.racket]}
                                      alt=${racketMeta.name}
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      class="gbc-gear-icon pixelated"
                                    />
                                    <span class="gbc-gear-label gbc-pixel-text">
                                      ${racketMeta.shortName}
                                    </span>
                                  </div>
                                `}

                            ${onChangeEquipment &&
                            openMenu === 'racket' &&
                            html`
                              <div
                                role="listbox"
                                aria-label="Select racket"
                                class="gbc-dropdown-menu gbc-dropdown-menu--right"
                              >
                                ${RACKETS.map((r) => {
                                  const isSelected = r.id === normEquip.racket;
                                  return html`
                                    <button
                                      key=${r.id}
                                      type="button"
                                      role="option"
                                      aria-selected=${isSelected}
                                      onClick=${() => {
                                        onChangeEquipment({
                                          ...normEquip,
                                          racket: r.id,
                                        });
                                        setOpenMenu(null);
                                      }}
                                      class="gbc-dropdown-option ${isSelected ? 'is-selected' : ''}"
                                    >
                                      <img
                                        src=${RACKET_ICON[r.id]}
                                        alt=""
                                        aria-hidden="true"
                                        width="24"
                                        height="24"
                                        referrerPolicy="no-referrer"
                                        class="gbc-menu-thumb pixelated"
                                      />
                                      <div class="gbc-menu-copy">
                                        <div
                                          class="gbc-menu-title ${isSelected ? 'gbc-pixel-text' : ''}"
                                        >
                                          ${r.name}
                                        </div>
                                        <div class="gbc-menu-sub">
                                          ${r.summary}
                                        </div>
                                      </div>
                                    </button>
                                  `;
                                })}
                              </div>
                            `}
                          </div>

                          <!-- Shoes Tile -->
                          <div class="gbc-gear-rel">
                            ${onChangeEquipment
                              ? html`
                                  <button
                                    type="button"
                                    onClick=${() =>
                                      setOpenMenu((prev) =>
                                        prev === 'shoes' ? null : 'shoes',
                                      )}
                                    aria-haspopup="listbox"
                                    aria-expanded=${openMenu === 'shoes'}
                                    title="${shoesMeta.name}: ${shoesMeta.summary} (Click to change)"
                                    class="gbc-equip-btn ${openMenu === 'shoes' ? 'is-open' : ''}"
                                  >
                                    <img
                                      src=${SHOES_ICON[normEquip.shoes]}
                                      alt=${shoesMeta.name}
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      class="gbc-gear-icon pixelated"
                                    />
                                    <span class="gbc-gear-label gbc-pixel-text">
                                      ${shoesMeta.shortName}
                                    </span>
                                    <span aria-hidden="true" class="gbc-caret-sm">
                                      ▾
                                    </span>
                                  </button>
                                `
                              : html`
                                  <div
                                    class="gbc-equip-tile-static gbc-equip-tile-static--labeled"
                                    title="${shoesMeta.name}: ${shoesMeta.summary}"
                                  >
                                    <img
                                      src=${SHOES_ICON[normEquip.shoes]}
                                      alt=${shoesMeta.name}
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      class="gbc-gear-icon pixelated"
                                    />
                                    <span class="gbc-gear-label gbc-pixel-text">
                                      ${shoesMeta.shortName}
                                    </span>
                                  </div>
                                `}

                            ${onChangeEquipment &&
                            openMenu === 'shoes' &&
                            html`
                              <div
                                role="listbox"
                                aria-label="Select shoes"
                                class="gbc-dropdown-menu gbc-dropdown-menu--right gbc-dropdown-menu--shoes"
                              >
                                ${SHOES.map((s) => {
                                  const isSelected = s.id === normEquip.shoes;
                                  return html`
                                    <button
                                      key=${s.id}
                                      type="button"
                                      role="option"
                                      aria-selected=${isSelected}
                                      onClick=${() => {
                                        onChangeEquipment({
                                          ...normEquip,
                                          shoes: s.id,
                                        });
                                        setOpenMenu(null);
                                      }}
                                      class="gbc-dropdown-option ${isSelected ? 'is-selected' : ''}"
                                    >
                                      <img
                                        src=${SHOES_ICON[s.id]}
                                        alt=""
                                        aria-hidden="true"
                                        width="24"
                                        height="24"
                                        referrerPolicy="no-referrer"
                                        class="gbc-menu-thumb pixelated"
                                      />
                                      <div class="gbc-menu-copy">
                                        <div
                                          class="gbc-menu-title ${isSelected ? 'gbc-pixel-text' : ''}"
                                        >
                                          ${s.name}
                                        </div>
                                        <div class="gbc-menu-sub">
                                          ${s.summary}
                                        </div>
                                      </div>
                                    </button>
                                  `;
                                })}
                              </div>
                            `}
                          </div>
                        </div>
                      `
                    : bannerCompareAction
                      ? html`
                          <button
                            type="button"
                            disabled=${bannerCompareAction.disabled}
                            onClick=${bannerCompareAction.onToggle}
                            aria-pressed=${bannerCompareAction.isPinned}
                            title=${bannerCompareAction.title}
                            class="gbc-banner-compare-btn ${bannerCompareAction.isPinned
                              ? 'is-pinned gbc-pixel-text'
                              : ''}"
                          >
                            ${bannerCompareAction.isPinned
                              ? html`
                                  <${Check} className="icon-xs" aria-hidden="true" />
                                  <span>Pinned</span>
                                `
                              : html`
                                  <${Columns3} className="icon-xs" aria-hidden="true" />
                                  <span>Compare</span>
                                `}
                          </button>
                        `
                      : html`
                          <span class="gbc-base-badge gbc-pixel-text">
                            ${characterId || hideRomRefs ? 'BASE STATS' : 'FIXED ROM'}
                          </span>
                        `}
                  ${headerAction}
                </div>
              </div>
            `}
      </div>

      <!-- Middle 2x2 Stat Category Grid (SPIN, CONTROL, POWER, SPEED) -->
      <div class="gbc-cards-grid">
        ${STAT_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          const catSubStats = SUB_STATS.filter((s) => s.category === cat.id);
          const catSum = catSubStats.reduce(
            (sum, s) => sum + subStats[s.key],
            0,
          );
          const catAvg = catSum / catSubStats.length;
          const actualCatPoints = points?.[cat.id] ?? 0;
          const isPointsMode = Boolean(
            points && typeof points[cat.id] === 'number',
          );
          const cornerValue = isPointsMode ? points[cat.id] : catSum;
          const cornerTitle = isPointsMode
            ? isAllocationInteractive
              ? `${cornerValue} pts in ${cat.label} (click to edit, hover for −1)`
              : `${points[cat.id]} level-up points allocated to ${cat.label}`
            : `Fixed stats (no level-up points) — ${cat.label} sub-stat bar sum (${catSum}/${cat.maxSum})`;

          const ribbonColorClass = isActive
            ? 'gbc-ribbon--blue'
            : isPointsMode
              ? 'gbc-ribbon--red'
              : 'gbc-ribbon--slate';
          const ribbonSizeClass = compact
            ? isPointsMode
              ? 'gbc-ribbon--compact-pts'
              : 'gbc-ribbon--compact-sum'
            : isPointsMode
              ? 'gbc-ribbon--normal-pts'
              : 'gbc-ribbon--normal-sum';

          const cardClickable = Boolean(
            onSelectCategory || canIncrementByCardClick,
          );
          const isCornerZoneHovered = hoveredCornerCat === cat.id;
          const isEditingThisCorner = editingCat === cat.id;

          return html`
            <div
              key=${cat.id}
              role=${cardClickable ? 'button' : undefined}
              tabIndex=${cardClickable ? 0 : undefined}
              aria-pressed=${onSelectCategory ? isActive : undefined}
              onMouseEnter=${() => {
                if (!openMenu && canIncrementByCardClick) {
                  onHoverCategory?.(cat.id);
                }
              }}
              onMouseLeave=${() => {
                if (isAllocationInteractive) {
                  setHoveredCornerCat((prev) =>
                    prev === cat.id ? null : prev,
                  );
                  onHoverCategory?.(null);
                }
              }}
              onClick=${() => {
                if (onSelectCategory) {
                  onSelectCategory(cat.id);
                  return;
                }
                if (
                  canIncrementByCardClick &&
                  !isCornerZoneHovered &&
                  !isEditingThisCorner
                ) {
                  onIncrementCategory?.(cat.id);
                }
              }}
              onKeyDown=${(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  if (onSelectCategory) {
                    e.preventDefault();
                    onSelectCategory(cat.id);
                  } else if (canIncrementByCardClick) {
                    e.preventDefault();
                    onIncrementCategory?.(cat.id);
                  }
                }
              }}
              class="gbc-stat-card-shell ${cardClickable ? 'is-clickable' : ''}"
            >
              <div
                aria-hidden="true"
                class=${isActive ? 'gbc-stat-card-cyan' : 'gbc-stat-card-orange'}
              />

              <div aria-hidden="true" class="gbc-ribbon-wrap">
                <div
                  class="gbc-ribbon-unified ${ribbonColorClass} ${ribbonSizeClass}"
                >
                  <div class="gbc-ribbon-cat-row">
                    <span class="gbc-ribbon-cat-label">
                      ${cat.label}
                    </span>
                  </div>
                </div>
                <div class="gbc-ribbon-bevel-clip" />
              </div>

              <!-- Top-Left Corner Zone -->
              <div
                class="gbc-corner-zone ${isPointsMode
                  ? 'gbc-corner-zone--pts'
                  : 'gbc-corner-zone--sum'}"
                onMouseEnter=${() => {
                  if (!isAllocationInteractive) return;
                  setHoveredCornerCat(cat.id);
                  onHoverCategory?.(null);
                }}
                onMouseLeave=${(e) => {
                  if (!isAllocationInteractive) return;
                  setHoveredCornerCat((prev) =>
                    prev === cat.id ? null : prev,
                  );
                  const related = e.relatedTarget;
                  const stillInsideCard =
                    related instanceof Node &&
                    Boolean(e.currentTarget.parentElement?.contains(related));
                  if (stillInsideCard && canIncrementByCardClick) {
                    onHoverCategory?.(cat.id);
                  }
                }}
                onClick=${(e) => {
                  if (isAllocationInteractive) e.stopPropagation();
                }}
              >
                ${isEditingThisCorner
                  ? html`
                      <input
                        ref=${cornerInputRef}
                        type="number"
                        min="0"
                        max="98"
                        value=${draftCatPts}
                        aria-label="${cat.label} allocated points"
                        onInput=${(e) => setDraftCatPts(e.target.value)}
                        onBlur=${commitCatEdit}
                        onKeyDown=${(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            commitCatEdit();
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            setEditingCat(null);
                          }
                        }}
                        class="gbc-corner-input"
                      />
                    `
                  : onChangeCategoryPoints
                    ? html`
                        <button
                          type="button"
                          onClick=${(e) => {
                            e.stopPropagation();
                            startEditingCat(cat.id);
                          }}
                          title=${cornerTitle}
                          class="gbc-corner-num-btn tabular-nums ${hasGearEquipped
                            ? 'gbc-pixel-text-lg-blue'
                            : 'gbc-pixel-text-lg'}"
                        >
                          ${cornerValue}
                        </button>
                      `
                    : isPointsMode
                      ? html`
                          <span
                            class="gbc-corner-num-static tabular-nums ${hasGearEquipped
                              ? 'gbc-pixel-text-lg-blue'
                              : 'gbc-pixel-text-lg'}"
                            title=${cornerTitle}
                          >
                            ${cornerValue}
                          </span>
                        `
                      : html`
                          <div class="gbc-corner-sum-wrap" title=${cornerTitle}>
                            <span class="gbc-corner-sum-tag gbc-pixel-text">
                              SUM
                            </span>
                            <span class="gbc-corner-sum-num tabular-nums gbc-pixel-text-lg">
                              ${cornerValue}
                            </span>
                          </div>
                        `}

                ${isAllocationInteractive &&
                onDecrementCategory &&
                isCornerZoneHovered &&
                !isEditingThisCorner &&
                html`
                  <button
                    type="button"
                    disabled=${actualCatPoints <= 0}
                    onClick=${(e) => {
                      e.stopPropagation();
                      onDecrementCategory(cat.id);
                    }}
                    aria-label="Decrease ${cat.label} points by 1"
                    class="gbc-corner-dec-btn"
                  >
                    −
                  </button>
                `}
              </div>

              <!-- Right-shifted Card Content -->
              <div
                class="gbc-card-content ${isPointsMode
                  ? 'gbc-card-content--pts'
                  : 'gbc-card-content--sum'}"
              >
                <div class="gbc-card-header">
                  <span
                    class="gbc-card-sum-pill tabular-nums gbc-pixel-text"
                    title=${isPointsMode
                      ? `${cat.label} sub-stat bar sum (${catSum}/${cat.maxSum})`
                      : `${cat.label} average: ${catAvg.toFixed(2)}/10 (${catSum}/${cat.maxSum} bars)`}
                  >
                    ${isPointsMode
                      ? `${catSum}/${cat.maxSum}`
                      : `AVG ${catAvg.toFixed(1)}/10`}
                  </span>
                </div>

                <div class="gbc-substats-list">
                  ${catSubStats.map((sub) => {
                    const finalVal = Math.max(1, Math.min(10, subStats[sub.key]));
                    const baseVal = baseSubStats
                      ? Math.max(1, Math.min(10, baseSubStats[sub.key]))
                      : finalVal;
                    const rawGearDelta =
                      characterId && resolvedCanEquip
                        ? getEquipmentDelta(characterId, sub.key, normEquip)
                        : 0;
                    const arrowDelta = arrowDeltas?.[sub.key] ?? 0;

                    const boostStart = baseVal;
                    const boostEnd = finalVal > baseVal ? finalVal : -1;
                    const penaltyStart = finalVal < baseVal ? finalVal : 99;
                    const penaltyEnd = baseVal;

                    const clampedGearNote =
                      rawGearDelta !== 0
                        ? ` (${rawGearDelta > 0 ? `+${rawGearDelta}` : rawGearDelta} from gear, base ${baseVal} → ${finalVal})`
                        : '';

                    return html`
                      <div
                        key=${sub.key}
                        class="gbc-substat-item"
                        title="${sub.description}${clampedGearNote}"
                      >
                        <div class="gbc-substat-top">
                          <div class="gbc-substat-name-wrap">
                            <span class="gbc-substat-label gbc-pixel-text">
                              ${sub.label}
                            </span>
                            ${rawGearDelta !== 0 &&
                            html`
                              <span
                                class="gbc-gear-delta-badge tabular-nums ${rawGearDelta > 0 ? 'is-pos' : 'is-neg'}"
                              >
                                ${rawGearDelta > 0
                                  ? `+${rawGearDelta}`
                                  : rawGearDelta}
                              </span>
                            `}
                          </div>

                          <div class="gbc-substat-vals">
                            ${arrowDelta !== 0 &&
                            html`
                              <span class="gbc-arrow-badge">
                                ${arrowDelta > 0
                                  ? html`<${PixelArrowUp} />`
                                  : html`<${PixelArrowDown} />`}
                                <span
                                  class="gbc-arrow-num tabular-nums ${arrowDelta > 0
                                    ? 'is-pos gbc-pixel-text'
                                    : 'gbc-pixel-text-down'}"
                                >
                                  ${arrowDelta > 0
                                    ? `+${arrowDelta}`
                                    : arrowDelta}
                                </span>
                              </span>
                            `}
                            <span class="gbc-substat-val tabular-nums gbc-pixel-text">
                              ${finalVal}
                            </span>
                          </div>
                        </div>

                        <div
                          class="gbc-pip-row"
                          role="img"
                          aria-label="${sub.label}: ${finalVal} of 10"
                        >
                          ${PIP_INDICES.map((idx) => {
                            const isBoosted =
                              idx >= boostStart && idx < boostEnd;
                            const isPenalized =
                              idx >= penaltyStart && idx < penaltyEnd;
                            const isFilled = idx < finalVal;

                            let pipClass = 'gbc-pip-empty';
                            if (isBoosted) {
                              pipClass = isActive
                                ? 'gbc-pip-boost-blue'
                                : 'gbc-pip-boost-red';
                            } else if (isPenalized) {
                              pipClass = 'gbc-pip-penalty';
                            } else if (isFilled) {
                              pipClass = isActive
                                ? 'gbc-pip-blue'
                                : 'gbc-pip-red';
                            }

                            return html`<span key=${idx} class="gbc-pip ${pipClass}" />`;
                          })}
                        </div>
                      </div>
                    `;
                  })}
                </div>
              </div>
            </div>
          `;
        })}
      </div>

      <!-- Bottom Row -->
      <div class="gbc-bottom-row">
        ${typeof remainingPoints === 'number'
          ? html`
              <div class="gbc-left-box ${leftBoxMod}">
                <div class="gbc-left-count-wrap">
                  <span
                    class="gbc-left-num tabular-nums ${remainingPoints > 0 && !activeCategory
                      ? 'gbc-pixel-text-blue'
                      : 'gbc-pixel-text'}"
                  >
                    ${remainingPoints >= 0
                      ? remainingPoints
                      : `-${Math.abs(remainingPoints)}`}
                  </span>
                  <span class="gbc-left-tag gbc-pixel-text">
                    ${remainingPoints >= 0 ? 'LEFT!' : 'OVER!'}
                  </span>
                </div>
                <span class="gbc-left-total tabular-nums gbc-pixel-text">
                  ${balancedTotal.toFixed(2)}/40
                </span>
              </div>
            `
          : html`
              <div class="gbc-left-box">
                <span class="gbc-summary-left gbc-pixel-text">
                  <span class="gbc-summary-word">BALANCED</span>
                  <span class="gbc-summary-score tabular-nums">
                    ${balancedTotal.toFixed(2)}/40
                  </span>
                </span>
                <span class="gbc-left-total tabular-nums gbc-pixel-text">
                  ${bottomSummaryRight ?? `SUM ${totalSubStatSum}/110`}
                </span>
              </div>
            `}

        ${!compact &&
        html`
          <div class="gbc-court-peek-box gbc-court-peek">
            <span class="gbc-court-peek-pill">
              ${isAllocationInteractive
                ? peekHintText
                  ? peekHintText
                  : activeCategory && remainingPoints && remainingPoints > 0
                    ? `CLICK TO ALLOCATE +1 ${activeCategory.toUpperCase()} (↑ GAIN / ↓ DECAY)`
                    : remainingPoints && remainingPoints > 0
                      ? 'HOVER CARD +1 · CLICK TO SPEND · HOVER NUMBER −1'
                      : '0 LEFT · HOVER CORNER NUMBER −1 OR EDIT DIRECTLY'
                : onSelectCategory
                  ? activeCategory
                    ? `+1 PT PREVIEW: ${resolvedName.toUpperCase()} (${activeCategory.toUpperCase()})`
                    : 'CLICK ANY CARD: +1 PT PREVIEW'
                  : hasGearEquipped
                    ? 'FLASHING PIPS = GEAR DELTA'
                    : arrowDeltas &&
                        Object.values(arrowDeltas).some((v) => v && v !== 0)
                      ? '↑ / ↓ VS BASELINE BUILD'
                      : points
                        ? `LV ${level} · ${points.spin ?? 0}/${points.control ?? 0}/${points.power ?? 0}/${points.speed ?? 0}`
                        : hideRomRefs
                          ? 'BASE CHARACTER STATS'
                          : `ROM ${resolvedLevelLabel}`}
            </span>
          </div>
        `}
      </div>
    </div>
  `;
}
