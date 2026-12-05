const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const targetDir = path.resolve('50_CORTES_PAULINHO');
const rawDir = path.join(targetDir, 'RAW');
fs.mkdirSync(rawDir, { recursive: true });

// Queries altamente direcionadas para GTA 6 / GTA VI excluindo termos de RP/FiveM
const queries = [
  'paulinho o loko gta 6 -rp -complexo -cda -fivem',
  'paulinho o loko gta vi -rp -complexo -cda -fivem',
  'paulinho loko gta 6 policia -rp',
  'paulinho o loko gta 6 gameplay engraçado -rp',
  'paulinho o loko gta vi react -rp',
  'paulinho loko jogando gta 6 -rp',
  'paulinho o loko gta 6 fuga 5 estrelas -rp',
  'paulinho o loko vice city gta 6 -rp',
  'paulinho o loko gta 6 fisica carros -rp',
  'paulinho loko gta vi momentos epicos -rp'
];

console.log('Iniciando varredura qualificada de Shorts e clipes do Paulinho no GTA 6...');
const found = new Map();

// Carregar existentes
const catalogPath = path.join(targetDir, 'catalogo_paulinho_50.json');
if (fs.existsSync(catalogPath)) {
  try {
    const existing = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    for (const item of existing) {
      found.set(item.id, item);
    }
  } catch (e) {}
}

for (const q of queries) {
  if (found.size >= 50) break;
  console.log(`\nConsultando YouTube: "${q}"...`);
  try {
    const cmd = `yt-dlp "ytsearch25:${q}" --match-filter "duration <= 75 & duration >= 15" --print "%(id)s|||%(duration)s|||%(title)s|||%(view_count)s"`;
    const out = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const lines = out.split('\n').map(l => l.trim()).filter(Boolean);
    for (const l of lines) {
      const parts = l.split('|||');
      if (parts.length >= 3) {
        const id = parts[0].trim();
        const dur = parseFloat(parts[1].trim());
        const title = parts[2].trim();
        const views = parts[3] ? parseInt(parts[3].trim(), 10) : 0;

        // Filtro estrito negativo
        const tLower = title.toLowerCase();
        if (tLower.includes('complexo') || tLower.includes('cda') || tLower.includes('fivem') || tLower.includes('gta rp') || tLower.includes('roleplay')) {
          continue;
        }

        // Filtro positivo: precisa ter paulinho E (gta 6 OU gta vi OU vice city OU leonida)
        const hasPaulinho = tLower.includes('paulinho');
        const hasGta6 = tLower.includes('gta 6') || tLower.includes('gta vi') || tLower.includes('gtavi') || tLower.includes('vice city');

        if (hasPaulinho && hasGta6 && !found.has(id)) {
          found.set(id, {
            id,
            duration: dur,
            title,
            views,
            url: `https://www.youtube.com/watch?v=${id}`
          });
          console.log(`  [+] (${found.size}/50) [${dur}s | ${views.toLocaleString()} views] ${title}`);
        }
      }
      if (found.size >= 50) break;
    }
  } catch (err) {
    console.error(`Erro na query "${q}":`, err.message);
  }
}

const list = Array.from(found.values()).sort((a, b) => b.views - a.views);
fs.writeFileSync(catalogPath, JSON.stringify(list, null, 2), 'utf8');

console.log(`\n======================================================`);
console.log(`TOTAL DE CANDIDATOS DO PAULINHO NO GTA 6: ${list.length}`);
console.log(`Catálogo salvo em: ${catalogPath}`);
console.log(`======================================================\n`);
