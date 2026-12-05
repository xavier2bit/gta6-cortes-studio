const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');
const { extractWordsFromJson3, buildExactAssSubtitles } = require('../lib/exact_subtitle_engine');

const OUTPUT_DIR = path.resolve('output/novos_masters');
const TEMP_DIR = path.resolve('temp');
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

function renderCut(cut) {
  console.log(`\n======================================================`);
  console.log(`PROCESSANDO CORTE: ${cut.id}`);
  console.log(`STREAMER: ${cut.streamer} (${cut.videoId})`);
  console.log(`TÍTULO: ${cut.title}`);
  console.log(`======================================================`);

  const prof = PROFILES[cut.videoId];
  if (!prof) throw new Error(`Perfil não cadastrado para ${cut.videoId}`);

  const sliceFile = cut.slicePath;
  if (!fs.existsSync(sliceFile)) throw new Error(`Slice não encontrado: ${sliceFile}`);

  const words = extractWordsFromJson3(
    cut.json3Path,
    cut.globalStart,
    cut.globalStart + cut.duration
  );

  const assPath = path.join(TEMP_DIR, `sub_${cut.id}.ass`);
  buildExactAssSubtitles(
    words,
    cut.globalStart,
    cut.duration,
    assPath,
    {
      fontSize: 78,
      marginV: 180,
      chunkSize: 3,
      hookText: cut.hookVisual,
      ctaText: cut.ctaVisual
    }
  );

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');
  const headerPillPng = path.resolve('assets/brand/processed/header_pill_clean.png');

  const pipW = prof.pip_size.w;
  const pipH = prof.pip_size.h;
  const pipSvg = path.join(TEMP_DIR, `pip_frame_${cut.id}.svg`);
  createPipFrameSvg(pipW, pipH, pipSvg);

  const filter = [
    `[0:v]scale=1280:720,setpts=PTS-STARTPTS,split=2[game_in][cam_in]`,
    `[game_in]${prof.gameplay_crop},scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
    `[cam_in]crop=${prof.webcam.w}:${prof.webcam.h}:${prof.webcam.x}:${prof.webcam.y},scale=${pipW}:${pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]`,
    `[cam_scaled][1:v]overlay=0:0[cam_with_border]`,
    `[game_base][cam_with_border]overlay=${prof.pip_overlay}[with_pip]`,
    `[with_pip][2:v]overlay=(W-w)/2:25[with_header]`,
    `[with_header]subtitles='${escAss}':fontsdir='${escFonts}'[v_out]`,
    `[0:a]asetpts=PTS-STARTPTS,highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
  ].join(';');

  const outputFile = path.join(OUTPUT_DIR, `${cut.id}.mp4`);

  runCmd(config.bin.ffmpeg, [
    '-i', sliceFile,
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
    '-t', String(cut.duration),
    '-y',
    outputFile
  ]);

  const sheetPath = path.join(OUTPUT_DIR, `${cut.id}-conferir.jpg`);
  runCmd(config.bin.ffmpeg, [
    '-i', outputFile,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    sheetPath
  ]);

  const metaPath = path.join(OUTPUT_DIR, `${cut.id}-copy.txt`);
  const metaContent = `=====================================================
CORTE MULTI-FONTE: ${cut.id}
TITULO: ${cut.title}
CRIADOR / FONTE: ${cut.streamer}
ARQUIVO: ${cut.id}.mp4
=====================================================

GANCHO VISUAL (0-3.5s):
${cut.hookVisual}

CTA DE FINAL:
${cut.ctaVisual}

LEGENDA PARA POSTAGEM (1-CLICK COPY):
${cut.caption}

HASHTAGS:
${cut.hashtags}
`;
  fs.writeFileSync(metaPath, metaContent, 'utf8');

  console.log(`✅ CORTE ${cut.id} CONCLUÍDO E AUDITADO!`);
}

const MISSING = [
  {
    id: 'alanzoka_corte_04_stealth_galinhas',
    streamer: 'alanzoka',
    videoId: 'kVy8zSfuRc0',
    slicePath: path.resolve('lives/kVy8zSfuRc0/trechos/alanzoka_corte_04.webm'),
    json3Path: path.resolve('lives/kVy8zSfuRc0/kVy8zSfuRc0.pt-orig.json3'),
    globalStart: 1717.0,
    duration: 30.0,
    title: 'ALANZOKA FICOU COM MEDO DAS GALINHAS DEDURAREM ELE NO GTA 6! 🐔🕵️',
    hookVisual: 'ALANZOKA COM MEDO DAS GALINHAS DO GTA 6! 🐔😂',
    ctaVisual: 'A IA DOS ANIMAIS NO GTA 6 TÁ AVANÇADA DEMAIS? 👇 COMENTA!',
    caption: `Alanzoka fazendo missão 100% stealth no GTA 6 e em pânico com galinhas dedurando a posição dele: "É jogo da Rockstar mano, elas vão me denunciar!" 😂🐔
    
👇 A inteligência artificial dos animais do GTA 6 vai surpreender todo mundo? O que você acha?

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #alanzoka #stealth #galinhas #humorgamer #shorts #reels #tiktok'
  },
  {
    id: 'paulinho_corte_06_lucia_mais_homem',
    streamer: 'Paulinho o LOKO',
    videoId: 'X2rtbJJEvVE',
    slicePath: path.resolve('lives/X2rtbJJEvVE/trechos/paulinho_corte_06.webm'),
    json3Path: path.resolve('lives/X2rtbJJEvVE/X2rtbJJEvVE.pt-orig.json3'),
    globalStart: 17080.0,
    duration: 34.0,
    title: 'PAULINHO NOTOU QUE A LUCIA É MAIS POSTURADA QUE O JASON! 🍺😎',
    hookVisual: 'A LUCIA TEM MAIS POSTURA QUE O JASON NO GTA 6? 🍺😎',
    ctaVisual: 'QUEM VAI SER O MELHOR PROTAGONISTA: LUCIA OU JASON? 👇',
    caption: `Paulinho analisando a dinâmica do casal no GTA 6: "A Lucia não parece mais homem que o Jason? Jason não tem alma... ó lá o jeito que ela senta na cadeira: passa a cerveja aí gordinho!" 😂🍺
    
👇 Na sua opinião: Quem vai brilhar mais como protagonista, Lucia ou Jason? Comenta aí!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #paulinhooloko #lucia #jason #humor #shorts #reels #tiktok'
  }
];

for (const c of MISSING) {
  renderCut(c);
}
