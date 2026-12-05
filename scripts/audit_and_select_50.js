const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function probe(file) {
  const res = spawnSync('ffprobe', [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,duration',
    '-of', 'json',
    file
  ], { encoding: 'utf8' });

  if (res.status === 0 && res.stdout) {
    try {
      const data = JSON.parse(res.stdout);
      if (data.streams && data.streams[0]) {
        return data.streams[0];
      }
    } catch (e) {}
  }
  return null;
}

const folders = [
  'output',
  'GTA6_HIGHLIGHTS/05_EXPORTADOS',
  'GTA6_HIGHLIGHTS/03_CORTES_APROVADOS',
  'lives/tO2qUggzukM/cortes'
];

const found = [];
const seenNames = new Set();

for (const folder of folders) {
  const abs = path.resolve(folder);
  if (!fs.existsSync(abs)) continue;
  const files = fs.readdirSync(abs).filter(f => f.endsWith('.mp4'));
  for (const f of files) {
    const full = path.join(abs, f);
    const base = path.basename(f);
    // Avoid exact duplicate basenames across folders
    if (seenNames.has(base)) continue;
    seenNames.add(base);

    const info = probe(full);
    if (info && info.width === 1080 && info.height === 1920) {
      found.push({
        path: full,
        name: base,
        width: info.width,
        height: info.height,
        duration: parseFloat(info.duration || 0)
      });
    }
  }
}

console.log(`\n======================================================`);
console.log(`TOTAL DE VÍDEOS VERTICAIS 1080x1920 AUDITADOS: ${found.length}`);
console.log(`======================================================\n`);

found.forEach((v, i) => {
  console.log(`${String(i + 1).padStart(2, '0')}. [${v.width}x${v.height}] (${v.duration.toFixed(1)}s) ${v.name}`);
});
