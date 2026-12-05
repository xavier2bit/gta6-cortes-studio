const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const targetDir = path.resolve('50_CORTES_PAULINHO');
const rawDir = path.join(targetDir, 'RAW');
fs.mkdirSync(rawDir, { recursive: true });

const queries = [
  'paulinho o loko gta 6 shorts',
  'paulinho o loko gta vi shorts',
  'paulinho loko gta 6 shorts',
  'paulinho o loko gta 6 momentos shorts',
  'paulinho o loko gta 6 policia shorts',
  'paulinho o loko gta 6 engraçado shorts',
  'paulinho loko gta 6 zueira shorts',
  'paulinho o loko gta 6 melhores momentos shorts',
  'paulinho o loko gta 6 batida shorts',
  'paulinho o loko gta 6 fuga shorts',
  'paulinho o loko gta 6 assalto shorts',
  'paulinho loko gta 6 gameplay shorts'
];

const found = new Map();

for (const q of queries) {
  if (found.size >= 50) break;
  console.log(`Buscando: "${q}"...`);
  try {
    const cmd = `yt-dlp "ytsearch15:${q}" --match-filter "duration <= 60 & duration >= 15" --print "%(id)s|||%(duration)s|||%(title)s"`;
    const out = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const lines = out.split('\n').map(l => l.trim()).filter(Boolean);
    for (const l of lines) {
      const parts = l.split('|||');
      if (parts.length >= 3) {
        const id = parts[0].trim();
        const dur = parseFloat(parts[1].trim());
        const title = parts[2].trim();
        if (!found.has(id)) {
          found.set(id, {
            id,
            duration: dur,
            title,
            url: `https://www.youtube.com/shorts/${id}`
          });
          console.log(`  + [${found.size}/50] (${dur}s) ${title}`);
        }
      }
      if (found.size >= 50) break;
    }
  } catch (e) {
    // ignore query failure
  }
}

const list = Array.from(found.values());
const catalogPath = path.join(targetDir, 'candidatos_paulinho_50.json');
fs.writeFileSync(catalogPath, JSON.stringify(list, null, 2), 'utf8');

console.log(`\n======================================================`);
console.log(`TOTAL DE SHORTS MINERADOS: ${list.length}`);
console.log(`Arquivo salvo em: ${catalogPath}`);
console.log(`======================================================\n`);
