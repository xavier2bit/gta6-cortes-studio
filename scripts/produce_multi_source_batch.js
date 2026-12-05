/**
 * produce_multi_source_batch.js — Motor de Produção em Massa Multi-Fonte
 * Extrai, sincroniza, trata e renderiza cortes de múltiplos streamers
 * GTA VI Cortes Studio / GG NO CHAT
 */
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

function downloadSlice(url, startSec, endSec, outputPath) {
  if (fs.existsSync(outputPath)) {
    console.log(`[DOWNLOAD] Slice já existe: ${path.basename(outputPath)}`);
    return outputPath;
  }
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  console.log(`[DOWNLOAD] Baixando slice de ${startSec}s a ${endSec}s (${endSec - startSec}s)...`);
  runCmd('yt-dlp', [
    '--download-sections', `*${startSec}-${endSec}`,
    '-f', 'bestvideo[height<=720]+bestaudio/best[height<=720]',
    '-o', outputPath,
    url
  ]);
  return outputPath;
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

  // 1. Download do slice se necessário
  const sliceFile = downloadSlice(
    cut.videoUrl,
    cut.globalStart,
    cut.globalStart + cut.duration,
    cut.slicePath
  );

  // 2. Extração de palavras e criação das legendas exatas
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

  // 3. Filtro Completo com PTS Reset + Áudio 80Hz + Normalização -16 LUFS
  const filter = [
    `[0:v]setpts=PTS-STARTPTS,${prof.gameplay_crop},scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
    `[0:v]setpts=PTS-STARTPTS,crop=${prof.webcam.w}:${prof.webcam.h}:${prof.webcam.x}:${prof.webcam.y},scale=${pipW}:${pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]`,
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

  // 4. Contact Sheet de QA
  const sheetPath = path.join(OUTPUT_DIR, `${cut.id}-conferir.jpg`);
  runCmd(config.bin.ffmpeg, [
    '-i', outputFile,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    sheetPath
  ]);

  // 5. Copy de Publicação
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
  return { outputFile, sheetPath, metaPath };
}

const BATCH_CUTS = [
  // 1. Alanzoka — Modo Pacifista / Tiro no Joelho
  {
    id: 'alanzoka_corte_01_pacifista',
    streamer: 'alanzoka',
    videoId: 'kVy8zSfuRc0',
    videoUrl: 'https://www.youtube.com/watch?v=kVy8zSfuRc0',
    slicePath: path.resolve('lives/kVy8zSfuRc0/trechos/alanzoka_corte_01.webm'),
    json3Path: path.resolve('lives/kVy8zSfuRc0/kVy8zSfuRc0.pt-orig.json3'),
    globalStart: 7233.0,
    duration: 50.0,
    title: 'ALANZOKA TENTOU ZERAR GTA 6 NO MODO PACIFISTA! 🕊️😂',
    hookVisual: 'TENTOU ZERAR GTA 6 NO MODO PACIFISTA! 🕊️🔫',
    ctaVisual: 'DÁ PRA ZERAR O GTA 6 SEM MATAR NINGUÉM? 👇 DEIXA SUA OPINIÃO!',
    caption: `Alanzoka tentando fazer o 100% Good Ending no GTA 6 sem matar ninguém! "Vou dar tiro no joelho do policial pra desabilitar!" 😂
    
👇 Na sua opinião: Dá pra zerar o GTA 6 no modo pacifista sem matar ninguém?

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #alanzoka #pacifista #humorgamer #shorts #reels #tiktok'
  },
  // 2. Alanzoka — Arrancou a Asa do Avião
  {
    id: 'alanzoka_corte_02_aviao_asa',
    streamer: 'alanzoka',
    videoId: 'kVy8zSfuRc0',
    videoUrl: 'https://www.youtube.com/watch?v=kVy8zSfuRc0',
    slicePath: path.resolve('lives/kVy8zSfuRc0/trechos/alanzoka_corte_02.webm'),
    json3Path: path.resolve('lives/kVy8zSfuRc0/kVy8zSfuRc0.pt-orig.json3'),
    globalStart: 2095.0,
    duration: 54.0,
    title: 'ALANZOKA PILOTOU O AVIÃO NO GTA 6 E ARRANCOU A ASA! ✈️💥',
    hookVisual: 'PILOTOU O AVIÃO NO GTA 6 E ARRANCOU A ASA! ✈️💥',
    ctaVisual: 'A FÍSICA DOS AVIÕES NO GTA 6 TÁ MAIS REALISTA? 👇 COMENTA!',
    caption: `Alanzoka pilotando o avião pela primeira vez no GTA 6... Bateu no solo e a asa arrancou na hora! A física da Rockstar tá surreal! 😱✈️

👇 Você achou a destruição dos aviões no GTA 6 melhor que no GTA 5?

Segue o @ggnochat para mais física insana de GTA 6! 🔥`,
    hashtags: '#gta6 #gtavi #alanzoka #aviao #fisicagamer #shorts #reels #tiktok'
  },
  // 3. LOUD Coringa — O Novo Sistema de 6 Estrelas
  {
    id: 'coringa_corte_02_sistema_6_estrelas',
    streamer: 'LOUD Coringa',
    videoId: '6IxKrzGPKek',
    videoUrl: 'https://www.youtube.com/watch?v=6IxKrzGPKek',
    slicePath: path.resolve('lives/6IxKrzGPKek/trechos/coringa_corte_02.webm'),
    json3Path: path.resolve('lives/6IxKrzGPKek/6IxKrzGPKek.pt-orig.json3'),
    globalStart: 6550.0,
    duration: 41.0,
    title: 'CORINGA DESCOBRE QUE O GTA 6 AGORA TEM 6 ESTRELAS! 🚨⭐',
    hookVisual: 'NOVO SISTEMA POLICIAL DO GTA 6 TEM 6 ESTRELAS! 🚨',
    ctaVisual: 'VOCÊ PREFERE A POLÍCIA DO GTA 5 OU DO GTA 6? 👇 COMENTA!',
    caption: `LOUD Coringa chocado após a fuga mais alucinante da vida: "Agora o máximo são seis estrelas, mano! A polícia tá estilo Estados Unidos!" 🚨😱

👇 Diz aí: Você prefere a polícia mais apelona do GTA 6 ou a do GTA 5?

Segue o @ggnochat para acompanhar as fugas mais insanas! 🎮🔥`,
    hashtags: '#gta6 #gtavi #loudcoringa #policia #6estrelas #shorts #reels #tiktok'
  },
  // 4. LOUD Coringa — Motor Destruído com Helicóptero
  {
    id: 'coringa_corte_03_motor_pifou',
    streamer: 'LOUD Coringa',
    videoId: '6IxKrzGPKek',
    videoUrl: 'https://www.youtube.com/watch?v=6IxKrzGPKek',
    slicePath: path.resolve('lives/6IxKrzGPKek/trechos/coringa_corte_03.webm'),
    json3Path: path.resolve('lives/6IxKrzGPKek/6IxKrzGPKek.pt-orig.json3'),
    globalStart: 7725.0,
    duration: 56.0,
    title: 'O MOTOR PIFOU NA FUGA COM HELICÓPTERO EM CIMA! 🚁💥',
    hookVisual: 'MOTOR DO CARRO PIFOU COM HELICÓPTERO EM CIMA! 🚁💥',
    ctaVisual: 'COMO VOCÊ ESCAPARIA DESSA PERSEGUIÇÃO A PÉ? 👇 COMENTA!',
    caption: `3 estrelas da polícia em Vice City e o motor do carro simplesmente explode no meio da rodovia! Coringa no desespero total! 😂🚨

👇 Comenta aí: Você encarava a polícia no tiroteio ou saía correndo no mato?

Segue o @ggnochat para rir com as piores roubadas de GTA 6! 🔥`,
    hashtags: '#gta6 #gtavi #loudcoringa #fuga #helicoptero #shorts #reels #tiktok'
  },
  // 5. IShowSpeed — Apagou o Save após 52h sem dormir
  {
    id: 'speed_corte_02_apagou_save',
    streamer: 'IShowSpeed',
    videoId: 'OIeLbmyraRQ',
    videoUrl: 'https://www.youtube.com/watch?v=OIeLbmyraRQ',
    slicePath: path.resolve('lives/OIeLbmyraRQ/trechos/speed_corte_02.webm'),
    json3Path: path.resolve('lives/OIeLbmyraRQ/OIeLbmyraRQ.en-orig.json3'),
    globalStart: 19913.0,
    duration: 41.0,
    title: 'SPEED DELIROU DE SONO E APAGOU O SAVE DO GTA 6! 😱💀',
    hookVisual: '52H SEM DORMIR E APAGOU O SAVE DO GTA 6! 😱💀',
    ctaVisual: 'O QUE VOCÊ FARIA SE APAGASSE O SAVE DEPOIS DE 52 HORAS? 👇',
    caption: `IShowSpeed estava há 52 horas sem dormir e acabou clicando no botão errado, deletando o save do jogo! O desespero foi real! 😭💀

👇 Pergunta séria: Qual seria sua reação se apagasse o save depois de 52 horas jogando?

Segue o @ggnochat para os melhores momentos de GTA 6! 🔥`,
    hashtags: '#gta6 #gtavi #ishowspeed #savegame #delirio #shorts #reels #tiktok'
  },
  // 6. LipaoGamer — Fuga com Rastreador Policial
  {
    id: 'lipao_corte_01_rastreador_policia',
    streamer: 'LipaoGamer',
    videoId: 'lfqmnrTEu_4',
    videoUrl: 'https://www.youtube.com/watch?v=lfqmnrTEu_4',
    slicePath: path.resolve('lives/lfqmnrTEu_4/trechos/lipao_corte_01.webm'),
    json3Path: path.resolve('lives/lfqmnrTEu_4/lfqmnrTEu_4.pt-orig.json3'),
    globalStart: 33005.0,
    duration: 55.0,
    title: '4 ESTRELAS NO GTA 6 E O CARRO TEM RASTREADOR! 🚨📡',
    hookVisual: '4 ESTRELAS NO GTA 6 E O CARRO TEM RASTREADOR! 🚨',
    ctaVisual: 'O SISTEMA DE RASTREADOR NO GTA 6 FICOU MAIS DIFÍCIL? 👇 COMENTA!',
    caption: `LipaoGamer tentando despistar 4 viaturas da polícia e descobre que o carro roubado tem rastreador de satélite integrado! 😱🚨

👇 Na sua opinião: O sistema policial com rastreadores deixou o GTA 6 mais realista?

Segue o @ggnochat para os momentos mais tensos de GTA 6! 🎮🔥`,
    hashtags: '#gta6 #gtavi #lipaogamer #fuga #policia #shorts #reels #tiktok'
  },
  // 7. Paulinho o LOKO — Teste da Física da Gasolina
  {
    id: 'paulinho_corte_04_gasolina_fisica',
    streamer: 'Paulinho o LOKO',
    videoId: 'X2rtbJJEvVE',
    videoUrl: 'https://www.youtube.com/watch?v=X2rtbJJEvVE',
    slicePath: path.resolve('lives/X2rtbJJEvVE/trechos/paulinho_corte_04.webm'),
    json3Path: path.resolve('lives/X2rtbJJEvVE/X2rtbJJEvVE.pt-orig.json3'),
    globalStart: 13481.0,
    duration: 39.0,
    title: 'TESTANDO A NOVA FÍSICA DO GALÃO DE GASOLINA NO GTA 6! ⛽🔥',
    hookVisual: 'TESTANDO A FÍSICA DO GALÃO DE GASOLINA NO GTA 6! ⛽🔥',
    ctaVisual: 'O FOGO NO GTA 6 TÁ MAIS REALISTA QUE NO RED DEAD 2? 👇',
    caption: `Paulinho o LOKO fazendo testes científicos da física de combustão da Rockstar Games... O resultado? Polícia fechando o cerco! 😂💥

👇 Comenta aí: Você achou o efeito de fogo do GTA 6 melhor que o do Red Dead 2?

Segue o @ggnochat para os testes mais malucos de GTA 6! 🎮🔥`,
    hashtags: '#gta6 #gtavi #paulinholoko #gasolina #fisicagamer #shorts #reels #tiktok'
  }
];

async function main() {
  console.log('======================================================');
  console.log('ESTEIRA MULTI-FONTE: MINERAÇÃO E RENDERIZAÇÃO EM MASSA');
  console.log(`TOTAL DE NOVOS CORTES PROGRAMADOS: ${BATCH_CUTS.length}`);
  console.log('======================================================');

  for (const cut of BATCH_CUTS) {
    try {
      renderCut(cut);
    } catch (err) {
      console.error(`❌ Erro no corte ${cut.id}:`, err.message);
    }
  }

  console.log('\n======================================================');
  console.log('🎉 TODOS OS CORTES DO LOTE MULTI-FONTE FORAM CONCLUÍDOS!');
  console.log('======================================================');
}

main();
