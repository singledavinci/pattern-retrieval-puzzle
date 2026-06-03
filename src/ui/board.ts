import type { TileSlice } from '../puzzle/sliceTiles.ts';
import type { PuzzleState } from '../puzzle/engine.ts';
import { legalSlideMoves, trySlideMove, trySwapMove } from '../puzzle/engine.ts';

export interface BoardCallbacks {
  onMove: (state: PuzzleState) => void;
}

export class PuzzleBoard {
  private root: HTMLElement;
  private gridEl: HTMLElement;
  private ghostEl: HTMLImageElement | null = null;
  private slices: TileSlice[] = [];
  private state: PuzzleState | null = null;
  private swapPick: number | null = null;
  private peekUrl = '';
  private touchStart: { x: number; y: number; tile: number } | null = null;
  private cb: BoardCallbacks;

  constructor(container: HTMLElement, cb: BoardCallbacks) {
    this.cb = cb;
    this.root = document.createElement('div');
    this.root.className = 'board-wrap hud-frame';
    this.gridEl = document.createElement('div');
    this.gridEl.className = 'puzzle-grid';
    this.gridEl.setAttribute('role', 'grid');
    this.root.appendChild(this.gridEl);
    container.appendChild(this.root);

    this.gridEl.addEventListener('click', (e) => this.onClick(e));
    this.gridEl.addEventListener('keydown', (e) => this.onKey(e));
    this.gridEl.addEventListener(
      'touchstart',
      (e) => this.onTouchStart(e),
      { passive: true },
    );
    this.gridEl.addEventListener('touchend', (e) => this.onTouchEnd(e));
  }

  setAccent(color: string): void {
    this.root.style.setProperty('--board-phos', color);
  }

  mount(
    state: PuzzleState,
    slices: TileSlice[],
    solvedDataUrl: string,
  ): void {
    this.state = state;
    this.slices = slices;
    this.peekUrl = solvedDataUrl;
    this.swapPick = null;
    this.render();
  }

  getState(): PuzzleState | null {
    return this.state;
  }

  private render(): void {
    if (!this.state) return;
    const { size, order, mode, emptyIndex } = this.state;
    this.gridEl.style.setProperty('--grid-n', String(size));
    this.gridEl.innerHTML = '';

    for (let pos = 0; pos < size * size; pos++) {
      const tileIdx = order[pos]!;
      const slice = this.slices[tileIdx];
      if (!slice) continue;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'puzzle-tile';
      cell.dataset.pos = String(pos);
      cell.dataset.tile = String(tileIdx);
      cell.setAttribute('aria-label', `Tile ${tileIdx + 1}`);

      if (slice.isEmpty && mode === 'slide') {
        cell.classList.add('empty');
        cell.disabled = true;
      } else if (slice.dataUrl) {
        const img = document.createElement('img');
        img.src = slice.dataUrl;
        img.alt = '';
        img.draggable = false;
        cell.appendChild(img);
      }

      if (mode === 'swap' && this.swapPick === pos) {
        cell.classList.add('selected');
      }
      if (mode === 'slide' && pos === emptyIndex) {
        cell.classList.add('gap');
      }
      this.gridEl.appendChild(cell);
    }
  }

  private onClick(e: MouseEvent): void {
    const btn = (e.target as HTMLElement).closest('.puzzle-tile') as HTMLElement | null;
    if (!btn || !this.state || this.state.won) return;
    const pos = parseInt(btn.dataset.pos || '-1', 10);
    if (pos < 0) return;
    this.handleTile(pos);
  }

  private handleTile(pos: number): void {
    if (!this.state) return;
    if (this.state.mode === 'slide') {
      const next = trySlideMove(this.state, pos);
      if (next) {
        this.state = next;
        this.render();
        this.cb.onMove(next);
        this.vibrate();
      }
      return;
    }

    if (this.swapPick === null) {
      this.swapPick = pos;
      this.render();
      return;
    }
    const next = trySwapMove(this.state, this.swapPick, pos);
    this.swapPick = null;
    if (next) {
      this.state = next;
      this.render();
      this.cb.onMove(next);
      this.vibrate();
    } else {
      this.render();
    }
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.state || this.state.mode !== 'slide' || this.state.won) return;
    const moves = legalSlideMoves(
      this.state.order,
      this.state.size,
      this.state.emptyIndex,
    );
    const map: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const d = map[e.key];
    if (!d) return;
    e.preventDefault();
    const n = this.state.size;
    const er = Math.floor(this.state.emptyIndex / n);
    const ec = this.state.emptyIndex % n;
    const tr = er - d[0];
    const tc = ec - d[1];
    const tilePos = tr * n + tc;
    const hit = moves.find((m) => {
      const mr = Math.floor(m.tile / n);
      const mc = m.tile % n;
      return mr === tr && mc === tc;
    });
    if (hit) {
      const btn = this.gridEl.querySelector(
        `[data-pos="${tilePos}"]`,
      ) as HTMLElement | null;
      if (btn) this.handleTile(tilePos);
    }
  }

  private onTouchStart(e: TouchEvent): void {
    const t = e.changedTouches[0];
    if (!t) return;
    const btn = (document.elementFromPoint(t.clientX, t.clientY) as HTMLElement | null)?.closest(
      '.puzzle-tile',
    ) as HTMLElement | null;
    if (!btn || btn.classList.contains('empty')) return;
    const pos = parseInt(btn.dataset.pos || '-1', 10);
    this.touchStart = { x: t.clientX, y: t.clientY, tile: pos };
  }

  private onTouchEnd(e: TouchEvent): void {
    if (!this.touchStart || !this.state || this.state.mode !== 'slide') {
      this.touchStart = null;
      return;
    }
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - this.touchStart.x;
    const dy = t.clientY - this.touchStart.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 24) {
      this.handleTile(this.touchStart.tile);
      this.touchStart = null;
      return;
    }
    const n = this.state.size;
    const empty = this.state.emptyIndex;
    const er = Math.floor(empty / n);
    const ec = empty % n;
    const tr = Math.floor(this.touchStart.tile / n);
    const tc = this.touchStart.tile % n;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0 && tc > ec && tr === er) this.handleTile(this.touchStart.tile);
      else if (dx < 0 && tc < ec && tr === er) this.handleTile(this.touchStart.tile);
    } else {
      if (dy > 0 && tr > er && tc === ec) this.handleTile(this.touchStart.tile);
      else if (dy < 0 && tr < er && tc === ec) this.handleTile(this.touchStart.tile);
    }
    this.touchStart = null;
  }

  setPeek(on: boolean): void {
    if (!this.peekUrl) return;
    if (on) {
      if (!this.ghostEl) {
        this.ghostEl = document.createElement('img');
        this.ghostEl.className = 'board-ghost';
        this.root.appendChild(this.ghostEl);
      }
      this.ghostEl.src = this.peekUrl;
      this.ghostEl.classList.add('on');
    } else {
      this.ghostEl?.classList.remove('on');
    }
  }

  private vibrate(): void {
    try {
      navigator.vibrate?.(8);
    } catch {
      /* ignore */
    }
  }

  focus(): void {
    this.gridEl.setAttribute('tabindex', '0');
    this.gridEl.focus();
  }
}
