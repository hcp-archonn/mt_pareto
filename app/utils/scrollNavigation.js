const REVEALED_CLASS = 'cv-section--revealed';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  );
}

export function revealContentVisibilityUpTo(targetEl) {
  if (!targetEl || typeof document === 'undefined') return false;
  const sections = document.querySelectorAll('.cv-section');
  let changed = false;

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    const shouldReveal =
      section === targetEl ||
      section.contains(targetEl) ||
      Boolean(
        section.compareDocumentPosition(targetEl) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      );

    if (shouldReveal && !section.classList.contains(REVEALED_CLASS)) {
      section.classList.add(REVEALED_CLASS);
      changed = true;
    }
  }

  return changed;
}

export function resetRevealedContentVisibility() {
  if (typeof document === 'undefined') return;
  const revealed = document.querySelectorAll(`.${REVEALED_CLASS}`);
  for (let i = 0; i < revealed.length; i++) {
    revealed[i].classList.remove(REVEALED_CLASS);
  }
}

export function scrollToSectionById(
  targetId,
  { behavior = 'smooth', updateHash = true } = {},
) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const effectiveBehavior = prefersReducedMotion() ? 'auto' : behavior;

  if (targetId === 'top') {
    if (updateHash && window.location.hash !== '#top') {
      try {
        window.history.pushState(null, '', '#top');
      } catch {
        // Ignore history restrictions in sandboxed frames
      }
    }
    window.scrollTo({ top: 0, behavior: effectiveBehavior });
    return true;
  }

  const targetEl = document.getElementById(targetId);
  if (!targetEl) return false;

  // Force layout measurement on all lazy `.cv-section` containers above/at target
  // BEFORE computing targetY so smooth scroll never chases shrinking/growing placeholders.
  revealContentVisibilityUpTo(targetEl);

  const marginTop =
    parseFloat(window.getComputedStyle(targetEl).scrollMarginTop) || 0;
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const targetY = Math.max(
    0,
    Math.min(maxScroll, window.scrollY + targetEl.getBoundingClientRect().top - marginTop),
  );

  if (updateHash && window.location.hash !== `#${targetId}`) {
    try {
      window.history.pushState(null, '', `#${targetId}`);
    } catch {
      // Ignore history restrictions in sandboxed frames
    }
  }

  window.scrollTo({ top: targetY, behavior: effectiveBehavior });
  return true;
}
