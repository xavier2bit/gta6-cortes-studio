const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { generateViralAss, fontsDir } = require('../lib/viral_subtitle_engine');

const rawVideo = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\04_motoqueiro_raw.mp4";
const outVideo = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS\\04_motoqueiro_cultura_br.mp4";
const approvedVideo = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\03_CORTES_APROVADOS\\04_motoqueiro_cultura_br.mp4";
const voiceMp3 = "F:\\GTA 6 CORTES\\temp\\voz_corte04_br.mp3";
const assFile = "F:\\GTA 6 CORTES\\temp\\corte04_br.ass";
const headerPill = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\header_pill_clean.png";

// Roteiro Carioca / Cultura BR Raiz
const textoVoz = "Irmão, o motoqueiro de Vice City achou que era o próprio Toretto da Shopee! Foi inventar de cortar o táxi pela direita e foi de Vasco em dois segundos. Nem o Detran explica essa física!";

console.log('1. Gerando narração com gíria BR raiz...');
execSync(`edge-tts --voice pt-BR-AntonioNeural --rate="+20%" --text "${textoVoz}" --write-media "${voiceMp3}"`);

console.log('2. Gerando legendas dinâmicas no tempo da fala...');
generateViralAss({
  outputPath: assFile,
  layout: 'direct',
  hookText: "O TORETTO DA SHOPEE FOI DE BASE! 🛵💥",
  duration: 22,
  lines: [
    { start: 0.3, end: 4.2, text: "IRMÃO, O MOTOQUEIRO ACHOU QUE ERA O TORETTO DA SHOPEE!", highlight: "TORETTO DA SHOPEE" },
    { start: 4.2, end: 8.0, text: "FOI INVENTAR DE CORTAR O TÁXI PELA DIREITA...", highlight: "PELA DIREITA" },
    { start: 8.0, end: 11.5, text: "E FOI DE VASCO EM DOIS SEGUNDOS! 😱", highlight: "FOI DE VASCO" },
    { start: 13.5, end: 18.5, text: "NEM O DETRAN EXPLICA ESSA FÍSICA DO GTA 6 😂", highlight: "NEM O DETRAN" }
  ],
  punch: {
    start: 9.8,
    end: 12.8,
    text: "💀 FOI DE VASCO!"
  }
});

console.log('3. Renderizando vídeo com áudio ducking e tipografia viral...');
const filter = [
  `[0:v]crop=607:1080:580:0,scale=1080:1920:flags=lanczos[game]`,
  `[game][1:v]overlay=35:35:eof_action=repeat[with_pill]`,
  `[with_pill]ass='${assFile.replace(/\\/g, '/').replace(/:/g, '\\:')}':fontsdir='${fontsDir.replace(/\\/g, '/').replace(/:/g, '\\:')}'[v_out]`,
  `[0:a]volume=0.50[a_game]`,
  `[2:a]adelay=300|300,volume=1.45[a_voice]`,
  `[a_game][a_voice]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.0:LRA=11[a_out]`
].join(';');

const args = [
  '-y',
  '-i', rawVideo,
  '-i', headerPill,
  '-i', voiceMp3,
  '-filter_complex', filter,
  '-map', '[v_out]',
  '-map', '[a_out]',
  '-t', '22',
  '-c:v', 'libx264',
  '-preset', 'veryfast',
  '-crf', '19',
  '-c:a', 'aac',
  '-b:a', '192k',
  '-r', '60',
  '-movflags', '+faststart',
  outVideo
];

const proc = spawn('ffmpeg', args, { windowsHide: true });
let stderr = '';
proc.stderr.on('data', d => { stderr += d.toString(); });
proc.on('close', code => {
  if (code === 0) {
    fs.copyFileSync(outVideo, approvedVideo);
    console.log('✅ Master Corte 04 Cultura BR renderizado:', outVideo);
  } else {
    console.error('❌ Erro no render:', stderr.slice(-600));
  }
});
