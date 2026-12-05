const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const config = require('../lib/config');
const { generateViralAss } = require('../lib/viral_subtitle_engine');

const outDir = path.resolve('output');
const tempDir = path.resolve('temp');

function runCmd(bin, args) {
  const res = spawnSync(bin, args, { maxBuffer: 100 * 1024 * 1024 });
  if (res.status !== 0) {
    const err = res.stderr ? res.stderr.toString() : '';
    throw new Error(`Command failed (code ${res.status}): ${err.slice(-1000)}`);
  }
  return res;
}

const extras = [
  {
    id: "extra_07",
    input: "lives/tO2qUggzukM/trechos/01.mp4",
    title: "FELIPE NETO DESCOBRINDO A FÍSICA DO GTA 6 😂",
    hook: "TENTOU ANDAR RETO E CAPOTOU! 😂",
    punch: "💀 FÍSICA COBROU CARO!",
    climax: 8.5,
    duration: 18.0,
    crop: "crop=405:720:437:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.0, text: "PRIMEIROS MINUTOS JOGANDO GTA 6...", highlight: "PRIMEIROS" },
      { start: 4.0, end: 8.0, text: "E O FELIPE JÁ CONSEGUIU QUEBRAR O CARRO! 😂", highlight: "QUEBRAR" },
      { start: 10.0, end: 16.5, text: "VICE CITY NÃO TEM PIEDADE DE NINGUÉM 💀", highlight: "PIEDADE" }
    ]
  },
  {
    id: "extra_08",
    input: "lives/tO2qUggzukM/trechos/04.mp4",
    title: "O PRIMEIRO TIROTEIO DO FELIPE NETO NO GTA 6 🔫💥",
    hook: "MIROU PRA UM LADO E O TIRO FOI PRO OUTRO! 😂",
    punch: "🔫 MIRA DESCALIBRADA!",
    climax: 9.5,
    duration: 18.0,
    crop: "crop=405:720:437:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.0, text: "HORA DE ENFRENTAR OS INIMIGOS...", highlight: "ENFRENTAR" },
      { start: 4.0, end: 9.0, text: "MAS O RECOIL DA ARMA TROLLOU ELE DEMAIS! 💥", highlight: "TROLLOU" },
      { start: 11.0, end: 16.5, text: "QUEM MAIS PENOU NA MIRA DO GTA 6? 😂", highlight: "MIRA" }
    ]
  }
];

const headerPillPng = path.resolve('assets/brand/processed/header_pill_clean.png');
const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

for (const cut of extras) {
  const outMp4 = path.join(outDir, `${cut.id}_gta6_pro.mp4`);
  const assPath = path.join(tempDir, `sub_${cut.id}.ass`);

  generateViralAss({
    outputPath: assPath,
    layout: 'direct',
    hookText: cut.hook,
    lines: cut.lines,
    punch: cut.punch ? { text: cut.punch, start: cut.climax, end: cut.climax + 2.2 } : null,
    duration: cut.duration
  });

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const filter = `
    [0:v]${cut.crop},unsharp=3:3:0.5:3:3:0.0[game_base];
    [game_base][1:v]overlay=(W-w)/2:25[with_header];
    [with_header]subtitles='${escAss}':fontsdir='${escFonts}'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  `.trim();

  runCmd(config.bin.ffmpeg, [
    '-i', path.resolve(cut.input),
    '-i', headerPillPng,
    '-filter_complex', filter,
    '-map', '[v_out]',
    '-map', '[a_out]',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '19',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-pix_fmt', 'yuv420p',
    '-t', String(cut.duration),
    '-y',
    outMp4
  ]);

  const sheetPath = path.join(outDir, `${cut.id}-conferir.jpg`);
  runCmd(config.bin.ffmpeg, [
    '-i', outMp4,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    sheetPath
  ]);

  console.log(`✅ [${cut.id}] Renderizado com sucesso: ${path.basename(outMp4)}`);
}
