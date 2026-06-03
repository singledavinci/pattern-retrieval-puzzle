import type { MemoryState } from '../memory/engine.ts';
import {
  canFlip,
  flipCard,
  hideUnmatched,
} from '../memory/engine.ts';
import { labelChar, phosphorColor } from '../data/loadSpecimens.ts';
import type { SpecimenManifest } from '../types/specimen.ts';

export interface MemoryBoardCallbacks {
  onUpdate: (state: MemoryState) => void;
}

export class MemoryBoard {
  private root: HTMLElement;
  private gridEl: HTMLElement;
  private state: MemoryState | null = null;
  private cb: MemoryBoardCallbacks;
  private manifest: SpecimenManifest;
  private hideTimer = 0;

  constructor(
    container: HTMLElement,
    manifest: SpecimenManifest,
    cb: MemoryBoardCallbacks,
  ) {
    this.manifest = manifest;
    this.cb = cb;
    this.root = document.createElement('div');
    this.root.className = 'memory-board-wrap hud-frame';
    this.gridEl = document.createElement('div');
    this.gridEl.className = 'memory-grid';
    this.gridEl.setAttribute('role', 'grid');
    this.root.appendChild(this.gridEl);
    container.appendChild(this.root);
  }

  mount(state: MemoryState): void {
    this.state = state;
    this.render();
  }

  destroy(): void {
    window.clearTimeout(this.hideTimer);
  }

  private colsFor(count: number): number {
    if (count <= 12) return 4;
    if (count <= 20) return 5;
    return 6;
  }

  private render(): void {
    if (!this.state) return;
    const { cards } = this.state;
    const cols = this.colsFor(cards.length);
    this.gridEl.style.setProperty('--mem-cols', String(cols));
    this.gridEl.innerHTML = '';

    for (const card of cards) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'memory-card';
      if (card.matched) btn.classList.add('matched');
      if (!card.facedown) btn.classList.add('flipped');
      btn.dataset.uid = String(card.uid);
      const phos = phosphorColor(this.manifest, card.specimen);
      btn.style.setProperty('--card-phos', phos);

      const inner = document.createElement('div');
      inner.className = 'memory-card-inner';

      const back = document.createElement('div');
      back.className = 'memory-card-face memory-card-back';
      back.innerHTML = `<span class="mem-back-glyph">◆</span>`;

      const front = document.createElement('div');
      front.className = 'memory-card-face memory-card-front';
      const img = document.createElement('img');
      img.src = card.imageUrl;
      img.alt = labelChar(card.specimen);
      img.draggable = false;
      const lab = document.createElement('span');
      lab.className = 'memory-card-lab';
      lab.textContent = labelChar(card.specimen);
      front.appendChild(img);
      front.appendChild(lab);

      inner.appendChild(back);
      inner.appendChild(front);
      btn.appendChild(inner);

      btn.addEventListener('click', () => this.onCardClick(card.uid));
      this.gridEl.appendChild(btn);
    }
  }

  private onCardClick(uid: number): void {
    if (!this.state || !canFlip(this.state, uid)) return;
    let next = flipCard(this.state, uid);
    this.state = next;
    this.render();
    this.cb.onUpdate(next);

    if (next.locked && next.flipped.length === 2) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = window.setTimeout(() => {
        if (!this.state) return;
        next = hideUnmatched(this.state);
        this.state = next;
        this.render();
        this.cb.onUpdate(next);
      }, 900);
    }

    try {
      navigator.vibrate?.(6);
    } catch {
      /* ignore */
    }
  }
}
