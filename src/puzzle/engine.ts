import type { PuzzleMode } from '../types/specimen.ts';

export interface PuzzleState {
  size: number;
  mode: PuzzleMode;
  order: number[];
  emptyIndex: number;
  moves: number;
  won: boolean;
  startedAt: number | null;
}

export function createSolvedOrder(size: number, mode: PuzzleMode): number[] {
  const n = size * size;
  const order = Array.from({ length: n }, (_, i) => i);
  if (mode === 'slide') return order;
  return order;
}

export function shuffleSlide(order: number[], size: number, steps = 240): number[] {
  const n = size * size;
  const board = order.slice();
  let empty = board.indexOf(n - 1);
  if (empty < 0) empty = n - 1;

  for (let s = 0; s < steps; s++) {
    const moves = legalSlideMoves(board, size, empty);
    if (!moves.length) break;
    const pick = moves[(Math.random() * moves.length) | 0]!;
    const tile = pick.tile;
    board[empty] = board[tile]!;
    board[tile] = n - 1;
    empty = tile;
  }
  return board;
}

export function shuffleSwap(order: number[], steps = 120): number[] {
  const board = order.slice();
  const n = board.length;
  for (let s = 0; s < steps; s++) {
    const a = (Math.random() * n) | 0;
    let b = (Math.random() * n) | 0;
    if (a === b) b = (b + 1) % n;
    const tmp = board[a]!;
    board[a] = board[b]!;
    board[b] = tmp;
  }
  return board;
}

export function legalSlideMoves(
  _board: number[],
  size: number,
  empty: number,
): { tile: number; dr: number; dc: number }[] {
  const n = size;
  const er = Math.floor(empty / n);
  const ec = empty % n;
  const out: { tile: number; dr: number; dc: number }[] = [];
  const dirs = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ];
  for (const [dr, dc] of dirs) {
    const nr = er + dr;
    const nc = ec + dc;
    if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue;
    out.push({ tile: nr * n + nc, dr, dc });
  }
  return out;
}

export function trySlideMove(
  state: PuzzleState,
  tilePos: number,
): PuzzleState | null {
  if (state.mode !== 'slide' || state.won) return null;
  const moves = legalSlideMoves(state.order, state.size, state.emptyIndex);
  const hit = moves.find((m) => m.tile === tilePos);
  if (!hit) return null;

  const order = state.order.slice();
  const empty = state.emptyIndex;
  order[empty] = order[tilePos]!;
  order[tilePos] = state.size * state.size - 1;

  const next: PuzzleState = {
    ...state,
    order,
    emptyIndex: tilePos,
    moves: state.moves + 1,
    startedAt: state.startedAt ?? Date.now(),
  };
  next.won = isWin(next);
  return next;
}

export function trySwapMove(
  state: PuzzleState,
  a: number,
  b: number,
): PuzzleState | null {
  if (state.mode !== 'swap' || state.won || a === b) return null;
  const order = state.order.slice();
  const tmp = order[a]!;
  order[a] = order[b]!;
  order[b] = tmp;
  const next: PuzzleState = {
    ...state,
    order,
    moves: state.moves + 1,
    startedAt: state.startedAt ?? Date.now(),
  };
  next.won = isWin(next);
  return next;
}

export function isWin(state: PuzzleState): boolean {
  const n = state.size * state.size;
  for (let i = 0; i < n; i++) if (state.order[i] !== i) return false;
  return true;
}

export function newPuzzle(size: number, mode: PuzzleMode): PuzzleState {
  const solved = createSolvedOrder(size, mode);
  const order =
    mode === 'slide' ? shuffleSlide(solved, size) : shuffleSwap(solved);
  const emptyIndex = mode === 'slide' ? order.indexOf(size * size - 1) : -1;
  return {
    size,
    mode,
    order,
    emptyIndex,
    moves: 0,
    won: false,
    startedAt: null,
  };
}

export interface BestRecord {
  moves: number;
  ms: number;
}

export function bestKey(specimenId: string, size: number, mode: PuzzleMode): string {
  return `prp-best:${specimenId}:${size}:${mode}`;
}

export function loadBest(key: string): BestRecord | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as BestRecord;
  } catch {
    return null;
  }
}

export function saveBest(key: string, record: BestRecord): void {
  const prev = loadBest(key);
  if (
    prev &&
    (prev.moves < record.moves ||
      (prev.moves === record.moves && prev.ms <= record.ms))
  ) {
    return;
  }
  localStorage.setItem(key, JSON.stringify(record));
}

export function parseUrlState(): {
  id: string | null;
  size: number;
  mode: PuzzleMode;
} {
  const hash = location.hash;
  const q = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
  const p = new URLSearchParams(q || location.search);
  const id = p.get('id');
  const size = Math.min(6, Math.max(3, parseInt(p.get('size') || '4', 10) || 4));
  const mode = p.get('mode') === 'swap' ? 'swap' : 'slide';
  return { id, size, mode };
}

export function writeUrlState(id: string, size: number, mode: PuzzleMode): void {
  const p = new URLSearchParams();
  p.set('id', id.replace(/\.html$/, ''));
  p.set('size', String(size));
  p.set('mode', mode);
  location.hash = `#/puzzle?${p.toString()}`;
}
