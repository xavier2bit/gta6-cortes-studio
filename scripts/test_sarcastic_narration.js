const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { generateViralAss, fontsDir } = require('../lib/viral_subtitle_engine');

const rawVideo = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\03_policia_raw.mp4";
const outWithVoice = "F:\\GTA 6 CORTES\\temp\\corte03_narracao_sarcasmo.mp4";
const voiceMp3 = "F:\\GTA 6 CORTES\\temp\\voz_corte03.mp3";
const assFile = "F:\\GTA 6 CORTES\\temp\\corte03_sarcasmo.ass";
const headerPill = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\header_pill_clean.png";

const textoVoz = "A polícia de Vice City é super carinhosa, rapaziada! O cidadão tava só dando um passeio no mato e levou aquele tackle cinematográfico no capô. Nota dez pela recepção!";

// 1. Generate Voice with edge-tts
console.log('Generating sarcastic voiceover...');
execSync(`edge-tts --voice pt-BR-AntonioNeural --rate="+14%" --text "${textoVoz}" --write-media "${voiceMp3}"`);

// 2. Generate ASS Subtitles matching the voice
generateViralAss({
  outputPath: assFile,
  layout: 'direct',
  hookText: "POLÍCIA MAIS CARINHOSA DE VICE CITY! 🚔😂",
  duration: 24,
  lines: [
    { start: 0.5, end: 4.5, text: "A POLÍCIA DE VICE CITY É SUPER CARINHOSA...", highlight: "SUPER CARINHOSA" },
    { start: 4.5, end: 8.5, text: "O CIDADÃO TAVA SÓ DANDO UM PASSEIO NO MATO...", highlight: "PASSEIO NO MATO" },
    { start: 8.5, end: 13.5, text: "E LEVOU AQUELE TACKLE NO CAPÔ DA VIATURA!", highlight: "TACKLE NO CAPÔ" },
    { start: 16.0, end: 20.0, text: "NOTA DEZ PELA RECEPÇÃO POLICIAL! 😂", highlight: "NOTA DEZ" }
  ],
  punch: {
    start: 13.8,
    end: 16.5,
    text: "🚔 CARINHO DA PM!"
  }
});

// 3. Render video with audio mix (voice + game audio with ducking)
// Game audio ducked by 5dB, voice at normal level
const filter = [
  `[0:v]crop=607:1080:550:0,scale=1080:1920:flags=lanczos[game]`,
  `[game][1:v]overlay=35:35:eof_action=repeat[with_pill]`,
  `[with_pill]ass='${assFile.replace(/\\/g, '/').replace(/:/g, '\\:')}':fontsdir='${fontsDir.replace(/\\/g, '/').replace(/:/g, '\\:')}'[v_out]`,
  `[0:a]volume=0.55[a_game]`,
  `[2:a]adelay=400|400,volume=1.4[a_voice]`,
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
  '-t', '24',
  '-c:v', 'libx264',
  '-preset', 'veryfast',
  '-crf', '19',
  '-c:a', 'aac',
  '-b:a', '192k',
  '-r', '60',
  '-movflags', '+faststart',
  outWithVoice
];

console.log('Rendering video with sarcastic voiceover...');
const proc = spawn('ffmpeg', args, { windowsHide: true });
let stderr = '';
proc.stderr.on('data', d => { stderr += d.toString(); });
proc.on('close', code => {
  if (code === 0) {
    console.log('✅ Video com narração sarcástica pronto:', outWithVoice);
  } else {
    console.error('❌ Erro no render:', stderr.slice(-600));
  }
});
