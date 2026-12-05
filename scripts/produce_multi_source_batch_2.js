/**
 * produce_multi_source_batch_2.js — Lote 2 de Produção em Massa Multi-Fonte
 * Renderiza 10 novos cortes virais de múltiplos criadores com storytelling em 3 atos,
 * legendas sincronizadas palavra a palavra, ganchos visuais e CTAs de debate.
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

  // 3. Filtro Completo com PTS Reset + Áudio 80Hz High-Pass + Normalização -16 LUFS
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

  // 4. Contact Sheet de QA (9 frames)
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

const BATCH_CUTS_2 = [
  // 1. LOUD Coringa — Tentando se livrar do corpo
  {
    id: 'coringa_corte_04_livrar_corpo',
    streamer: 'LOUD Coringa',
    videoId: '6IxKrzGPKek',
    videoUrl: 'https://www.youtube.com/watch?v=6IxKrzGPKek',
    slicePath: path.resolve('lives/6IxKrzGPKek/trechos/coringa_corte_04.webm'),
    json3Path: path.resolve('lives/6IxKrzGPKek/6IxKrzGPKek.pt-orig.json3'),
    globalStart: 5863.0,
    duration: 35.0,
    title: 'CORINGA TENTOU SE LIVRAR DO CORPO E A POLÍCIA CHEGOU! 🚨💀',
    hookVisual: 'TENTOU SE LIVRAR DO CORPO NO GTA 6! 🚨😱',
    ctaVisual: 'O QUE VOCÊ FARIA SE A POLÍCIA CHEGASSE NESSA HORA? 👇 COMENTA!',
    caption: `Coringa em pânico total tentando dar sumiço no corpo no GTA 6 e a viatura encostando na mesma hora! "A polícia tropa! Sai fdp!" 😂🚨
    
👇 O que você faria se a polícia chegasse bem na hora do sumiço? Deixa sua estratégia nos comentários!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #loudcoringa #coringa #policia #humor #shorts #reels #tiktok'
  },
  // 2. LOUD Coringa — Trânsito Noturno Realista
  {
    id: 'coringa_corte_05_transito_realista',
    streamer: 'LOUD Coringa',
    videoId: '6IxKrzGPKek',
    videoUrl: 'https://www.youtube.com/watch?v=6IxKrzGPKek',
    slicePath: path.resolve('lives/6IxKrzGPKek/trechos/coringa_corte_05.webm'),
    json3Path: path.resolve('lives/6IxKrzGPKek/6IxKrzGPKek.pt-orig.json3'),
    globalStart: 4568.0,
    duration: 26.0,
    title: 'A FÍSICA DO TRÂNSITO NOTURNO DO GTA 6 ASSUSTOU O CORINGA! 🌧️🚗',
    hookVisual: 'FÍSICA DO TRÂNSITO NOTURNO NO GTA 6! 🌧️🚗',
    ctaVisual: 'ESSE TRÂNSITO TÁ MAIS REALISTA QUE NA VIDA REAL? 👇 OPINE!',
    caption: `Coringa acelerando no meio da chuva de Vice City furando todos os sinais! A IA dos carros e o reflexo do asfalto molhado tão surreais! 😱🌧️
    
👇 Na sua opinião: O trânsito do GTA 6 tá mais realista que na vida real? Comenta aí!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #loudcoringa #graficos #transito #shorts #reels #tiktok'
  },
  // 3. IShowSpeed — Bonnie & Clyde Reaction
  {
    id: 'speed_corte_03_bonnie_clyde',
    streamer: 'IShowSpeed',
    videoId: 'OIeLbmyraRQ',
    videoUrl: 'https://www.youtube.com/watch?v=OIeLbmyraRQ',
    slicePath: path.resolve('lives/OIeLbmyraRQ/trechos/speed_corte_03.webm'),
    json3Path: path.resolve('lives/OIeLbmyraRQ/OIeLbmyraRQ.en-orig.json3'),
    globalStart: 18670.0,
    duration: 33.0,
    title: 'SPEED INDIGNADO COM A SEPARAÇÃO DE JASON E LUCIA NO GTA 6! 💔😡',
    hookVisual: 'SPEED REAGINDO AO FINAL DE LUCIA E JASON! 💔😂',
    ctaVisual: 'LUCIA E JASON DEVEM FICAR JUNTOS NO FINAL? 👇 DEIXE SEU VOTO!',
    caption: `IShowSpeed revoltado com o final de Jason e Lucia após 52 horas de live direto: "Trabalhei duro 52 horas pra vocês se separarem?! Morram juntos igual Bonnie & Clyde!" 😂💔
    
👇 Você acha que o casal deve ficar junto até o fim no GTA 6? Deixa sua opinião!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #ishowspeed #speed #lucia #jason #humor #shorts #reels #tiktok'
  },
  // 4. Alanzoka — Lavando Louça no GTA 6
  {
    id: 'alanzoka_corte_03_lavar_louca',
    streamer: 'alanzoka',
    videoId: 'kVy8zSfuRc0',
    videoUrl: 'https://www.youtube.com/watch?v=kVy8zSfuRc0',
    slicePath: path.resolve('lives/kVy8zSfuRc0/trechos/alanzoka_corte_03.webm'),
    json3Path: path.resolve('lives/kVy8zSfuRc0/kVy8zSfuRc0.pt-orig.json3'),
    globalStart: 9925.0,
    duration: 36.0,
    title: 'GTA 6 VIROU SIMULADOR DE DONO DE CASA COM O ALANZOKA! ☕🧼',
    hookVisual: 'GTA 6 VIROU SIMULADOR DE DONO DE CASA! ☕🧼',
    ctaVisual: 'VOCÊ VAI CUIDAR DA CASA OU SÓ FAZER GUERRA NO GTA 6? 👇',
    caption: `Alanzoka descobrindo que dá pra lavar louça, catar lixo e consertar a parede no GTA 6! "A hora que a Lucia voltar a casa vai tá no grau... isso se ela voltar né!" 😂🏠
    
👇 Você vai cuidar da casa ou só tocar o terror em Vice City? Diz nos comentários!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #alanzoka #donodecasa #humorgamer #shorts #reels #tiktok'
  },
  // 5. Alanzoka — Medo das Galinhas na Missão Furtiva
  {
    id: 'alanzoka_corte_04_stealth_galinhas',
    streamer: 'alanzoka',
    videoId: 'kVy8zSfuRc0',
    videoUrl: 'https://www.youtube.com/watch?v=kVy8zSfuRc0',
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
  // 6. LipaoGamer — Lúcia Saiu da Cadeia e Chegou a Polícia
  {
    id: 'lipao_corte_02_lucia_saiu_cadeia',
    streamer: 'LipaoGamer',
    videoId: 'lfqmnrTEu_4',
    videoUrl: 'https://www.youtube.com/watch?v=lfqmnrTEu_4',
    slicePath: path.resolve('lives/lfqmnrTEu_4/trechos/lipao_corte_02.webm'),
    json3Path: path.resolve('lives/lfqmnrTEu_4/lfqmnrTEu_4.pt-orig.json3'),
    globalStart: 27872.0,
    duration: 38.0,
    title: 'A LUCIA SAIU DA CADEIA E EM 5 SEGUNDOS A POLÍCIA CHEGOU! 🚨😱',
    hookVisual: 'LUCIA SAIU DA PRISÃO E DUROU 5 SEGUNDOS LIVRE! 🚔😱',
    ctaVisual: 'A POLÍCIA DO GTA 6 NÃO DÁ TRÉGUA NUNCA? 👇 DIZ AÍ!',
    caption: `LipaoGamer chocado: Lucia acabou de sair da penitenciária estadual e em 5 segundos já arrumou confusão com a polícia de Vice City! "Corre Lucia!" 😱🚔
    
👇 A polícia do GTA 6 parece ser a mais implacável de todos os tempos? Comenta!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #lipaogamer #lucia #policia #gameplay #shorts #reels #tiktok'
  },
  // 7. LipaoGamer — Encomende Flores pra Lúcia
  {
    id: 'lipao_corte_03_compre_flores',
    streamer: 'LipaoGamer',
    videoId: 'lfqmnrTEu_4',
    videoUrl: 'https://www.youtube.com/watch?v=lfqmnrTEu_4',
    slicePath: path.resolve('lives/lfqmnrTEu_4/trechos/lipao_corte_03.webm'),
    json3Path: path.resolve('lives/lfqmnrTEu_4/lfqmnrTEu_4.pt-orig.json3'),
    globalStart: 22175.0,
    duration: 40.0,
    title: 'A MISSÃO MAIS ROMÂNTICA DA HISTÓRIA DO GTA COM LIPAOGAMER! 💐💌',
    hookVisual: 'A MISSÃO MAIS ROMÂNTICA DO GTA 6! 💐💌',
    ctaVisual: 'VOCÊ MANDARIA FLORES PRA LUCIA OU DEIXAVA NA CADEIA? 👇',
    caption: `Lili cantou pra Lucia! Jason recebe ligação direta da prisão e a Rockstar manda uma missão romântica: encomendar flores pra entregar pra ela! Que detalhe sensacional! 😍💐
    
👇 Você mandaria flores pra Lucia ou deixava ela se virar na prisão? Diz nos comentários!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #lipaogamer #lucia #romance #curiosidades #shorts #reels #tiktok'
  },
  // 8. Paulinho o LOKO #1 — Preso e Perdeu Todo o Dinheiro
  {
    id: 'paulinho_corte_05_preso_perdeu_tudo',
    streamer: 'Paulinho o LOKO',
    videoId: 'cxuF5siTUQw',
    videoUrl: 'https://www.youtube.com/watch?v=cxuF5siTUQw',
    slicePath: path.resolve('lives/cxuF5siTUQw/trechos/paulinho_corte_05.webm'),
    json3Path: path.resolve('lives/cxuF5siTUQw/cxuF5siTUQw.pt-orig.json3'),
    globalStart: 10015.0,
    duration: 27.0,
    title: 'PAULINHO TENTOU ROUBAR A VIATURA E PERDEU TUDO NO GTA 6! 💸👮‍♂️',
    hookVisual: 'O QUE VOCÊ PERDE QUANDO É PRESO NO GTA 6? 💸👮‍♂️',
    ctaVisual: 'PERDER TODO O DINHEIRO AO SER PRESO É JUSTO? 👇 COMENTA!',
    caption: `Paulinho o LOKO tentou a proeza de roubar a viatura policial no GTA 6, foi preso e perdeu até o último centavo do bolso: "Muito burro cara, alguém me dá um soco!" 😂💸
    
👇 Você acha justo o sistema de penalidade do GTA 6 zerar sua grana ao ser preso? Opine!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #paulinhooloko #preso #humor #shorts #reels #tiktok'
  },
  // 9. Paulinho o LOKO #2 — Lúcia Mais Homem que o Jason
  {
    id: 'paulinho_corte_06_lucia_mais_homem',
    streamer: 'Paulinho o LOKO',
    videoId: 'X2rtbJJEvVE',
    videoUrl: 'https://www.youtube.com/watch?v=X2rtbJJEvVE',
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
  },
  // 10. Paulinho o LOKO #2 — Cercado e Sem Combustível
  {
    id: 'paulinho_corte_07_arrastao_combustivel',
    streamer: 'Paulinho o LOKO',
    videoId: 'X2rtbJJEvVE',
    videoUrl: 'https://www.youtube.com/watch?v=X2rtbJJEvVE',
    slicePath: path.resolve('lives/X2rtbJJEvVE/trechos/paulinho_corte_07.webm'),
    json3Path: path.resolve('lives/X2rtbJJEvVE/X2rtbJJEvVE.pt-orig.json3'),
    globalStart: 508.0,
    duration: 32.0,
    title: 'PAULINHO CERCO PELOS KING FISHERS E SEM GASOLINA NO GTA 6! ⛽🚤',
    hookVisual: 'CERCACO POR INIMIGOS E SEM COMBUSTÍVEL! ⛽🚤',
    ctaVisual: 'VOCÊ PULARIA NA ÁGUA CHEIA DE JACARÉ PRA FUGIR? 👇 OPINE!',
    caption: `Paulinho no pântano de Leonida cercado pelos temidos King Fishers e a gasolina da lancha acabando: "Socorro, vou ter que pular na água!" Pânico total! 😱🐊
    
👇 Você pularia na água infestada de jacarés do GTA 6 ou enfrentava os inimigos no tiro? Comenta!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #paulinhooloko #perigo #fuga #shorts #reels #tiktok'
  }
];

async function main() {
  console.log(`===========================================================`);
  console.log(`INICIANDO LOTE 2 MULTI-FONTE: ${BATCH_CUTS_2.length} NOVOS CORTES`);
  console.log(`===========================================================`);

  let count = 0;
  for (const cut of BATCH_CUTS_2) {
    try {
      renderCut(cut);
      count++;
    } catch (err) {
      console.error(`❌ ERRO NO CORTE ${cut.id}:`, err.message);
    }
  }

  console.log(`\n===========================================================`);
  console.log(`LOTE 2 FINALIZADO! TOTAL PROCESSADOS: ${count}/${BATCH_CUTS_2.length}`);
  console.log(`===========================================================`);
}

main();
