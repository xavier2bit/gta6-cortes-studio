const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { renderFromBrief, getJobStatus } = require('../lib/brief_renderer');
const config = require('../lib/config');

async function renderCoringaPilot() {
  console.log('[PILOTO 2 - CORINGA] Iniciando renderização do segundo piloto...');

  const briefPath = path.resolve(__dirname, '..', 'data', 'audiovisual_intelligence', 'asset_87415fc52c2b', 'briefs', 'highlight_1_2s.brief.json');
  assert(fs.existsSync(briefPath), `Brief não encontrado: ${briefPath}`);
  const brief = JSON.parse(fs.readFileSync(briefPath, 'utf8'));

  const startTime = Date.now();
  console.log(`  • Ativo: ${brief.asset_id}`);
  console.log(`  • Origem RAW: ${brief.origem_autorizada}`);
  console.log(`  • Janela: in=${brief.in_point}s, out=${brief.out_point}s, clímax=${brief.climax_point}s (duração=${brief.duration}s)`);
  console.log(`  • Categoria: ${brief.category} (Score: ${brief.highlight_score})`);

  const jobId = `job_${brief.asset_id}_coringa_pilot_${Date.now()}`;
  const result = await renderFromBrief(brief, { jobId });

  const elapsed = (Date.now() - startTime) / 1000;
  console.log(`  ✓ Renderização concluída com sucesso em ${elapsed.toFixed(2)}s!`);
  console.log(`  • Arquivo MP4: ${result.outputMp4}`);
  console.log(`  • Folha de Contato: ${result.outputContactSheet}`);
  console.log(`  • Relatório QA: ${result.outputQa}`);

  // Validação dos arquivos
  assert(fs.existsSync(result.outputMp4), 'MP4 deve existir');
  assert(fs.existsSync(result.outputContactSheet), 'Folha de contato deve existir');
  assert(fs.existsSync(result.outputQa), 'QA JSON deve existir');
  assert(fs.existsSync(result.outputMeta), 'Meta JSON deve existir');

  // Validação QA
  const qa = JSON.parse(fs.readFileSync(result.outputQa, 'utf8'));
  console.log(`  • Status QA: ${qa.status}`);
  console.log(`  • Dimensões: ${qa.metrics.width}x${qa.metrics.height} @ ${qa.metrics.fps}fps`);
  console.log(`  • Loudness Integrado: ${qa.metrics.integratedLufs} LUFS | True Peak: ${qa.metrics.truePeakDbfs} dBTP`);
  console.log(`  • Tamanho: ${qa.metrics.fileSizeMB} MB | Duração: ${qa.metrics.durationSec}s`);

  assert.strictEqual(qa.metrics.width, 1080);
  assert.strictEqual(qa.metrics.height, 1920);
  assert.strictEqual(qa.metrics.fps, 60);
  assert(qa.metrics.integratedLufs <= -15.0 && qa.metrics.integratedLufs >= -18.5);
  assert(qa.metrics.truePeakDbfs <= -0.8);
  assert.strictEqual(qa.status, 'PASS (EXCELLENT)');

  // Gate Humano: Deixa o corte em 'Aguardando aprovação' para exigir ação humana no dashboard
  console.log(`  ✓ Piloto 2 renderizado e aguardando aprovação humana real.`);

  console.log('\n✅ [PILOTO 2 - CORINGA] SEGUNDO PILOTO HOMOLOGADO COM SUCESSO!\n');
}

renderCoringaPilot().catch(err => {
  console.error('❌ [FALHA NO PILOTO 2]', err);
  process.exit(1);
});