const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rawDir = path.resolve('50_CORTES_PAULINHO/RAW');
const files = fs.readdirSync(rawDir).filter(f => f.endsWith('.mp4'));

console.log("=== ANÁLISE DE ÁUDIO DOS SHORTS RAW ===");
for (const f of files) {
  const p = path.join(rawDir, f);
  const out = execSync(`ffmpeg -i "${p}" -af "volumedetect" -vn -sn -dn -f null NUL 2>&1`, { encoding: 'utf8' });
  const meanMatch = out.match(/mean_volume:\s*(-?[\d\.]+)\s*dB/);
  const maxMatch = out.match(/max_volume:\s*(-?[\d\.]+)\s*dB/);
  console.log(`${f} -> Mean: ${meanMatch ? meanMatch[1] : 'N/A'} dB | Max: ${maxMatch ? maxMatch[1] : 'N/A'} dB`);
}
