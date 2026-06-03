const { writeFileSync, mkdirSync, readFileSync } = require('fs');
const { join } = require('path');

const root = join(__dirname, '..');
const outPath = join(root, 'public', 'specimens.json');
const cachePath = join(root, '.cache-index.html');

async function loadHtml() {
  if (process.env.SPECIMEN_SOURCE) {
    const res = await fetch(process.env.SPECIMEN_SOURCE);
    if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
    return res.text();
  }
  try {
    const res = await fetch('https://patternretrieval.app/');
    if (res.ok) return res.text();
  } catch (_) {}
  return readFileSync(cachePath, 'utf8');
}

function sliceConst(html, name, next) {
  const marker = `const ${name} = `;
  const start = html.indexOf(marker);
  if (start < 0) throw new Error(`Missing ${name}`);
  const bodyStart = start + marker.length;
  const nextMarker = `const ${next} = `;
  const end = html.indexOf(nextMarker, bodyStart);
  return html.slice(bodyStart, end).trim().replace(/;\s*$/, '');
}

(async () => {
  const html = await loadHtml();
  const payload = {
    syncedAt: new Date().toISOString(),
    source: 'https://patternretrieval.app/',
    colorHex: JSON.parse(sliceConst(html, 'COLORHEX', 'NAMES')),
    names: JSON.parse(sliceConst(html, 'NAMES', 'phosOf')),
    data: JSON.parse(sliceConst(html, 'DATA', 'COLORHEX')),
  };
  mkdirSync(join(root, 'public'), { recursive: true });
  writeFileSync(outPath, JSON.stringify(payload));
  console.log('Wrote', payload.data.length, 'specimens to', outPath);
})();
