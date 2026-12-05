const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const baseDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\timeline_detalhada";
const outOverviewDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\timeline_overviews";
fs.mkdirSync(outOverviewDir, { recursive: true });

const folders = fs.readdirSync(baseDir).filter(f => fs.statSync(path.join(baseDir, f)).isDirectory());

for (const folder of folders) {
  const folderPath = path.join(baseDir, folder);
  const frames = fs.readdirSync(folderPath).filter(f => f.endsWith('.jpg')).sort();
  // seleciona 12 frames uniformes (ex: 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, dur-1)
  const step = Math.max(1, Math.floor(frames.length / 12));
  const selected = [];
  for (let i = 0; i < frames.length && selected.length < 12; i += step) {
    selected.push(path.join(folderPath, frames[i]));
  }
  
  // Cria lista de inputs para montar um grid 4x3
  const outGrid = path.join(outOverviewDir, `${folder}_grid12.jpg`);
  
  // monta via ffmpeg
  const inputArgs = selected.map(f => `-i "${f}"`).join(' ');
  const filterArgs = `-filter_complex "nullsrc=size=1920x1080 [base]; ` +
    selected.map((_, i) => `[${i}:v] setpts=PTS-STARTPTS, scale=480:270 [v${i}];`).join(' ') +
    `[base][v0] overlay=shortest=1:x=0:y=0 [b1]; [b1][v1] overlay=x=480:y=0 [b2]; [b2][v2] overlay=x=960:y=0 [b3]; [b3][v3] overlay=x=1440:y=0 [b4]; ` +
    `[b4][v4] overlay=x=0:y=270 [b5]; [b5][v5] overlay=x=480:y=270 [b6]; [b6][v6] overlay=x=960:y=270 [b7]; [b7][v7] overlay=x=1440:y=270 [b8]; ` +
    `[b8][v8] overlay=x=0:y=540 [b9]; [b9][v9] overlay=x=480:y=540 [b10]; [b10][v10] overlay=x=960:y=540 [b11]; [b11][v11] overlay=x=1440:y=540" -frames:v 1 -q:v 2 "${outGrid}"`;
  
  try {
    execSync(`ffmpeg -y ${inputArgs} ${filterArgs}`, { stdio: 'ignore' });
    console.log(`✅ Grid gerado para ${folder}`);
  } catch(e) {
    console.error(`Erro em ${folder}:`, e.message);
  }
}
