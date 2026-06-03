export class ReferenceGuide {
  private root: HTMLElement;
  private img: HTMLImageElement;
  private labelEl: HTMLElement;

  constructor(mount: HTMLElement) {
    this.root = document.createElement('aside');
    this.root.className = 'reference-guide hud-frame';
    this.root.setAttribute('aria-label', 'Solved specimen reference');
    this.root.innerHTML = `
      <div class="guide-tag">▸ TARGET RECALL</div>
      <p class="guide-hint">Match the puzzle to this specimen</p>
    `;
    this.labelEl = this.root.querySelector('.guide-tag')!;
    this.img = document.createElement('img');
    this.img.className = 'guide-img';
    this.img.alt = 'Solved puzzle reference';
    this.img.draggable = false;
    this.root.appendChild(this.img);
    mount.appendChild(this.root);
  }

  setImage(dataUrl: string, accent: string): void {
    this.img.src = dataUrl;
    this.root.style.setProperty('--guide-phos', accent);
    this.labelEl.style.color = accent;
    this.root.classList.remove('hidden');
    void this.img.offsetWidth;
    this.root.classList.add('guide-pulse');
    window.setTimeout(() => this.root.classList.remove('guide-pulse'), 700);
  }

  setCaption(name: string): void {
    this.img.alt = `Solved reference: ${name}`;
  }

  hide(): void {
    this.root.classList.add('hidden');
  }

  show(): void {
    this.root.classList.remove('hidden');
  }
}
