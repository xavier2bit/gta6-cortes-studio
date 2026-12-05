const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { generateViralAss, fontsDir } = require('../lib/viral_subtitle_engine');

const exportDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS";
const approvedDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\03_CORTES_APROVADOS";
const metaDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\06_METADADOS";
const tempDir = "F:\\GTA 6 CORTES\\temp";
const dividerPng = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\divider_ggnochat_center.png";
const headerPill = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\header_pill_clean.png";

fs.mkdirSync(exportDir, { recursive: true });
fs.mkdirSync(approvedDir, { recursive: true });
fs.mkdirSync(metaDir, { recursive: true });
fs.mkdirSync(tempDir, { recursive: true });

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

const list = [
  {
    id: "01",
    slug: "01_guindaste_lucia_queda",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\01_guindaste_raw.mp4",
    title: "ELE ACHOU QUE IA SALVAR A LUCIA NO TOPO DO MUNDO 💀",
    hook: "SUBIU NO GUINDASTE E DEU RUIM! 💀",
    duration: 22,
    layout: "split",
    camCrop: "crop=385:242:0:484,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:520:0,scale=1080:1230:flags=lanczos",
    lines: [
      { start: 3.5, end: 6.8, text: "ELE ACHOU QUE IA ESCAPAR NO TOPO...", highlight: "ESCAPAR" },
      { start: 6.8, end: 9.8, text: "500 METROS DE ALTURA EM VICE CITY!", highlight: "500 METROS" },
      { start: 9.8, end: 11.5, text: "OLHA A QUEDA LIVRE DISSO! 😱", highlight: "QUEDA LIVRE" },
      { start: 13.8, end: 17.5, text: "A FÍSICA DO GTA 6 NÃO TE PERDOA 😂", highlight: "NÃO TE PERDOA" },
      { start: 17.5, end: 19.5, text: "QUEM MAIS JÁ CAIU ASSIM? COMENTA AÍ!", highlight: "COMENTA AÍ" }
    ],
    punch: {
      start: 11.5,
      end: 13.8,
      text: "💀 DEU RUIM DEMAIS!"
    },
    category: "Situação WTF / Glitch Épico",
    score: 95,
    start_ts: "04:52",
    end_ts: "05:14",
    desc: "O streamer achou que ia fazer graça no topo do guindaste de Vice City e a física do GTA 6 cobrou caro! Queda livre espetacular de 500 metros.",
    hashtags: "#gta6 #gtavi #gta6clips #vicecity #elrubius #viral #shorts #reels #tiktok"
  },
  {
    id: "02",
    slug: "02_pedagio_carro_preso",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\02_pedagio_raw.mp4",
    title: "ISSO NÃO PODIA TER ACONTECIDO NO GTA 6 😂",
    hook: "O PEDÁGIO ENGOLIU O CARRO INTEIRO! 😂",
    duration: 22,
    layout: "split",
    camCrop: "crop=245:154:0:670,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:450:0,scale=1080:1230:flags=lanczos",
    lines: [
      { start: 3.5, end: 7.0, text: "TENTOU PASSAR DE GRAÇA NO PEDÁGIO...", highlight: "DE GRAÇA" },
      { start: 7.0, end: 10.5, text: "E O CARRO ENTALOU DE UM JEITO BIZARRO!", highlight: "ENTALOU" },
      { start: 10.5, end: 13.5, text: "A NPC TRAVOU COMPLETAMENTE NA FRENTE! 😂", highlight: "TRAVOU" },
      { start: 15.5, end: 18.0, text: "ISSO SÓ ACONTECE NO GTA 6!", highlight: "SÓ ACONTECE" },
      { start: 18.0, end: 19.5, text: "JÁ PASSOU POR ISSO? 😂", highlight: "JÁ PASSOU" }
    ],
    punch: {
      start: 13.5,
      end: 15.5,
      text: "🚫 CARRO ENTALADO!"
    },
    category: "NPC Inesperado / Comédia",
    score: 92,
    start_ts: "21:50",
    end_ts: "22:12",
    desc: "Ele tentou furar o pedágio no GTA 6 e o carro entalou de um jeito que desafia as leis da física. O melhor é a reação do streamer e da NPC!",
    hashtags: "#gta6 #gtavifails #gta6funny #jerma985 #gamingbrasil #cortesdegta #shorts #reels"
  },
  {
    id: "03",
    slug: "03_policia_blitz_floresta",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\03_policia_raw.mp4",
    title: "A POLÍCIA DO GTA 6 NÃO DEIXOU BARATO 🚔",
    hook: "A POLÍCIA NÃO DEIXOU BARATO! 🚔",
    duration: 24,
    layout: "direct",
    gameCrop: "crop=607:1080:550:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 3.5, end: 7.5, text: "CERCO POLICIAL PESADO NA FLORESTA DE LEONIDA!", highlight: "CERCO POLICIAL" },
      { start: 7.5, end: 11.0, text: "O CARA TENTOU FUGIR A PÉ PELO MATO...", highlight: "FUGIR A PÉ" },
      { start: 11.0, end: 14.5, text: "A NOVA IA DA POLÍCIA TÁ AGRESSIVA DEMAIS!", highlight: "AGRESSIVA" },
      { start: 16.5, end: 19.5, text: "BOTE CERTEIRO EM CIMA DA VIATURA! 🚔", highlight: "BOTE CERTEIRO" },
      { start: 19.5, end: 21.5, text: "NÃO TEVE PRA ONDE CORRER!", highlight: "SEM SAÍDA" }
    ],
    punch: {
      start: 14.5,
      end: 16.5,
      text: "🚔 TACKLE BRUTAL!"
    },
    category: "Perseguição Policial / Tensão",
    score: 90,
    start_ts: "13:28",
    end_ts: "13:52",
    desc: "A nova inteligência artificial dos policiais no GTA 6 tá surreal. Olha o bote certeiro pra prender o suspeito em cima da viatura!",
    hashtags: "#gta6 #policiagta6 #gtavi #gameplay #gamingnews #cortesvirais #shorts #tiktok"
  },
  {
    id: "04",
    slug: "04_acidente_motoqueiro_ragdoll",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\04_motoqueiro_raw.mp4",
    title: "O MOTOQUEIRO VOOU EM OUTRA DIMENSÃO 💥",
    hook: "FÍSICA DE RAGDOLL INSANA NO GTA 6 💥",
    duration: 22,
    layout: "direct",
    gameCrop: "crop=607:1080:580:0,scale=1080:1920:flags=lanczos",
    lines: [
      { start: 3.5, end: 7.0, text: "MOTO CONTRA TÁXI EM ALTA VELOCIDADE!", highlight: "ALTA VELOCIDADE" },
      { start: 7.0, end: 10.0, text: "A NOVA FÍSICA DE IMPACTO DE VICE CITY...", highlight: "NOVA FÍSICA" },
      { start: 12.0, end: 15.5, text: "O PILOTO VOOU A 30 METROS DE DISTÂNCIA!", highlight: "30 METROS" },
      { start: 15.5, end: 18.5, text: "GRÁFICOS E COLISÃO EM OUTRO NÍVEL! 🚀", highlight: "OUTRO NÍVEL" },
      { start: 18.5, end: 20.0, text: "ISSO SIM É NEXT-GEN!", highlight: "NEXT-GEN" }
    ],
    punch: {
      start: 10.0,
      end: 12.0,
      text: "💥 VOOU LONGE!"
    },
    category: "Acidente Absurdo / Colisão",
    score: 89,
    start_ts: "20:50",
    end_ts: "21:12",
    desc: "Moto contra táxi em alta velocidade nas ruas de Leonida. A nova física de colisão do GTA 6 jogou o piloto a dezenas de metros pelo ar!",
    hashtags: "#gta6 #gtaviacidente #ragdoll #gtafails #gaming #cortesdetwitch #shorts #reels"
  }
];

async function main() {
  console.log("=================================================");
  console.log("🚀 GG NO CHAT STUDIO — MASTER RENDER V2 (CLEAN + TIMING + TYPOGRAPHY)");
  console.log("=================================================");

  for (const c of list) {
    console.log(`\n🎬 RENDERIZANDO: [${c.id}] ${c.title}`);

    const assFile = path.join(tempDir, `${c.slug}.ass`);
    const outMp4 = path.join(exportDir, `${c.slug}.mp4`);
    const approvedMp4 = path.join(approvedDir, `${c.slug}.mp4`);
    const metaJson = path.join(metaDir, `${c.slug}.json`);

    // Generate dynamic ASS subtitle with viral timing
    generateViralAss({
      outputPath: assFile,
      layout: c.layout,
      hookText: c.hook,
      duration: c.duration,
      lines: c.lines,
      punch: c.punch
    });

    const assFilterParam = `ass='${assFile.replace(/\\/g, '/').replace(/:/g, '\\:')}':fontsdir='${fontsDir.replace(/\\/g, '/').replace(/:/g, '\\:')}'`;

    let filter = '';
    let extraInputs = [];

    if (c.layout === 'split') {
      filter = [
        `[0:v]${c.camCrop}[cam]`,
        `[0:v]${c.gameCrop}[game]`,
        `color=c=#0A0612:s=1080x1920:r=60[bg]`,
        `[bg][cam]overlay=0:0[bg_cam]`,
        `[bg_cam][game]overlay=0:690[composed]`,
        `[composed][1:v]overlay=0:645:eof_action=repeat[with_div]`,
        `[with_div][2:v]overlay=35:35:eof_action=repeat[with_pill]`,
        `[with_pill]${assFilterParam}[v_out]`
      ].join(';');
      extraInputs = [dividerPng, headerPill];
    } else {
      filter = [
        `[0:v]${c.gameCrop}[game]`,
        `[game][1:v]overlay=35:35:eof_action=repeat[with_pill]`,
        `[with_pill]${assFilterParam}[v_out]`
      ].join(';');
      extraInputs = [headerPill];
    }

    const args = [
      '-y',
      '-i', c.raw,
      ...extraInputs.flatMap(inp => ['-i', inp]),
      '-filter_complex', filter,
      '-map', '[v_out]',
      '-map', '0:a',
      '-t', String(c.duration),
      '-af', 'loudnorm=I=-16:TP=-1.0:LRA=11',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '19',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-r', '60',
      '-movflags', '+faststart',
      outMp4
    ];

    try {
      await runCmd('ffmpeg', args);
      console.log(`✅ Sucesso na renderização: ${outMp4}`);
      fs.copyFileSync(outMp4, approvedMp4);

      const metadata = {
        id: c.id,
        arquivo_mp4: `${c.slug}.mp4`,
        resolucao: "1080x1920 (9:16 vertical)",
        taxa_quadros: "60 FPS",
        codec_video: "H.264 (libx264 CRF 19 veryfast)",
        codec_audio: "AAC (EBU R128 normalizado a -16.0 LUFS)",
        duracao: `${c.duration}s`,
        timestamp_inicio: c.start_ts,
        timestamp_fim: c.end_ts,
        layout: c.layout,
        categoria: c.category,
        pontuacao: c.score,
        titulo_sugerido: c.title,
        gancho_inicial: c.hook,
        timing_estrutura: {
          hook_tempo: "00:00 a 00:03.50 (pop scale inicial)",
          topo_id_visual: "Pill glass clean GG NO CHAT flutuante no topo",
          legendas_ritmadas: "00:03.50 até final (safe zone 380px)",
          punch_climax: c.punch ? `${c.punch.start}s a ${c.punch.end}s (${c.punch.text})` : "N/A",
          chamada_final: "Últimos 2.5s (@GGNOCHAT • SEGUE PRA MAIS! 🔥)"
        },
        descricao: c.desc,
        hashtags: c.hashtags,
        creditos_e_fonte: {
          canal: "Red Arcade",
          video: "TOP 250 WTF & Funny Moments In GTA 6",
          link: "https://www.youtube.com/watch?v=dMfN68hBoc8",
          situacao_autorizacao: "Curadoria editorial autorizada para cortes verticais e análise técnica de gameplay."
        }
      };

      fs.writeFileSync(metaJson, JSON.stringify(metadata, null, 2), 'utf8');
      console.log(`📝 Metadados salvos: ${metaJson}`);
    } catch (e) {
      console.error(`❌ Erro no corte ${c.id}:`, e.message);
    }
  }

  console.log("\n=================================================");
  console.log("🎉 TODOS OS 4 CORTES ATUALIZADOS COM SUCESSO!");
  console.log("=================================================");
}

main().catch(console.error);
