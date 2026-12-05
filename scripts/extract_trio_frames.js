const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const rawDir = path.resolve('cortes terça dia 24/RAW');
const tempDir = path.resolve('cortes terça dia 24/TEMP');
fs.mkdirSync(tempDir, { recursive: true });

const files = [
  'paulinho_doidao_vice_city.mp4',
  'paulinho_policial_jacares.mp4',
  'sidao_fisica_realista.mp4',
  'sidao_gta6_vs_gta5.mp4',
  'davy_todo_perdido.mp4',
  'davy_opiniao_gta6.mp4'
];

for (const f of files) {
  const p = path.join(rawDir, f);
  const outJpg = path.join(tempDir, f.replace('.mp4', '_frame.jpg'));
  try {
    execSync(`ffmpeg -y -ss 00:00:10 -i "${p}" -vframes 1 -q:v 2 "${outJpg}"`, { stdio: 'ignore' });
    console.log(`Extraído frame: ${f} -> ${path.basename(outJpg)}`);
  } catch (e) {
    console.error(`Erro ao extrair frame de ${f}: ${e.message}`);
  }
}
