const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const origDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS";
const outDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\timeline_detalhada";
fs.mkdirSync(outDir, { recursive: true });

const clips = [
  "01_guindaste_raw.mp4",
  "02_pedagio_raw.mp4",
  "03_policia_raw.mp4",
  "04_motoqueiro_raw.mp4",
  "05_tiroteio_raw.mp4",
  "06_acidente_raw.mp4",
  "07_fuga_raw.mp4",
  "08_glitch_raw.mp4",
  "09_npc_raw.mp4",
  "10_manobra_raw.mp4"
];

for (const f of clips) {
  const p = path.join(origDir, f);
  const dur = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${p}"`).toString().trim());
  const fpsStr = execSync(`ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of default=noprint_wrappers=1:nokey=1 "${p}"`).toString().trim();
  console.log(`\n========================================`);
  console.log(`VÍDEO: ${f} | Duração: ${dur.toFixed(2)}s | FPS: ${fpsStr}`);
  
  const clipFolder = path.join(outDir, path.basename(f, '.mp4'));
  fs.mkdirSync(clipFolder, { recursive: true });

  // Extrai 1 frame a cada 1 segundo
  for (let s = 0; s < Math.floor(dur); s += 1) {
    const frameFile = path.join(clipFolder, `sec_${String(s).padStart(2, '0')}.jpg`);
    if (!fs.existsSync(frameFile)) {
      execSync(`ffmpeg -y -ss ${s} -i "${p}" -vframes 1 -vf "drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='%{pts\\:hms}':x=10:y=10:fontsize=28:fontcolor=yellow:box=1:boxcolor=black@0.7" -q:v 3 "${frameFile}"`, { stdio: 'ignore' });
    }
  }
  console.log(`Frames extraídos a cada 1 segundo em: ${clipFolder}`);
}
