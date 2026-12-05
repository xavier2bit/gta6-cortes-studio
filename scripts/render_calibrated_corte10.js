const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');
const { extractWordsFromJson3, buildExactAssSubtitles } = require('../lib/exact_subtitle_engine');
const PROFILES = require('../engine/profiles.json');

const prof = PROFILES['cxuF5siTUQw'];
const videoUrl = 'https://www.youtube.com/watch?v=cxuF5siTUQw';
const json3Path = path.resolve('lives/cxuF5siTUQw/cxuF5siTUQw.pt-orig.json3');
const slicePath = path.resolve('lives/cxuF5siTUQw/trechos/paulinho_corte_10_assalto.webm');
const globalStart = 10018.0;
const duration = 28.0;

console.log('[1/4] Baixando slice (10018s - 10046s)...');
if (!fs.existsSync(slicePath)) {
  spawnSync('yt-dlp', [
    '--download-sections', '*10018-10046',
    '-f', 'bestvideo[height<=720]+bestaudio/best[height<=720]',
    '-o', slicePath,
    videoUrl
  ], { stdio: 'inherit' });
}

console.log('[2/4] Criando legendas...');
const words = extractWordsFromJson3(json3Path, globalStart, globalStart + duration);
const assPath = path.resolve('temp/sub_corte_10.ass');
buildExactAssSubtitles(words, globalStart, duration, assPath, {
  fontSize: 78,
  marginV: 180,
  chunkSize: 3,
  hookText: 'PERDEU TODO O DINHEIRO NO ASSALTO! 😭💸',
  ctaText: 'VALE A PENA ROUBAR NO GTA 6? 👇 DEIXA SUA OPINIÃO!'
});

console.log('[3/4] Renderizando...');
const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');
const headerPillPng = path.resolve('assets/brand/processed/header_pill_clean.png');
const pipSvg = path.resolve('temp/pip_frame_10.svg');
fs.writeFileSync(pipSvg, '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="420"><rect x="3" y="3" width="314" height="414" rx="20" ry="20" fill="none" stroke="#FF2A85" stroke-width="5" /></svg>', 'utf8');

const filter = [
  `[0:v]setpts=PTS-STARTPTS,${prof.gameplay_crop},scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
  `[0:v]setpts=PTS-STARTPTS,crop=${prof.webcam.w}:${prof.webcam.h}:${prof.webcam.x}:${prof.webcam.y},scale=320:420:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]`,
  `[cam_scaled][1:v]overlay=0:0[cam_with_border]`,
  `[game_base][cam_with_border]overlay=720:110[with_pip]`,
  `[with_pip][2:v]overlay=(W-w)/2:25[with_header]`,
  `[with_header]subtitles='${escAss}':fontsdir='${escFonts}'[v_out]`,
  `[0:a]asetpts=PTS-STARTPTS,highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
].join(';');

const outputFile = path.resolve('50_CORTES_AMANHA/VIDEOS/corte_10.mp4');
spawnSync('ffmpeg', [
  '-y',
  '-i', slicePath,
  '-i', pipSvg,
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
  outputFile
], { stdio: 'inherit' });

console.log('[4/4] Folha de prova...');
const reviewImg = path.resolve('50_CORTES_AMANHA/CONFERIR/corte_10-conferir.jpg');
spawnSync('ffmpeg', [
  '-y',
  '-i', outputFile,
  '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
  '-frames:v', '1',
  '-q:v', '2',
  reviewImg
], { stdio: 'inherit' });

const metaObj = {
  corte_id: 'corte_10',
  titulo: 'PAULINHO PERDEU TODO O DINHEIRO NO ASSALTO E PEDIU SOCO 😭💰',
  hook: 'PERDEU TODO O DINHEIRO NO ASSALTO! 😭💸',
  duracao: `${duration}s`,
  descricao: 'Paulinho o LOKO é preso no GTA 6 e descobre que perdeu todo o dinheiro do bolso! "Alguém me dá um soco?" @ggnochat',
  hashtags: '#gta6 #gtavi #paulinholoko #assalto #policia #prejuizo #shorts #reels #tiktok',
  arquivo_video: outputFile,
  folha_prova: reviewImg,
  status: 'Recalibrado com Contexto e Clímax Completos'
};
fs.writeFileSync('50_CORTES_AMANHA/METADADOS/corte_10.json', JSON.stringify(metaObj, null, 2), 'utf8');

console.log('✅ CORTE 10 RECALIBRADO COM SUCESSO!');
