import './styles/crt.css';
import {
  dailySpecimenIndex,
  displayName,
  findSpecimenById,
  loadManifest,
  phosphorColor,
} from './data/loadSpecimens.ts';
import { hopfieldShuffleIntro, hopfieldWinPulse } from './effects/hopfieldShuffle.ts';
import {
  bestKey,
  loadBest,
  newPuzzle,
  parseUrlState,
  saveBest,
  writeUrlState,
} from './puzzle/engine.ts';
import { sliceImageIntoTiles } from './puzzle/sliceTiles.ts';
import { renderPattern } from './render/patternRenderer.ts';
import type { Specimen, SpecimenManifest } from './types/specimen.ts';
import { PuzzleBoard } from './ui/board.ts';
import { formatTime, showWinOverlay } from './ui/crtChrome.ts';
import { GameControls } from './ui/controls.ts';
import { SpecimenGallery } from './ui/gallery.ts';
import { ReferenceGuide } from './ui/referenceGuide.ts';

const app = document.querySelector<HTMLElement>('#app')!;
let manifest: SpecimenManifest;
let current: Specimen;
let sourceCanvas: HTMLCanvasElement;
let puzzleState = newPuzzle(4, 'slide');
let shuffling = false;
let winHandled = false;
let gallery: SpecimenGallery;
let referenceGuide: ReferenceGuide;

const layout = document.createElement('div');
layout.className = 'app-layout';
layout.innerHTML = `
  <header class="top-bar">
    <button type="button" class="menu-btn" id="archiveToggle" aria-expanded="false">ARCHIVE</button>
    <span class="status-pulse">▸ ONLINE</span>
  </header>
  <main class="main-grid">
    <section class="play-column">
      <div id="controlsMount"></div>
      <div id="playStage" class="play-stage">
        <div id="boardMount"></div>
        <div id="guideMount"></div>
      </div>
    </section>
    <aside class="archive-column" id="archivePanel">
      <div id="galleryMount"></div>
    </aside>
  </main>
  <footer class="site-footer">
    <p>Art &amp; specimens from <a href="https://patternretrieval.app/" target="_blank" rel="noopener">Pattern Retrieval</a> by Adam Ilenich — fan puzzle, not affiliated.</p>
    <p class="footer-meta">94 SPECIMENS · CRT PUZZLE ENGINE</p>
  </footer>
`;
app.appendChild(layout);

const announcer = document.createElement('div');
announcer.id = 'win-announcer';
announcer.className = 'sr-only';
announcer.setAttribute('aria-live', 'assertive');
announcer.setAttribute('aria-atomic', 'true');
app.appendChild(announcer);

referenceGuide = new ReferenceGuide(document.querySelector('#guideMount')!);

const controls = new GameControls(
  document.querySelector('#controlsMount')!,
  {
    onSize: (size) => void restartGame(size, controls.getValues().mode),
    onMode: (mode) => void restartGame(controls.getValues().size, mode),
    onShuffle: () => void startNewGame(true),
    onDaily: () => selectDaily(),
    onPeek: (down) => board.setPeek(down),
  },
);

const board = new PuzzleBoard(document.querySelector('#boardMount')!, {
  onMove: (state) => {
    puzzleState = state;
    controls.setMoves(state.moves);
    if (state.startedAt) controls.startTimer();
    if (state.won) void onWin();
  },
});

document.getElementById('archiveToggle')?.addEventListener('click', () => {
  const panel = document.getElementById('archivePanel')!;
  const btn = document.getElementById('archiveToggle')!;
  const open = panel.classList.toggle('open');
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  btn.textContent = open ? 'CLOSE' : 'ARCHIVE';
});

async function init(): Promise<void> {
  manifest = await loadManifest();
  gallery = new SpecimenGallery(document.querySelector('#galleryMount')!, {
    onSelect: (s) => void selectSpecimen(s),
  });
  gallery.init(manifest);

  const url = parseUrlState();
  const daily = manifest.data[dailySpecimenIndex(manifest.data)]!;
  current = findSpecimenById(manifest.data, url.id) ?? daily;

  controls.setSize(url.size);
  controls.setMode(url.mode);
  gallery.setSelected(current.f);
  updateSpecimenLabel();
  await startNewGame(false);
}

function updateSpecimenLabel(): void {
  const phos = phosphorColor(manifest, current);
  const name = displayName(manifest, current);
  const chord = current.m ? ` · ${current.m}` : '';
  controls.setSpecimenLabel(`${name}${chord}`, phos);
  board.setAccent(phos);
}

async function selectSpecimen(s: Specimen): Promise<void> {
  current = s;
  gallery.setSelected(s.f);
  updateSpecimenLabel();
  writeUrlState(s.f, controls.getValues().size, controls.getValues().mode);
  await startNewGame(true);
}

function selectDaily(): void {
  const idx = dailySpecimenIndex(manifest.data);
  void selectSpecimen(manifest.data[idx]!);
}

async function startNewGame(animate: boolean): Promise<void> {
  if (shuffling) return;
  shuffling = true;
  const { size, mode } = controls.getValues();
  writeUrlState(current.f, size, mode);

  if (!sourceCanvas) sourceCanvas = document.createElement('canvas');
  const phos = phosphorColor(manifest, current);

  controls.resetTimer();
  controls.setMoves(0);
  updateBestLabel();

  if (animate) await hopfieldShuffleIntro(sourceCanvas, current, phos);
  else renderPattern(sourceCanvas, current, phos);

  const solvedUrl = sourceCanvas.toDataURL('image/png');
  const name = displayName(manifest, current);
  referenceGuide.setImage(solvedUrl, phos);
  referenceGuide.setCaption(name);
  referenceGuide.show();

  const slices = sliceImageIntoTiles(sourceCanvas, size, mode === 'slide');
  puzzleState = newPuzzle(size, mode);
  winHandled = false;
  board.mount(puzzleState, slices, solvedUrl);
  controls.setMoves(0);
  board.focus();
  shuffling = false;

  document.getElementById('archivePanel')?.classList.remove('open');
}

async function restartGame(
  size: number,
  mode: typeof puzzleState.mode,
): Promise<void> {
  writeUrlState(current.f, size, mode);
  await startNewGame(true);
}

function updateBestLabel(): void {
  const key = bestKey(
    current.f,
    controls.getValues().size,
    controls.getValues().mode,
  );
  const best = loadBest(key);
  controls.setBest(
    best ? `${best.moves} mv / ${formatTime(best.ms)}` : '—',
  );
}

async function onWin(): Promise<void> {
  if (winHandled) return;
  winHandled = true;

  controls.stopTimer();
  const ms = controls.getElapsedMs();
  const key = bestKey(current.f, puzzleState.size, puzzleState.mode);
  saveBest(key, { moves: puzzleState.moves, ms });
  updateBestLabel();

  const phos = phosphorColor(manifest, current);
  const title = displayName(manifest, current);
  const solvedUrl = sourceCanvas.toDataURL('image/png');
  const subtitle = `${puzzleState.moves} moves · ${formatTime(ms)} · ${puzzleState.mode.toUpperCase()} ${puzzleState.size}×${puzzleState.size}`;

  showWinOverlay(app, title, subtitle, solvedUrl, phos, () => {
    winHandled = false;
    referenceGuide.show();
  });

  try {
    await hopfieldWinPulse(sourceCanvas, current, phos);
  } catch {
    /* overlay already visible */
  }
}

init().catch((err) => {
  app.innerHTML = `<p class="error">Failed to load: ${err}</p>`;
});
