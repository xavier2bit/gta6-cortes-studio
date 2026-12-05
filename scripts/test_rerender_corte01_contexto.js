const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { generateViralAss } = require('../lib/viral_subtitle_engine');

function runCmd(cmd, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { windowsHide: true });
    let stderr = '';
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      if (code === 0) resolve(true);
      else reject(new Error(stderr.slice(-600)));
    });
  });
}

async function run() {
  const rawPath = 'F:\\GTA 6 CORTES\\50_CORTES_AMANHA\\RAW\\01_paulinho_ferrari_contexto_raw.mp4';
  const finalVideo = 'F:\\GTA 6 CORTES\\50_CORTES_AMANHA\\VIDEOS\\corte_01.mp4';
  const reviewImg = 'F:\\GTA 6 CORTES\\50_CORTES_AMANHA\\CONFERIR\\corte_01-conferir.jpg';
  const assPath = 'F:\\GTA 6 CORTES\\temp\\subs_01_contexto.ass';
  const voicePath = 'F:\\GTA 6 CORTES\\temp\\voice_01_contexto.mp3';

  // 1. Download do trecho com CONTEXTO (9462s a 9484s - 22s de história completa)
  console.log('[1/5] Baixando trecho com contexto (22s)...');
  await runCmd('yt-dlp', [
    '--download-sections', '*9462-9484',
    '-f', 'bestvideo[height<=1080]+bestaudio/best',
    '--merge-output-format', 'mp4',
    '--force-keyframes-at-cuts',
    '-o', rawPath,
    'https://www.youtube.com/watch?v=cxuF5siTUQw'
  ]);

  // 2. Narração sarcástica com tempo pra respirar
  console.log('[2/5] Gerando narração com contexto...');
  const voz = 'O Paulinho achou a primeira Ferrari no GTA 6 e já saiu cantando pneu todo empolgado! Mas na primeira curva ele acelerou tudo, perdeu a traseira e abraçou o poste de frente! A lataria foi de arrasta pra cima e ele ficou sem palavras!';
  await runCmd('edge-tts', [
    '--voice', 'pt-BR-AntonioNeural',
    '--rate', '+15%',
    '--text', voz,
    '--write-media', voicePath
  ]);

  // 3. Legendas dinâmicas sem sobreposição
  console.log('[3/5] Gerando legendas limpas anti-colisão...');
  generateViralAss({
    outputPath: assPath,
    layout: 'split',
    hookText: 'ACHOU A 1ª FERRARI E BATEU NO POSTE! 😂',
    lines: [
      { start: 0.3, end: 4.8, text: 'O PAULINHO ACHOU A PRIMEIRA FERRARI NO GTA 6...', highlight: 'PRIMEIRA FERRARI' },
      { start: 4.8, end: 9.5, text: 'SAIU CANTANDO PNEU TODO EMPOLGADO NA AVENIDA! 🏎️', highlight: 'CANTANDO PNEU' },
      { start: 9.5, end: 14.2, text: 'NA PRIMEIRA CURVA ACELEROU TUDO E PERDEU A TRASEIRA!', highlight: 'PERDEU A TRASEIRA' },
      { start: 14.2, end: 18.5, text: 'ABRAÇOU O POSTE E A LATARIA FOI DE ARRASTA! 💥', highlight: 'DE ARRASTA' }
    ],
    punch: {
      text: '🏎️ FERRARI NO POSTE!',
      start: 13.5,
      end: 18.0
    },
    duration: 21.0
  });

  // 4. Render
  console.log('[4/5] Renderizando vídeo com contexto...');
  const assEscaped = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const headerEscaped = 'F\\:/GTA 6 CORTES/assets/brand/processed/header_pill_clean.png';
  const dividerEscaped = 'F\\:/GTA 6 CORTES/assets/brand/processed/divider_ggnochat_center.png';

  const filterComplex = [
    '[0:v]crop=340:220:40:40,scale=1080:690:flags=lanczos[cam]',
    '[0:v]crop=948:1080:486:0,scale=1080:1230:flags=lanczos[game]',
    '[cam][game]vstack=inputs=2[stacked]',
    `movie='${headerEscaped}'[pill]`,
    `movie='${dividerEscaped}'[div]`,
    '[stacked][div]overlay=x=0:y=685[with_div]',
    '[with_div][pill]overlay=x=(W-w)/2:y=60[with_brand]',
    `[with_brand]ass='${assEscaped}'[vfinal]`,
    '[0:a]volume=0.35,highpass=f=80[agame]',
    '[1:a]volume=1.85,highpass=f=80[avoice]',
    '[agame][avoice]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.5:LRA=11[afinal]'
  ].join(';');

  await runCmd('ffmpeg', [
    '-y',
    '-ss', '00:00.0',
    '-t', '21.0',
    '-i', rawPath,
    '-i', voicePath,
    '-filter_complex', filterComplex,
    '-map', '[vfinal]',
    '-map', '[afinal]',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    finalVideo
  ]);

  // 5. Folha de prova
  console.log('[5/5] Gerando nova folha de prova...');
  await runCmd('ffmpeg', [
    '-y',
    '-i', finalVideo,
    '-vf', 'select=\'not(mod(n\\,45))\',scale=360:640,tile=3x2',
    '-frames:v', '1',
    '-q:v', '2',
    reviewImg
  ]);

  console.log('🎉 CORTE 01 RE-RENDERIZADO COM SUCESSO E COM CONTEXTO!');
}

run().catch(console.error);
