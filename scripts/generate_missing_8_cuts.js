const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const config = require('../lib/config');
const { generateViralAss } = require('../lib/viral_subtitle_engine');

const outDir = path.resolve('output');
const tempDir = path.resolve('temp');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tempDir, { recursive: true });

function runCmd(bin, args) {
  console.log(`[CMD] ${path.basename(bin)} ${args.slice(0, 6).join(' ')}...`);
  const res = spawnSync(bin, args, { maxBuffer: 100 * 1024 * 1024 });
  if (res.status !== 0) {
    const err = res.stderr ? res.stderr.toString() : '';
    throw new Error(`Command failed (code ${res.status}): ${err.slice(-1000)}`);
  }
  return res;
}

const newCuts = [
  {
    id: "extra_01",
    input: "GTA6_HIGHLIGHTS/01_ORIGINAIS/05_tiroteio_raw.mp4",
    title: "TIROTEIO INSANO NO BECO DE VICE CITY 💥🔫",
    hook: "ENTROU NO BECO E TOMOU CHUVA DE BALA! 💥",
    punch: "💀 VIROU PENEIRA!",
    climax: 10.0,
    duration: 18.0,
    crop: "crop=608:1080:656:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.5, text: "O CARA ACHOU QUE IA DOMINAR O BECO...", highlight: "DOMINAR" },
      { start: 4.5, end: 9.5, text: "A GANGUE VEIO COM CINCO FUZIS NA CARA! 💥", highlight: "CINCO FUZIS" },
      { start: 11.5, end: 16.5, text: "A IA DO GTA 6 NÃO ERRA UM TIRO 😂", highlight: "NÃO ERRA" }
    ]
  },
  {
    id: "extra_02",
    input: "GTA6_HIGHLIGHTS/01_ORIGINAIS/06_acidente_raw.mp4",
    title: "BATIDA A 300 KM/H QUE FEZ O CARRO DECOLAR 🚀💥",
    hook: "ACELEROU TUDO E BATEU DE FRENTE! 🚀",
    punch: "💥 DECOLOU PRO ESPAÇO!",
    climax: 9.5,
    duration: 18.0,
    crop: "crop=608:1080:656:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.0, text: "TESTANDO VELOCIDADE MÁXIMA NO GTA 6...", highlight: "VELOCIDADE" },
      { start: 4.0, end: 9.0, text: "O CARRO BATEU NA MURETA E VIROU AVIÃO! 🚀", highlight: "VIROU AVIÃO" },
      { start: 11.0, end: 16.5, text: "FÍSICA DA ROCKSTAR É BRUTA DEMAIS 😂", highlight: "BRUTA DEMAIS" }
    ]
  },
  {
    id: "extra_03",
    input: "GTA6_HIGHLIGHTS/01_ORIGINAIS/07_fuga_raw.mp4",
    title: "A FUGA MAIS DESESPERADA DE VICE CITY 🚔🏃‍♂️",
    hook: "TENTOU DRIBLAR TRÊS VIATURAS! 🚔",
    punch: "🚔 CERCO IMPOSSÍVEL!",
    climax: 10.5,
    duration: 18.0,
    crop: "crop=608:1080:656:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.5, text: "A POLÍCIA FEZ O CERCO NA ESQUINA...", highlight: "CERCO" },
      { start: 4.5, end: 10.0, text: "O JOGADOR METEU A MARCHA RÉ NO DESESPERO! 😂", highlight: "MARCHA RÉ" },
      { start: 12.0, end: 16.5, text: "NÃO TEVE PRA ONDE CORRER 💀", highlight: "CORRER" }
    ]
  },
  {
    id: "extra_04",
    input: "GTA6_HIGHLIGHTS/01_ORIGINAIS/08_glitch_raw.mp4",
    title: "O GLITCH MAIS BIZARRO JÁ VISTO NO GTA 6 🤯",
    hook: "O CARRO ATRAVESSOU A TERRA! 🤯",
    punch: "🤯 CAIU NO LIMBO!",
    climax: 9.0,
    duration: 18.0,
    crop: "crop=608:1080:656:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.0, text: "ELE BATEU DE LEVE NA CALÇADA...", highlight: "CALÇADA" },
      { start: 4.0, end: 8.5, text: "E O CHÃO SIMPLESMENTE DESAPARECEU! 😱", highlight: "DESAPARECEU" },
      { start: 10.5, end: 16.5, text: "QUEDA INFINITA NO SUBSOLO DE VICE CITY 😂", highlight: "QUEDA INFINITA" }
    ]
  },
  {
    id: "extra_05",
    input: "GTA6_HIGHLIGHTS/01_ORIGINAIS/09_npc_raw.mp4",
    title: "ESSE NPC DECIDIU COMPRAR BRIGA NO GTA 6 🥊😡",
    hook: "O NPC NÃO LEVOU DESAFORO PRA CASA! 🥊",
    punch: "🥊 DIRETO NO QUEIXO!",
    climax: 10.0,
    duration: 18.0,
    crop: "crop=608:1080:656:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.5, text: "JASON ESBARROU SEM QUERER NO TIOZÃO...", highlight: "ESBARROU" },
      { start: 4.5, end: 9.5, text: "O NPC PUXOU UM SOCO INCRÍVEL DO NADA! 🥊", highlight: "SOCO INCRÍVEL" },
      { start: 11.5, end: 16.5, text: "NPCS DE LEONIDA SÃO MALUCOS DEMAIS 😂", highlight: "MALUCOS" }
    ]
  },
  {
    id: "extra_06",
    input: "GTA6_HIGHLIGHTS/01_ORIGINAIS/10_manobra_raw.mp4",
    title: "O DRIFT MAIS LIMPO QUE VOCÊ VAI VER HOJE 🔥🏎️",
    hook: "CURVA PERFEITA A 200 POR HORA! 🔥",
    punch: "🔥 CONTROLE ABSOLUTO!",
    climax: 9.0,
    duration: 18.0,
    crop: "crop=608:1080:656:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.0, text: "ENTRANDO DE LADO NA AVENIDA OCEAN DRIVE...", highlight: "ENTRANDO" },
      { start: 4.0, end: 8.5, text: "PASSOU A DOIS CENTÍMETROS DO POSTE! 😱", highlight: "DOIS CENTÍMETROS" },
      { start: 10.5, end: 16.5, text: "PILOTAGEM NÍVEL TORETTO PROFISSIONAL 🚀", highlight: "PROFISSIONAL" }
    ]
  },
  {
    id: "extra_07",
    input: "lives/tO2qUggzukM/trechos/01.mp4",
    title: "FELIPE NETO DESCOBRINDO A FÍSICA DO GTA 6 😂",
    hook: "TENTOU ANDAR RETO E CAPOTOU! 😂",
    punch: "💀 FÍSICA COBROU CARO!",
    climax: 8.5,
    duration: 18.0,
    crop: "crop=608:1080:656:0,scale=1080:1920:flags=lanczos",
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
    crop: "crop=608:1080:656:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 0.5, end: 4.0, text: "HORA DE ENFRENTAR OS INIMIGOS...", highlight: "ENFRENTAR" },
      { start: 4.0, end: 9.0, text: "MAS O RECOIL DA ARMA TROLLOU ELE DEMAIS! 💥", highlight: "TROLLOU" },
      { start: 11.0, end: 16.5, text: "QUEM MAIS PENOU NA MIRA DO GTA 6? 😂", highlight: "MIRA" }
    ]
  }
];

const headerPillPng = path.resolve('assets/brand/processed/header_pill_clean.png');
const escFonts = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

console.log(`Renderizando ${newCuts.length} cortes extras para completar 50...`);

for (const cut of newCuts) {
  const outMp4 = path.join(outDir, `${cut.id}_gta6_pro.mp4`);
  const assPath = path.join(tempDir, `sub_${cut.id}.ass`);

  // Generate ASS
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

  // Generate contact sheet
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

console.log('\n>>> TODOS OS 8 CORTES EXTRAS RENDERIZADOS COM SUCESSO! TOTALIZANDO 50 CORTES NO STUDIO!');
