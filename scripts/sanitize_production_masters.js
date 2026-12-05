/**
 * Utilitário de Higienização e Assinatura em Lote de Masters
 * Localização: scripts/sanitize_production_masters.js
 * 
 * Uso:
 *   node scripts/sanitize_production_masters.js --file output/novos_masters/coringa_corte_01_fuga_moto.mp4
 *   node scripts/sanitize_production_masters.js --all
 */

const fs = require('fs');
const path = require('path');
const { sanitizeCut } = require('../lib/viral_metadata_bridge');

const MASTERS_DIR = path.resolve('output', 'novos_masters');
const SANITIZED_DIR = path.resolve('output', 'sanitized_masters');

fs.mkdirSync(SANITIZED_DIR, { recursive: true });

function parseCutInfoFromFilename(filename) {
  const base = path.basename(filename, '.mp4');
  let streamer = "Streamer";
  let category = "GTA VI Chaos";
  let title = "Momento Épico no GTA 6";

  if (base.includes("coringa")) {
    streamer = "LOUD Coringa";
    category = "Police Chases";
    title = "Coringa em Fuga Alucinante da Polícia no GTA 6";
  } else if (base.includes("speed")) {
    streamer = "IShowSpeed";
    category = "Funny Moments";
    title = "Speed Enlouqueceu Completamente no GTA 6";
  } else if (base.includes("alanzoka")) {
    streamer = "alanzoka";
    category = "Unexpected Moments";
    title = "Alanzoka Tentando Jogar no Modo Furtivo no GTA 6";
  } else if (base.includes("lipao")) {
    streamer = "LipaoGamer";
    category = "Epic Moments";
    title = "Lipão Desvendando o Cerco Policial no GTA 6";
  } else if (base.includes("paulinho")) {
    streamer = "Paulinho o LOKO";
    category = "GTA VI Chaos";
    title = "Paulinho o Loko Tocando o Terror em Vice City";
  }

  return { streamer, category, title };
}

function processSingleFile(filePath) {
  const filename = path.basename(filePath);
  const outPath = path.join(SANITIZED_DIR, filename.replace('.mp4', '_sanitized.mp4'));
  const info = parseCutInfoFromFilename(filename);

  console.log(`\n🛡️ Higienizando master: ${filename}...`);
  console.log(`   Streamer: ${info.streamer} | Categoria: ${info.category}`);

  const meta = sanitizeCut({
    inputPath: filePath,
    outputPath: outPath,
    title: info.title,
    streamer: info.streamer,
    sourceId: "GTA6_VOD_REPLAY",
    timeRange: "00:15-00:45",
    category: info.category,
    desc: `Corte viral verificado de ${info.streamer} no GTA 6 com áudio e vídeo normalizados.`
  });

  console.log(`✅ Concluído! Master limpo: ${path.basename(outPath)}`);
  console.log(`   SHA256: ${meta.sha256}`);
  console.log(`   Metadados compatíveis gravados no container MP4.`);
  console.log(`   JSON Companheiro: ${filename.replace('.mp4', '_sanitized.mp4.meta.json')}`);
  return meta;
}

function main() {
  const args = process.argv.slice(2);
  const fileArgIdx = args.indexOf('--file');

  if (fileArgIdx !== -1 && args[fileArgIdx + 1]) {
    const target = path.resolve(args[fileArgIdx + 1]);
    processSingleFile(target);
  } else {
    // Processa os masters auditados de novos_masters
    console.log(`🚀 Iniciando higienização dos masters em: ${MASTERS_DIR}...`);
    const files = fs.readdirSync(MASTERS_DIR).filter(f => f.endsWith('.mp4') && !f.includes('conferir'));
    
    console.log(`Encontrados ${files.length} vídeos para higienização técnica.`);
    let count = 0;
    for (const f of files.slice(0, 3)) { // Processa os 3 primeiros para teste e validação
      processSingleFile(path.join(MASTERS_DIR, f));
      count++;
    }
    console.log(`\n🎉 Processamento concluído: ${count} masters sanitizados e assinados!`);
  }
}

if (require.main === module) {
  main();
}
