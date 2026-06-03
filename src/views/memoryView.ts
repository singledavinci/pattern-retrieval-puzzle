import { createFooter } from '../app/footer.ts';
import { navigate, routeParams } from '../app/router.ts';
import {
  dailySpecimenIndex,
  filterSpecimens,
  phosphorColor,
} from '../data/loadSpecimens.ts';
import { hopfieldShuffleIntro } from '../effects/hopfieldShuffle.ts';
import {
  loadMemoryBest,
  memoryBestKey,
  newMemoryGame,
  saveMemoryBest,
  type MemoryState,
} from '../memory/engine.ts';
import { renderPattern } from '../render/patternRenderer.ts';
import type { FamilyFilter, Specimen, SpecimenManifest } from '../types/specimen.ts';
import { formatTime, showWinOverlay } from '../ui/crtChrome.ts';
import { MemoryBoard } from '../ui/memoryBoard.ts';
import { MemoryControls } from '../ui/memoryControls.ts';
import { SpecimenGallery } from '../ui/gallery.ts';

export function mountMemoryView(
  app: HTMLElement,
  manifest: SpecimenManifest,
): () => void {
  app.innerHTML = '';

  let memoryState!: MemoryState;
  let winHandled = false;
  let poolFilter: FamilyFilter = 'all';
  let poolQuery = '';
  const imageCache = new Map<string, string>();
  let gallery: SpecimenGallery;
  let board: MemoryBoard;
  let controls: MemoryControls;

  const layout = document.createElement('div');
  layout.className = 'app-layout';
  layout.innerHTML = `
    <header class="top-bar">
      <button type="button" class="menu-btn home-link">HOME</button>
      <button type="button" class="menu-btn" id="archiveToggle" aria-expanded="false">ARCHIVE</button>
      <span class="status-pulse">▸ MEMORY</span>
    </header>
    <main class="main-grid">
      <section class="play-column">
        <div id="controlsMount"></div>
        <div id="boardMount"></div>
      </section>
      <aside class="archive-column" id="archivePanel">
        <div id="galleryMount"></div>
      </aside>
    </main>
  `;
  layout.appendChild(createFooter());
  app.appendChild(layout);

  function specimenPool(): Specimen[] {
    return filterSpecimens(manifest.data, poolFilter, poolQuery);
  }

  function imageFor(specimen: Specimen): string {
    const key = specimen.f;
    const cached = imageCache.get(key);
    if (cached) return cached;
    const cv = document.createElement('canvas');
    const phos = phosphorColor(manifest, specimen);
    renderPattern(cv, specimen, phos);
    const url = cv.toDataURL('image/png');
    imageCache.set(key, url);
    return url;
  }

  controls = new MemoryControls(layout.querySelector('#controlsMount')!, {
    onPairs: (pairs) => {
      const p = new URLSearchParams(routeParams());
      p.set('pairs', String(pairs));
      location.hash = `#/memory?${p.toString()}`;
      void startNewGame(false);
    },
    onShuffle: () => void startNewGame(true),
    onDaily: () => {
      poolFilter = 'all';
      poolQuery = '';
      gallery.setFilter('all');
      const search = layout.querySelector<HTMLInputElement>('.gallery-search');
      if (search) search.value = '';
      updatePoolLabel();
      void startNewGame(true);
    },
  });

  board = new MemoryBoard(
    layout.querySelector('#boardMount')!,
    manifest,
    {
      onUpdate: (state) => {
        memoryState = state;
        controls.setMoves(state.moves);
        if (state.startedAt) controls.startTimer();
        if (state.won) void onWin();
      },
    },
  );

  gallery = new SpecimenGallery(layout.querySelector('#galleryMount')!, {
    onSelect: () => {},
    onPoolChange: (filter, query) => {
      poolFilter = filter;
      poolQuery = query;
      updatePoolLabel();
    },
  });
  gallery.init(manifest);

  layout.querySelector('.home-link')?.addEventListener('click', () => {
    navigate('home');
  });

  layout
    .querySelector('#archiveToggle')
    ?.addEventListener('click', () => {
      const panel = layout.querySelector('#archivePanel')!;
      const btn = layout.querySelector('#archiveToggle')!;
      const open = panel.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'CLOSE' : 'ARCHIVE';
    });

  const params = routeParams();
  const pairs = Math.min(
    10,
    Math.max(4, parseInt(params.get('pairs') || '6', 10) || 6),
  );
  controls.setPairs(pairs);
  updatePoolLabel();
  updateBestLabel();
  void startNewGame(false);

  function updatePoolLabel(): void {
    const pool = specimenPool();
    controls.setPoolLabel(`▸ ${pool.length} specimens in pool`);
  }

  function updateBestLabel(): void {
    const key = memoryBestKey(controls.getValues().pairs);
    const best = loadMemoryBest(key);
    controls.setBest(
      best ? `${best.moves} mv / ${formatTime(best.ms)}` : '—',
    );
  }

  async function startNewGame(animate: boolean): Promise<void> {
    const pool = specimenPool();
    const pairCount = controls.getValues().pairs;
    if (pool.length < pairCount) {
      controls.setPoolLabel(`Need ${pairCount}+ specimens — widen filter`);
      return;
    }

    controls.resetTimer();
    controls.setMoves(0);
    updateBestLabel();

    if (animate) {
      const daily = manifest.data[dailySpecimenIndex(manifest.data)]!;
      const cv = document.createElement('canvas');
      await hopfieldShuffleIntro(
        cv,
        daily,
        phosphorColor(manifest, daily),
      );
    }

    memoryState = newMemoryGame(pool, pairCount, imageFor);
    winHandled = false;
    board.mount(memoryState);
    controls.setMoves(0);
    layout.querySelector('#archivePanel')?.classList.remove('open');
  }

  async function onWin(): Promise<void> {
    if (winHandled) return;
    winHandled = true;
    controls.stopTimer();
    const ms = controls.getElapsedMs();
    const pairs = controls.getValues().pairs;
    const key = memoryBestKey(pairs);
    saveMemoryBest(key, { moves: memoryState.moves, ms });
    updateBestLabel();

    const sample = memoryState.cards[0]?.specimen ?? manifest.data[0]!;
    const phos = phosphorColor(manifest, sample);
    const hero = imageFor(sample);
    const subtitle = `${memoryState.moves} moves · ${formatTime(ms)} · ${pairs} pairs`;

    showWinOverlay(app, 'Memory Recalled', subtitle, hero, phos, () => {
      winHandled = false;
    });
  }

  return () => {
    gallery.destroy();
    board.destroy();
    controls.stopTimer();
    imageCache.clear();
    app.innerHTML = '';
  };
}
