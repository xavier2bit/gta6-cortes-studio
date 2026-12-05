const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rawDir = path.resolve('50_CORTES_PAULINHO/RAW');
const auditDir = path.resolve('50_CORTES_PAULINHO/AUDIT');
fs.mkdirSync(auditDir, { recursive: true });

const files = fs.readdirSync(rawDir).filter(f => f.endsWith('.mp4'));
for (const f of files) {
  const p = path.join(rawDir, f);
  const outJpg = path.join(auditDir, f.replace('.mp4', '_frame.jpg'));
  try {
    execSync(`ffmpeg -y -ss 00:00:05 -i "${p}" -vframes 1 -q:v 2 "${outJpg}"`, { stdio: 'ignore' });
    console.log(`Extraído frame de: ${f} -> ${path.basename(outJpg)}`);
  } catch (e) {
    console.error(`Erro ao extrair frame de ${f}: ${e.message}`);
  }
}
