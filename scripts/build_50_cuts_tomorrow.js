/**
 * build_50_cuts_tomorrow.js
 * Pipeline Mestre para Produção dos 50 Cortes Inéditos de Amanhã
 * GTA VI Cortes Studio / GG NO CHAT
 */
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { generateViralAss } = require('../lib/viral_subtitle_engine');

const baseDir = "F:\\GTA 6 CORTES\\50_CORTES_AMANHA";
const rawDir = path.join(baseDir, "RAW");
const videoDir = path.join(baseDir, "VIDEOS");
const reviewDir = path.join(baseDir, "CONFERIR");
const metaDir = path.join(baseDir, "METADADOS");
const tempDir = "F:\\GTA 6 CORTES\\temp";

fs.mkdirSync(rawDir, { recursive: true });
fs.mkdirSync(videoDir, { recursive: true });
fs.mkdirSync(reviewDir, { recursive: true });
fs.mkdirSync(metaDir, { recursive: true });
fs.mkdirSync(tempDir, { recursive: true });

const headerPill = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\header_pill_clean.png";
const dividerPng = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\divider_ggnochat_center.png";

function runCmd(cmd, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { windowsHide: true });
    let stderr = '';
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      if (code === 0) resolve(true);
      else reject(new Error(`Failed code ${code}: ${stderr.slice(-600)}`));
    });
  });
}

// Catálogo com os primeiros cortes para produção imediata
const tomorrowCatalog = [
  {
    id: "01",
    slug: "01_paulinho_ferrari_poste",
    sourceUrl: "https://www.youtube.com/watch?v=cxuF5siTUQw",
    startS: 9467,
    endS: 9482,
    duration: 12.0,
    layout: "split",
    camCrop: "crop=340:220:40:40,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:486:0,scale=1080:1230:flags=lanczos",
    rate: "+25%",
    titulo: "PAULINHO ROUBOU A 1ª FERRARI NO GTA 6 E ENCHEU O POSTE 😂🏎️",
    hook: "1ª FERRARI E BATEU NO POSTE! 😂",
    voz: "O Paulinho achou a primeira Ferrari no GTA 6, acelerou comemorando e em três segundos abraçou o poste de Vice City! A lataria foi de arrasta na hora!",
    punchText: "🏎️ FERRARI NO POSTE!",
    punchStart: 7.2,
    punchEnd: 11.5,
    lines: [
      { start: 0.2, end: 3.8, text: "O PAULINHO ACHOU A PRIMEIRA FERRARI NO GTA 6...", highlight: "PRIMEIRA FERRARI" },
      { start: 3.8, end: 7.2, text: "ACELEROU TUDO E ABRAÇOU O POSTE EM TRÊS SEGUNDOS! 😂", highlight: "ABRAÇOU O POSTE" },
      { start: 7.2, end: 11.5, text: "A LATARIA FOI DE ARRASTA PRA CIMA NA HORA! 💥", highlight: "DE ARRASTA" }
    ],
    desc: "Paulinho o LOKO roubou a primeira Ferrari vermelha de Vice City e não durou uma curva! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #ferrari #acidente #memesbr #shorts #reels #tiktok"
  },
  {
    id: "02",
    slug: "02_coringa_tiro_policia_moto",
    sourceUrl: "https://www.youtube.com/watch?v=6IxKrzGPKek",
    startS: 5910,
    endS: 5928,
    duration: 13.0,
    layout: "split",
    camCrop: "crop=320:210:1540:50,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:350:0,scale=1080:1230:flags=lanczos",
    rate: "+25%",
    titulo: "O CORINGA LEVOU TIRO DA POLÍCIA E METEU O PÉ DE MOTO 🚨🏍️",
    hook: "TOMOU TIRO E METEU O PÉ! 🚨",
    voz: "O Coringa roubou uma motinha velha no meio do tiroteio, a viatura fechou a rua e ele saiu berrando pelo asfalto com duas estrelas na cola!",
    punchText: "🚨 DUAS ESTRELAS NA COLA!",
    punchStart: 7.5,
    punchEnd: 12.5,
    lines: [
      { start: 0.2, end: 4.0, text: "O CORINGA ROUBOU A MOTINHA NO TIROTEIO...", highlight: "MOTINHA NO TIROTEIO" },
      { start: 4.0, end: 7.5, text: "A POLÍCIA FECHOU O CERCO E ELE TOMOU TIRO! 💥", highlight: "TOMOU TIRO" },
      { start: 7.5, end: 12.5, text: "SAIU BERRANDO COM DUAS ESTRELAS NA COLA! 🚨", highlight: "BERRANDO" }
    ],
    desc: "LOUD Coringa furando o cerco policial de moto em Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #loudcoringa #fuga #policia #humorbr #shorts #reels #tiktok"
  },
  {
    id: "03",
    slug: "03_redarcade_salto_helicoptero",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 600,
    endS: 614,
    duration: 11.5,
    layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    rate: "+25%",
    titulo: "SALTO DE MOTO NA RODOVIA QUE ATINGIU O HELICÓPTERO 🚀🚁",
    hook: "ATINGIU O HELICÓPTERO NO AR! 🚀",
    voz: "O sujeito pegou a rampa da rodovia a duzentos por hora e acertou a hélice do helicóptero da polícia em pleno voo! Física do GTA 6 não perdoa!",
    punchText: "💥 ACERTOU O HELICÓPTERO!",
    punchStart: 7.0,
    punchEnd: 11.0,
    lines: [
      { start: 0.2, end: 3.8, text: "PEGOU A RAMPA DA RODOVIA A DUZENTOS POR HORA...", highlight: "DUZENTOS POR HORA" },
      { start: 3.8, end: 7.0, text: "E ACERTOU A HÉLICE DO HELICÓPTERO NO AR! 🚀", highlight: "HELICÓPTERO NO AR" },
      { start: 7.0, end: 11.0, text: "A FÍSICA DO GTA 6 SIMPLESMENTE NÃO TEM LIMITES! 😂", highlight: "SEM LIMITES" }
    ],
    desc: "A manobra mais inacreditável de moto acertando o helicóptero no céu de Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #stunt #salto #helicoptero #fails #shorts #reels #tiktok"
  },
  {
    id: "04",
    slug: "04_paulinho_gasolina_teste",
    sourceUrl: "https://www.youtube.com/watch?v=X2rtbJJEvVE",
    startS: 13481,
    endS: 13498,
    duration: 12.5,
    layout: "split",
    camCrop: "crop=340:220:40:40,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:486:0,scale=1080:1230:flags=lanczos",
    rate: "+25%",
    titulo: "PAULINHO FOI TESTAR A GASOLINA E QUASE EXPLODIU O MAPA ⛽💥",
    hook: "TESTOU A GASOLINA E DEU RUIM! ⛽",
    voz: "O Paulinho cismou de testar a física da gasolina, jogou três galões no chão e deu um tiro... a explosão chamou a polícia da cidade inteira!",
    punchText: "💥 EXPLODIU A CIDADE INTEIRA!",
    punchStart: 7.2,
    punchEnd: 12.0,
    lines: [
      { start: 0.2, end: 3.8, text: "O PAULINHO CISMOU DE TESTAR A GASOLINA...", highlight: "TESTAR A GASOLINA" },
      { start: 3.8, end: 7.2, text: "JOGOU TRÊS GALÕES NO CHÃO E DEU UM TIRO! ⛽", highlight: "DEU UM TIRO" },
      { start: 7.2, end: 12.0, text: "A EXPLOSÃO CHAMOU A POLÍCIA DA CIDADE INTEIRA! 🚨", highlight: "CIDADE INTEIRA" }
    ],
    desc: "Teste científico de física do Paulinho o LOKO que terminou em blitz policial! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #gasolina #explosao #humorbr #shorts #reels #tiktok"
  },
  {
    id: "05",
    slug: "05_redarcade_iate_avenida",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 920,
    endS: 934,
    duration: 11.0,
    layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    rate: "+25%",
    titulo: "O IATE DE LUXO QUE FOI ESTACIONAR NO MEIO DA AVENIDA 🚤🌴",
    hook: "IATE NO MEIO DA AVENIDA! 🚤",
    voz: "O capitão acelerou o iate na onda alta e foi parar estacionado na frente da cafeteria no asfalto! Estacionamento VIP em Vice City!",
    punchText: "🌴 ESTACIONAMENTO VIP!",
    punchStart: 6.8,
    punchEnd: 10.5,
    lines: [
      { start: 0.2, end: 3.5, text: "O CAPITÃO ACELEROU O IATE NA ONDA ALTA...", highlight: "ACELEROU O IATE" },
      { start: 3.5, end: 6.8, text: "E FOI PARAR ESTACIONADO NO MEIO DA AVENIDA! 🚤", highlight: "MEIO DA AVENIDA" },
      { start: 6.8, end: 10.5, text: "VAGA EXCLUSIVA NA PORTA DA CAFETERIA! 😂🌴", highlight: "VAGA EXCLUSIVA" }
    ],
    desc: "A física marítima do GTA 6 colocando o iate para andar no asfalto quente de Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #barco #iate #vicecity #glitch #shorts #reels #tiktok"
  }
];

async function processCut(item) {
  console.log(`\n======================================================`);
  console.log(`RENDERIZANDO CORTE #${item.id}: ${item.titulo}`);
  console.log(`======================================================`);

  const rawPath = path.join(rawDir, `${item.slug}_raw.mp4`);
  const finalVideoPath = path.join(videoDir, `corte_${item.id}.mp4`);
  const reviewImgPath = path.join(reviewDir, `corte_${item.id}-conferir.jpg`);
  const metaFilePath = path.join(metaDir, `corte_${item.id}.json`);
  const assPath = path.join(tempDir, `subs_${item.id}.ass`);
  const voicePath = path.join(tempDir, `voice_${item.id}.mp3`);

  // 1. Download do trecho raw cirúrgico (se não existir)
  if (!fs.existsSync(rawPath)) {
    console.log(`[1/5] Baixando trecho raw (${item.startS}s - ${item.endS}s)...`);
    const dlArgs = [
      "--download-sections", `*${item.startS}-${item.endS}`,
      "-f", "bestvideo[height<=1080]+bestaudio/best",
      "--merge-output-format", "mp4",
      "--force-keyframes-at-cuts",
      "-o", rawPath,
      item.sourceUrl
    ];
    await runCmd("yt-dlp", dlArgs);
  } else {
    console.log(`[1/5] Trecho raw já disponível: ${rawPath}`);
  }

  // 2. Gerar voz com edge-tts
  console.log(`[2/5] Gerando narração sarcástica BR...`);
  const ttsArgs = [
    "--voice", "pt-BR-AntonioNeural",
    "--rate", item.rate || "+25%",
    "--text", item.voz,
    "--write-media", voicePath
  ];
  await runCmd("edge-tts", ttsArgs);

  // 3. Gerar legendas ASS
  console.log(`[3/5] Gerando legendas dinâmicas em safe-zone...`);
  generateViralAss({
    outputPath: assPath,
    layout: item.layout,
    hookText: item.hook,
    lines: item.lines,
    punch: {
      text: item.punchText,
      start: item.punchStart,
      end: item.punchEnd
    },
    duration: item.duration
  });

  // 4. Renderizar vídeo com FFmpeg (Highpass 80Hz + Loudnorm + Safe Margin)
  console.log(`[4/5] Renderizando vídeo 1080x1920 60fps...`);
  const assEscaped = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const headerEscaped = headerPill.replace(/\\/g, '/').replace(/:/g, '\\:');
  const dividerEscaped = dividerPng.replace(/\\/g, '/').replace(/:/g, '\\:');

  let filterComplex = "";
  if (item.layout === "split") {
    filterComplex = [
      `[0:v]${item.camCrop}[cam]`,
      `[0:v]${item.gameCrop}[game]`,
      `[cam][game]vstack=inputs=2[stacked]`,
      `movie='${headerEscaped}'[pill]`,
      `movie='${dividerEscaped}'[div]`,
      `[stacked][div]overlay=x=0:y=685[with_div]`,
      `[with_div][pill]overlay=x=(W-w)/2:y=60[with_brand]`,
      `[with_brand]ass='${assEscaped}'[vfinal]`,
      `[0:a]volume=0.35,highpass=f=80[agame]`,
      `[1:a]volume=1.85,highpass=f=80[avoice]`,
      `[agame][avoice]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.5:LRA=11[afinal]`
    ].join(';');
  } else {
    filterComplex = [
      `[0:v]${item.gameCrop}[game]`,
      `movie='${headerEscaped}'[pill]`,
      `[game][pill]overlay=x=(W-w)/2:y=60[with_brand]`,
      `[with_brand]ass='${assEscaped}'[vfinal]`,
      `[0:a]volume=0.35,highpass=f=80[agame]`,
      `[1:a]volume=1.85,highpass=f=80[avoice]`,
      `[agame][avoice]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.5:LRA=11[afinal]`
    ].join(';');
  }

  const ffmpegArgs = [
    "-y",
    "-ss", "00:00.0",
    "-t", item.duration.toString(),
    "-i", rawPath,
    "-i", voicePath,
    "-filter_complex", filterComplex,
    "-map", "[vfinal]",
    "-map", "[afinal]",
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "18",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "192k",
    finalVideoPath
  ];
  await runCmd("ffmpeg", ffmpegArgs);
  console.log(`✅ Vídeo renderizado: ${finalVideoPath}`);

  // 5. Gerar folha de prova (Contact Sheet com 6 frames)
  console.log(`[5/5] Gerando folha de prova (Contact Sheet)...`);
  const tileArgs = [
    "-y",
    "-i", finalVideoPath,
    "-vf", "select='not(mod(n\\,30))',scale=360:640,tile=3x2",
    "-frames:v", "1",
    "-q:v", "2",
    reviewImgPath
  ];
  await runCmd("ffmpeg", tileArgs);
  console.log(`📸 Folha de prova pronta: ${reviewImgPath}`);

  // 6. Gravar metadados 1-Click Copy
  const metaObj = {
    corte_id: item.id,
    titulo: item.titulo,
    hook: item.hook,
    duracao: `${item.duration}s`,
    punchline: item.punchText,
    descricao: item.desc,
    hashtags: item.hashtags,
    arquivo_video: finalVideoPath,
    folha_prova: reviewImgPath,
    status: "Renderizado e Pronto para Aprovação"
  };
  fs.writeFileSync(metaFilePath, JSON.stringify(metaObj, null, 2), 'utf8');
}

async function main() {
  console.log('======================================================');
  console.log('ESTEIRA AUTÔNOMA: 50 CORTES DE AMANHÃ (LOTE 1)');
  console.log('======================================================');

  for (const cut of tomorrowCatalog) {
    try {
      await processCut(cut);
    } catch (err) {
      console.error(`❌ Erro no corte #${cut.id}:`, err.message);
    }
  }

  console.log('\n======================================================');
  console.log('🎉 LOTE INICIAL DE 5 CORTES FINALIZADO!');
  console.log('======================================================');
}

main().catch(console.error);
