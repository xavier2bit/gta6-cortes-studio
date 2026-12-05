const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const baseDir = path.resolve('cortes terça dia 24');
const rawDir = path.join(baseDir, 'RAW');
const videosDir = path.join(baseDir, 'VIDEOS');
const conferirDir = path.join(baseDir, 'CONFERIR');
const metaDir = path.join(baseDir, 'METADADOS');
const tempDir = path.join(baseDir, 'TEMP');

fs.mkdirSync(videosDir, { recursive: true });
fs.mkdirSync(conferirDir, { recursive: true });
fs.mkdirSync(metaDir, { recursive: true });
fs.mkdirSync(tempDir, { recursive: true });

const HEADER_PILL = path.resolve('assets/brand/processed/header_pill_clean.png');

function runCmd(bin, args, desc = '') {
  if (desc) console.log(`[EXEC] ${desc}`);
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
      <feGaussianBlur stdDeviation="4" result="blur" />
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

const CORTES_TERCA = [
  {
    num: 1,
    creator: "Paulinho o Loko",
    rawFile: "paulinho_policial_jacares.mp4",
    title: "PAULINHO LEVOU O POLICIAL PRO MEIO DOS JACARÉS NO GTA 6!",
    hook: "JACARÉS VS POLÍCIA NO GTA 6!",
    time: "10:00 BRT",
    camCrop: "crop=340:380:12:12",
    pipW: 340,
    pipH: 380,
    pipOverlay: "700:110",
    debate: "Você acha que a inteligência artificial dos animais no GTA 6 tá mais avançada?"
  },
  {
    num: 2,
    creator: "Sidão Games",
    rawFile: "sidao_fisica_realista.mp4",
    title: "O GTA 6 TÁ REALISTA ATÉ DEMAIS SEGUNDO O SIDÃO GAMES!",
    hook: "GTA 6 É REALISTA DEMAIS?!",
    time: "12:30 BRT",
    camCrop: "crop=700:600:3120:30", // 4K -> extrai a webcam do Sidão
    pipW: 340,
    pipH: 320,
    pipOverlay: "700:110",
    debate: "Você prefere um jogo ultra realista ou um estilo mais arcade e solto?"
  },
  {
    num: 3,
    creator: "Sidão Games",
    rawFile: "sidao_gta6_vs_gta5.mp4",
    title: "GTA 6 VS GTA 5: A EVOLUÇÃO GRÁFICA DE 13 ANOS NA PRAIA!",
    hook: "GTA 5 VS GTA 6 NA PRAIA!",
    time: "15:00 BRT",
    isSplit: true,
    debate: "A diferença da densidade de pessoas na praia do GTA 6 te impressionou?"
  },
  {
    num: 4,
    creator: "Davy Jones",
    rawFile: "davy_todo_perdido.mp4",
    title: "DAVY JONES TOTALMENTE PERDIDO NO GTA 6 É BOM DEMAIS!",
    hook: "DAVY JONES PERDIDO NO GTA 6!",
    time: "17:30 BRT",
    camCrop: "crop=410:240:1500:100", // webcam do Davy com fone vermelho
    pipW: 350,
    pipH: 260,
    pipOverlay: "700:110",
    debate: "Quem mais se perde no mapa novo de Leonida jogando pela primeira vez?"
  },
  {
    num: 5,
    creator: "Davy Jones",
    rawFile: "davy_opiniao_gta6.mp4",
    title: "A OPINIÃO SINCERA DO DAVY JONES SOBRE O GTA 6!",
    hook: "A OPINIÃO DO DAVY SOBRE GTA 6!",
    time: "19:45 BRT",
    isTalkingHead: true,
    debate: "Você concorda com os pontos positivos e críticas do Davy Jones?"
  },
  {
    num: 6,
    creator: "Paulinho o Loko",
    rawFile: "paulinho_doidao_vice_city.mp4",
    title: "PAULINHO TOTALMENTE DOIDÃO NA VICE CITY DO GTA 6!",
    hook: "PAULINHO DOIDÃO EM VICE CITY!",
    time: "21:30 BRT",
    camCrop: "crop=340:380:12:12",
    pipW: 340,
    pipH: 380,
    pipOverlay: "700:110",
    debate: "Qual a melhor parte de explorar Vice City à noite com os carros velozes?"
  }
];

function renderCorte(c) {
  const cutName = `terca_corte_${String(c.num).padStart(2, '0')}`;
  const rawPath = path.join(rawDir, c.rawFile);
  const outVideo = path.join(videosDir, `${cutName}.mp4`);
  const outSheet = path.join(conferirDir, `${cutName}-conferir.jpg`);
  const outCopy = path.join(metaDir, `${cutName}-copy.txt`);

  console.log(`\n======================================================`);
  console.log(`[RENDER TERÇA 24] ${cutName} -> ${c.title} (${c.creator})`);
  console.log(`======================================================`);

  if (!fs.existsSync(rawPath)) {
    throw new Error(`Arquivo RAW não encontrado: ${rawPath}`);
  }

  const pipSvgPath = path.join(tempDir, `pip_frame_${cutName}.svg`);
  if (c.pipW && c.pipH) {
    createPipFrameSvg(c.pipW, c.pipH, pipSvgPath);
  }

  const safeHook = c.hook.replace(/'/g, '').replace(/:/g, '\\:');
  let filterComplex = '';
  let inputs = [];

  if (c.isSplit) {
    // Corte 3: Comparativo split de GTA 5 vs GTA 6 (Sidão)
    // Corta a parte central 9:16 mantendo a divisão entre os dois jogos
    filterComplex = [
      `[0:v]crop=ih*9/16:ih:(iw-ow)/2:0,scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[v_base]`,
      `[v_base][1:v]overlay=(W-w)/2:25[with_header]`,
      `[with_header]drawtext=text='${safeHook}':font='Montserrat':fontsize=44:fontcolor=yellow:bordercolor=black:borderw=5:x=(w-text_w)/2:y=480:enable='between(t,0,3.5)'[v_out]`,
      `[0:a]highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
    ].join(';');
    inputs = ['-i', rawPath, '-i', HEADER_PILL];
  } else if (c.isTalkingHead) {
    // Corte 5: Davy Jones talking head (análise)
    filterComplex = [
      `[0:v]crop=ih*9/16:ih:(iw-ow)/2:0,scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[v_base]`,
      `[v_base][1:v]overlay=(W-w)/2:25[with_header]`,
      `[with_header]drawtext=text='${safeHook}':font='Montserrat':fontsize=44:fontcolor=yellow:bordercolor=black:borderw=5:x=(w-text_w)/2:y=480:enable='between(t,0,3.5)'[v_out]`,
      `[0:a]highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
    ].join(';');
    inputs = ['-i', rawPath, '-i', HEADER_PILL];
  } else {
    // Layout Padrão: Gameplay 9:16 central + Webcam flutuante neon + Header Pill
    filterComplex = [
      `[0:v]crop=ih*9/16:ih:(iw-ow)/2:0,scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
      `[0:v]${c.camCrop},scale=${c.pipW}:${c.pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]`,
      `[cam_scaled][1:v]overlay=0:0[cam_with_border]`,
      `[game_base][cam_with_border]overlay=${c.pipOverlay}[with_pip]`,
      `[with_pip][2:v]overlay=(W-w)/2:25[with_header]`,
      `[with_header]drawtext=text='${safeHook}':font='Montserrat':fontsize=44:fontcolor=yellow:bordercolor=black:borderw=5:x=(w-text_w)/2:y=520:enable='between(t,0,3.5)'[v_out]`,
      `[0:a]highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
    ].join(';');
    inputs = ['-i', rawPath, '-i', pipSvgPath, '-i', HEADER_PILL];
  }

  runCmd('ffmpeg', [
    '-y',
    ...inputs,
    '-filter_complex', filterComplex,
    '-map', '[v_out]',
    '-map', '[a_out]',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '19',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-movflags', '+faststart',
    '-pix_fmt', 'yuv420p',
    '-r', '60',
    outVideo
  ], `Renderizando ${cutName}`);

  // Contact sheet 3x3
  console.log(`[QA] Gerando contact sheet: ${path.basename(outSheet)}`);
  runCmd('ffmpeg', [
    '-y',
    '-i', outVideo,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    outSheet
  ], `Contact sheet ${cutName}`);

  // Copy e Metadados
  const copyContent = [
    `Grade: Terça-feira (24/11/2026)`,
    `Horário Sugerido: ${c.time}`,
    `Criador: ${c.creator}`,
    `Título: ${c.title}`,
    `Arquivo: ${cutName}.mp4`,
    ``,
    `--- COPY PARA REDES SOCIAIS (1 CLIQUE) ---`,
    `${c.title} 🔥🎮`,
    ``,
    `Momento imperdível de GTA 6 com ${c.creator}!`,
    `${c.debate}`,
    ``,
    `Comenta aí embaixo a sua opinião! 👇💬`,
    ``,
    `#GTA6 #GTAVI #${c.creator.replace(/\s+/g, '')} #GGnoChat #Shorts #Reels #TikTok #GTA6Brasil #Gameplay`,
    ``,
    `--- FIM DA COPY ---`
  ].join('\n');

  fs.writeFileSync(outCopy, copyContent, 'utf8');
  console.log(`[OK] Concluído com sucesso: ${cutName}`);
  return { outVideo, outSheet, outCopy };
}

function main() {
  console.log(`Iniciando renderização da nova grade de Terça-feira (24/11) com ${CORTES_TERCA.length} cortes inéditos...`);
  for (const c of CORTES_TERCA) {
    try {
      renderCorte(c);
    } catch (e) {
      console.error(`Erro ao renderizar ${c.title}:`, e.message);
    }
  }
  console.log(`\n>>> TODOS OS CORTES INÉDITOS DA TERÇA DIA 24 FORAM FINALIZADOS!`);
}

main();
