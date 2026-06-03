export function createFooter(): HTMLElement {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <p>Art &amp; specimens from <a href="https://patternretrieval.app/" target="_blank" rel="noopener">Pattern Retrieval</a> by Adam Ilenich — fan project, not affiliated.</p>
    <p class="footer-meta">made by <span class="footer-credit">single davinci</span></p>
  `;
  return footer;
}
