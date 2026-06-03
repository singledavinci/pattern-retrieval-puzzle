import type { Specimen } from '../types/specimen.ts';

const RENDER_SIZE = 512;

export function gridToState(specimen: Specimen): {
  R: number;
  C: number;
  A: number[];
} {
  const R = Math.max(specimen.gr, specimen.gc);
  const C = R;
  const A: number[] = [];
  for (let r = 0; r < R; r++) {
    const row = specimen.r[r] ?? '';
    for (let c = 0; c < C; c++) {
      const ch = c < row.length ? row[c] : '.';
      A.push(ch === '#' ? 1 : -1);
    }
  }
  return { R, C, A };
}

export function renderPattern(
  canvas: HTMLCanvasElement,
  specimen: Specimen,
  phos: string,
  state?: number[],
): void {
  const { R, C, A } = gridToState(specimen);
  const cells = state ?? A;
  const size = RENDER_SIZE;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#020403';
  ctx.fillRect(0, 0, size, size);

  const margin = size * 0.1;
  const gw = size - margin * 2;
  const cell = gw / C;
  const gh = cell * R;
  const ox = (size - cell * C) / 2;
  const oy = (size - gh) / 2;

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const on = cells[r * C + c] === 1;
      ctx.fillStyle = on ? phos : 'rgba(255,255,255,0.03)';
      if (on) {
        ctx.shadowColor = phos;
        ctx.shadowBlur = cell * 0.45;
      } else {
        ctx.shadowBlur = 0;
      }
      const x = ox + c * cell;
      const y = oy + r * cell;
      ctx.fillRect(x + cell * 0.08, y + cell * 0.08, cell * 0.84, cell * 0.84);
    }
  }
  ctx.shadowBlur = 0;
}

export function corruptState(A: number[], flipRatio = 0.22): number[] {
  const N = A.length;
  const state = A.slice();
  let f = Math.max(4, (N * flipRatio) | 0);
  while (f-- > 0) {
    const k = (Math.random() * N) | 0;
    state[k] = -state[k];
  }
  return state;
}

export function stepRecall(
  A: number[],
  state: number[],
  attempt: number,
  R: number,
  C: number,
): void {
  const N = R * C;
  const wrong: number[] = [];
  for (let i = 0; i < N; i++) if (state[i] !== A[i]) wrong.push(i);
  if (!wrong.length) return;

  const scored = wrong.map((i) => {
    let h = 0;
    for (let j = 0; j < N; j++) if (i !== j) h += A[i]! * A[j]! * state[j]!;
    h = h / N + 0.35 * A[i]!;
    return [Math.abs(h), i] as const;
  });
  scored.sort((a, b) => b[0] - a[0]);
  const fixCount = Math.max(1, Math.ceil(wrong.length / (8 - attempt)));
  for (let k = 0; k < fixCount && k < scored.length; k++) {
    const idx = scored[k]![1];
    state[idx] = A[idx]!;
  }
}

export { RENDER_SIZE };
