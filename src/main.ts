import './styles/crt.css';
import { getRoute } from './app/router.ts';
import { loadManifest } from './data/loadSpecimens.ts';
import type { SpecimenManifest } from './types/specimen.ts';
import { mountHomeView } from './views/homeView.ts';
import { mountMemoryView } from './views/memoryView.ts';
import { mountPuzzleView } from './views/puzzleView.ts';

const app = document.querySelector<HTMLElement>('#app')!;

const announcer = document.createElement('div');
announcer.id = 'win-announcer';
announcer.className = 'sr-only';
announcer.setAttribute('aria-live', 'assertive');
announcer.setAttribute('aria-atomic', 'true');
app.appendChild(announcer);

const viewRoot = document.createElement('div');
viewRoot.id = 'view-root';
viewRoot.className = 'view-root';
app.appendChild(viewRoot);

let manifest: SpecimenManifest | null = null;
let teardown: (() => void) | null = null;

async function ensureManifest(): Promise<SpecimenManifest> {
  if (!manifest) manifest = await loadManifest();
  return manifest;
}

async function render(): Promise<void> {
  teardown?.();
  teardown = null;

  try {
    const data = await ensureManifest();
    const route = getRoute();

    if (route === 'puzzle') {
      teardown = mountPuzzleView(viewRoot, data);
    } else if (route === 'memory') {
      teardown = mountMemoryView(viewRoot, data);
    } else {
      teardown = mountHomeView(viewRoot, data);
    }
  } catch (err) {
    viewRoot.innerHTML = `<p class="error">Failed to load: ${err}</p>`;
  }
}

window.addEventListener('hashchange', () => {
  void render();
});

if (!location.hash || location.hash === '#') {
  if (location.search) {
    location.hash = `#/puzzle${location.search}`;
  } else {
    location.hash = '#/';
  }
}

void render();
