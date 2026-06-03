import {
  corruptState,
  gridToState,
  renderPattern,
  stepRecall,
} from '../render/patternRenderer.ts';
import type { Specimen } from '../types/specimen.ts';

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export async function hopfieldShuffleIntro(
  canvas: HTMLCanvasElement,
  specimen: Specimen,
  phos: string,
): Promise<void> {
  if (prefersReducedMotion()) {
    renderPattern(canvas, specimen, phos);
    return;
  }

  const { R, C, A } = gridToState(specimen);
  let state = A.slice();
  renderPattern(canvas, specimen, phos, state);

  await delay(400);
  state = corruptState(A);
  renderPattern(canvas, specimen, phos, state);
  await delay(500);

  for (let t = 0; t < 8; t++) {
    stepRecall(A, state, t, R, C);
    renderPattern(canvas, specimen, phos, state);
    await delay(90);
  }
  await delay(200);
  renderPattern(canvas, specimen, phos, A);
}

export async function hopfieldWinPulse(
  canvas: HTMLCanvasElement,
  specimen: Specimen,
  phos: string,
): Promise<void> {
  if (prefersReducedMotion()) return;
  const { R, C, A } = gridToState(specimen);
  let state = corruptState(A, 0.12);
  for (let t = 0; t < 6; t++) {
    stepRecall(A, state, t, R, C);
    renderPattern(canvas, specimen, phos, state);
    await delay(70);
  }
  renderPattern(canvas, specimen, phos, A);
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
