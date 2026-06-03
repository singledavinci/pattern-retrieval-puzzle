import type { Specimen } from '../types/specimen.ts';

export interface MemoryCard {
  uid: number;
  specimen: Specimen;
  imageUrl: string;
  facedown: boolean;
  matched: boolean;
}

export interface MemoryState {
  cards: MemoryCard[];
  pairCount: number;
  flipped: number[];
  moves: number;
  won: boolean;
  locked: boolean;
  startedAt: number | null;
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function buildDeck(
  pool: Specimen[],
  pairCount: number,
  imageFor: (s: Specimen) => string,
): MemoryCard[] {
  const n = Math.min(pairCount, pool.length);
  const picked = shuffle(pool).slice(0, n);
  const cards: MemoryCard[] = [];
  let uid = 0;
  for (const specimen of picked) {
    const imageUrl = imageFor(specimen);
    cards.push({
      uid: uid++,
      specimen,
      imageUrl,
      facedown: true,
      matched: false,
    });
    cards.push({
      uid: uid++,
      specimen,
      imageUrl,
      facedown: true,
      matched: false,
    });
  }
  return shuffle(cards);
}

export function newMemoryGame(
  pool: Specimen[],
  pairCount: number,
  imageFor: (s: Specimen) => string,
): MemoryState {
  return {
    cards: buildDeck(pool, pairCount, imageFor),
    pairCount,
    flipped: [],
    moves: 0,
    won: false,
    locked: false,
    startedAt: null,
  };
}

export function canFlip(state: MemoryState, uid: number): boolean {
  if (state.locked || state.won) return false;
  const card = state.cards.find((c) => c.uid === uid);
  if (!card || card.matched || !card.facedown) return false;
  if (state.flipped.length >= 2) return false;
  return !state.flipped.includes(uid);
}

export function flipCard(state: MemoryState, uid: number): MemoryState {
  if (!canFlip(state, uid)) return state;
  const cards = state.cards.map((c) =>
    c.uid === uid ? { ...c, facedown: false } : c,
  );
  const flipped = [...state.flipped, uid];
  const startedAt = state.startedAt ?? Date.now();
  if (flipped.length < 2) {
    return { ...state, cards, flipped, startedAt };
  }
  const a = cards.find((c) => c.uid === flipped[0])!;
  const b = cards.find((c) => c.uid === flipped[1])!;
  const match = a.specimen.f === b.specimen.f;
  if (match) {
    const matched = cards.map((c) =>
      c.uid === flipped[0] || c.uid === flipped[1]
        ? { ...c, matched: true, facedown: false }
        : c,
    );
    const won = matched.every((c) => c.matched);
    return {
      ...state,
      cards: matched,
      flipped: [],
      moves: state.moves + 1,
      won,
      locked: false,
      startedAt,
    };
  }
  return {
    ...state,
    cards,
    flipped,
    moves: state.moves + 1,
    locked: true,
    startedAt,
  };
}

export function hideUnmatched(state: MemoryState): MemoryState {
  if (!state.locked) return state;
  const cards = state.cards.map((c) =>
    c.matched ? c : { ...c, facedown: true },
  );
  return { ...state, cards, flipped: [], locked: false };
}

export function memoryBestKey(pairCount: number): string {
  return `prp-memory-best:${pairCount}`;
}

export interface MemoryBest {
  moves: number;
  ms: number;
}

export function loadMemoryBest(key: string): MemoryBest | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as MemoryBest) : null;
  } catch {
    return null;
  }
}

export function saveMemoryBest(key: string, record: MemoryBest): void {
  const prev = loadMemoryBest(key);
  if (
    prev &&
    (prev.moves < record.moves ||
      (prev.moves === record.moves && prev.ms <= record.ms))
  ) {
    return;
  }
  localStorage.setItem(key, JSON.stringify(record));
}
