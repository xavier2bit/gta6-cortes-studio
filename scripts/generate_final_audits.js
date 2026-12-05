const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const exportDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS";
const auditDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\auditoria_final_masters";
fs.mkdirSync(auditDir, { recursive: true });

const masters = [
  "01_elrubius_guindaste_clean.mp4",
  "02_jerma_pedagio_clean.mp4",
  "03_peanut_policia_clean.mp4",
  "04_peanut_moto_taxi_clean.mp4",
  "05_lucia_shehulk_clean.mp4",
  "06_vegetta_cachorros_clean.mp4",
  "07_milu_urso_clean.mp4",
  "08_caseoh_tubarao_clean.mp4",
  "09_abdi_viaduto_clean.mp4",
  "10_speed_fogo_clean.mp4"
];

for (const m of masters) {
  const p = path.join(exportDir, m);
  const dur = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${p}"`).toString().trim());
  const tMid = (dur / 2).toFixed(1);
  const outJpg = path.join(auditDir, `${path.basename(m, '.mp4')}_conferir.jpg`);
  
  // Extrai 4 frames ao longo do clipe e monta um mosaico 2x2 do corte final vertical 1080x1920
  const cmd = `ffmpeg -y -i "${p}" -vf "select='not(mod(n\\,${Math.max(1, Math.floor(dur*30/4))}))',scale=360:640,tile=2x2" -frames:v 1 -q:v 2 "${outJpg}"`;
  try {
    execSync(cmd, { stdio: 'ignore' });
    console.log(`✅ Audit sheet gerada para ${m} (${dur.toFixed(1)}s)`);
  } catch(e) {
    console.error(`Erro em ${m}:`, e.message);
  }
}
