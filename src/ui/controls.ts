import type { PuzzleMode } from '../types/specimen.ts';

export interface ControlValues {
  size: number;
  mode: PuzzleMode;
}

export interface ControlCallbacks {
  onSize: (size: number) => void;
  onMode: (mode: PuzzleMode) => void;
  onShuffle: () => void;
  onDaily: () => void;
  onPeek: (down: boolean) => void;
}

export class GameControls {
  private size = 4;
  private mode: PuzzleMode = 'slide';
  private movesEl: HTMLElement;
  private timerEl: HTMLElement;
  private bestEl: HTMLElement;
  private specimenEl: HTMLElement;
  private timerId = 0;
  private startedAt: number | null = null;

  private root: HTMLElement;
  private cb: ControlCallbacks;

  constructor(root: HTMLElement, cb: ControlCallbacks) {
    this.root = root;
    this.cb = cb;
    this.root.innerHTML = `
      <div class="controls-top">
        <h1 class="brand"><span class="dot"></span>RETRIEVAL PUZZLE</h1>
        <p class="specimen-label" data-specimen>—</p>
      </div>
      <div class="control-group">
        <span class="ctrl-label">GRID</span>
        <div class="seg size-seg" role="group" aria-label="Grid size">
          ${[3, 4, 5, 6].map((n) => `<button type="button" class="seg-btn" data-size="${n}">${n}×${n}</button>`).join('')}
        </div>
      </div>
      <div class="control-group">
        <span class="ctrl-label">MODE</span>
        <div class="seg mode-seg" role="group" aria-label="Puzzle mode">
          <button type="button" class="seg-btn on" data-mode="slide">SLIDE</button>
          <button type="button" class="seg-btn" data-mode="swap">SWAP</button>
        </div>
      </div>
      <div class="control-actions">
        <button type="button" class="btn" data-shuffle>NEW GAME</button>
        <button type="button" class="btn" data-daily>DAILY</button>
        <button type="button" class="btn peek-btn" data-peek>PEEK</button>
      </div>
      <div class="stats hud-frame">
        <div class="stat"><span>MOVES</span><b data-moves>0</b></div>
        <div class="stat"><span>TIME</span><b data-timer>00:00</b></div>
        <div class="stat"><span>BEST</span><b data-best>—</b></div>
      </div>
    `;

    this.movesEl = this.root.querySelector('[data-moves]')!;
    this.timerEl = this.root.querySelector('[data-timer]')!;
    this.bestEl = this.root.querySelector('[data-best]')!;
    this.specimenEl = this.root.querySelector('[data-specimen]')!;

    this.root.querySelectorAll('[data-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = parseInt((btn as HTMLElement).dataset.size || '4', 10);
        this.setSize(n);
        this.cb.onSize(n);
      });
    });

    this.root.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = (btn as HTMLElement).dataset.mode as PuzzleMode;
        this.setMode(m);
        this.cb.onMode(m);
      });
    });

    this.root.querySelector('[data-shuffle]')?.addEventListener('click', () => this.cb.onShuffle());
    this.root.querySelector('[data-daily]')?.addEventListener('click', () => this.cb.onDaily());

    const peek = this.root.querySelector('[data-peek]') as HTMLButtonElement;
    const peekDown = () => this.cb.onPeek(true);
    const peekUp = () => this.cb.onPeek(false);
    peek.addEventListener('mousedown', peekDown);
    peek.addEventListener('mouseup', peekUp);
    peek.addEventListener('mouseleave', peekUp);
    peek.addEventListener('touchstart', (e) => {
      e.preventDefault();
      peekDown();
    });
    peek.addEventListener('touchend', peekUp);

    this.setSize(4);
    this.setMode('slide');
  }

  getValues(): ControlValues {
    return { size: this.size, mode: this.mode };
  }

  setSize(size: number): void {
    this.size = size;
    this.root.querySelectorAll('[data-size]').forEach((el) => {
      el.classList.toggle('on', (el as HTMLElement).dataset.size === String(size));
    });
  }

  setMode(mode: PuzzleMode): void {
    this.mode = mode;
    this.root.querySelectorAll('[data-mode]').forEach((el) => {
      el.classList.toggle('on', (el as HTMLElement).dataset.mode === mode);
    });
  }

  setSpecimenLabel(text: string, accent: string): void {
    this.specimenEl.textContent = text;
    this.specimenEl.style.color = accent;
  }

  setMoves(n: number): void {
    this.movesEl.textContent = String(n);
  }

  setBest(text: string): void {
    this.bestEl.textContent = text;
  }

  resetTimer(): void {
    this.startedAt = null;
    this.timerEl.textContent = '00:00';
    window.clearInterval(this.timerId);
    this.timerId = 0;
  }

  startTimer(): void {
    if (this.startedAt) return;
    this.startedAt = Date.now();
    this.timerId = window.setInterval(() => {
      if (!this.startedAt) return;
      const ms = Date.now() - this.startedAt;
      const sec = Math.floor(ms / 1000);
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      this.timerEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }, 500);
  }

  getElapsedMs(): number {
    if (!this.startedAt) return 0;
    return Date.now() - this.startedAt;
  }

  stopTimer(): void {
    window.clearInterval(this.timerId);
    this.timerId = 0;
  }
}
