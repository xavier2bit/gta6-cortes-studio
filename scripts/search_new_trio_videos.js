const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BLACKLIST_IDS = new Set([
  'cxuF5siTUQw', 'X2rtbJJEvVE', '6IxKrzGPKek', 'OIeLbmyraRQ',
  'kVy8zSfuRc0', 'lfqmnrTEu_4', 'tO2qUggzukM', 'dMfN68hBoc8',
  'Dbrak7IDijk', 'fGWCFvVNKN4', 'jhCo54PMFmw', 'NfSAEqgfFPI', 'xM9zoUmEcBY'
]);

const queries = [
  // Sidão do Game
  { creator: 'Sidão Games', q: 'sidao do game gta 6' },
  { creator: 'Sidão Games', q: 'sidao games gta vi' },
  { creator: 'Sidão Games', q: 'sidao games gta 6 shorts' },
  // Davy Jones
  { creator: 'Davy Jones', q: 'gameplayrj gta 6' },
  { creator: 'Davy Jones', q: 'davy jones gta 6' },
  { creator: 'Davy Jones', q: 'davy jones gta vi shorts' },
  // Paulinho o LOKO (novos)
  { creator: 'Paulinho o Loko', q: 'paulinho o loko gta 6 novo' },
  { creator: 'Paulinho o Loko', q: 'paulinho loko reagindo gta 6' },
  { creator: 'Paulinho o Loko', q: 'paulinho o loko gta 6 clipes' }
];

console.log('=== BUSCA POR NOVOS VÍDEOS: PAULINHO, SIDÃO E DAVY JONES (GTA 6) ===\n');

const results = [];
const seenIds = new Set(BLACKLIST_IDS);

for (const item of queries) {
  console.log(`Buscando [${item.creator}]: "${item.q}"...`);
  const args = [
    `ytsearch10:${item.q}`,
    '--print', '%(id)s|||%(title)s|||%(duration)s|||%(upload_date)s|||%(view_count)s|||%(uploader)s',
    '--no-warnings',
    '--ignore-errors'
  ];

  const res = spawnSync('yt-dlp', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  if (res.status === 0 && res.stdout) {
    const lines = res.stdout.split('\n').map(l => l.trim()).filter(Boolean);
    for (const l of lines) {
      const parts = l.split('|||');
      if (parts.length >= 6) {
        const id = parts[0].trim();
        const title = parts[1].trim();
        const dur = parseFloat(parts[2].trim()) || 0;
        const uploadDate = parts[3].trim();
        const views = parts[4] && parts[4] !== 'NA' ? parseInt(parts[4].trim(), 10) : 0;
        const uploader = parts[5].trim();

        if (seenIds.has(id)) continue;

        const tLower = title.toLowerCase();
        // Excluir RP/FiveM
        if (tLower.includes('complexo') || tLower.includes('cda') || tLower.includes('fivem') || tLower.includes('gta rp') || tLower.includes('roleplay')) {
          continue;
        }

        // Deve ter relação com GTA 6 / GTA VI
        const isGta6 = tLower.includes('gta 6') || tLower.includes('gta vi') || tLower.includes('gtavi') || tLower.includes('vice city');
        if (!isGta6) continue;

        seenIds.add(id);
        const entry = {
          creator: item.creator,
          id,
          title,
          duration: dur,
          uploadDate,
          views,
          uploader,
          url: `https://www.youtube.com/watch?v=${id}`
        };
        results.push(entry);
        console.log(`  + [${item.creator}] (${Math.round(dur)}s | ${uploadDate || 'N/A'}) ${title}`);
      }
    }
  }
}

const outputPath = path.resolve('cortes terça dia 24/RAW/novos_candidatos_trio.json');
fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), 'utf8');

console.log(`\n======================================================`);
console.log(`TOTAL DE VÍDEOS INÉDITOS ENCONTRADOS: ${results.length}`);
console.log(`Arquivo salvo em: ${outputPath}`);
console.log(`======================================================\n`);
