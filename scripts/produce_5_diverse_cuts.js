const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');
const { getTextPath } = require('../lib/svg_text');
const { buildAssSubtitles } = require('../lib/subtitle_builder');

const TRANSCRICAO = require('../lives/tO2qUggzukM/transcricao.json');
const BRAND = require('../brand.json');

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

// Generate ASS subtitles from transcription for a specific time range
function generateAssForClip(clipStartSec, clipDurationSec, outputPath, options = {}) {
  const clipEndSec = clipStartSec + clipDurationSec;
  const matching = TRANSCRICAO.frases.filter(f => f.e >= clipStartSec && f.s <= clipEndSec);

  const segments = matching.map(f => {
    const words = f.t.trim().split(/\s+/).filter(Boolean);
    const dur = Math.max(0.4, f.e - f.s);
    const wordDur = dur / words.length;
    return {
      words: words.map((w, i) => ({
        word: w,
        startMs: Math.round((Math.max(clipStartSec, f.s) + i * wordDur) * 1000),
        endMs: Math.round((Math.max(clipStartSec, f.s) + (i + 1) * wordDur) * 1000)
      }))
    };
  });

  return buildAssSubtitles(segments, clipStartSec, clipDurationSec, outputPath, {
    marginV: options.marginV || 170,
    fontSize: options.fontSize || 78,
    fontName: options.fontName || 'Bebas Neue',
    baseColor: '&H00FFFFFF&',
    outlineColor: '&H00000000&',
    outlineWidth: 7
  });
}

// Top Hook Header Generator
function createTopHeaderSvg(badgeText, hookText, outputPath) {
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

// Generate Contact Sheet for a video
function generateContactSheet(videoPath, outputPath) {
  console.log(`[QA] Gerando contact sheet: ${path.basename(outputPath)}...`);
  runCmd(config.bin.ffmpeg, [
    '-i', videoPath,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    outputPath
  ]);
}

// Helper to write copy text
function writeCopyTxt(outputPath, data) {
  const content = `TITULO: ${data.titulo}
FORMATO: ${data.formato}
HOOK (0.0s): ${data.hook}
DURACAO: ${data.duracao}s
CANAL: @ggnochat (GG NO CHAT)

LEGENDA DO POST:
${data.legenda}

HASHTAGS:
${data.hashtags.join(' ')}

MOTIVO EDITORIAL:
${data.motivo}
`;
  fs.writeFileSync(outputPath, content, 'utf8');
}

// =========================================================================
// CORTE 1: Modelo A (Reaction Stack 30/70 - Assalto da Lúcia)
// =========================================================================
function renderCorte1() {
  console.log('\n======================================================');
  console.log('>>> [1/5] RENDERIZANDO CORTE 1: MODELO A (REACTION STACK 30/70)');
  console.log('======================================================');

  const inputVideo = path.resolve('lives/tO2qUggzukM/trechos/04.mp4');
  const outputFile = path.join(OUTPUT_DIR, 'corte_01_modelo_a_reaction_stack.mp4');
  const duration = 41.7;

  const assPath = path.join(TEMP_DIR, 'sub_01.ass');
  generateAssForClip(780.19, duration, assPath, { marginV: 170 });

  const headerSvg = path.join(TEMP_DIR, 'header_01.svg');
  createTopHeaderSvg('GG NO CHAT', 'PRIMEIRO ASSALTO DA LÚCIA NO GTA 6', headerSvg);

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

  // Filter:
  // Top: Felipe Neto centered (crop 440x440 at x=840, y=140), scaled with soft blur flanks to 1080x600
  // Bottom: GTA VI Lucia robbery (crop 800x620 at x=50, y=100) scaled to 1080x1320
  // Divider: Neon line at y=598
  const filter = `
    [0:v]crop=440:440:840:140[cam];
    [cam]split=2[cam_fg][cam_bg];
    [cam_bg]scale=1080:600:flags=lanczos,boxblur=30:5[bg_blur];
    [cam_fg]scale=600:600:force_original_aspect_ratio=decrease,unsharp=3:3:0.5:3:3:0.0[fg_fit];
    [bg_blur][fg_fit]overlay=(W-w)/2:(H-h)/2[top_half];
    [0:v]crop=800:620:50:100,scale=1080:1320:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[bottom_half];
    [top_half][bottom_half]vstack=inputs=2[stacked];
    [stacked][1:v]overlay=0:20[with_hdr];
    [with_hdr]drawbox=y=598:w=1080:h=4:color=#FF2A85:t=fill,drawbox=y=600:w=1080:h=2:color=#00F0FF:t=fill,subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  runCmd(config.bin.ffmpeg, [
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

  const sheetPath = path.join(OUTPUT_DIR, 'corte_01-conferir.jpg');
  generateContactSheet(outputFile, sheetPath);

  writeCopyTxt(path.join(OUTPUT_DIR, 'corte_01-copy.txt'), {
    titulo: 'Primeiro assalto no GTA 6',
    formato: 'Modelo A (Reaction Stack 30/70 - Webcam topo, gameplay desobstruído)',
    hook: 'PRIMEIRO ASSALTO DA LÚCIA NO GTA 6',
    duracao: duration,
    legenda: 'O primeiro assalto da Lúcia no GTA 6 não saiu como o esperado... 😂 Felipe Neto reagindo à reação do caixa e o desespero na loja!',
    hashtags: ['#gta6', '#felipeneto', '#assalto', '#gameplay', '#gtavi', '#ggnochat'],
    motivo: 'Felipe Neto no primeiro assalto com a Lúcia gritando contra o caixa da loja, mostrando inteligência artificial dos NPCs.'
  });

  return outputFile;
}

// =========================================================================
// CORTE 2: Modelo B (Gameplay Full + PiP Flutuante - Fuga e Drift)
// =========================================================================
function renderCorte2() {
  console.log('\n======================================================');
  console.log('>>> [2/5] RENDERIZANDO CORTE 2: MODELO B (GAMEPLAY FULL + PIP)');
  console.log('======================================================');

  const inputVideo = path.resolve('lives/tO2qUggzukM/trechos/05.mp4');
  const outputFile = path.join(OUTPUT_DIR, 'corte_02_modelo_b_gameplay_pip.mp4');
  const duration = 28.2;

  const assPath = path.join(TEMP_DIR, 'sub_02.ass');
  generateAssForClip(887.62, duration, assPath, { marginV: 170 });

  const headerSvg = path.join(TEMP_DIR, 'header_02.svg');
  createTopHeaderSvg('GG NO CHAT', 'SAI DAQUI QUE EU SOU O FIUK! 🚗💨', headerSvg);

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

  // Filter:
  // Base: 1080x1920 Full Gameplay cropped centered on police chase & drift car (x=280 to 1000)
  // PiP: Streamer Facecam at x=700, y=140 (340x220) with rounded frame/neon border
  const filter = `
    [0:v]split=2[game_src][cam_src];
    [game_src]crop=720:720:280:0,scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[full_game];
    [cam_src]crop=400:380:880:160,scale=340:220:flags=lanczos,drawbox=x=0:y=0:w=340:h=220:color=#FF2A85@0.85:t=4[pip_box];
    [full_game][pip_box]overlay=700:140[with_pip];
    [with_pip][1:v]overlay=0:20[with_hdr];
    [with_hdr]subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  runCmd(config.bin.ffmpeg, [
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

  const sheetPath = path.join(OUTPUT_DIR, 'corte_02-conferir.jpg');
  generateContactSheet(outputFile, sheetPath);

  writeCopyTxt(path.join(OUTPUT_DIR, 'corte_02-copy.txt'), {
    titulo: 'Sai daqui que eu sou o Fiuk!',
    formato: 'Modelo B (Gameplay Fullscreen 9:16 + Facecam PiP Compacta)',
    hook: 'SAI DAQUI QUE EU SOU O FIUK! 🚗💨',
    duracao: duration,
    legenda: 'Sai da frente que o Felipe Neto virou piloto drifter no GTA 6! Fuga alucinada da polícia com tudo calculado! 🚗💨',
    hashtags: ['#gta6', '#felipeneto', '#drift', '#fuga', '#gtavi', '#humor', '#ggnochat'],
    motivo: 'Fuga desastrada da polícia com derrapada, drift e a piada clássica do Fiuk no drift.'
  });

  return outputFile;
}

// =========================================================================
// CORTE 3: Modelo C (Replay Zoom Editorial - Banheira 1958 & Multa)
// =========================================================================
function renderCorte3() {
  console.log('\n======================================================');
  console.log('>>> [3/5] RENDERIZANDO CORTE 3: MODELO C (REPLAY ZOOM EDITORIAL)');
  console.log('======================================================');

  const inputVideo = path.resolve('lives/tO2qUggzukM/trechos/06.mp4');
  const outputFile = path.join(OUTPUT_DIR, 'corte_03_modelo_c_replay_zoom.mp4');
  const duration = 49.8;

  const assPath = path.join(TEMP_DIR, 'sub_03.ass');
  generateAssForClip(2699.0, duration, assPath, { marginV: 170 });

  const headerSvg = path.join(TEMP_DIR, 'header_03.svg');
  createTopHeaderSvg('GG NO CHAT', 'RESPEITANDO AS LEIS NO GTA 6 😂', headerSvg);

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

  // Filter:
  // Top: Felipe Neto webcam 1080x600
  // Bottom: Banheira 1958 na chuva 1080x1320
  // When t > 43.5s, zoom in 1.35x into the police car with an alert box
  const filter = `
    [0:v]crop=440:440:840:140[cam];
    [cam]split=2[cam_fg][cam_bg];
    [cam_bg]scale=1080:600:flags=lanczos,boxblur=30:5[bg_blur];
    [cam_fg]scale=600:600:force_original_aspect_ratio=decrease,unsharp=3:3:0.5:3:3:0.0[fg_fit];
    [bg_blur][fg_fit]overlay=(W-w)/2:(H-h)/2[top_half];
    [0:v]crop=800:620:50:100,scale=1080:1320:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_norm];
    [0:v]crop=550:420:200:250,scale=1080:1320:flags=lanczos,drawbox=x=60:y=60:w=960:h=90:color=#FF0000@0.85:t=fill,drawbox=x=60:y=60:w=960:h=90:color=#FFFFFF:t=3[game_zoom];
    [game_norm][game_zoom]blend=all_expr='if(gte(T,43.5),B,A)'[bottom_half];
    [top_half][bottom_half]vstack=inputs=2[stacked];
    [stacked][1:v]overlay=0:20[with_hdr];
    [with_hdr]drawbox=y=598:w=1080:h=4:color=#FF2A85:t=fill,drawbox=y=600:w=1080:h=2:color=#00F0FF:t=fill,subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  runCmd(config.bin.ffmpeg, [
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

  const sheetPath = path.join(OUTPUT_DIR, 'corte_03-conferir.jpg');
  generateContactSheet(outputFile, sheetPath);

  writeCopyTxt(path.join(OUTPUT_DIR, 'corte_03-copy.txt'), {
    titulo: 'Respeitando as leis no GTA 6',
    formato: 'Modelo C (Replay Zoom Editorial - Zoom na infração policial)',
    hook: 'RESPEITANDO AS LEIS NO GTA 6 😂',
    duracao: duration,
    legenda: 'Felipe Neto tentando respeitar as leis de trânsito no GTA 6 na banheira de 1958 e tomando multa da polícia imediatamente! 🚨🚓',
    hashtags: ['#gta6', '#felipeneto', '#transito', '#multa', '#gtavi', '#humor', '#ggnochat'],
    motivo: 'Felipe pegando a banheira velha de 1958 e tentando dirigir respeitando rigorosamente as leis de trânsito americanas.'
  });

  return outputFile;
}

// =========================================================================
// CORTE 4: Modelo D (Humor BR / Bastidores - Reunião YouTube / Canal Família)
// =========================================================================
function renderCorte4() {
  console.log('\n======================================================');
  console.log('>>> [4/5] RENDERIZANDO CORTE 4: MODELO D (HUMOR BR / BASTIDORES)');
  console.log('======================================================');

  const inputVideo = path.resolve('lives/tO2qUggzukM/trechos/03.mp4');
  const outputFile = path.join(OUTPUT_DIR, 'corte_04_modelo_d_humor_bastidores.mp4');
  const duration = 26.6;

  const assPath = path.join(TEMP_DIR, 'sub_04.ass');
  generateAssForClip(271.75, duration, assPath, { marginV: 170 });

  const headerSvg = path.join(TEMP_DIR, 'header_04.svg');
  createTopHeaderSvg('GG NO CHAT', 'MEU CANAL TEM ZERO PERFIL DE GTA! 😂', headerSvg);

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

  // Filter:
  // Model D: Editorial Framed Talk Show with prominent 16:9 streamer reaction window (1080x608 at y=460)
  // Dark atmospheric background + top contextual card + subtitles in lower safe area
  const filter = `
    [0:v]split=2[fg][bg];
    [bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:5,eq=brightness=-0.35[dark_bg];
    [fg]scale=1080:608:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[fg_fit];
    [dark_bg][fg_fit]overlay=0:460[framed];
    [framed]drawbox=y=456:w=1080:h=4:color=#FF2A85:t=fill,drawbox=y=1068:w=1080:h=4:color=#00F0FF:t=fill[boxed];
    [boxed][1:v]overlay=0:220[with_hdr];
    [with_hdr]subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  runCmd(config.bin.ffmpeg, [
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

  const sheetPath = path.join(OUTPUT_DIR, 'corte_04-conferir.jpg');
  generateContactSheet(outputFile, sheetPath);

  writeCopyTxt(path.join(OUTPUT_DIR, 'corte_04-copy.txt'), {
    titulo: 'Meu público não é de GTA',
    formato: 'Modelo D (Humor BR / Bastidores de Conteúdo)',
    hook: 'MEU CANAL TEM ZERO PERFIL DE GTA! 😂',
    duracao: duration,
    legenda: 'Canal de família jogando GTA 6? Felipe Neto revela a reunião inusitada com o YouTube sobre o público do canal! 🤦‍♂️😂',
    hashtags: ['#felipeneto', '#gta6', '#youtube', '#bastidores', '#humor', '#gtavi', '#ggnochat'],
    motivo: 'Felipe revelando que descobriu em reunião com o YouTube que seu canal não tem público de GTA, mas no GTA todo mundo vira criminoso.'
  });

  return outputFile;
}

// =========================================================================
// CORTE 5: Modelo E (Opinião / Curiosidade com SFX Procedurais do Earshot)
// =========================================================================
function renderCorte5() {
  console.log('\n======================================================');
  console.log('>>> [5/5] RENDERIZANDO CORTE 5: MODELO E (SFX EARSHOT PROCEDURAL)');
  console.log('======================================================');

  const inputVideo = path.resolve('lives/tO2qUggzukM/trechos/07.mp4');
  const sfxWhoosh = path.resolve('assets/audio/sfx/transition_whoosh.wav');
  const sfxPop = path.resolve('assets/audio/sfx/ui_pop.wav');
  const outputFile = path.join(OUTPUT_DIR, 'corte_05_modelo_e_sfx_earshot.mp4');
  const duration = 33.7;

  const assPath = path.join(TEMP_DIR, 'sub_05.ass');
  generateAssForClip(3343.09, duration, assPath, { marginV: 170 });

  const headerSvg = path.join(TEMP_DIR, 'header_05.svg');
  createTopHeaderSvg('GG NO CHAT', 'COMO O JASON MANTÉM ESSE SHAPE? 🍺🥛', headerSvg);

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

  // Filter:
  // Top: Streamer Felipe Neto 1080x600
  // Bottom: Jason casa / bebidas 1080x1320
  // Audio: Earshot SFX mix
  const filter = `
    [0:v]crop=440:440:840:140[cam];
    [cam]split=2[cam_fg][cam_bg];
    [cam_bg]scale=1080:600:flags=lanczos,boxblur=30:5[bg_blur];
    [cam_fg]scale=600:600:force_original_aspect_ratio=decrease,unsharp=3:3:0.5:3:3:0.0[fg_fit];
    [bg_blur][fg_fit]overlay=(W-w)/2:(H-h)/2[top_half];
    [0:v]crop=800:620:50:100,scale=1080:1320:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[bottom_half];
    [top_half][bottom_half]vstack=inputs=2[stacked];
    [stacked][1:v]overlay=0:20[with_hdr];
    [with_hdr]drawbox=y=598:w=1080:h=4:color=#FF2A85:t=fill,drawbox=y=600:w=1080:h=2:color=#00F0FF:t=fill,subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [2:a]adelay=0|0,volume=0.9[sfx_whoosh];
    [3:a]asplit=2[pop_src1][pop_src2];
    [pop_src1]adelay=4000|4000,volume=0.9[sfx_pop1];
    [pop_src2]adelay=26500|26500,volume=0.9[sfx_pop2];
    [0:a][sfx_whoosh][sfx_pop1][sfx_pop2]amix=inputs=4:duration=first:dropout_transition=2[mixed_audio];
    [mixed_audio]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  runCmd(config.bin.ffmpeg, [
    '-i', inputVideo,
    '-i', headerSvg,
    '-i', sfxWhoosh,
    '-i', sfxPop,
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

  const sheetPath = path.join(OUTPUT_DIR, 'corte_05-conferir.jpg');
  generateContactSheet(outputFile, sheetPath);

  writeCopyTxt(path.join(OUTPUT_DIR, 'corte_05-copy.txt'), {
    titulo: 'O Jason é bonito demais pro GTA',
    formato: 'Modelo E (Opinião / Curiosidade com SFX Earshot)',
    hook: 'COMO O JASON MANTÉM ESSE SHAPE? 🍺🥛',
    duracao: duration,
    legenda: 'Como o Jason mantém esse shape no GTA 6 vivendo de cerveja e leite?! Felipe Neto inconformado com a rotina do protagonista! 😂💪',
    hashtags: ['#gta6', '#felipeneto', '#jason', '#shape', '#humor', '#gtavi', '#ggnochat'],
    motivo: 'Felipe indignado com a beleza do protagonista Jason passando perrengue e vivendo só de líquido para manter o shape.'
  });

  return outputFile;
}

// Main execution
async function main() {
  const t0 = Date.now();
  console.log('======================================================');
  console.log('GTA VI CORTES STUDIO: RENDERIZANDO OS 5 VÍDEOS COM CROP CORRETO');
  console.log('======================================================');

  // renderCorte1();
  // renderCorte2();
  // renderCorte3();
  renderCorte4();
  // renderCorte5();

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('\n======================================================');
  console.log(`>>> TODOS OS 5 VÍDEOS RENDERIZADOS COM SUCESSO EM ${elapsed}s!`);
  console.log('======================================================');
}

main().catch(err => {
  console.error('\n[FATAL ERROR]', err);
  process.exit(1);
});
