import { RENDER_SIZE } from '../render/patternRenderer.ts';

export interface TileSlice {
  index: number;
  row: number;
  col: number;
  dataUrl: string;
  isEmpty: boolean;
}

export function sliceImageIntoTiles(
  source: HTMLCanvasElement,
  gridSize: number,
  slideMode: boolean,
): TileSlice[] {
  const n = gridSize;
  const tilePx = Math.floor(RENDER_SIZE / n);
  const slices: TileSlice[] = [];
  const emptyIndex = slideMode ? n * n - 1 : -1;

  for (let i = 0; i < n * n; i++) {
    const row = Math.floor(i / n);
    const col = i % n;
    const isEmpty = slideMode && i === emptyIndex;
    const tile = document.createElement('canvas');
    tile.width = tilePx;
    tile.height = tilePx;
    const ctx = tile.getContext('2d');
    if (ctx && !isEmpty) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        source,
        col * tilePx,
        row * tilePx,
        tilePx,
        tilePx,
        0,
        0,
        tilePx,
        tilePx,
      );
    }
    slices.push({
      index: i,
      row,
      col,
      dataUrl: isEmpty ? '' : tile.toDataURL('image/png'),
      isEmpty,
    });
  }
  return slices;
}
