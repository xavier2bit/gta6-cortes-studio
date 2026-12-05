const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const origDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS";
const inspectDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\inspecao_10_cortes";
fs.mkdirSync(inspectDir, { recursive: true });

const clips = [
  { id: "01", file: "01_guindaste_raw.mp4" },
  { id: "02", file: "02_pedagio_raw.mp4" },
  { id: "03", file: "03_policia_raw.mp4" },
  { id: "04", file: "04_motoqueiro_raw.mp4" },
  { id: "05", file: "05_tiroteio_raw.mp4" },
  { id: "06", file: "06_acidente_raw.mp4" },
  { id: "07", file: "07_fuga_raw.mp4" },
  { id: "08", file: "08_glitch_raw.mp4" },
  { id: "09", file: "09_npc_raw.mp4" },
  { id: "10", file: "10_manobra_raw.mp4" }
];

const timestamps = [2, 6, 11, 16, 20];

for (const c of clips) {
  const videoPath = path.join(origDir, c.file);
  if (!fs.existsSync(videoPath)) {
    console.error(`Missing: ${videoPath}`);
    continue;
  }
  for (const t of timestamps) {
    const outImg = path.join(inspectDir, `clip${c.id}_f${String(t).padStart(2, '0')}.jpg`);
    const cmd = `ffmpeg -y -ss ${t} -i "${videoPath}" -vframes 1 -q:v 2 "${outImg}"`;
    try {
      execSync(cmd, { stdio: 'ignore' });
    } catch (e) {}
  }
  console.log(`Frames extraídos para clipe ${c.id}`);
}
console.log('Extração concluída!');
