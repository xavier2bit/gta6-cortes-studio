const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const origDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS";
const url = "https://www.youtube.com/watch?v=dMfN68hBoc8";

const sections = [
  { id: "05", file: "05_tiroteio_raw.mp4", start: "03:29", end: "03:51" },
  { id: "06", file: "06_acidente_raw.mp4", start: "07:36", end: "07:58" },
  { id: "07", file: "07_fuga_raw.mp4", start: "25:50", end: "26:12" },
  { id: "08", file: "08_glitch_raw.mp4", start: "28:50", end: "29:12" },
  { id: "09", file: "09_npc_raw.mp4", start: "35:18", end: "35:40" },
  { id: "10", file: "10_manobra_raw.mp4", start: "39:10", end: "39:32" }
];

async function downloadClips() {
  for (const s of sections) {
    const outPath = path.join(origDir, s.file);
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 1000000) {
      console.log(`[${s.id}] Já existe: ${s.file}`);
      continue;
    }
    console.log(`\n⬇️ Baixando clipe [${s.id}] (${s.start} - ${s.end})...`);
    const cmd = `yt-dlp --download-sections "*${s.start}-${s.end}" --force-keyframes-at-cuts -f "bv*[height<=1080]+ba/b" --merge-output-format mp4 -o "${outPath}" "${url}"`;
    try {
      execSync(cmd, { stdio: 'inherit' });
      console.log(`✅ Sucesso clipe [${s.id}]`);
    } catch (e) {
      console.error(`❌ Erro no clipe [${s.id}]:`, e.message);
    }
  }
}

downloadClips().catch(console.error);
