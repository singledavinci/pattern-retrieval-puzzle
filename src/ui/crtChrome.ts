export function showWinOverlay(
  _root: HTMLElement,
  title: string,
  subtitle: string,
  imageUrl: string,
  accent: string,
  onClose: () => void,
): void {
  let overlay = document.querySelector('.win-overlay') as HTMLElement | null;
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'win-overlay';
    document.body.appendChild(overlay);
  }

  const live = document.getElementById('win-announcer');
  const announcement = `Specimen recalled! You solved ${title}. ${subtitle}`;
  if (live) live.textContent = announcement;

  overlay.innerHTML = `
    <div class="win-panel hud-frame" style="--win-phos: ${escapeAttr(accent)}">
      <div class="win-tag">▸ SPECIMEN RECALLED</div>
      <p class="win-announce" role="status">YOU WIN</p>
      <figure class="win-figure">
        <img class="win-hero" src="${escapeAttr(imageUrl)}" alt="Completed specimen: ${escapeAttr(title)}" />
      </figure>
      <h2 class="win-title">${escapeHtml(title)}</h2>
      <p class="win-sub">${escapeHtml(subtitle)}</p>
      <button type="button" class="btn primary" data-win-close>CONTINUE</button>
      <a class="win-link" href="https://patternretrieval.app/" target="_blank" rel="noopener">View on Pattern Retrieval ↗</a>
    </div>
  `;
  overlay.classList.add('on');
  document.body.classList.add('win-active');

  const hero = overlay.querySelector('.win-hero') as HTMLImageElement;
  if (hero) {
    hero.addEventListener('animationend', () => hero.classList.add('win-hero-done'), {
      once: true,
    });
  }

  overlay.querySelector('[data-win-close]')?.addEventListener('click', () => {
    overlay?.classList.remove('on');
    document.body.classList.remove('win-active');
    onClose();
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/'/g, '&#39;');
}

export function formatTime(ms: number): string {
  const sec = Math.floor(ms / 1000);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
