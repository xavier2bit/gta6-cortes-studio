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
  const rawPath = 'F:\\GTA 6 CORTES\\50_CORTES_AMANHA\\RAW\\01_paulinho_ferrari_real_raw.mp4';
  const finalVideo = 'F:\\GTA 6 CORTES\\50_CORTES_AMANHA\\VIDEOS\\corte_01.mp4';
  const reviewImg = 'F:\\GTA 6 CORTES\\50_CORTES_AMANHA\\CONFERIR\\corte_01-conferir.jpg';
  const assPath = 'F:\\GTA 6 CORTES\\temp\\subs_01_real.ass';
  const voicePath = 'F:\\GTA 6 CORTES\\temp\\voice_01_real.mp3';

  // Narração carioca sarcástica calibrada com os eventos reais do vídeo
  // 0-4s: Paulinho acelerando a Ferrari vermelha
  // 4-11s: Pisando fundo na rodovia
  // 12-16s: A batida violenta e o carro amassado
  // 17-22s: A cara de desespero do Paulinho sem acreditar
  console.log('[1/4] Gerando narração sarcástica perfeitamente sincronizada...');
  const voz = 'O Paulinho achou a primeira Ferrari no GTA 6, acelerou cantando pneu na rodovia... mas bastou uma curva pra perder o controle e abraçar o poste em cheio! A lataria foi de base e ele ficou sem palavras!';
  await runCmd('edge-tts', [
    '--voice', 'pt-BR-AntonioNeural',
    '--rate', '+18%',
    '--text', voz,
    '--write-media', voicePath
  ]);

  console.log('[2/4] Gerando legendas dinâmicas anti-colisão...');
  generateViralAss({
    outputPath: assPath,
    layout: 'split',
    hookText: 'ACHOU A 1ª FERRARI E BATEU NO POSTE! 😂',
    lines: [
      { start: 0.3, end: 4.5, text: 'PRIMEIRA FERRARI VERMELHA NA NOSSA MÃO...', highlight: 'PRIMEIRA FERRARI' },
      { start: 4.5, end: 9.8, text: 'ACELEROU CANTANDO PNEU NA RODOVIA DE VICE CITY! 🏎️', highlight: 'CANTANDO PNEU' },
      { start: 9.8, end: 14.8, text: 'BASTOU UMA CURVA PRA PERDER O CONTROLE E BATER!', highlight: 'PERDER O CONTROLE' },
      { start: 14.8, end: 19.5, text: 'A LATARIA FOI DE VASCO E ELE ENTROU EM CHOQUE! 💥', highlight: 'DE VASCO' }
    ],
    punch: {
      text: '🏎️ BATEU A FERRARI NO POSTE!',
      start: 13.8,
      end: 18.5
    },
    duration: 22.0
  });

  console.log('[3/4] Renderizando vídeo 1080x1920 com a ação completa (22s)...');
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

  // Inicia em 02.0s do trecho (onde ele já está acelerando a Ferrari vermelha) e dura 22s até o pós-batida
  await runCmd('ffmpeg', [
    '-y',
    '-ss', '00:02.0',
    '-t', '22.0',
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

  console.log('[4/4] Gerando folha de prova (6 frames auditados)...');
  await runCmd('ffmpeg', [
    '-y',
    '-i', finalVideo,
    '-vf', 'select=\'not(mod(n\\,45))\',scale=360:640,tile=3x2',
    '-frames:v', '1',
    '-q:v', '2',
    reviewImg
  ]);

  console.log('✅ CORTE 01 VERDADEIRO RENDERIZADO COM A FERRARI VERMELHA ACELERANDO, BATENDO E REAÇÃO COMPLETA!');
}

run().catch(console.error);
