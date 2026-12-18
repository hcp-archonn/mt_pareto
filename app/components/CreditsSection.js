import { html } from '../html.js';

export function CreditsSection() {
  return html`
    <section
      id="credits"
      aria-label="Credits and Resources"
      class="gbc-panel cv-section"
    >
      <div class="gbc-panel-header">
        <h2 class="gbc-panel-title gbc-pixel-text">
          Credits & Resources
        </h2>
      </div>

      <div class="credits-section-body">
        <p class="text-xs txt-muted leading-relaxed">
          Built with community reverse-engineering and sprite preservation for
          <em> Mario Tennis</em> (Game Boy Color, Camelot / Nintendo):
        </p>

        <ul class="credits-grid">
          <li class="credit-card">
            <div class="font-bold txt-strong">
              <a
                href="https://github.com/gerbiljames/mario-tennis-gbc-disasm/"
                target="_blank"
                rel="noopener noreferrer"
                class="credit-link"
              >
                mario-tennis-gbc-disasm
              </a>
            </div>
            <p class="mt-05 text-11 txt-muted">
              Exact per-stat growth thresholds, decay math, equipment modifiers,
              movement/aim tables, and full 100-slot character physics data.
            </p>
          </li>

          <li class="credit-card">
            <div class="font-bold txt-strong">
              <a
                href="https://gamefaqs.gamespot.com/boards/375072-mario-tennis/72833985"
                target="_blank"
                rel="noopener noreferrer"
                class="credit-link"
              >
                FatRatKnight's Stat Research
              </a>
            </div>
            <p class="mt-05 text-11 txt-muted">
              Foundational GameFAQs stat-mechanics documentation and early
              equipment/leveling tables that inspired this explorer.
            </p>
          </li>

          <li class="credit-card">
            <div class="font-bold txt-strong">
              Mario Tennis (GBC) Sprites
            </div>
            <p class="mt-05 text-11 txt-muted">
              Authentic Game Boy Color portraits, equipment icons, and stat-card
              styling modeled after Camelot's original status screen.
            </p>
          </li>

          <li class="credit-card credit-card--verifiers">
            <div>
              <div class="font-bold txt-strong">
                Independent Pareto Verifiers
              </div>
              <p class="mt-05 text-11 txt-muted">
                Readable, standalone brute-force scripts that independently
                recompute exact 11-substat frontier counts to cross-check this
                app.
              </p>
            </div>
            <div class="stack-xs text-11 font-mono">
              <div class="wrap-row-credits">
                <span class="font-sans font-semibold txt-body">Python:</span>
                <a
                  href="./assets/pareto/verify_pareto.py"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="credit-link"
                >
                  verify_pareto.py
                </a>
                <span class="txt-faint">·</span>
                <a
                  href="https://godbolt.org/z/ejW5x4rK1"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="credit-link"
                >
                  Run on Godbolt (PyPy)
                </a>
              </div>
              <div class="wrap-row-credits">
                <span class="font-sans font-semibold txt-body">Rust:</span>
                <a
                  href="./assets/pareto/verify_pareto.rs"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="credit-link"
                >
                  verify_pareto.rs
                </a>
                <span class="txt-faint">·</span>
                <a
                  href="https://play.rust-lang.org/?version=stable&mode=release&edition=2024&gist=af189a055b4318dcccae355295b08c42"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="credit-link"
                >
                  Run on Rust Playground
                </a>
              </div>
            </div>
          </li>

          <li class="credit-card">
            <div class="font-bold txt-strong">
              <a
                href="https://github.com/hcp-archonn/mt_pareto"
                target="_blank"
                rel="noopener noreferrer"
                class="credit-link"
              >
                hcp-archonn/mt_pareto
              </a>
            </div>
            <p class="mt-05 text-11 txt-muted">
              Source repository for this explorer's code, also hosted publicly
              via${' '}
              <a
                href="https://hcp-archonn.github.io/mt_pareto"
                target="_blank"
                rel="noopener noreferrer"
                class="credit-link"
              >
                GitHub Pages
              </a>.
            </p>
          </li>
        </ul>
      </div>
    </section>
  `;
}
