export type PhosphorFamily =
  | 'green'
  | 'red'
  | 'yellow'
  | 'purple'
  | 'orange'
  | 'grey';

export interface Specimen {
  f: string;
  s: string;
  c: PhosphorFamily;
  p?: string;
  t?: string;
  m?: string;
  r: string[];
  gr: number;
  gc: number;
  cat?: string;
  dense?: boolean;
  hud?: boolean;
}

export interface SpecimenManifest {
  syncedAt: string;
  source: string;
  colorHex: Record<PhosphorFamily, string>;
  names: Record<string, string>;
  data: Specimen[];
}

export type PuzzleMode = 'slide' | 'swap';
export type FamilyFilter =
  | 'all'
  | 'dense'
  | 'green'
  | 'red'
  | 'yellow'
  | 'purple'
  | 'orange'
  | 'grey';
