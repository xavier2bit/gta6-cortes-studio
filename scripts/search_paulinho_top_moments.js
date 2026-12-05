const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const targetDir = path.resolve('50_CORTES_PAULINHO');
fs.mkdirSync(targetDir, { recursive: true });

// Consultas limpas sem traços na CLI
const queries = [
  'paulinho o loko gta 6',
  'paulinho o loko gta vi',
  'paulinho o loko gta 6 momentos',
  'paulinho o loko gta vi melhores momentos',
  'paulinho o loko gta 6 policia',
  'paulinho o loko gta 6 react',
  'paulinho o loko gta 6 zoeira',
  'paulinho o loko gta 6 engraçado',
  'paulinho loko jogando gta 6'
];

console.log('=== BUSCA POR MOMENTOS MAIS ASSISTIDOS: PAULINHO O LOKO (GTA 6) ===');
const candidates = new Map();

for (const q of queries) {
  console.log(`\nConsultando: "${q}"...`);
  const args = [
    `ytsearch25:${q}`,
    '--print', '%(id)s|||%(view_count)s|||%(duration)s|||%(title)s',
    '--no-warnings',
    '--ignore-errors'
  ];

  const res = spawnSync('yt-dlp', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  if (res.status === 0 && res.stdout) {
    const lines = res.stdout.split('\n').map(l => l.trim()).filter(Boolean);
    for (const l of lines) {
      const parts = l.split('|||');
      if (parts.length >= 4) {
        const id = parts[0].trim();
        const views = parts[1] && parts[1] !== 'NA' ? parseInt(parts[1].trim(), 10) : 0;
        const dur = parts[2] && parts[2] !== 'NA' ? parseFloat(parts[2].trim()) : 0;
        const title = parts[3].trim();

        const tLower = title.toLowerCase();
        // Filtro estrito: excluir termos de RP/FiveM
        if (tLower.includes('complexo') || tLower.includes('cda') || tLower.includes('fivem') || tLower.includes('gta rp') || tLower.includes('roleplay') || tLower.includes('cidade alta')) {
          continue;
        }

        // Filtro positivo: GTA 6 / GTA VI
        const isGta6 = tLower.includes('gta 6') || tLower.includes('gta vi') || tLower.includes('gtavi') || tLower.includes('vice city');
        const isPaulinho = tLower.includes('paulinho');

        if (isGta6 && isPaulinho && !candidates.has(id)) {
          candidates.set(id, {
            id,
            title,
            views,
            duration: dur,
            url: `https://www.youtube.com/watch?v=${id}`
          });
          console.log(`  + [${views.toLocaleString()} views | ${Math.round(dur)}s] ${title}`);
        }
      }
    }
  } else {
    console.log(`  Nenhum resultado ou erro ao consultar "${q}"`);
  }
}

const sorted = Array.from(candidates.values()).sort((a, b) => b.views - a.views);
const outputPath = path.join(targetDir, 'top_moments_paulinho_youtube.json');
fs.writeFileSync(outputPath, JSON.stringify(sorted, null, 2), 'utf8');

console.log(`\n======================================================`);
console.log(`TOTAL DE MOMENTOS ENCONTRADOS: ${sorted.length}`);
console.log(`TOP 10 MAIS ASSISTIDOS:`);
sorted.slice(0, 10).forEach((v, idx) => {
  console.log(`  ${idx + 1}. [${v.views.toLocaleString()} views] (${Math.round(v.duration)}s) ${v.title}`);
});
console.log(`Salvo em: ${outputPath}`);
console.log(`======================================================\n`);
