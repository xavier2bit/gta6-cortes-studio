/**
 * generate_approval_panel.js
 * Gera o Painel de Aprovação em Markdown para os Cortes de Amanhã
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const baseDir = "F:\\GTA 6 CORTES\\50_CORTES_AMANHA";
const metaDir = path.join(baseDir, "METADADOS");
const panelPath = path.join(baseDir, "PAINEL_APROVACAO_50_CORTES.md");

function getDuration(videoPath) {
  try {
    const res = spawnSync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      videoPath
    ]);
    const d = parseFloat(res.stdout.toString().trim());
    return !isNaN(d) ? `${d.toFixed(1)}s` : 'N/A';
  } catch (e) {
    return 'N/A';
  }
}

function main() {
  const metaFiles = fs.readdirSync(metaDir).filter(f => f.endsWith('.json')).sort();
  
  let md = `# 🎬 PAINEL DE APROVAÇÃO — CORTES DE AMANHÃ (PADRÃO OURO RECALIBRADO)\n`;
  md += `**Canal:** GG NO CHAT (@ggnochat) | **Data:** Grade de Amanhã\n`;
  md += `**Diretrizes Inegociáveis:** Zero Corte Seco • Contexto + Clímax + Reação Completos • Safe-Zone Subtitles (380px) • Áudio Loudnorm -16 LUFS\n\n`;
  md += `---\n\n`;
  md += `## 📋 Resumo da Grade (${metaFiles.length} Cortes Prontos para Avaliação)\n\n`;
  md += `| # | Título | Gancho (0-3.5s) | Duração Real | Vídeo MP4 | Folha de Prova (QA) |\n`;
  md += `|---|---|---|---|---|---|\n`;

  const items = [];
  for (const file of metaFiles) {
    const meta = JSON.parse(fs.readFileSync(path.join(metaDir, file), 'utf8'));
    const realDur = meta.arquivo_video && fs.existsSync(meta.arquivo_video) 
      ? getDuration(meta.arquivo_video) 
      : (meta.duracao || 'N/A');
    meta.duracao_calculada = realDur;
    items.push(meta);

    const videoBasename = meta.arquivo_video ? path.basename(meta.arquivo_video) : file;
    const proofBasename = meta.folha_prova ? path.basename(meta.folha_prova) : 'N/A';
    const videoLink = meta.arquivo_video ? `[${videoBasename}](file:///${meta.arquivo_video.replace(/\\/g, '/')})` : 'N/A';
    const proofLink = meta.folha_prova ? `[${proofBasename}](file:///${meta.folha_prova.replace(/\\/g, '/')})` : 'N/A';

    md += `| **${meta.corte_id}** | ${meta.titulo || meta.source_master} | *${meta.hook || 'Gancho Viral'}* | \`${realDur}\` | ${videoLink} | ${proofLink} |\n`;
  }

  md += `\n---\n\n## 🔍 Detalhamento e Metadados 1-Click Copy por Corte\n\n`;

  for (const meta of items) {
    const videoLink = meta.arquivo_video ? `[${path.basename(meta.arquivo_video)}](file:///${meta.arquivo_video.replace(/\\/g, '/')})` : 'N/A';
    const proofLink = meta.folha_prova ? `[${path.basename(meta.folha_prova)}](file:///${meta.folha_prova.replace(/\\/g, '/')})` : 'N/A';

    md += `### Corte #${meta.corte_id} — ${meta.titulo || meta.source_master}\n`;
    md += `- **Vídeo:** ${videoLink}\n`;
    md += `- **Folha de Prova:** ${proofLink}\n`;
    md += `- **Duração:** \`${meta.duracao_calculada}\` | **Status:** \`${meta.status}\`\n\n`;

    if (meta.copy) {
      md += `\`\`\`text\n${meta.copy}\n\`\`\`\n\n`;
    } else {
      md += `\`\`\`text\n${meta.titulo}\n\n${meta.descricao}\n\n${meta.hashtags}\n\`\`\`\n\n`;
    }
    md += `---\n\n`;
  }

  fs.writeFileSync(panelPath, md, 'utf8');
  console.log(`✅ Painel de aprovação atualizado em: ${panelPath}`);
}

main();
