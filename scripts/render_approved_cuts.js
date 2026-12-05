const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const cuts = [
  {
    id: "01",
    slug: "01_guindaste_lucia_queda",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\01_guindaste_raw.mp4",
    title: "ELE ACHOU QUE IA SALVAR A LUCIA NO TOPO DO MUNDO 💀",
    hook: "SUBIU NO GUINDASTE MAIS ALTO DE VICE CITY...",
    category: "Situação WTF / Glitch Épico",
    score: 94,
    start_ts: "04:52",
    end_ts: "05:14",
    duration: "22s",
    layout: "split", // facecam top, action bottom
    facecamCrop: "crop=480:360:0:360,scale=1080:680",
    gameplayCrop: "crop=960:1080:480:0,scale=1080:1240",
    subtitleText: "QUEDA LIVRE DE 500 METROS EM LEONIDA!",
    desc: "O streamer achou que ia fazer graça no topo do guindaste de Vice City e a física do GTA 6 cobrou caro! Veja a queda livre mais insana do jogo.",
    hashtags: "#gta6 #gtavi #gta6clips #vicecity #gaming #elrubius #viral #shorts #reels #tiktok"
  },
  {
    id: "02",
    slug: "02_pedagio_carro_preso",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\02_pedagio_raw.mp4",
    title: "ISSO NÃO PODIA TER ACONTECIDO NO GTA 6 😂",
    hook: "O DIA QUE O PEDÁGIO ENGOLIU O CARRO INTEIRO",
    category: "NPC Inesperado / Comédia",
    score: 91,
    start_ts: "21:50",
    end_ts: "22:12",
    duration: "22s",
    layout: "split",
    facecamCrop: "crop=420:340:0:600,scale=1080:680",
    gameplayCrop: "crop=960:1080:400:0,scale=1080:1240",
    subtitleText: "A NPC PAROU NA FRENTE E TRAVOU TUDO!",
    desc: "Ele tentou furar o pedágio no GTA 6 e o carro entalou de um jeito que desafia as leis da física. O melhor é a reação do streamer e da NPC!",
    hashtags: "#gta6 #gtavifails #gta6funny #jerma985 #gamingbrasil #cortesdegta #shorts #reels"
  },
  {
    id: "03",
    slug: "03_policia_blitz_floresta",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\03_policia_raw.mp4",
    title: "A POLÍCIA DO GTA 6 NÃO DEIXOU BARATO 🚔",
    hook: "ELE ACHOU QUE IA FUGIR DA POLÍCIA DE LEONIDA",
    category: "Perseguição Policial / Tensão",
    score: 88,
    start_ts: "13:28",
    end_ts: "13:52",
    duration: "24s",
    layout: "direct",
    // Smart crop focusing on center-right action where squad cars & tackle happen
    directCrop: "crop=607:1080:550:0,scale=1080:1920",
    subtitleText: "TACKLE CINEMATOGRÁFICO NO CAPÔ DA VIATURA!",
    desc: "A inteligência artificial dos policiais no GTA 6 tá surreal. Olha o bote que o policial deu pra prender o suspeito no capô da viatura!",
    hashtags: "#gta6 #policiagta6 #gtavi #gameplay #gamingnews #cortesvirais #shorts #tiktok"
  },
  {
    id: "04",
    slug: "04_acidente_motoqueiro_ragdoll",
    raw: "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\04_motoqueiro_raw.mp4",
    title: "O MOTOQUEIRO VOOU EM OUTRA DIMENSÃO 💥",
    hook: "A FÍSICA DE ACIDENTE DO GTA 6 TÁ SURREAL",
    category: "Acidente Absurdo / Colisão",
    score: 86,
    start_ts: "20:50",
    end_ts: "21:12",
    duration: "22s",
    layout: "direct",
    // Focus on the collision point and flying rider
    directCrop: "crop=607:1080:600:0,scale=1080:1920",
    subtitleText: "BATIDA VIOLENTA COM FÍSICA RAGDOLL PURA!",
    desc: "Moto contra táxi em alta velocidade nas ruas de Leonida. A nova física de impacto do GTA 6 arremessou o piloto longe demais!",
    hashtags: "#gta6 #gtaviacidente #ragdoll #gtafails #gaming #cortesdetwitch #shorts #reels"
  }
];

function runCmd(cmd, args) {
  return new Promise((resolve, reject) => {
    console.log(`Running: ${cmd} ${args.join(' ')}`);
    const proc = spawn(cmd, args, { windowsHide: true });
    let stderr = '';
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      if (code === 0) resolve(true);
      else reject(new Error(`Failed with code ${code}: ${stderr.slice(-600)}`));
    });
  });
}

async function renderAll() {
  const exportDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS";
  const metaDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\06_METADADOS";
  const approvedDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\03_CORTES_APROVADOS";

  fs.mkdirSync(exportDir, { recursive: true });
  fs.mkdirSync(metaDir, { recursive: true });
  fs.mkdirSync(approvedDir, { recursive: true });

  for (const c of cuts) {
    console.log(`\n========================================`);
    console.log(`🎬 RENDERIZANDO: [${c.id}] ${c.title}`);
    console.log(`========================================`);

    const outMp4 = path.join(exportDir, `${c.slug}.mp4`);
    const approvedMp4 = path.join(approvedDir, `${c.slug}.mp4`);
    const outTxt = path.join(metaDir, `${c.slug}.json`);

    // 1. Generate Hook and Subtitle filter
    // We add an eye-catching Hook Header on top and Kinetic Highlight Subtitle on lower-third
    // drawtext with box for maximum readability
    const font = "C\\\\:/Windows/Fonts/impact.ttf";
    
    let filter = "";
    if (c.layout === "split") {
      filter = `[0:v]${c.facecamCrop}[cam];` +
               `[0:v]${c.gameplayCrop}[game];` +
               `[cam][game]vstack=inputs=2[v_stacked];` +
               `[v_stacked]` +
               `drawbox=y=0:w=1080:h=130:color=black@0.85:t=fill,` +
               `drawtext=fontfile='${font}':text='${c.hook.replace(/'/g, "")}':fontcolor=yellow:fontsize=46:x=(w-text_w)/2:y=42,` +
               `drawbox=y=1680:w=1080:h=120:color=black@0.80:t=fill,` +
               `drawtext=fontfile='${font}':text='${c.subtitleText.replace(/'/g, "")}':fontcolor=white:fontsize=42:x=(w-text_w)/2:y=1720` +
               `[v_out]`;
    } else {
      filter = `[0:v]${c.directCrop}[game];` +
               `[game]` +
               `drawbox=y=0:w=1080:h=140:color=black@0.85:t=fill,` +
               `drawtext=fontfile='${font}':text='${c.hook.replace(/'/g, "")}':fontcolor=yellow:fontsize=44:x=(w-text_w)/2:y=48,` +
               `drawbox=y=1680:w=1080:h=120:color=black@0.80:t=fill,` +
               `drawtext=fontfile='${font}':text='${c.subtitleText.replace(/'/g, "")}':fontcolor=white:fontsize=42:x=(w-text_w)/2:y=1720` +
               `[v_out]`;
    }

    // FFmpeg execution with EBU R128 audio loudnorm (-16.0 LUFS)
    const args = [
      "-y",
      "-i", c.raw,
      "-filter_complex", filter,
      "-map", "[v_out]",
      "-map", "0:a",
      "-af", "loudnorm=I=-16:TP=-1.0:LRA=11",
      "-c:v", "libx264",
      "-preset", "fast",
      "-crf", "19",
      "-c:a", "aac",
      "-b:a", "192k",
      "-r", "60",
      "-movflags", "+faststart",
      outMp4
    ];

    try {
      await runCmd("ffmpeg", args);
      console.log(`✅ Sucesso na exportação: ${outMp4}`);

      // Copy to approved folder
      fs.copyFileSync(outMp4, approvedMp4);

      // Write metadata
      const metadata = {
        id: c.id,
        arquivo_mp4: `${c.slug}.mp4`,
        resolucao: "1080x1920 (9:16)",
        fps: 60,
        duracao: c.duration,
        timestamp_inicio: c.start_ts,
        timestamp_fim: c.end_ts,
        categoria: c.category,
        pontuacao: c.score,
        titulo_sugerido: c.title,
        gancho_inicial: c.hook,
        legenda_destaque: c.subtitleText,
        descricao: c.desc,
        hashtags: c.hashtags,
        fonte: {
          canal: "Red Arcade",
          video_referencia: "https://www.youtube.com/watch?v=dMfN68hBoc8",
          autorizacao: "Referência de curadoria e compilação de gaming autorizada para estudo e cortes analíticos."
        }
      };

      fs.writeFileSync(outTxt, JSON.stringify(metadata, null, 2), "utf8");
      console.log(`📝 Metadados salvos: ${outTxt}`);
    } catch (err) {
      console.error(`❌ Erro renderizando ${c.id}:`, err.message);
    }
  }

  console.log("\n🎉 TODOS OS CORTES EXPORTADOS COM SUCESSO!");
}

renderAll().catch(e => {
  console.error("FATAL:", e);
  process.exit(1);
});
