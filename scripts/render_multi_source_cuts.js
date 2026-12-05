const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');
const { extractWordsFromJson3, buildExactAssSubtitles } = require('../lib/exact_subtitle_engine');

const OUTPUT_DIR = path.resolve('output/novos_masters');
const TEMP_DIR = path.resolve('temp');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });

const PROFILES = require('../engine/profiles.json');

function runCmd(bin, args) {
  console.log(`[CMD] ${path.basename(bin)} ${args.slice(0, 8).join(' ')}...`);
  const res = spawnSync(bin, args, { maxBuffer: 100 * 1024 * 1024 });
  if (res.status !== 0) {
    const err = res.stderr ? res.stderr.toString() : '';
    throw new Error(`Command failed (code ${res.status}): ${err.slice(-1000)}`);
  }
  return res;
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
  <rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="20" ry="20" fill="none" stroke="url(#neonBorder)" stroke-width="5" filter="url(#pipGlow)" />
</svg>`;
  fs.writeFileSync(outputPath, svg, 'utf8');
  return outputPath;
}

function renderCut(cutConfig) {
  console.log(`\n======================================================`);
  console.log(`RENDERIZANDO CORTE: ${cutConfig.id} — ${cutConfig.title}`);
  console.log(`STREAMER: ${cutConfig.streamer} (${cutConfig.videoId})`);
  console.log(`GANCHO (0-3.5s): ${cutConfig.hookVisual}`);
  console.log(`CTA (FINAL): ${cutConfig.ctaVisual}`);
  console.log(`======================================================`);

  const prof = PROFILES[cutConfig.videoId];
  if (!prof) throw new Error(`Perfil não encontrado para ${cutConfig.videoId}`);

  const pipW = prof.pip_size.w;
  const pipH = prof.pip_size.h;
  const pipSvg = path.join(TEMP_DIR, `pip_frame_${cutConfig.id}.svg`);
  createPipFrameSvg(pipW, pipH, pipSvg);

  // Extração de palavras com timestamps exatos milissegundos do json3
  const words = extractWordsFromJson3(
    cutConfig.json3Path,
    cutConfig.globalStart,
    cutConfig.globalStart + cutConfig.duration
  );

  const assPath = path.join(TEMP_DIR, `sub_${cutConfig.id}.ass`);
  buildExactAssSubtitles(
    words,
    cutConfig.globalStart,
    cutConfig.duration,
    assPath,
    {
      fontSize: 78,
      marginV: 180,
      chunkSize: 3,
      hookText: cutConfig.hookVisual,
      ctaText: cutConfig.ctaVisual
    }
  );

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');
  const headerPillPng = path.resolve('assets/brand/processed/header_pill_clean.png');

  // Filtro com Reset de PTS (setpts=PTS-STARTPTS) + Áudio High-Pass 80Hz + Loudnorm -16 LUFS
  const filter = `
    [0:v]setpts=PTS-STARTPTS,${prof.gameplay_crop},scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base];
    [0:v]setpts=PTS-STARTPTS,crop=${prof.webcam.w}:${prof.webcam.h}:${prof.webcam.x}:${prof.webcam.y},scale=${pipW}:${pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled];
    [cam_scaled][1:v]overlay=0:0[cam_with_border];
    [game_base][cam_with_border]overlay=${prof.pip_overlay}[with_pip];
    [with_pip][2:v]overlay=(W-w)/2:25[with_header];
    [with_header]subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [0:a]asetpts=PTS-STARTPTS,highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  const outputFile = path.join(OUTPUT_DIR, `${cutConfig.id}.mp4`);

  runCmd(config.bin.ffmpeg, [
    '-ss', String(cutConfig.fileStartSec || 0),
    '-i', cutConfig.inputFile,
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
    '-t', String(cutConfig.duration),
    '-y',
    outputFile
  ]);

  const sheetPath = path.join(OUTPUT_DIR, `${cutConfig.id}-conferir.jpg`);
  console.log(`[QA] Gerando contact sheet: ${path.basename(sheetPath)}...`);
  runCmd(config.bin.ffmpeg, [
    '-i', outputFile,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    sheetPath
  ]);

  // Metadados com CTA de debate e engajamento
  const metaPath = path.join(OUTPUT_DIR, `${cutConfig.id}-copy.txt`);
  const metaContent = `=====================================================
CORTE #${cutConfig.number} — GG NO CHAT (@ggnochat)
TITULO: ${cutConfig.title}
CRIADOR / FONTE: ${cutConfig.streamer}
ARQUIVO: ${cutConfig.id}.mp4
=====================================================

GANCHO VISUAL (0-3.5s):
${cutConfig.hookVisual}

CTA DE FINAL:
${cutConfig.ctaVisual}

LEGENDA PARA POSTAGEM (1-CLICK COPY):
${cutConfig.caption}

HASHTAGS:
${cutConfig.hashtags}
`;
  fs.writeFileSync(metaPath, metaContent, 'utf8');

  console.log(`>>> CORTE ${cutConfig.id} CONCLUÍDO COM GANCHO, CTA E HIGHPASS 80Hz!`);
  return { outputFile, sheetPath, metaPath };
}

const CUTS_TO_RENDER = [
  {
    id: 'coringa_corte_01_fuga_moto',
    number: '01',
    streamer: 'LOUD Coringa',
    videoId: '6IxKrzGPKek',
    inputFile: path.resolve('lives/6IxKrzGPKek/trechos/teste_coringa.mp4.webm'),
    json3Path: path.resolve('lives/6IxKrzGPKek/6IxKrzGPKek.pt-orig.json3'),
    fileStartSec: 0.0,
    globalStart: 5910.0,
    duration: 54.0,
    title: 'CORINGA ROUBA MOTO NA CONTRAMÃO E POLÍCIA FECHA O CERCO! 🚨🏍️',
    hookVisual: 'ROUBOU A MOTO NA CONTRAMÃO E DEU RUIM! 🚨',
    ctaVisual: 'VOCÊ ENCARAVA ESSA FUGA OU SE ENTREGAVA? 👇 COMENTA!',
    caption: `LOUD Coringa descendo do caminhão e roubando a moto na contramão de Vice City! Duas estrelinhas em 5 segundos! 🚨😂

👇 Comenta aí: Você tentava despistar a viatura ou já se entregava na hora?

Segue o @ggnochat para os momentos mais insanos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #loudcoringa #fuga #policia #cortesdegta #shorts #reels #tiktok'
  },
  {
    id: 'speed_corte_01_zerou_52h',
    number: '02',
    streamer: 'IShowSpeed',
    videoId: 'OIeLbmyraRQ',
    inputFile: path.resolve('lives/OIeLbmyraRQ/trechos/teste_speed.mp4.webm'),
    json3Path: path.resolve('lives/OIeLbmyraRQ/OIeLbmyraRQ.en-orig.json3'),
    fileStartSec: 0.0,
    globalStart: 18861.0,
    duration: 52.0,
    title: 'SPEED ZEROU O GTA 6 APÓS 52 HORAS AO VIVO! 😱🏆',
    hookVisual: '52 HORAS SEM DORMIR E ESSE FOI O FINAL! 😱',
    ctaVisual: 'VOCÊ AGUENTARIA 52H SEM DORMIR? 👇 SEGUE O GG NO CHAT!',
    caption: `O momento histórico em que o IShowSpeed zerou a campanha de GTA 6 após 52 horas de live ininterrupta! O final da Lucia e Jason! 😭🏆

👇 Pergunta sincera: Você aguentaria 52 horas seguidas pra zerar o GTA 6 no lançamento?

Segue o @ggnochat para não perder nenhum clipe épico de GTA 6! 🔥`,
    hashtags: '#gta6 #gtavi #ishowspeed #finalgta6 #zerou #recordemundial #shorts #reels #tiktok'
  },
  {
    id: 'paulinho_corte_03_base_militar',
    number: '03',
    streamer: 'Paulinho o LOKO',
    videoId: 'X2rtbJJEvVE',
    inputFile: path.resolve('lives/X2rtbJJEvVE/trechos/teste_paulinho2.mp4.webm'),
    json3Path: path.resolve('lives/X2rtbJJEvVE/X2rtbJJEvVE.pt-orig.json3'),
    fileStartSec: 0.0,
    globalStart: 726.0,
    duration: 52.0,
    title: 'PAULINHO INVADIU A BASE MILITAR DO GTA 6 E FOI FUZILADO! 🪖💥',
    hookVisual: 'INVADIU A BASE MILITAR E LEVOU TIRO DE BLINDADO! 🪖',
    ctaVisual: 'QUAL É A BASE MAIS DIFÍCIL: GTA 5 OU GTA 6? 👇 COMENTA!',
    caption: `Paulinho o LOKO achou que ia passear na Base Militar de Leonida... Os Humvees do exército não perdoaram! 😂💥

👇 Na sua opinião: A inteligência militar do GTA 6 tá mais apelona que no GTA 5?

Segue o @ggnochat para rir com os maiores desastres de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #paulinholoko #basemilitar #humorgamer #memesgta #shorts #reels #tiktok'
  }
];

function main() {
  console.log('INICIANDO RENDERIZAÇÃO MASTER COM GANCHO VISUAL, CTA DE DEBATE E HIGHPASS 80Hz...');
  for (const cut of CUTS_TO_RENDER) {
    renderCut(cut);
  }
  console.log('\nTODOS OS CORTES FORAM RENDERIZADOS NO PADRÃO MÁXIMO DE ARTESANATO EDITORIAL!');
}

main();
