import { createFooter } from '../app/footer.ts';
import { navigate } from '../app/router.ts';
import type { SpecimenManifest } from '../types/specimen.ts';

export function mountHomeView(
  app: HTMLElement,
  _manifest: SpecimenManifest,
): () => void {
  app.innerHTML = '';

  const layout = document.createElement('div');
  layout.className = 'app-layout home-layout';
  layout.innerHTML = `
    <header class="top-bar home-top">
      <span class="brand"><span class="dot"></span>PATTERN RETRIEVAL</span>
      <span class="status-pulse">▸ ARCHIVE ONLINE</span>
    </header>
    <main class="home-main">
      <p class="home-tag">▸ PLAYER SELECT</p>
      <h1 class="home-title">choose your mode</h1>
      <p class="home-lead">Two CRT recall games built from the Pattern Retrieval specimen archive — phosphor grids, Hopfield motion, 94 characters.</p>
      <div class="mode-picker">
        <button type="button" class="mode-card hud-frame" data-mode="puzzle">
          <span class="mode-card-tag">MODE 01</span>
          <span class="mode-card-name">SLIDE / SWAP PUZZLE</span>
          <span class="mode-card-desc">Slice a specimen into tiles. Slide or swap until the pattern is recalled.</span>
        </button>
        <button type="button" class="mode-card hud-frame" data-mode="memory">
          <span class="mode-card-tag">MODE 02</span>
          <span class="mode-card-name">MEMORY MATCH</span>
          <span class="mode-card-desc">Flip cards and pair matching specimens from the archive before the field corrupts.</span>
        </button>
      </div>
    </main>
  `;

  layout.appendChild(createFooter());
  app.appendChild(layout);

  layout.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = (btn as HTMLElement).dataset.mode;
      if (mode === 'puzzle') navigate('puzzle');
      else if (mode === 'memory') navigate('memory');
    });
  });

  return () => {
    app.innerHTML = '';
  };
}
