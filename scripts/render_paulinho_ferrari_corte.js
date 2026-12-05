const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');
const { getTextPath } = require('../lib/svg_text');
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
    marginV: 170,
    fontSize: 78,
    fontName: 'Bebas Neue',
    baseColor: '&H00FFFFFF&',
    outlineColor: '&H00000000&',
    outlineWidth: 7
  });
}

function createTopHeader(badgeText, hookText, outputPath) {
  const badge = getTextPath(badgeText.toUpperCase(), 155, 68, 28, 'bebas', { align: 'center' });
  const hook = getTextPath(hookText.toUpperCase(), 640, 71, 30, 'bebas', { align: 'center' });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="150" viewBox="0 0 1080 150">
  <defs>
    <linearGradient id="neonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF2A85" />
      <stop offset="35%" stop-color="#FF7B00" />
      <stop offset="70%" stop-color="#A000FF" />
      <stop offset="100%" stop-color="#00F0FF" />
    </linearGradient>
    <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  <g filter="url(#neonGlow)">
    <rect x="40" y="10" width="1000" height="96" rx="20" fill="#0C0714" fill-opacity="0.95" stroke="url(#neonGrad)" stroke-width="2.5"/>
    <rect x="65" y="24" width="180" height="66" rx="14" fill="#FF2A85" />
    <path d="${badge.pathData}" fill="#FFFFFF" />
    <path d="${hook.pathData}" fill="#FFFFFF" />
  </g>
</svg>`;
  fs.writeFileSync(outputPath, svg, 'utf8');
  return outputPath;
}

function main() {
  console.log('======================================================');
  console.log('GTA VI CORTES STUDIO: RENDERIZANDO CORTE PAULINHO O LOKO (FERRARI)');
  console.log('======================================================');

  const inputVideo = path.resolve('lives/cxuF5siTUQw/trechos/teste_ferrari.mp4.webm');
  const outputFile = path.join(OUTPUT_DIR, 'paulinho_corte_01_ferrari.mp4');
  const startSec = 2.0; // 9467s - 9465s
  const duration = 52.0;

  // Subtitles
  const assPath = path.join(TEMP_DIR, 'sub_paulinho_01.ass');
  generateAssForPaulinho(9467.0, duration, assPath);

  // Top header
  const headerSvg = path.join(TEMP_DIR, 'header_paulinho_01.svg');
  createTopHeader('GG NO CHAT', 'PRIMEIRA FERRARI NO GTA 6 E BATEU! 🏎️💥', headerSvg);

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

  // Filter:
  // Paulinho webcam is at x=10, y=10, w=230, h=320!
  // Top: Paulinho centered in 1080x600 with blurred flanks
  // Bottom: Grotti Itali RSX (Ferrari) in 1080x1320
  const filter = `
    [0:v]crop=230:320:10:10[cam];
    [cam]split=2[cam_fg][cam_bg];
    [cam_bg]scale=1080:600:flags=lanczos,boxblur=30:5[bg_blur];
    [cam_fg]scale=600:600:force_original_aspect_ratio=decrease,unsharp=3:3:0.5:3:3:0.0[fg_fit];
    [bg_blur][fg_fit]overlay=(W-w)/2:(H-h)/2[top_half];
    [0:v]crop=720:720:360:0,scale=1080:1320:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[bottom_half];
    [top_half][bottom_half]vstack=inputs=2[stacked];
    [stacked][1:v]overlay=0:20[with_hdr];
    [with_hdr]drawbox=y=598:w=1080:h=4:color=#FF2A85:t=fill,drawbox=y=600:w=1080:h=2:color=#00F0FF:t=fill,subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  runCmd(config.bin.ffmpeg, [
    '-ss', String(startSec),
    '-i', inputVideo,
    '-i', headerSvg,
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
  const sheetPath = path.join(OUTPUT_DIR, 'paulinho_corte_01-conferir.jpg');
  runCmd(config.bin.ffmpeg, [
    '-i', outputFile,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    sheetPath
  ]);

  const copyPath = path.join(OUTPUT_DIR, 'paulinho_corte_01-copy.txt');
  const copyContent = `TITULO: Primeira Ferrari no GTA 6 e Bateu!
FORMATO: Modelo A (Reaction Stack 30/70 - Paulinho o LOKO)
HOOK (0.0s): PRIMEIRA FERRARI NO GTA 6 E BATEU! 🏎️💥
DURACAO: ${duration}s
CANAL: @ggnochat (GG NO CHAT)

LEGENDA DO POST:
Paulinho o LOKO roubou a primeira Ferrari (Grotti Itali RSX) no GTA 6 e nem 10 segundos depois conseguiu capotar o carro! 😂🏎️💨

HASHTAGS:
#gta6 #paulinhooloko #ferrari #gtavi #cortes #games #humor #ggnochat

MOTIVO EDITORIAL:
Momento de pico de humor e adrenalina: Paulinho empolgado com a velocidade do supercarro em Vice City e batendo violentamente no guard rail.
`;
  fs.writeFileSync(copyPath, copyContent, 'utf8');

  console.log('\n>>> CORTE DE PAULINHO O LOKO RENDERIZADO COM SUCESSO!');
}

main();
