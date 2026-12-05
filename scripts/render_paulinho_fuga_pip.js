const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');
const { buildAssSubtitles } = require('../lib/subtitle_builder');

const TRANSCRICAO = require('../lives/cxuF5siTUQw/transcricao.json');

const OUTPUT_DIR = path.resolve('output');
const TEMP_DIR = path.resolve('temp');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });

function runCmd(bin, args) {
  console.log(`[CMD] ${path.basename(bin)} ${args.slice(0, 6).join(' ')}...`);
  const res = spawnSync(bin, args, { maxBuffer: 100 * 1024 * 1024 });
  if (res.status !== 0) {
    const err = res.stderr ? res.stderr.toString() : '';
    throw new Error(`Command failed (code ${res.status}): ${err.slice(-1000)}`);
  }
  return res;
}

function generateAssForPaulinho(clipStartGlobal, clipDuration, outputPath) {
  const clipEndGlobal = clipStartGlobal + clipDuration;
  const matching = TRANSCRICAO.frases.filter(f => f.e >= clipStartGlobal && f.s <= clipEndGlobal);

  const segments = matching.map(f => {
    const words = f.t.trim().split(/\s+/).filter(Boolean);
    const dur = Math.max(0.4, f.e - f.s);
    const wordDur = dur / words.length;
    return {
      words: words.map((w, i) => ({
        word: w.replace(/[\[\]]/g, ''),
        startMs: Math.round((Math.max(clipStartGlobal, f.s) + i * wordDur) * 1000),
        endMs: Math.round((Math.max(clipStartGlobal, f.s) + (i + 1) * wordDur) * 1000)
      }))
    };
  });

  return buildAssSubtitles(segments, clipStartGlobal, clipDuration, outputPath, {
    marginV: 180,
    fontSize: 78,
    fontName: 'Bebas Neue',
    baseColor: '&H00FFFFFF&',
    outlineColor: '&H00000000&',
    outlineWidth: 7
  });
}

function createPipFrameSvg(w, h, outputPath) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="neonBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF2A85" />
      <stop offset="50%" stop-color="#FF7B00" />
      <stop offset="100%" stop-color="#00F0FF" />
    </linearGradient>
    <filter id="pipGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  <rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="22" ry="22" fill="none" stroke="url(#neonBorder)" stroke-width="5" filter="url(#pipGlow)" />
</svg>`;
  fs.writeFileSync(outputPath, svg, 'utf8');
  return outputPath;
}

function main() {
  console.log('======================================================');
  console.log('GTA VI CORTES STUDIO: RENDER PAULINHO FUGA (SCORE 115)');
  console.log('======================================================');

  const inputVideo = path.resolve('lives/cxuF5siTUQw/trechos/momento_01_fuga.webm');
  const outputFile = path.join(OUTPUT_DIR, 'paulinho_corte_02_fuga_pip.mp4');
  const startSec = 0.5;
  const duration = 51.5;

  // Subtitles ASS
  const assPath = path.join(TEMP_DIR, 'sub_paulinho_fuga.ass');
  generateAssForPaulinho(11026.5, duration, assPath);

  // PiP Border Frame SVG
  const pipW = 320;
  const pipH = 420;
  const pipFrameSvg = path.join(TEMP_DIR, 'pip_frame_fuga.svg');
  createPipFrameSvg(pipW, pipH, pipFrameSvg);

  // Header Pill
  const headerPillPng = path.resolve('assets/brand/processed/header_pill_clean.png');

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

  const filter = `
    [0:v]crop=405:720:437:0,scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base];
    [0:v]crop=230:320:10:10,scale=${pipW}:${pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled];
    [cam_scaled][1:v]overlay=0:0[cam_with_border];
    [game_base][cam_with_border]overlay=720:110[with_pip];
    [with_pip][2:v]overlay=(W-w)/2:25[with_header];
    [with_header]subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  runCmd(config.bin.ffmpeg, [
    '-ss', String(startSec),
    '-i', inputVideo,
    '-i', pipFrameSvg,
    '-i', headerPillPng,
    '-filter_complex', filter,
    '-map', '[v_out]',
    '-map', '[a_out]',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '19',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-pix_fmt', 'yuv420p',
    '-t', String(duration),
    '-y',
    outputFile
  ]);

  console.log(`[QA] Gerando contact sheet para ${path.basename(outputFile)}...`);
  const sheetPath = path.join(OUTPUT_DIR, 'paulinho_corte_02_pip-conferir.jpg');
  runCmd(config.bin.ffmpeg, [
    '-i', outputFile,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    sheetPath
  ]);

  const copyPath = path.join(OUTPUT_DIR, 'paulinho_corte_02-copy.txt');
  const copyContent = `TITULO: Paulinho o LOKO na Fuga Mais Maluca do GTA 6! 💀🚨
FORMATO: Modelo A (Fullscreen 9:16 + PiP Neon - Paulinho o LOKO)
HOOK (0.0s): SAI DA RUA RAPAZ! VAZA MALUCO! 🚨💥
DURACAO: 51s
CANAL: @ggnochat (GG NO CHAT)

LEGENDA DO POST:
Paulinho o LOKO tentando fugir da polícia no GTA 6 atropelando todo mundo e tomando tiro de fuzil! "O cara sentou o aço meu amigo!" 😂🚔💥

HASHTAGS:
#gta6 #paulinhooloko #gtavi #cortes #fuga #policia #humor #games #ggnochat #shorts #reels #tiktok

MOTIVO EDITORIAL:
Momento #1 ranqueado da live de 7h (Score 115): Adrenalina máxima, tiroteio intenso, gritaria e o humor inconfundível do Paulinho.
`;
  fs.writeFileSync(copyPath, copyContent, 'utf8');

  console.log('\n>>> CORTE 02 (FUGA PAULINHO) RENDERIZADO COM SUCESSO!');
}

main();
