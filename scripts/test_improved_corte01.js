const fs = require('fs');
const { spawn } = require('child_process');
const path = require('path');
const { generateViralAss, fontsDir } = require('../lib/viral_subtitle_engine');

const headerPill = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\header_pill_clean.png";
const dividerPng = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\divider_ggnochat_center.png";
const rawVideo = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\01_guindaste_raw.mp4";
const outTest = "F:\\GTA 6 CORTES\\temp\\test_corte01_v3.mp4";
const assFile = "F:\\GTA 6 CORTES\\temp\\corte01_v3.ass";

generateViralAss({
  outputPath: assFile,
  layout: 'split',
  hookText: "SUBIU NO GUINDASTE E DEU RUIM! 💀",
  duration: 22,
  lines: [
    { start: 3.5, end: 6.8, text: "ELE ACHOU QUE IA ESCAPAR NO TOPO...", highlight: "ESCAPAR" },
    { start: 6.8, end: 9.8, text: "500 METROS DE ALTURA EM VICE CITY!", highlight: "500 METROS" },
    { start: 9.8, end: 11.8, text: "OLHA A QUEDA LIVRE DISSO! 😱", highlight: "QUEDA LIVRE" },
    { start: 13.8, end: 17.5, text: "A FÍSICA DO GTA 6 NÃO TE PERDOA 😂", highlight: "NÃO TE PERDOA" },
    { start: 17.5, end: 19.5, text: "QUEM MAIS JÁ CAIU ASSIM? COMENTA AÍ!", highlight: "COMENTA AÍ" }
  ],
  punch: {
    start: 11.5,
    end: 13.8,
    text: "💀 DEU RUIM DEMAIS!"
  }
});

const filter = [
  `[0:v]crop=385:242:0:484,scale=1080:690:flags=lanczos[cam]`,
  `[0:v]crop=948:1080:520:0,scale=1080:1230:flags=lanczos[game]`,
  `color=c=#0A0612:s=1080x1920:r=60[bg]`,
  `[bg][cam]overlay=0:0[bg_cam]`,
  `[bg_cam][game]overlay=0:690[composed]`,
  `[composed][1:v]overlay=0:645:eof_action=repeat[with_div]`,
  `[with_div][2:v]overlay=35:35:eof_action=repeat[with_pill]`,
  `[with_pill]ass='${assFile.replace(/\\/g, '/').replace(/:/g, '\\:')}':fontsdir='${fontsDir.replace(/\\/g, '/').replace(/:/g, '\\:')}'[v_out]`
].join(';');

const args = [
  '-y',
  '-i', rawVideo,
  '-i', dividerPng,
  '-i', headerPill,
  '-filter_complex', filter,
  '-map', '[v_out]',
  '-map', '0:a',
  '-t', '22',
  '-af', 'loudnorm=I=-16:TP=-1.0:LRA=11',
  '-c:v', 'libx264',
  '-preset', 'veryfast',
  '-crf', '19',
  '-c:a', 'aac',
  '-b:a', '192k',
  '-r', '60',
  '-movflags', '+faststart',
  outTest
];

console.log('Rendering test corte 01 v3...');
const proc = spawn('ffmpeg', args, { windowsHide: true });
let stderr = '';
proc.stderr.on('data', d => { stderr += d.toString(); });
proc.on('close', code => {
  if (code === 0) {
    console.log('✅ Render completed successfully:', outTest);
  } else {
    console.error('❌ Render failed:', stderr.slice(-600));
  }
});
