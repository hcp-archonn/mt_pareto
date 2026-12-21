import { useEffect, useRef, useState } from 'preact/hooks';
import { html } from '../html.js';
import { BRAND_ICON } from '../data/gbcAssets.js';
import { Moon, RotateCcw, Sun } from './Icons.js';
import { scrollToSectionById } from '../utils/scrollNavigation.js';

export function TopBar({
  onResetAll,
  hideRomRefs,
  onToggleHideRomRefs,
  darkMode,
  onToggleDarkMode,
}) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const resetBtnRef = useRef(null);

  useEffect(() => {
    if (!confirmingReset) return;

    const handlePointerDown = (e) => {
      if (
        resetBtnRef.current &&
        (!(e.target instanceof Node) || !resetBtnRef.current.contains(e.target))
      ) {
        setConfirmingReset(false);
      }
    };

    const handleFocusIn = (e) => {
      if (
        resetBtnRef.current &&
        (!(e.target instanceof Node) || !resetBtnRef.current.contains(e.target))
      ) {
        setConfirmingReset(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmingReset(false);
        return;
      }
      if (
        resetBtnRef.current &&
        (!(e.target instanceof Node) || !resetBtnRef.current.contains(e.target))
      ) {
        setConfirmingReset(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [confirmingReset]);

  const handleResetClick = () => {
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    setConfirmingReset(false);
    onResetAll();
  };

  const handleAnchorClick = (e, targetId) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    scrollToSectionById(targetId, { behavior: 'smooth', updateHash: true });
  };

  return html`
    <header class="topbar">
      <div class="topbar-inner">
        <a
          href="#top"
          onClick=${(e) => handleAnchorClick(e, 'top')}
          class="topbar-brand"
        >
          <img
            src=${BRAND_ICON}
            alt=""
            aria-hidden="true"
            width="28"
            height="28"
            referrerPolicy="no-referrer"
            class="topbar-brand-img pixelated"
          />
          <span class="topbar-brand-text">Mario Tennis Frontier</span>
        </a>

        <nav aria-label="Primary sections" class="topbar-nav">
          <a
            href="#frontier"
            onClick=${(e) => handleAnchorClick(e, 'frontier')}
            class="topbar-nav-link"
          >Frontier</a>
          <a
            href="#checker"
            onClick=${(e) => handleAnchorClick(e, 'checker')}
            class="topbar-nav-link"
          >Checker</a>
          <a
            href="#compare"
            onClick=${(e) => handleAnchorClick(e, 'compare')}
            class="topbar-nav-link"
          >Compare</a>
          <a
            href="#roster"
            onClick=${(e) => handleAnchorClick(e, 'roster')}
            class="topbar-nav-link"
          >Roster</a>
          <a
            href="#mechanics"
            onClick=${(e) => handleAnchorClick(e, 'mechanics')}
            class="topbar-nav-link"
          >Guide</a>
          <a
            href="#curves"
            onClick=${(e) => handleAnchorClick(e, 'curves')}
            class="topbar-nav-link"
          >Curves</a>
        </nav>

        <div class="topbar-actions">
          <label
            title="Hide game disassembly symbols, memory offsets, and raw hexadecimal numbers. Uncheck to inspect technical ROM details."
            class="topbar-toggle"
          >
            <input
              type="checkbox"
              checked=${hideRomRefs}
              onChange=${(e) => onToggleHideRomRefs(e.target.checked)}
              class="topbar-checkbox"
            />
            <span class="only-mobile-inline">Plain Text</span>
            <span class="only-desktop-inline">Hide ROM Refs</span>
          </label>

          <button
            type="button"
            onClick=${onToggleDarkMode}
            aria-pressed=${darkMode}
            aria-label=${darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title=${darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            class="topbar-theme-btn"
          >
            ${darkMode
              ? html`<${Sun} className="icon-sm" aria-hidden="true" />`
              : html`<${Moon} className="icon-sm" aria-hidden="true" />`}
            <span class="only-desktop-inline">
              ${darkMode ? 'Light' : 'Dark'}
            </span>
          </button>

          <button
            ref=${resetBtnRef}
            type="button"
            onClick=${handleResetClick}
            aria-label=${confirmingReset
              ? 'Click again to confirm full reset'
              : 'Reset View'}
            title=${confirmingReset
              ? 'Click again to confirm resetting all views, tables, filters, and custom build'
              : 'Reset all views, tables, filters, and custom build back to defaults (keeps Dark Mode and Hide ROM Refs)'}
            class="topbar-reset-btn gbc-pixel-text ${confirmingReset ? 'is-confirming' : ''}"
          >
            <${RotateCcw} className="icon-sm" aria-hidden="true" />
            <span class="only-mobile-inline">
              <span class="topbar-reset-label-stack">
                <span
                  aria-hidden=${confirmingReset}
                  class="topbar-reset-label ${confirmingReset ? 'is-ghost' : ''}"
                >
                  Reset
                </span>
                <span
                  aria-hidden=${!confirmingReset}
                  class="topbar-reset-label ${confirmingReset ? '' : 'is-ghost'}"
                >
                  Sure?
                </span>
              </span>
            </span>
            <span class="only-desktop-inline">
              <span class="topbar-reset-label-stack">
                <span
                  aria-hidden=${confirmingReset}
                  class="topbar-reset-label ${confirmingReset ? 'is-ghost' : ''}"
                >
                  Reset View
                </span>
                <span
                  aria-hidden=${!confirmingReset}
                  class="topbar-reset-label ${confirmingReset ? '' : 'is-ghost'}"
                >
                  You Sure?
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>
    </header>
  `;
}
