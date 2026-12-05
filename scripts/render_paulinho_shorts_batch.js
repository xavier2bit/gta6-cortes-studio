const fs = require('fs');
const path = require('path');
const { spawnSync, execSync } = require('child_process');

// Diretórios principais
const ROOT_DIR = path.resolve('50_CORTES_PAULINHO');
const RAW_DIR = path.join(ROOT_DIR, 'RAW');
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

function probeVideo(filePath) {
  const vOut = execSync(`ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,duration -of json "${filePath}"`, { encoding: 'utf8' });
  const aOut = execSync(`ffprobe -v error -select_streams a:0 -show_entries stream=channels,sample_rate -of json "${filePath}"`, { encoding: 'utf8' });
  const vStream = JSON.parse(vOut).streams[0] || {};
  const aStream = JSON.parse(aOut).streams[0] || {};
  return {
    width: parseInt(vStream.width || 0, 10),
    height: parseInt(vStream.height || 0, 10),
    fps: vStream.r_frame_rate || '30/1',
    duration: parseFloat(vStream.duration || 0),
    hasAudio: !!aStream.sample_rate
  };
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

// Banco de dados de ganchos visuais e metadados para os cortes
const HOOK_METADATA = {
  'jhCo54PMFmw': {
    hookText: 'PAULINHO PEGOU 5 ESTRELAS!',
    title: 'PAULINHO O LOKO ENCARA 5 ESTRELAS NO GTA 6!',
    debate: 'Você acha que a polícia do GTA 6 tá mais apelona ou dá pra fugir de boa?'
  },
  'fGWCFvVNKN4': {
    hookText: 'A REAÇÃO DO PAULINHO NO GTA 6!',
    title: 'PAULINHO SE EMOCIONOU COM O INÍCIO DO GTA 6!',
    debate: 'Qual foi o detalhe do GTA 6 que mais te impressionou até agora?'
  },
  'xM9zoUmEcBY': {
    hookText: 'A FÍSICA DOS CARROS NO GTA 6!',
    title: 'PAULINHO TESTOU A DIREÇÃO DOS CARROS NO GTA 6!',
    debate: 'A física dos carros no GTA 6 tá mais realista que a do GTA 4 ou GTA 5?'
  },
  'NfSAEqgfFPI': {
    hookText: 'ATÉ QUEM CRITICA TÁ JOGANDO!',
    title: 'QUEM XINGA O GTA 6 TAMBÉM TÁ CURTINDO!',
    debate: 'Tem gente reclamando à toa ou o GTA 6 tem defeitos reais?'
  },
  'Dbrak7IDijk': {
    hookText: 'PAULINHO FICOU COMPLETAMENTE MALUCO!',
    title: 'PAULINHO ENLOUQUECEU COM O PRÓLOGO DE VICE CITY!',
    debate: 'O prólogo de Vice City dois anos atrás surpreendeu você também?'
  }
};

function renderPaulinhoShort(file, index) {
  const rawPath = path.join(RAW_DIR, file);
  const baseName = path.basename(file, path.extname(file));
  const cutName = `paulinho_short_${String(index).padStart(2, '0')}`;
  const outVideo = path.join(VIDEOS_DIR, `${cutName}.mp4`);
  const outSheet = path.join(CONFERIR_DIR, `${cutName}-conferir.jpg`);
  const outCopy = path.join(METADADOS_DIR, `${cutName}-copy.txt`);

  console.log(`\n======================================================`);
  console.log(`[RENDER] ${cutName} | Origem: ${file}`);
  console.log(`======================================================`);

  const info = probeVideo(rawPath);
  console.log(`Dimensões: ${info.width}x${info.height} | Duração: ${info.duration.toFixed(1)}s | FPS: ${info.fps}`);

  const meta = HOOK_METADATA[baseName] || {
    hookText: 'PAULINHO O LOKO NO GTA 6!',
    title: `MOMENTOS ÉPICOS DO PAULINHO NO GTA 6 #${index}`,
    debate: 'O que você achou dessa gameplay do Paulinho no GTA 6?'
  };

  const isLandscape = info.width >= info.height;
  let filterComplex = '';

  // Configurar PiP Frame SVG
  const pipW = 340;
  const pipH = 390;
  const pipSvgPath = path.join(TEMP_DIR, `pip_frame_${cutName}.svg`);
  createPipFrameSvg(pipW, pipH, pipSvgPath);

  // Escaping para drawtext
  const safeHook = meta.hookText.replace(/'/g, '').replace(/:/g, '\\:');

  if (isLandscape) {
    // Definir crop de webcam proporcional à resolução
    let camCrop = 'crop=345:400:12:12';
    if (info.width === 2560) {
      camCrop = 'crop=460:533:16:16';
    } else if (info.height <= 864) {
      camCrop = 'crop=340:380:10:10';
    }

    // PiP posicionado no canto superior direito (x=700, y=110)
    // Header pill centralizado no topo (y=25)
    // Hook text logo abaixo da webcam (y=520) com fadeout em 3.5s
    filterComplex = [
      `[0:v]crop=ih*9/16:ih:(iw-ow)/2:0,scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]`,
      `[0:v]${camCrop},scale=${pipW}:${pipH}:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]`,
      `[cam_scaled][1:v]overlay=0:0[cam_with_border]`,
      `[game_base][cam_with_border]overlay=700:110[with_pip]`,
      `[with_pip][2:v]overlay=(W-w)/2:25[with_header]`,
      `[with_header]drawtext=text='${safeHook}':font='Montserrat':fontsize=44:fontcolor=yellow:bordercolor=black:borderw=5:x=(w-text_w)/2:y=520:enable='between(t,0,3.5)'[v_out]`,
      `[0:a]highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
    ].join(';');
  } else {
    // Vídeo já é vertical (9:16)
    filterComplex = [
      `[0:v]scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[v_scaled]`,
      `[v_scaled][1:v]overlay=(W-w)/2:25[with_header]`,
      `[with_header]drawtext=text='${safeHook}':font='Montserrat':fontsize=44:fontcolor=yellow:bordercolor=black:borderw=5:x=(w-text_w)/2:y=480:enable='between(t,0,3.5)'[v_out]`,
      `[0:a]highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]`
    ].join(';');
  }

  const ffmpegInputs = isLandscape
    ? ['-i', rawPath, '-i', pipSvgPath, '-i', HEADER_PILL]
    : ['-i', rawPath, '-i', HEADER_PILL];

  runCmd('ffmpeg', [
    '-y',
    ...ffmpegInputs,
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
  ], `Renderizando vídeo vertical para ${cutName}`);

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

  // Copy e Metadados
  const copyContent = [
    `Título: ${meta.title}`,
    `Duração: ${info.duration.toFixed(1)}s`,
    `Arquivo: ${path.basename(outVideo)}`,
    ``,
    `--- COPY PARA REDES SOCIAIS (1 CLIQUE) ---`,
    `${meta.title} 🔥🎮`,
    ``,
    `O Paulinho o LOKO jogando GTA 6 tá bom demais!`,
    `${meta.debate}`,
    ``,
    `Deixa nos comentários o que você achou! 👇💬`,
    ``,
    `#GTA6 #GTAVI #PaulinhoOLoko #GGnoChat #Shorts #Reels #TikTok #GTA6Brasil #Gameplay #GTA6Clips`,
    ``,
    `--- FIM DA COPY ---`
  ].join('\n');

  fs.writeFileSync(outCopy, copyContent, 'utf8');
  console.log(`[OK] Concluído com sucesso: ${cutName}`);
  return { outVideo, outSheet, outCopy };
}

function main() {
  const rawFiles = fs.readdirSync(RAW_DIR).filter(f => f.endsWith('.mp4'));
  console.log(`Iniciando processamento em lote de ${rawFiles.length} shorts em ${RAW_DIR}...`);

  let index = 1;
  const rendered = [];
  for (const f of rawFiles) {
    try {
      const res = renderPaulinhoShort(f, index);
      rendered.push(res);
      index++;
    } catch (err) {
      console.error(`[ERRO] Falha ao processar ${f}:`, err.message);
    }
  }

  console.log(`\n======================================================`);
  console.log(`TOTAL RENDERIZADO: ${rendered.length} cortes verticais`);
  console.log(`Vídeos em: ${VIDEOS_DIR}`);
  console.log(`Provas visuais em: ${CONFERIR_DIR}`);
  console.log(`======================================================\n`);
}

main();
