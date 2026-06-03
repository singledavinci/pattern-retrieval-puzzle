export interface MemoryControlValues {
  pairs: number;
}

export interface MemoryControlCallbacks {
  onPairs: (pairs: number) => void;
  onShuffle: () => void;
  onDaily: () => void;
}

export class MemoryControls {
  private pairs = 6;
  private movesEl: HTMLElement;
  private timerEl: HTMLElement;
  private bestEl: HTMLElement;
  private poolEl: HTMLElement;
  private timerId = 0;
  private startedAt: number | null = null;
  private root: HTMLElement;
  private cb: MemoryControlCallbacks;

  constructor(root: HTMLElement, cb: MemoryControlCallbacks) {
    this.root = root;
    this.cb = cb;
    this.root.innerHTML = `
      <div class="controls-top">
        <h1 class="brand"><span class="dot"></span>RETRIEVAL MEMORY</h1>
        <p class="specimen-label" data-pool>—</p>
      </div>
      <div class="control-group">
        <span class="ctrl-label">PAIRS</span>
        <div class="seg pairs-seg" role="group" aria-label="Pair count">
          ${[4, 6, 8, 10].map((n) => `<button type="button" class="seg-btn" data-pairs="${n}">${n}</button>`).join('')}
        </div>
      </div>
      <div class="control-actions">
        <button type="button" class="btn" data-shuffle>NEW GAME</button>
        <button type="button" class="btn" data-daily>DAILY</button>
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
    this.poolEl = this.root.querySelector('[data-pool]')!;

    this.root.querySelectorAll('[data-pairs]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = parseInt((btn as HTMLElement).dataset.pairs || '6', 10);
        this.setPairs(n);
        this.cb.onPairs(n);
      });
    });

    this.root.querySelector('[data-shuffle]')?.addEventListener('click', () =>
      this.cb.onShuffle(),
    );
    this.root.querySelector('[data-daily]')?.addEventListener('click', () =>
      this.cb.onDaily(),
    );

    this.setPairs(6);
  }

  getValues(): MemoryControlValues {
    return { pairs: this.pairs };
  }

  setPairs(pairs: number): void {
    this.pairs = pairs;
    this.root.querySelectorAll('[data-pairs]').forEach((el) => {
      el.classList.toggle(
        'on',
        (el as HTMLElement).dataset.pairs === String(pairs),
      );
    });
  }

  setPoolLabel(text: string): void {
    this.poolEl.textContent = text;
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
    return this.startedAt ? Date.now() - this.startedAt : 0;
  }

  stopTimer(): void {
    window.clearInterval(this.timerId);
    this.timerId = 0;
  }
}
