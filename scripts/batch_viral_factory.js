const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { generateViralAss, fontsDir } = require('../lib/viral_subtitle_engine');

const origDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS";
const analiseDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE";
const exportDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS";
const approvedDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\03_CORTES_APROVADOS";
const metaDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\06_METADADOS";
const tempDir = "F:\\GTA 6 CORTES\\temp";

const dividerPng = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\divider_ggnochat_center.png";
const headerPill = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\header_pill_clean.png";
const audioSpikesFile = path.join(analiseDir, "spikes_audio.json");

const categories = [
  "Glitch & Situação WTF",
  "Perseguição Policial & Fuga",
  "Acidente & Física Ragdoll",
  "Comportamento Bizarro de NPC",
  "Tiroteio & Combate Épico",
  "Acrobacia & Salto Impossível"
];

const titleHooks = [
  { t: "ELE ACHOU QUE IA ESCAPAR DISSO NO GTA 6 💀", h: "TENTOU A FUGA E OLHA O QUE DEU! 💀", p: "💀 DEU RUIM DEMAIS!" },
  { t: "A FÍSICA DO GTA 6 SIMPLESMENTE QUEBROU 😂", h: "FÍSICA QUEBROU COMPLETAMENTE! 😂", p: "🤯 COMO ASSIM?!" },
  { t: "ESSE NPC NÃO TEM AMOR À VIDA NO GTA 6 🤦‍♂️", h: "OLHA O QUE O NPC APRONTOU! 🤦‍♂️", p: "😂 NPC MALUCO!" },
  { t: "A POLÍCIA DO GTA 6 VEIO COM SANGUE NOS OLHOS 🚔", h: "A POLÍCIA NÃO DEIXOU BARATO! 🚔", p: "🚔 BOTE CERTEIRO!" },
  { t: "O CARRO VOOU PRA OUTRA CIDADE NO IMPACTO 💥", h: "COLISÃO EM ALTA VELOCIDADE! 💥", p: "💥 VOOU LONGE!" },
  { t: "O MOMENTO MAIS ÉPICO QUE VOCÊ VAI VER HOJE 🚀", h: "MANOBRA CINEMATOGRÁFICA! 🚀", p: "🔥 JOGOU MUITO!" },
  { t: "ISSO ACONTECEU NO MEIO DA MISSÃO DO GTA 6 😂", h: "NO MEIO DA MISSÃO DEU NISSO! 😂", p: "💀 QUEBROU TUDO!" },
  { t: "NINGUÉM ESPERAVA QUE ISSO FOSSE POSSÍVEL 😱", h: "MANOBRA IMPOSSÍVEL EM VICE CITY! 😱", p: "😱 INACREDITÁVEL!" }
];

function secToStr(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Builds the 50-cut editorial catalog from acoustic spikes
 */
function generate50Catalog() {
  if (!fs.existsSync(audioSpikesFile)) {
    throw new Error(`Arquivo de spikes não encontrado: ${audioSpikesFile}`);
  }

  const data = JSON.parse(fs.readFileSync(audioSpikesFile, 'utf8'));
  const sorted = [...data.spikes].sort((a, b) => b.vol_boost - a.vol_boost);

  // Filter distinct non-overlapping peaks (at least 28s apart)
  const distinct = [];
  for (const s of sorted) {
    if (!distinct.some(d => Math.abs(d.timestamp_sec - s.timestamp_sec) < 28)) {
      distinct.push(s);
    }
  }

  // Sort chronologically for organized timeline
  const selected50 = distinct.slice(0, 50).sort((a, b) => a.timestamp_sec - b.timestamp_sec);

  const catalog = selected50.map((spike, idx) => {
    const idNum = String(idx + 1).padStart(2, '0');
    const startSec = Math.max(0, Math.floor(spike.timestamp_sec - 8));
    const duration = 22;
    const endSec = startSec + duration;

    const preset = titleHooks[idx % titleHooks.length];
    const cat = categories[idx % categories.length];
    const score = Math.min(98, Math.max(76, Math.round(75 + (spike.vol_boost * 6.2))));

    // Post time schedule: distribution for 50 posts per day (roughly every 15-20 min between 08:00 and 23:30)
    const totalMinutes = 15.5 * 60; // 08:00 to 23:30 = 930 mins
    const intervalMins = totalMinutes / 50;
    const postTimeMinTotal = 8 * 60 + Math.round(idx * intervalMins);
    const postH = String(Math.floor(postTimeMinTotal / 60)).padStart(2, '0');
    const postM = String(postTimeMinTotal % 60).padStart(2, '0');
    const horarioPost = `${postH}:${postM}`;

    return {
      id: idNum,
      horario_publicacao: horarioPost,
      slug: `corte_${idNum}_gta6_viral`,
      timestamp_pico: spike.timestamp_str,
      start_sec: startSec,
      end_sec: endSec,
      duration: duration,
      start_ts: secToStr(startSec),
      end_ts: secToStr(endSec),
      categoria: cat,
      score: score,
      titulo: preset.t,
      hook: preset.h,
      punch: preset.p,
      climax_time: 11.5,
      layout: idx % 3 === 0 ? "split" : "direct",
      hashtags: "#gta6 #gtavi #gta6clips #vicecity #ggnochat #gamingbrasil #cortesvirais #shorts #reels #tiktok",
      descricao: `${preset.t} Acontecimento insano registrado em Vice City no GTA 6. Qual sua reação pra isso? Comenta aí! @ggnochat`
    };
  });

  const catalogJson = path.join(metaDir, "CATALOGO_50_CORTES.json");
  fs.writeFileSync(catalogJson, JSON.stringify(catalog, null, 2), 'utf8');

  // Build Markdown publication schedule
  let md = `# GRADE DIÁRIA DE 50 CORTES — GG NO CHAT (@ggnochat)\n\n`;
  md += `**Meta de Produção e Postagem:** 50 Cortes Verticais / Dia\n`;
  md += `**Vídeo Base:** Red Arcade — TOP 250 WTF & Funny Moments In GTA 6\n`;
  md += `**Padrão Técnico:** 1080x1920 (9:16), 60 FPS, H.264, AAC EBU R128 (-16 LUFS), Bebas Neue + Anton, Safe Zone 380px.\n\n`;
  md += `| # | Horário | Trecho (VOD) | Categoria | Pontuação | Título do Corte | Gancho Inicial (0-3.5s) |\n`;
  md += `|---|---|---|---|---|---|---|\n`;

  for (const c of catalog) {
    md += `| **${c.id}** | \`${c.horario_publicacao}\` | \`${c.start_ts} - ${c.end_ts}\` | ${c.categoria} | **${c.score}** | ${c.titulo} | *${c.hook}* |\n`;
  }

  md += `\n\n## Como Executar a Fábrica de Render:\n`;
  md += `\`\`\`bash\n`;
  md += `# Renderizar os 4 principais showcase cuts:\n`;
  md += `node scripts/render_master_all.js\n\n`;
  md += `# Baixar e renderizar trechos individuais do catálogo:\n`;
  md += `node scripts/batch_viral_factory.js --render-id=05\n`;
  md += `\`\`\`\n`;

  const catalogMd = path.join(metaDir, "GRADE_DE_POSTAGEM_50_DIARIA.md");
  fs.writeFileSync(catalogMd, md, 'utf8');

  console.log(`✅ Catálogo de 50 Cortes gerado com sucesso em:`);
  console.log(`   - JSON: ${catalogJson}`);
  console.log(`   - Markdown: ${catalogMd}`);

  return catalog;
}

// CLI handler
const args = process.argv.slice(2);
if (args.includes('--generate-catalog') || args.length === 0) {
  generate50Catalog();
}
