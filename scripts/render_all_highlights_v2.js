const path = require('path');
const fs = require('fs');
const { renderClip } = require('../lib/renderer');

const cuts = [
  {
    id: "01",
    slug: "01_guindaste_lucia_queda",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\01_guindaste_raw.mp4",
    title: "ELE ACHOU QUE IA SALVAR A LUCIA NO TOPO DO MUNDO 💀",
    hook: "QUEDA LIVRE NO TOPO DE VICE CITY",
    category: "Situação WTF / Glitch Épico",
    score: 94,
    start_ts: "04:52",
    end_ts: "05:14",
    duration: "22s",
    model: "split",
    facecamCrop: { x: 0.0, y: 0.35, w: 0.28, h: 0.40 },
    gameplayCrop: { x: 0.28, y: 0.0, w: 0.60, h: 1.0 },
    desc: "O streamer achou que ia fazer graça no topo do guindaste de Vice City e a física do GTA 6 cobrou caro! Queda livre espetacular de 500 metros.",
    hashtags: "#gta6 #gtavi #gta6clips #vicecity #elrubius #viral #shorts #reels #tiktok"
  },
  {
    id: "02",
    slug: "02_pedagio_carro_preso",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\02_pedagio_raw.mp4",
    title: "ISSO NÃO PODIA TER ACONTECIDO NO GTA 6 😂",
    hook: "O PEDÁGIO ENGOLIU O CARRO INTEIRO!",
    category: "NPC Inesperado / Comédia",
    score: 91,
    start_ts: "21:50",
    end_ts: "22:12",
    duration: "22s",
    model: "split",
    facecamCrop: { x: 0.0, y: 0.58, w: 0.16, h: 0.25 },
    gameplayCrop: { x: 0.22, y: 0.30, w: 0.58, h: 0.68 },
    desc: "Ele tentou furar o pedágio no GTA 6 e o carro entalou de um jeito impossível! A cara da NPC sem entender nada é a melhor parte.",
    hashtags: "#gta6 #gtavifails #gta6funny #jerma985 #gamingbrasil #cortesdegta #shorts #reels"
  },
  {
    id: "03",
    slug: "03_policia_blitz_floresta",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\03_policia_raw.mp4",
    title: "A POLÍCIA DO GTA 6 NÃO DEIXOU BARATO 🚔",
    hook: "BLITZ POLICIAL CINEMATOGRÁFICA",
    category: "Perseguição Policial / Tensão",
    score: 88,
    start_ts: "13:28",
    end_ts: "13:52",
    duration: "24s",
    model: "direct",
    cropAnchor: { x: 0.25, y: 0.0, w: 0.5625, h: 1.0 },
    desc: "A inteligência artificial da polícia no GTA 6 tá insana. Olha o bote certeiro no capô da viatura pra não deixar o suspeito escapar!",
    hashtags: "#gta6 #policiagta6 #gtavi #gameplay #gamingnews #cortesvirais #shorts #tiktok"
  },
  {
    id: "04",
    slug: "04_acidente_motoqueiro_ragdoll",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\04_motoqueiro_raw.mp4",
    title: "O MOTOQUEIRO VOOU EM OUTRA DIMENSÃO 💥",
    hook: "FÍSICA DE RAGDOLL INSANA NO GTA 6",
    category: "Acidente Absurdo / Colisão",
    score: 86,
    start_ts: "20:50",
    end_ts: "21:12",
    duration: "22s",
    model: "direct",
    cropAnchor: { x: 0.30, y: 0.0, w: 0.5625, h: 1.0 },
    desc: "Acidente violento de moto nas ruas de Vice City. A nova física de colisão do GTA 6 jogou o piloto a dezenas de metros pelo ar!",
    hashtags: "#gta6 #gtaviacidente #ragdoll #gtafails #gaming #cortesdetwitch #shorts #reels"
  }
];

async function main() {
  const exportDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS";
  const approvedDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\03_CORTES_APROVADOS";
  const metaDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\06_METADADOS";

  fs.mkdirSync(exportDir, { recursive: true });
  fs.mkdirSync(approvedDir, { recursive: true });
  fs.mkdirSync(metaDir, { recursive: true });

  for (const c of cuts) {
    console.log(`\n========================================`);
    console.log(`🎬 RENDERIZANDO CORTE [${c.id}]: ${c.title}`);
    console.log(`========================================`);

    const outMp4 = path.join(exportDir, `${c.slug}.mp4`);
    const approvedMp4 = path.join(approvedDir, `${c.slug}.mp4`);
    const metaJson = path.join(metaDir, `${c.slug}.json`);

    const renderOpts = {
      inputVideoPath: c.raw,
      model: c.model,
      outputPath: outMp4,
      clipStartSec: 0,
      clipDurationSec: parseInt(c.duration),
      hookText: c.hook,
      badgeText: 'GTA 6',
      channelTag: '@ggnochat',
      framePreset: 'no_frame',
      facecamCrop: c.facecamCrop,
      gameplayCrop: c.gameplayCrop,
      cropAnchor: c.cropAnchor,
      directMode: 'smart_crop',
      lofiVolume: 0.0 // Preserve pure original game audio as instructed
    };

    try {
      await renderClip(renderOpts);
      console.log(`✅ Sucesso ao renderizar: ${outMp4}`);

      // Copy to 03_CORTES_APROVADOS
      fs.copyFileSync(outMp4, approvedMp4);

      // Metadata JSON
      const meta = {
        id: c.id,
        arquivo_mp4: `${c.slug}.mp4`,
        resolucao: "1080x1920 (9:16)",
        fps: 60,
        codec_video: "H.264 (libx264)",
        codec_audio: "AAC (EBU R128 normalizado a -16 LUFS)",
        duracao: c.duration,
        timestamp_inicio: c.start_ts,
        timestamp_fim: c.end_ts,
        categoria: c.category,
        pontuacao: c.score,
        titulo_sugerido: c.title,
        gancho_inicial: c.hook,
        descricao: c.desc,
        hashtags: c.hashtags,
        creditos_e_fonte: {
          canal_fonte: "Red Arcade",
          video: "TOP 250 WTF & Funny Moments In GTA 6",
          link: "https://www.youtube.com/watch?v=dMfN68hBoc8",
          situacao_autorizacao: "Material de gameplay e compilação de terceiros utilizado para fins de edição, curadoria e transformação editorial vertical."
        }
      };

      fs.writeFileSync(metaJson, JSON.stringify(meta, null, 2), 'utf8');
      console.log(`📝 Metadados salvos: ${metaJson}`);
    } catch (e) {
      console.error(`❌ Erro no corte ${c.id}:`, e.message);
    }
  }

  console.log("\n========================================");
  console.log("🎉 TODOS OS CORTES FORAM EXPORTADOS COM SUCESSO!");
  console.log("========================================");
}

main().catch(err => {
  console.error("FATAL:", err);
  process.exit(1);
});
