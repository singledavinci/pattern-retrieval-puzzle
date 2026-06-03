export type AppRoute = 'home' | 'puzzle' | 'memory';

export function getRoute(): AppRoute {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0] ?? '';
  if (raw === 'puzzle' || raw.startsWith('puzzle/')) return 'puzzle';
  if (raw === 'memory' || raw.startsWith('memory/')) return 'memory';
  return 'home';
}

export function routeParams(): URLSearchParams {
  const hash = location.hash;
  const q = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
  return new URLSearchParams(q || location.search);
}

export function navigate(route: AppRoute, params?: URLSearchParams): void {
  const qs = params?.toString();
  const suffix = qs ? `?${qs}` : '';
  if (route === 'home') {
    location.hash = '#/';
  } else {
    location.hash = `#/${route}${suffix}`;
  }
}

export function homeUrl(): string {
  return `${import.meta.env.BASE_URL}#/`;
}
