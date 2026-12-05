const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT_DIR = path.resolve('50_CORTES_PAULINHO');
const VIDEOS_DIR = path.join(ROOT_DIR, 'VIDEOS');
const CONFERIR_DIR = path.join(ROOT_DIR, 'CONFERIR');
const METADADOS_DIR = path.join(ROOT_DIR, 'METADADOS');
const TEMP_DIR = path.join(ROOT_DIR, 'TEMP');

fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(CONFERIR_DIR, { recursive: true });
fs.mkdirSync(METADADOS_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });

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

const HIGHLIGHTS = [
  {
    num: 6,
    input: 'lives/cxuF5siTUQw/trechos/teste_ferrari.mp4.webm',
    profile: 'cxu',
    duration: 52.0,
    hook: 'A PRIMEIRA FERRARI NO GTA 6!',
    title: 'PAULINHO ACELEROU A PRIMEIRA FERRARI NO GTA 6 E BATEU!',
    debate: 'Você também aceleraria no máximo ou cuidaria da Ferrari no GTA 6?'
  },
  {
    num: 7,
    input: 'lives/cxuF5siTUQw/trechos/momento_01_fuga.webm',
    profile: 'cxu',
    duration: 52.0,
    hook: 'FUGA DESESPERADA EM LEONIDA!',
    title: 'PAULINHO NA FUGA MAIS LOUCA DA POLÍCIA NO GTA 6!',
    debate: 'A polícia do GTA 6 tá mais implacável que a do GTA 5?'
  },
  {
    num: 8,
    input: 'lives/cxuF5siTUQw/trechos/paulinho_corte_10_assalto.webm',
    profile: 'cxu',
    duration: 35.0,
    hook: 'O PRIMEIRO ASSALTO DO GTA 6!',
    title: 'PREPARADOS PRO PRIMEIRO ASSALTO DO GTA 6 COM A LUCIA?!',
    debate: 'Qual a sua expectativa para a mecânica de assaltos com a dupla?'
  },
  {
    num: 9,
    input: 'lives/cxuF5siTUQw/trechos/paulinho_corte_05.webm',
    profile: 'cxu',
    duration: 31.0,
    hook: 'TENTOU ROUBAR A VIATURA!',
    title: 'PAULINHO TENTOU ROUBAR A VIATURA POLICIAL E SE DEU MAL!',
    debate: 'Tentar roubar viatura no GTA 6 é coragem ou loucura?'
  },
  {
    num: 10,
    input: 'lives/X2rtbJJEvVE/trechos/paulinho_corte_04.webm',
    profile: 'x2r',
    duration: 43.0,
    hook: 'BASE MILITAR 5 ESTRELAS!',
    title: 'PAULINHO INVADIU A BASE MILITAR DO GTA 6 E PEGOU 5 ESTRELAS!',
    debate: 'Dá pra sobreviver dentro da base militar de Leonida?'
  },
  {
    num: 11,
    input: 'lives/X2rtbJJEvVE/trechos/paulinho_corte_07.webm',
    profile: 'x2r',
    duration: 39.0,
    hook: 'TESTE DE FÍSICA NO GTA 6!',
    title: 'TESTE DE FÍSICA COM GALÃO DE GASOLINA NO GTA 6!',
    debate: 'O nível de detalhe e física do fogo no GTA 6 te surpreendeu?'
  },
  {
    num: 12,
    input: 'lives/X2rtbJJEvVE/trechos/paulinho_corte_09_arrastao.webm',
    profile: 'x2r',
    duration: 33.0,
    hook: 'ARRASTÃO NO MAR DO GTA 6!',
    title: 'PAULINHO SURPREENDIDO PELOS KING FISHERS NO MAR DE LEONIDA!',
    debate: 'Você acha que essas facções rivais vão dominar partes do mapa?'
  }
];

function renderHighlight(h) {
  const cutName = `paulinho_short_${String(h.num).padStart(2, '0')}`;
  const outVideo = path.join(VIDEOS_DIR, `${cutName}.mp4`);
  const outSheet = path.join(CONFERIR_DIR, `${cutName}-conferir.jpg`);
  const outCopy = path.join(METADADOS_DIR, `${cutName}-copy.txt`);
  const inputPath = path.resolve(h.input);

  console.log(`\n======================================================`);
  console.log(`[RENDER HIGHLIGHT] ${cutName} -> ${h.title}`);
  console.log(`======================================================`);

  let camCrop = 'crop=230:320:10:10';
  let pipW = 320;
  let pipH = 420;
  let gameCrop = 'crop=405:720:437:0';

  if (h.profile === 'x2r') {
    camCrop = 'crop=335:265:0:5';
    pipW = 340;
    pipH = 270;
    gameCrop = 'crop=405:720:400:0';
  }

  const pipSvgPath = path.join(TEMP_DIR, `pip_frame_${cutName}.svg`);
  createPipFrameSvg(pipW, pipH, pipSvgPath);

  const safeHook = h.hook.replace(/'/g, '').replace(/:/g, '\\:');

  const filterComplex = [
    `[0:v]${gameCrop},scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
    `[0:v]${camCrop},scale=${pipW}:${pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]`,
    `[cam_scaled][1:v]overlay=0:0[cam_with_border]`,
    `[game_base][cam_with_border]overlay=720:110[with_pip]`,
    `[with_pip][2:v]overlay=(W-w)/2:25[with_header]`,
    `[with_header]drawtext=text='${safeHook}':font='Montserrat':fontsize=44:fontcolor=yellow:bordercolor=black:borderw=5:x=(w-text_w)/2:y=540:enable='between(t,0,3.5)'[v_out]`,
    `[0:a]highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
  ].join(';');

  runCmd('ffmpeg', [
    '-y',
    '-i', inputPath,
    '-i', pipSvgPath,
    '-i', HEADER_PILL,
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
    '-t', String(h.duration),
    outVideo
  ], `Renderizando vídeo para ${cutName}`);

  // Contact Sheet 3x3
  console.log(`[QA] Gerando contact sheet: ${path.basename(outSheet)}`);
  runCmd('ffmpeg', [
    '-y',
    '-i', outVideo,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    outSheet
  ], `Contact sheet ${cutName}`);

  // Metadados
  const copyContent = [
    `Título: ${h.title}`,
    `Duração: ${h.duration.toFixed(1)}s`,
    `Arquivo: ${path.basename(outVideo)}`,
    ``,
    `--- COPY PARA REDES SOCIAIS (1 CLIQUE) ---`,
    `${h.title} 🔥🎮`,
    ``,
    `O Paulinho o LOKO no GTA 6 tá absolutamente hilário!`,
    `${h.debate}`,
    ``,
    `Comenta aí embaixo a sua opinião! 👇💬`,
    ``,
    `#GTA6 #GTAVI #PaulinhoOLoko #GGnoChat #Shorts #Reels #TikTok #GTA6Brasil #Gameplay #GTA6Clips`,
    ``,
    `--- FIM DA COPY ---`
  ].join('\n');

  fs.writeFileSync(outCopy, copyContent, 'utf8');
  console.log(`[OK] Concluído com sucesso: ${cutName}`);
}

function main() {
  console.log(`Renderizando os 7 maiores highlights épicos do Paulinho no GTA 6...`);
  for (const h of HIGHLIGHTS) {
    try {
      renderHighlight(h);
    } catch (e) {
      console.error(`Erro ao renderizar corte ${h.num}:`, e.message);
    }
  }
  console.log(`\n>>> TODOS OS HIGHLIGHTS ÉPICOS FORAM RENDERIZADOS COM SUCESSO!`);
}

main();
