const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const origDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS";
const outGridDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\quadro_a_quadro";
fs.mkdirSync(outGridDir, { recursive: true });

const files = fs.readdirSync(origDir).filter(f => f.endsWith('.mp4'));

for (const file of files) {
  const base = path.basename(file, '.mp4');
  const outJpg = path.join(outGridDir, `${base}_timeline.jpg`);
  console.log('Gerando timeline para:', file);
  // Pega duração
  const probeCmd = `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${path.join(origDir, file)}"`;
  const dur = parseFloat(execSync(probeCmd).toString().trim());
  const interval = (dur / 16).toFixed(2);
  
  // Extrai 16 frames e monta mosaico 4x4
  const cmd = `ffmpeg -y -i "${path.join(origDir, file)}" -vf "select='not(mod(n\\,${Math.max(1, Math.floor(dur*30/16))}))',scale=480:270,drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='%{pts\\:hms}':x=10:y=10:fontsize=22:fontcolor=yellow:box=1:boxcolor=black@0.7,tile=4x4" -frames:v 1 -q:v 2 "${outJpg}"`;
  try {
    execSync(cmd, { stdio: 'ignore' });
    console.log(`✅ Gerado: ${base}_timeline.jpg (duração total: ${dur.toFixed(1)}s)`);
  } catch(e) {
    console.error(`❌ Erro em ${file}:`, e.message);
  }
}
