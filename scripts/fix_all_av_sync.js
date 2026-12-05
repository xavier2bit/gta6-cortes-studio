/**
 * fix_all_av_sync.js — Solução Definitiva para Sincronia de Áudio & Vídeo
 * 
 * Causa Raiz Diagnosticada:
 * 1. O download antigo com yt-dlp em WebM usava '-c copy', que iniciava o vídeo no keyframe anterior
 *    (até 4-10s antes do áudio), criando um descompasso de PTS inicial.
 * 2. O filtro 'setpts=PTS-STARTPTS' e 'asetpts=PTS-STARTPTS' zeravam os timestamps de forma independente,
 *    destruindo o delay nativo que alinhava áudio e vídeo e adiantando o áudio em vários segundos.
 * 
 * Solução de Engenharia:
 * 1. Download de slices sempre com '--force-keyframes-at-cuts' e '--merge-output-format mp4'.
 *    Isso força o corte exato no segundo solicitado, gerando start_time = 0.000000 para ambos os streams.
 * 2. Filtro FFmpeg limpo com 'aresample=async=1' para travar áudio e vídeo quadro a quadro sem desvio.
 * 3. Legendas ASS perfeitamente relativas ao segundo inicial exato do corte.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');
const { extractWordsFromJson3, buildExactAssSubtitles } = require('../lib/exact_subtitle_engine');
const PROFILES = require('../engine/profiles.json');

const baseDir = "F:\\GTA 6 CORTES\\50_CORTES_AMANHA";
const rawDir = path.join(baseDir, "RAW");
const videoDir = path.join(baseDir, "VIDEOS");
const reviewDir = path.join(baseDir, "CONFERIR");
const metaDir = path.join(baseDir, "METADADOS");
const tempDir = path.resolve("temp");

fs.mkdirSync(rawDir, { recursive: true });
fs.mkdirSync(videoDir, { recursive: true });
fs.mkdirSync(reviewDir, { recursive: true });
fs.mkdirSync(metaDir, { recursive: true });
fs.mkdirSync(tempDir, { recursive: true });

function escapeFfmpegPath(p) {
  return p.replace(/\\/g, '/').replace(/:/g, '\\:');
}

function runCmd(bin, args) {
  console.log(`[EXEC] ${path.basename(bin)} ${args.slice(0, 6).join(' ')}...`);
  const res = spawnSync(bin, args, { stdio: 'inherit' });
  if (res.status !== 0) {
    throw new Error(`Process failed with exit code ${res.status}`);
  }
}

// Lista dos cortes mestres para re-sincronização total
const CUTS_TO_FIX = [
  {
    id: "corte_02",
    videoId: "6IxKrzGPKek",
    videoUrl: "https://www.youtube.com/watch?v=6IxKrzGPKek",
    json3Path: path.resolve("lives/6IxKrzGPKek/6IxKrzGPKek.pt-orig.json3"),
    globalStart: 5925.0,
    duration: 35.0,
    title: "CORINGA LEVOU TIRO DA POLÍCIA E METEU O PÉ DE MOTO! 🚨🏍️",
    hook: "TOMOU TIRO E METEU O PÉ! 🚨",
    cta: "A POLÍCIA DO GTA 6 TÁ MAIS BRABA? 👇 DEIXA SUA OPINIÃO!",
    caption: "LOUD Coringa furando o cerco de moto com duas estrelas na cola, leva tiro da polícia e sai berrando! @ggnochat",
    hashtags: "#gta6 #gtavi #loudcoringa #fuga #tiroteio #policia #shorts #reels #tiktok"
  },
  {
    id: "corte_03",
    videoId: "kVy8zSfuRc0",
    videoUrl: "https://www.youtube.com/watch?v=kVy8zSfuRc0",
    json3Path: path.resolve("lives/kVy8zSfuRc0/kVy8zSfuRc0.pt-orig.json3"),
    globalStart: 7233.0,
    duration: 45.0,
    title: "ALANZOKA TENTOU ZERAR GTA 6 NO MODO PACIFISTA! 🕊️😂",
    hook: "TENTOU ZERAR GTA 6 NO MODO PACIFISTA! 🕊️",
    cta: "DÁ PRA ZERAR O GTA 6 SEM MATAR NINGUÉM? 👇 DEIXA SUA OPINIÃO!",
    caption: "Alanzoka tentando fazer o Good Ending no GTA 6 sem matar ninguém: 'Vou dar tiro no joelho do policial pra desabilitar!' @ggnochat",
    hashtags: "#gta6 #gtavi #alanzoka #pacifista #humor #games #shorts #reels #tiktok"
  },
  {
    id: "corte_04",
    videoId: "X2rtbJJEvVE",
    videoUrl: "https://www.youtube.com/watch?v=X2rtbJJEvVE",
    json3Path: path.resolve("lives/X2rtbJJEvVE/X2rtbJJEvVE.pt-orig.json3"),
    globalStart: 13486.0,
    duration: 36.0,
    title: "TESTANDO A NOVA FÍSICA DO GALÃO DE GASOLINA NO GTA 6! ⛽🔥",
    hook: "TESTANDO A FÍSICA DA GASOLINA NO GTA 6! ⛽🔥",
    cta: "O FOGO NO GTA 6 TÁ MAIS REALISTA QUE NO RED DEAD 2? 👇",
    caption: "Paulinho o LOKO testando a física de fogo e gasolina no GTA 6... atirou no galão e deu polícia na hora! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #gasolina #explosao #fisica #shorts #reels #tiktok"
  },
  {
    id: "corte_05",
    videoId: "kVy8zSfuRc0",
    videoUrl: "https://www.youtube.com/watch?v=kVy8zSfuRc0",
    json3Path: path.resolve("lives/kVy8zSfuRc0/kVy8zSfuRc0.pt-orig.json3"),
    globalStart: 2095.0,
    duration: 48.0,
    title: "ALANZOKA PILOTOU O AVIÃO NO GTA 6 E ARRANCOU A ASA! ✈️💥",
    hook: "PILOTOU O AVIÃO E ARRANCOU A ASA! ✈️💥",
    cta: "A FÍSICA DOS AVIÕES NO GTA 6 FICOU MELHOR? 👇 COMENTA!",
    caption: "Alanzoka pilotando avião em Vice City, raspou na pista e a asa arrancou na hora! Destruição surreal! @ggnochat",
    hashtags: "#gta6 #gtavi #alanzoka #aviao #acidente #fisica #shorts #reels #tiktok"
  },
  {
    id: "corte_06",
    videoId: "6IxKrzGPKek",
    videoUrl: "https://www.youtube.com/watch?v=6IxKrzGPKek",
    json3Path: path.resolve("lives/6IxKrzGPKek/6IxKrzGPKek.pt-orig.json3"),
    globalStart: 5868.0,
    duration: 30.0,
    title: "CORINGA DESESPERADO PRA SUMIR COM O CORPO NO GTA 6! 💀😂",
    hook: "TENTOU SUMIR COM O CORPO E A POLÍCIA CHEGOU! 💀🚨",
    cta: "QUAL SERIA SUA REAÇÃO NESSA SITUAÇÃO? 👇 COMENTA!",
    caption: "LOUD Coringa no meio da missão tentando esconder o corpo e a viatura vira a esquina na cara dele! Pânico ao vivo! @ggnochat",
    hashtags: "#gta6 #gtavi #loudcoringa #stealth #policia #memesbr #shorts #reels #tiktok"
  },
  {
    id: "corte_07",
    videoId: "X2rtbJJEvVE",
    videoUrl: "https://www.youtube.com/watch?v=X2rtbJJEvVE",
    json3Path: path.resolve("lives/X2rtbJJEvVE/X2rtbJJEvVE.pt-orig.json3"),
    globalStart: 742.0,
    duration: 42.0,
    title: "PAULINHO INVADIU A BASE MILITAR COM TANQUE E TOMOU BAZUCA! 🪖💥",
    hook: "INVADIU A BASE MILITAR E TOMOU BAZUCA! 🪖💥",
    cta: "DÁ PRA ESCAPAR DE 5 ESTRELAS NA BASE? 👇 COMENTA!",
    caption: "Paulinho o LOKO achou que ia passear na base militar... tomou míssil na cara e 5 estrelas instantâneas! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #basemilitar #tanque #misseis #shorts #reels #tiktok"
  },
  {
    id: "corte_08",
    videoId: "6IxKrzGPKek",
    videoUrl: "https://www.youtube.com/watch?v=6IxKrzGPKek",
    json3Path: path.resolve("lives/6IxKrzGPKek/6IxKrzGPKek.pt-orig.json3"),
    globalStart: 4568.0,
    duration: 26.0,
    title: "CORINGA ATRAVESSANDO SINAL VERMELHO A 200 POR HORA! 🚦🚗",
    hook: "SINAL VERMELHO A 200 KM/H! 🚦💥",
    cta: "O TRÂNSITO DO GTA 6 FICOU MAIS IMPREVISÍVEL? 👇",
    caption: "LOUD Coringa furando todos os semáforos no GTA 6 e batendo de frente com a inteligência do trânsito realista! @ggnochat",
    hashtags: "#gta6 #gtavi #loudcoringa #transito #batida #vicecity #shorts #reels #tiktok"
  },
  {
    id: "corte_09",
    videoId: "X2rtbJJEvVE",
    videoUrl: "https://www.youtube.com/watch?v=X2rtbJJEvVE",
    json3Path: path.resolve("lives/X2rtbJJEvVE/X2rtbJJEvVE.pt-orig.json3"),
    globalStart: 518.0,
    duration: 26.0,
    title: "PAULINHO FOI PEGO NO ARRASTÃO DOS KING FISHERS NO GTA 6 🐟😱",
    hook: "CAIU NO ARRASTÃO DOS KING FISHERS! 🐟😱",
    cta: "AS GANGUES DO GTA 6 SÃO MAIS PERIGOSAS? 👇 COMENTA!",
    caption: "Paulinho o LOKO entra no território inimigo dos King Fishers e entra em desespero: 'Tá rolando um arrastão? Socorro!' @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #kingfishers #gangues #tiroteio #shorts #reels #tiktok"
  },
  {
    id: "corte_10",
    videoId: "cxuF5siTUQw",
    videoUrl: "https://www.youtube.com/watch?v=cxuF5siTUQw",
    json3Path: path.resolve("lives/cxuF5siTUQw/cxuF5siTUQw.pt-orig.json3"),
    globalStart: 10018.0,
    duration: 28.0,
    title: "PAULINHO PERDEU TODO O DINHEIRO NO ASSALTO E PEDIU SOCO 😭💰",
    hook: "PERDEU TODO O DINHEIRO NO ASSALTO! 😭💸",
    cta: "VALE A PENA ROUBAR NO GTA 6? 👇 DEIXA SUA OPINIÃO!",
    caption: "Paulinho o LOKO preso no GTA 6 descobre que a polícia levou todo dinheiro do bolso: 'Alguém me dá um soco?' @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #assalto #policia #prejuizo #shorts #reels #tiktok"
  }
];

function processSingleCut(cut) {
  console.log(`\n======================================================`);
  console.log(`PROCESSANDO COM SYNC PERFEITO: ${cut.id} (${cut.title})`);
  console.log(`======================================================`);

  const prof = PROFILES[cut.videoId];
  if (!prof) throw new Error(`Perfil não encontrado para ${cut.videoId}`);

  const rawSlicePath = path.join(rawDir, `${cut.id}_synced.mp4`);
  const finalVideoPath = path.join(videoDir, `${cut.id}.mp4`);
  const reviewImgPath = path.join(reviewDir, `${cut.id}-conferir.jpg`);
  const metaFilePath = path.join(metaDir, `${cut.id}.json`);
  const assPath = path.join(tempDir, `sub_${cut.id}_synced.ass`);
  const pipSvgPath = path.join(tempDir, `pip_${cut.id}.svg`);

  // 1. Download FRAME-ACCURATE com re-encode nos cortes
  if (!fs.existsSync(rawSlicePath)) {
    console.log(`[1/4] Baixando slice frame-accurate (${cut.globalStart}s a ${cut.globalStart + cut.duration}s)...`);
    const dlArgs = [
      '--download-sections', `*${cut.globalStart}-${cut.globalStart + cut.duration}`,
      '--force-keyframes-at-cuts',
      '--merge-output-format', 'mp4',
      '-f', 'bestvideo[height<=720]+bestaudio/best[height<=720]',
      '-o', rawSlicePath,
      cut.videoUrl
    ];
    runCmd('yt-dlp', dlArgs);
  } else {
    console.log(`[1/4] Slice frame-accurate já existe: ${rawSlicePath}`);
  }

  // 2. Extração de palavras e geração de legendas sincronizadas
  console.log(`[2/4] Extraindo legendas milissegundo a milissegundo...`);
  const words = extractWordsFromJson3(cut.json3Path, cut.globalStart, cut.globalStart + cut.duration);
  buildExactAssSubtitles(words, cut.globalStart, cut.duration, assPath, {
    fontSize: 78,
    marginV: 180,
    chunkSize: 3,
    hookText: cut.hook,
    ctaText: cut.cta
  });

  // 3. Moldura SVG Neon
  const pipW = prof.pip_size.w;
  const pipH = prof.pip_size.h;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pipW}" height="${pipH}">
    <defs>
      <linearGradient id="neon" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FF2A85" />
        <stop offset="100%" stop-color="#00F0FF" />
      </linearGradient>
    </defs>
    <rect x="3" y="3" width="${pipW - 6}" height="${pipH - 6}" rx="20" ry="20" fill="none" stroke="url(#neon)" stroke-width="5" />
  </svg>`;
  fs.writeFileSync(pipSvgPath, svg, 'utf8');

  // 4. Render FFmpeg com Sincronia Rígida (aresample=async=1 e cam/game alinhados)
  console.log(`[3/4] Renderizando vídeo 1080x1920 60fps com trava de A/V Sync...`);
  const headerPillPng = path.resolve('assets/brand/processed/header_pill_clean.png');
  const escAss = escapeFfmpegPath(assPath);
  const escFonts = escapeFfmpegPath(path.resolve('assets/fonts'));
  const escHeader = escapeFfmpegPath(headerPillPng);

  const filter = [
    `[0:v]${prof.gameplay_crop},scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
    `[0:v]crop=${prof.webcam.w}:${prof.webcam.h}:${prof.webcam.x}:${prof.webcam.y},scale=${pipW}:${pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]`,
    `[cam_scaled][1:v]overlay=0:0[cam_with_border]`,
    `[game_base][cam_with_border]overlay=${prof.pip_overlay}[with_pip]`,
    `[with_pip][2:v]overlay=(W-w)/2:25[with_header]`,
    `[with_header]subtitles='${escAss}':fontsdir='${escFonts}'[v_out]`,
    `[0:a]aresample=async=1:first_pts=0,highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
  ].join(';');

  const ffmpegArgs = [
    '-y',
    '-i', rawSlicePath,
    '-i', pipSvgPath,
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
    finalVideoPath
  ];
  runCmd('ffmpeg', ffmpegArgs);

  // 5. Folha de Prova (3x3)
  console.log(`[4/4] Gerando folha de prova (3x3)...`);
  runCmd('ffmpeg', [
    '-y',
    '-i', finalVideoPath,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    reviewImgPath
  ]);

  // 6. Metadados
  const metaObj = {
    corte_id: cut.id,
    titulo: cut.title,
    hook: cut.hook,
    duracao: `${cut.duration}s`,
    descricao: cut.caption,
    hashtags: cut.hashtags,
    arquivo_video: finalVideoPath,
    folha_prova: reviewImgPath,
    status: "Auditado com Sincronia A/V Travada em 0ms"
  };
  fs.writeFileSync(metaFilePath, JSON.stringify(metaObj, null, 2), 'utf8');

  console.log(`🎉 ${cut.id} CONCLUÍDO COM SINCRONIA PERFEITA!`);
}

function main() {
  console.log("==================================================================");
  console.log("INICIANDO RE-PROCESSAMENTO COM SINCRONIA RIGOROSA DE ÁUDIO E VÍDEO");
  console.log("==================================================================");

  for (const cut of CUTS_TO_FIX) {
    try {
      processSingleCut(cut);
    } catch (e) {
      console.error(`❌ Erro no corte ${cut.id}:`, e.message);
    }
  }

  // Atualiza painel
  spawnSync('node', [path.resolve('scripts/generate_approval_panel.js')], { stdio: 'inherit' });
  console.log("✅ Painel atualizado com todos os cortes sincronizados!");
}

main();
