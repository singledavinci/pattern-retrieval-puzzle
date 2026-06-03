import {
  displayName,
  filterSpecimens,
  labelChar,
  phosphorColor,
} from '../data/loadSpecimens.ts';
import { gridToState, renderPattern } from '../render/patternRenderer.ts';
import type {
  FamilyFilter,
  Specimen,
  SpecimenManifest,
} from '../types/specimen.ts';

const FAMILIES: { id: FamilyFilter; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'dense', label: 'DENSE' },
  { id: 'green', label: 'CONTAINERS' },
  { id: 'red', label: 'MARKS' },
  { id: 'yellow', label: 'CROSSBARS' },
  { id: 'purple', label: 'GHOSTS' },
  { id: 'orange', label: 'ANGLES' },
  { id: 'grey', label: 'CURVES' },
];

export interface GalleryCallbacks {
  onSelect: (specimen: Specimen) => void;
  onPoolChange?: (filter: FamilyFilter, query: string) => void;
}

interface Runner {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  specimen: Specimen;
  visible: boolean;
  phase: string;
  timer: number;
  t: number;
  state: number[];
  A: number[];
  R: number;
  C: number;
}

export class SpecimenGallery {
  private filter: FamilyFilter = 'all';
  private query = '';
  private selectedId: string | null = null;
  private runners: Runner[] = [];
  private io: IntersectionObserver | null = null;
  private raf = 0;
  private last = 0;

  private manifest!: SpecimenManifest;
  private root: HTMLElement;
  private cb: GalleryCallbacks;

  constructor(root: HTMLElement, cb: GalleryCallbacks) {
    this.root = root;
    this.cb = cb;
    this.root.innerHTML = `
      <div class="gallery-head">
        <span class="sec-tag">ARCHIVE</span>
        <input type="search" class="gallery-search" placeholder="Search specimen…" aria-label="Search specimens" />
      </div>
      <div class="filters" role="tablist"></div>
      <div class="gallery-grid"></div>
      <p class="gallery-count"></p>
    `;

    const filters = this.root.querySelector('.filters')!;
    for (const f of FAMILIES) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip' + (f.id === 'all' ? ' on' : '');
      chip.dataset.c = f.id;
      chip.textContent = f.label;
      chip.addEventListener('click', () => this.setFilter(f.id));
      filters.appendChild(chip);
    }

    this.root.querySelector('.gallery-search')?.addEventListener('input', (e) => {
      this.query = (e.target as HTMLInputElement).value;
      this.build();
      this.cb.onPoolChange?.(this.filter, this.query);
    });

    this.startLoop();
  }

  init(manifest: SpecimenManifest): void {
    this.manifest = manifest;
    this.build();
  }

  setSelected(id: string): void {
    this.selectedId = id;
    this.root.querySelectorAll('.gallery-tile').forEach((el) => {
      el.classList.toggle('sel', (el as HTMLElement).dataset.id === id);
    });
  }

  setFilter(filter: FamilyFilter): void {
    this.filter = filter;
    this.root.querySelectorAll('.chip').forEach((el) => {
      el.classList.toggle('on', (el as HTMLElement).dataset.c === filter);
    });
    this.build();
    this.cb.onPoolChange?.(this.filter, this.query);
  }

  getPool(): { filter: FamilyFilter; query: string } {
    return { filter: this.filter, query: this.query };
  }

  build(): void {
    if (this.io) this.io.disconnect();
    this.runners = [];
    const grid = this.root.querySelector('.gallery-grid')!;
    grid.innerHTML = '';
    const list = filterSpecimens(this.manifest.data, this.filter, this.query);
    const count = this.root.querySelector('.gallery-count')!;
    count.textContent = `▸ ${list.length} SPECIMENS`;

    for (const d of list) {
      const phos = phosphorColor(this.manifest, d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-tile' + (d.f === this.selectedId ? ' sel' : '');
      btn.dataset.id = d.f;
      btn.style.color = phos;
      btn.title = displayName(this.manifest, d);

      const cv = document.createElement('canvas');
      cv.className = 'gallery-canvas';
      btn.appendChild(cv);
      const lab = document.createElement('span');
      lab.className = 'gallery-lab';
      lab.textContent = labelChar(d);
      btn.appendChild(lab);

      btn.addEventListener('click', () => {
        this.selectedId = d.f;
        this.setSelected(d.f);
        this.cb.onSelect(d);
      });
      grid.appendChild(btn);

      const { R, C, A } = gridToState(d);
      this.runners.push({
        el: btn,
        canvas: cv,
        specimen: d,
        visible: false,
        phase: 'show',
        timer: 0,
        t: 0,
        state: A.slice(),
        A,
        R,
        C,
      });
    }

    this.io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const r = this.runners.find((x) => x.el === e.target);
          if (r) r.visible = e.isIntersecting;
        }
      },
      { rootMargin: '80px' },
    );
    this.runners.forEach((r) => this.io!.observe(r.el));
    this.resizeCanvases();
  }

  private resizeCanvases(): void {
    for (const r of this.runners) {
      const w = r.el.clientWidth || 72;
      const size = Math.max(48, w - 8);
      r.canvas.width = size;
      r.canvas.height = size;
      const phos = phosphorColor(this.manifest, r.specimen);
      renderPattern(r.canvas, r.specimen, phos, r.state);
    }
  }

  private tickRunner(r: Runner, dt: number, phos: string): void {
    r.timer += dt;
    const N = r.R * r.C;
    if (r.phase === 'show') {
      if (r.timer > 1400) {
        r.state = r.A.slice();
        let f = Math.max(4, (N * 0.22) | 0);
        while (f-- > 0) {
          const k = (Math.random() * N) | 0;
          r.state[k] = -r.state[k]!;
        }
        r.phase = 'noise';
        r.timer = 0;
        renderPattern(r.canvas, r.specimen, phos, r.state);
      }
    } else if (r.phase === 'noise') {
      if (r.timer > 500) {
        r.phase = 'recall';
        r.t = 0;
        r.timer = 0;
      }
    } else if (r.phase === 'recall') {
      if (r.timer > 240) {
        const wrong: number[] = [];
        for (let i = 0; i < N; i++) if (r.state[i] !== r.A[i]) wrong.push(i);
        if (wrong.length) {
          const scored = wrong.map((i) => {
            let h = 0;
            for (let j = 0; j < N; j++)
              if (i !== j) h += r.A[i]! * r.A[j]! * r.state[j]!;
            h = h / N + 0.35 * r.A[i]!;
            return [Math.abs(h), i] as const;
          });
          scored.sort((a, b) => b[0] - a[0]);
          const fix = Math.max(1, Math.ceil(wrong.length / (8 - r.t)));
          for (let k = 0; k < fix && k < scored.length; k++) {
            r.state[scored[k]![1]] = r.A[scored[k]![1]]!;
          }
        }
        r.t++;
        r.timer = 0;
        renderPattern(r.canvas, r.specimen, phos, r.state);
        if (r.t >= 8) {
          r.phase = 'show';
          r.timer = 0;
          r.state = r.A.slice();
        }
      }
    }
  }

  private startLoop(): void {
    const loop = (ts: number) => {
      const dt = ts - this.last;
      if (dt > 50) {
        this.last = ts;
        for (const r of this.runners) {
          if (!r.visible) continue;
          const phos = phosphorColor(this.manifest, r.specimen);
          this.tickRunner(r, dt, phos);
        }
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    window.addEventListener('resize', () => this.resizeCanvases());
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.io?.disconnect();
  }
}
