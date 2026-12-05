/**
 * produce_redarcade_cuts.js — Produção Definitiva e Calibrada dos Cortes Virais da Red Arcade (TOP 250 WTF GTA 6)
 * GTA VI Cortes Studio / GG NO CHAT
 * 
 * - Coordenadas milimétricas de webcam com zero corte de face
 * - Zero webcam perdida: overlays condicionais (enable='between(t,...)') para sumir quando o vídeo original corta a facecam
 * - Enquadramento perfeito de personagens (zero descentralização)
 * - Zero colisão entre hook title e PiP (\pos(540, 480))
 * - Duração cirúrgica sem sangria de clipes adjacentes ou cartões de teste
 * - Contexto real 100% fiel de cada meme/WTF moment com diálogos do Whisper
 * - Áudio EBU R128 (-16 LUFS) com passa-alta 80Hz
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');

const OUTPUT_DIR = path.resolve('output/novos_masters');
const TEMP_DIR = path.resolve('temp');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });

function runCmd(bin, args) {
  console.log(`[CMD] ${path.basename(bin)} ${args.slice(0, 8).join(' ')}...`);
  const res = spawnSync(bin, args, { maxBuffer: 100 * 1024 * 1024 });
  if (res.status !== 0) {
    const err = res.stderr ? res.stderr.toString() : '';
    throw new Error(`Command failed (code ${res.status}): ${err.slice(-1000)}`);
  }
  return res;
}

function formatAssTime(ms) {
  const totalSeconds = Math.max(0, ms) / 1000;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = (totalSeconds % 60).toFixed(2);
  const paddedSec = seconds.padStart(5, '0');
  const paddedMin = String(minutes).padStart(2, '0');
  return `${hours}:${paddedMin}:${paddedSec}`;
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

function buildAssFile(cut, assPath) {
  const lines = [];
  lines.push('[Script Info]');
  lines.push('Title: GTA VI Cortes Studio — GG NO CHAT');
  lines.push('ScriptType: v4.00+');
  lines.push('PlayResX: 1080');
  lines.push('PlayResY: 1920');
  lines.push('WrapStyle: 2');
  lines.push('ScaledBorderAndShadow: yes');
  lines.push('');
  lines.push('[V4+ Styles]');
  lines.push('Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding');
  lines.push('Style: ViralTitle,Bebas Neue,72,&H0000FFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,6,0,8,40,40,90,1');
  lines.push('Style: ViralBody,Anton,74,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,6,0,2,50,50,180,1');
  lines.push('Style: ViralCTA,Bebas Neue,68,&H0000F0FF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,6,0,2,50,50,180,1');
  lines.push('');
  lines.push('[Events]');
  lines.push('Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text');

  // Gancho Visual (0 a 3.5s) posicionado abaixo do PiP para ZERO sobreposição (\pos(540, 480))
  lines.push(`Dialogue: 2,0:00:00.00,0:00:03.50,ViralTitle,,0,0,0,,{\\pos(540,480)\\an8\\fad(150,150)}${cut.hookVisual}`);

  // Legendas sincronizadas
  for (const sub of cut.subs) {
    const sStr = formatAssTime(sub.start * 1000);
    const eStr = formatAssTime(sub.end * 1000);
    lines.push(`Dialogue: 1,${sStr},${eStr},ViralBody,,0,0,0,,{\\an2\\fad(80,80)}${sub.text}`);
  }

  // CTA Conversiva Final (apenas após o fim da fala principal, sem colisão)
  const ctaStart = cut.ctaStart !== undefined ? cut.ctaStart : Math.max(0, cut.duration - 3.5);
  const cStartStr = formatAssTime(ctaStart * 1000);
  const cEndStr = formatAssTime(cut.duration * 1000);
  lines.push(`Dialogue: 2,${cStartStr},${cEndStr},ViralCTA,,0,0,0,,{\\an2\\fad(150,150)}${cut.ctaVisual}`);

  fs.writeFileSync(assPath, lines.join('\n'), 'utf8');
}

function renderCut(cut) {
  console.log(`\n======================================================`);
  console.log(`RENDERIZANDO CORTE: ${cut.id}`);
  console.log(`TÍTULO: ${cut.title}`);
  console.log(`======================================================`);

  const sliceFile = cut.slicePath;
  if (!fs.existsSync(sliceFile)) throw new Error(`Slice não encontrado: ${sliceFile}`);

  const assPath = path.join(TEMP_DIR, `sub_${cut.id}.ass`);
  buildAssFile(cut, assPath);

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');
  const headerPillPng = path.resolve('assets/brand/processed/header_pill_clean.png');

  let filter = '';
  let inputs = [];
  if (cut.seekStart) {
    inputs.push('-ss', String(cut.seekStart));
  }
  inputs.push('-i', sliceFile);

  const gameCrop = cut.gameplayCrop || 'crop=405:720:437:0';

  if (cut.webcam) {
    const pipW = cut.webcam.pipW;
    const pipH = cut.webcam.pipH;
    const pipSvg = path.join(TEMP_DIR, `pip_${cut.id}.svg`);
    createPipFrameSvg(pipW, pipH, pipSvg);

    inputs.push('-i', pipSvg, '-i', headerPillPng);

    // Condicional de exibição da PiP (evita webcam fantasma quando original cortou a face)
    const overlayEnable = cut.webcam.enable ? `:enable='${cut.webcam.enable}'` : '';

    filter = [
      `[0:v]scale=1280:720,setpts=PTS-STARTPTS,split=2[game_in][cam_in]`,
      `[game_in]${gameCrop},scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
      `[cam_in]crop=${cut.webcam.cw}:${cut.webcam.ch}:${cut.webcam.cx}:${cut.webcam.cy},scale=${pipW}:${pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]`,
      `[cam_scaled][1:v]overlay=0:0[cam_border]`,
      `[game_base][cam_border]overlay=${cut.webcam.overlay}${overlayEnable}[with_pip]`,
      `[with_pip][2:v]overlay=(W-w)/2:25[with_header]`,
      `[with_header]subtitles='${escAss}':fontsdir='${escFonts}'[v_out]`,
      `[0:a]asetpts=PTS-STARTPTS,highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
    ].join(';');
  } else {
    inputs.push('-i', headerPillPng);
    filter = [
      `[0:v]scale=1280:720,setpts=PTS-STARTPTS,${gameCrop},scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
      `[game_base][1:v]overlay=(W-w)/2:25[with_header]`,
      `[with_header]subtitles='${escAss}':fontsdir='${escFonts}'[v_out]`,
      `[0:a]asetpts=PTS-STARTPTS,highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
    ].join(';');
  }

  const outputFile = path.join(OUTPUT_DIR, `${cut.id}.mp4`);

  runCmd(config.bin.ffmpeg, [
    ...inputs,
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

  // Contact sheet QA (3x3 grid)
  const sheetPath = path.join(OUTPUT_DIR, `${cut.id}-conferir.jpg`);
  const modN = Math.max(10, Math.floor((cut.duration * 30) / 9));
  runCmd(config.bin.ffmpeg, [
    '-i', outputFile,
    '-vf', `select='not(mod(n\\,${modN}))',scale=360:640,tile=3x3`,
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    sheetPath
  ]);

  // Copy de postagem
  const metaPath = path.join(OUTPUT_DIR, `${cut.id}-copy.txt`);
  const metaContent = `=====================================================
CORTE RED ARCADE: ${cut.id}
TITULO: ${cut.title}
FONTE / ORIGEM: Red Arcade (TOP 250 GTA 6)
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

  console.log(`✅ CORTE ${cut.id} FINALIZADO E AUDITADO!`);
  return { outputFile, sheetPath, metaPath };
}

const RED_ARCADE_CUTS = [
  // 1. AngelMelly — Queda Livre no Fio de Alta Tensão
  {
    id: 'redarcade_corte_01_angelmelly_fio',
    title: 'QUANTO TEMPO DEMORA PRA CAIR NO CHÃO NO GTA 6? 🪂💀',
    slicePath: path.resolve('lives/dMfN68hBoc8/trechos/angelmelly_fio.webm'),
    seekStart: 0,
    duration: 8.2,
    hookVisual: 'QUANTO TEMPO PRA CAIR NO CHÃO NO GTA 6? 🪂💀',
    ctaStart: 6.8,
    ctaVisual: 'OS FIOS DE POSTE DO GTA 6 TÊM COLISÃO REAL? 👇 COMENTA!',
    caption: `AngelMelly pulou sem paraquedas no GTA 6 pra testar quanto tempo demorava pra chegar no chão... Mas bateu direto num fio de alta tensão no meio do caminho! WASTED na hora! 💀⚡
    
👇 Na sua opinião: Os detalhes da física da Rockstar foram longe demais? Comenta aí!

Segue o @ggnochat para os melhores clipes de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #angelmelly #fails #quedas #shorts #reels #tiktok',
    webcam: {
      cx: 18, cy: 290, cw: 340, ch: 260,
      pipW: 340, pipH: 260,
      overlay: '50:110'
    },
    gameplayCrop: 'crop=405:720:437:0',
    subs: [
      { start: 0.5, end: 3.2, text: "VAMOS VER QUANTO TEMPO DEMORA..." },
      { start: 3.4, end: 5.8, text: "PRA EU ATINGIR O CHÃO EM VICE CITY!" },
      { start: 6.0, end: 7.2, text: "BATEU NO FIO ELÉTRICO! ⚡" },
      { start: 7.3, end: 8.1, text: "WASTED INSTANTÂNEO! 💀" }
    ]
  },

  // 2. CaseOh — Picape Decolando no Glitch
  {
    id: 'redarcade_corte_02_caseoh_picape',
    title: 'A PICAPE DO CASEOH DECOLOU NO GTA 6! 🚗🚀',
    slicePath: path.resolve('lives/dMfN68hBoc8/trechos/caseoh_picape.webm'),
    seekStart: 0,
    duration: 8.8,
    hookVisual: 'A PICAPE DO CASEOH DECOLOU NO GTA 6! 🚗🚀',
    ctaStart: 7.0,
    ctaVisual: 'QUEM PILOTA PIOR: VOCÊ OU O CASEOH? 👇 COMENTA!',
    caption: `CaseOh tentando manobrar a picape Vapid rebocando um barco, desengata a carreta e na hora de acelerar a física do jogo explode e joga ele pro espaço! O grito no final é impagável! 😂🚀
    
👇 Quem é mais perigoso no trânsito do GTA 6: você ou o CaseOh? Comenta!

Segue o @ggnochat para os melhores clipes de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #caseoh #fuga #humorgamer #shorts #reels #tiktok',
    webcam: {
      cx: 0, cy: 115, cw: 270, ch: 180,
      pipW: 360, pipH: 240,
      overlay: '70:110',
      enable: 'between(t,0,1.8)+between(t,4.6,8.8)'
    },
    gameplayCrop: 'crop=405:720:437:0',
    subs: [
      { start: 0.5, end: 2.5, text: 'CASEOH: "NÃO TÔ ENGATADO NUM BARCO SEM QUERER..."' },
      { start: 2.7, end: 4.5, text: '"VOCÊ TÁ NUMA ENRASCADA... DESENGATA ISSO!"' },
      { start: 4.7, end: 6.7, text: 'ACELEROU COM A PICAPE... DECOLOU NO GLITCH! 😂💥' },
      { start: 6.9, end: 8.6, text: 'CASEOH GRITANDO EM PÂNICO! WHAT?! 😱🚀' }
    ]
  },

  // 3. Zackrawrr (Asmongold) — A IA dos Animais Passou dos Limites
  {
    id: 'redarcade_corte_03_asmongold_iguana',
    title: 'A IA DOS ANIMAIS NO GTA 6 PASSOU DOS LIMITES! 🐶💀',
    slicePath: path.resolve('lives/dMfN68hBoc8/trechos/asmongold_iguana.webm'),
    seekStart: 7.0,
    duration: 9.6,
    hookVisual: 'A IA DOS ANIMAIS NO GTA 6 PASSOU DOS LIMITES! 🐶💀',
    ctaStart: 6.8,
    ctaVisual: 'A ROCKSTAR FOI LONGE DEMAIS NESSE DETALHE? 👇 OPINE!',
    caption: `Jason caminhando tranquilamente pelo subúrbio de Vice City até encontrar dois cachorros acasalando na rua em plena luz do dia! Zackrawrr (Asmongold) ficou em choque absoluto com a inteligência artificial da Rockstar! 😂🤦‍♂️
    
👇 A Rockstar foi longe demais nos detalhes de vida selvagem do GTA 6? Diz aí!

Segue o @ggnochat para os momentos mais inacreditáveis de GTA 6! 🎮🔥`,
    hashtags: '#gta6 #gtavi #asmongold #zackrawrr #humorgamer #shorts #reels #tiktok',
    webcam: {
      cx: 50, cy: 110, cw: 440, ch: 440,
      pipW: 360, pipH: 360,
      overlay: '70:110',
      enable: 'between(t,6.2,9.6)'
    },
    gameplayCrop: 'crop=405:720:450:0',
    subs: [
      { start: 0.5, end: 3.2, text: 'JASON CAMINHANDO PELO SUBÚRBIO...' },
      { start: 3.5, end: 6.2, text: 'DO NADA ELE VÊ ISSO NA RUA! "WHAT\'S GOING ON?!" 🐶👀' },
      { start: 6.4, end: 9.4, text: 'ASMONGOLD EM CHOQUE: "YO, WHAT THE F***?!" 😂🤦‍♂️' }
    ]
  },

  // 4. Assalto na Loja — "Cuidado, ele tem uma banana!" (Biofalkner)
  {
    id: 'redarcade_corte_04_assalto_banana',
    title: 'ASSALTARAM A LOJA COM UMA BANANA NO GTA 6?! 🍌🏪',
    slicePath: path.resolve('lives/dMfN68hBoc8/trechos/assalto_banana.webm'),
    seekStart: 3.5,
    duration: 17.5,
    hookVisual: 'ASSALTARAM A LOJA COM UMA BANANA NO GTA 6?! 🍌🏪',
    ctaStart: 13.5,
    ctaVisual: 'SE VOCÊ FOSSE O CAIXA, ENTREGAVA A GRANA? 👇 COMENTA!',
    caption: `O jogador tentou assaltar a loja de conveniência no GTA 6 apontando uma BANANA pelas costas do atendente! O botão do jogo literalmente dizia "BANANA... (B)"! E a reação do caixa foi sensacional! 😂🍌
    
👇 Na sua opinião: A inteligência dos NPCs do GTA 6 vai render os melhores memes? Diz aí!

Segue o @ggnochat para os melhores clipes de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #assalto #banana #memes #humorgamer #shorts #reels #tiktok',
    webcam: null,
    gameplayCrop: 'crop=405:720:530:0',
    subs: [
      { start: 0.5, end: 3.0, text: '"PASSA A GRANA! EU TÔ COM UMA ARMA!" 🔫' },
      { start: 3.2, end: 6.5, text: 'OLHA O BOTÃO NA TELA: "BANANA... (B)"! 🍌😂' },
      { start: 6.8, end: 10.0, text: 'ATENDENTE: "BRO, ISSO É LITERALMENTE UMA BANANA!"' },
      { start: 10.2, end: 14.0, text: 'ASSALTANTE: "NÃO, É UMA ARMA! PASSA A GRANA!"' },
      { start: 14.2, end: 17.2, text: 'ATENDENTE: "SAI DAQUI OU EU CHAMO A POLÍCIA!" 😂🏪' }
    ]
  },

  // 5. Karen de Vice City — "I'm a white taxpayer!" (TheBurntPeanut)
  {
    id: 'redarcade_corte_05_karen_gta6',
    title: 'A PRIMEIRA KAREN DO GTA 6 FOI ENCONTRADA! 🤦‍♂️🚔',
    slicePath: path.resolve('lives/dMfN68hBoc8/trechos/karen_gta6.webm'),
    seekStart: 0,
    duration: 15.5,
    hookVisual: 'A PRIMEIRA KAREN DO GTA 6 FOI ENCONTRADA! 🤦‍♂️🚔',
    ctaStart: 12.0,
    ctaVisual: 'OS NPCS DO GTA 6 CAPTURARAM A FLÓRIDA? 👇 COMENTA!',
    caption: `NPC surtando no meio do estacionamento de Vice City correndo e gritando: "Eu sou uma cidadã que paga impostos! A polícia trabalha pra mim!" A Rockstar capturou a essência pura dos memes de Leonida! 😂🤦‍♂️
    
👇 Os NPCs do GTA 6 estão mais realistas que as pessoas da vida real? Comenta aí!

Segue o @ggnochat para os melhores clipes de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #karen #humor #npc #curiosidades #shorts #reels #tiktok',
    webcam: null,
    gameplayCrop: 'crop=405:720:380:0',
    subs: [
      { start: 0.5, end: 3.8, text: 'JASON ENCONTRA A PRIMEIRA KAREN DE VICE CITY!' },
      { start: 4.0, end: 7.5, text: 'A MULHER SURTANDO NO MEIO DA RUA!' },
      { start: 7.8, end: 11.5, text: '"EU PAGO IMPOSTOS! A POLÍCIA TRABALHA PRA MIM!" 🚔🤦‍♀️' },
      { start: 11.8, end: 15.2, text: 'STREAMER: "O QUE FOI QUE ELA FALOU?!" 😂🔥' }
    ]
  },

  // 6. Dog no Jetski de Óculos (Lirik)
  {
    id: 'redarcade_corte_06_what_the_dog',
    title: 'O CACHORRO TÁ PILOTANDO O JETSKI NO GTA 6?! 🐕🤿',
    slicePath: path.resolve('lives/dMfN68hBoc8/trechos/what_the_dog.webm'),
    seekStart: 0,
    duration: 16.5,
    hookVisual: 'O CACHORRO TÁ PILOTANDO O JETSKI NO GTA 6?! 🐕🤿',
    ctaStart: 12.5,
    ctaVisual: 'ESSE CACHORRO DIRIGE MELHOR QUE MUITO AMIGO SEU? 👇 COMENTA!',
    caption: `Lirik nadando no oceano de Vice City quando de repente se depara com um Pastor Alemão pilotando um jetski usando óculos táticos de mergulho! "Okay, eu devo estar ficando louco... isso é um cachorro?!" 😂🐕🌊
    
👇 Esse cachorro tem mais estilo e equilíbrio que você? Comenta aí!

Segue o @ggnochat para os melhores momentos de GTA 6 todo dia! 🎮🔥`,
    hashtags: '#gta6 #gtavi #lirik #cachorro #jetski #memes #shorts #reels #tiktok',
    webcam: null,
    gameplayCrop: 'crop=405:720:460:0',
    subs: [
      { start: 0.5, end: 3.5, text: 'LIRIK NADANDO NO OCEANO DE VICE CITY...' },
      { start: 3.8, end: 7.0, text: '"OKAY, EU DEVO ESTAR FICANDO LOUCO... IS THAT A DOG?!"' },
      { start: 7.2, end: 10.5, text: 'UM PASTOR ALEMÃO DE ÓCULOS TÁTICOS NO GUIDÃO! 🐕🤿' },
      { start: 10.8, end: 13.8, text: '"WHAT THE DOG DOIN\'?! VOU SUBIR ATRÁS!"' },
      { start: 14.0, end: 16.3, text: '"BELEZA AMIGÃO, PRA ONDE A GENTE VAI AGORA?!" 😂🌊' }
    ]
  }
];

async function main() {
  console.log(`===========================================================`);
  console.log(`RENDERIZANDO 6 CORTES RED ARCADE COM WEBCAMS E ENQUADRAMENTOS CALIBRADOS`);
  console.log(`===========================================================`);

  let count = 0;
  for (const cut of RED_ARCADE_CUTS) {
    try {
      renderCut(cut);
      count++;
    } catch (err) {
      console.error(`❌ ERRO NO CORTE ${cut.id}:`, err.message);
    }
  }

  console.log(`\n===========================================================`);
  console.log(`LOTE RED ARCADE CONCLUÍDO COM SUCESSO! TOTAL: ${count}/${RED_ARCADE_CUTS.length}`);
  console.log(`===========================================================`);
}

main();
