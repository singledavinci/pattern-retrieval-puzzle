import type { FamilyFilter, Specimen, SpecimenManifest } from '../types/specimen.ts';

let cache: SpecimenManifest | null = null;

export async function loadManifest(): Promise<SpecimenManifest> {
  if (cache) return cache;
  const url = `${import.meta.env.BASE_URL}specimens.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to load specimens.json');
  cache = (await res.json()) as SpecimenManifest;
  return cache;
}

export function phosphorColor(
  manifest: SpecimenManifest,
  specimen: Specimen,
): string {
  return manifest.colorHex[specimen.c] ?? specimen.p ?? '#7ee07e';
}

export function displayName(
  manifest: SpecimenManifest,
  specimen: Specimen,
): string {
  return manifest.names[specimen.f] ?? specimen.t ?? specimen.s ?? specimen.f;
}

export function labelChar(specimen: Specimen): string {
  if (specimen.s === ' ') return '␣';
  return specimen.s || '?';
}

export function filterSpecimens(
  data: Specimen[],
  filter: FamilyFilter,
  query: string,
): Specimen[] {
  let list = data;
  if (filter === 'dense') list = list.filter((d) => d.dense);
  else if (filter !== 'all') list = list.filter((d) => d.c === filter && !d.dense);

  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((d) => {
    const s = (d.s || '').toLowerCase();
    const t = (d.t || '').toLowerCase();
    const m = (d.m || '').toLowerCase();
    const f = d.f.toLowerCase();
    return s.includes(q) || t.includes(q) || m.includes(q) || f.includes(q);
  });
}

export function dailySpecimenIndex(data: Specimen[], date = new Date()): number {
  const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % data.length;
}

export function findSpecimenById(
  data: Specimen[],
  id: string | null,
): Specimen | undefined {
  if (!id) return undefined;
  return data.find((d) => d.f === id || d.f.replace(/\.html$/, '') === id);
}
