const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { getRenderHistory } = require('../lib/brief_renderer');
const config = require('../lib/config');

async function testPersistenceAudit() {
  console.log('[FASE 3.1 AUDIT] Auditando persistência relacional do catálogo e histórico de masters...');

  const mastersDir = path.resolve(config.paths.root, 'output', 'audiovisual_masters');
  const catalogPath = path.join(mastersDir, 'masters_catalog.json');
  const historyPath = path.join(mastersDir, 'render_history.json');

  assert(fs.existsSync(catalogPath), 'masters_catalog.json deve existir');
  assert(fs.existsSync(historyPath), 'render_history.json deve existir');

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));

  assert(catalog.length >= 1, 'Catálogo deve possuir ao menos 1 corte master');
  assert(history.length >= 1, 'Histórico deve possuir ao menos 1 registro');

  console.log(`  ✓ masters_catalog.json carregado (${catalog.length} itens)`);
  console.log(`  ✓ render_history.json carregado (${history.length} eventos)`);

  for (const cut of catalog) {
    console.log(`\n  --- Inspecionando Corte: ${cut.corte_id} ---`);
    // 1. Identificador único
    assert(cut.corte_id && typeof cut.corte_id === 'string', 'corte_id obrigatório');
    assert(cut.job_id && typeof cut.job_id === 'string', 'job_id obrigatório');
    console.log(`  ✓ Identificador único: ${cut.corte_id} | Job: ${cut.job_id}`);

    // 2. Brief de origem
    assert(cut.asset_id && cut.highlight_id, 'asset_id e highlight_id obrigatórios');
    console.log(`  ✓ Brief de origem: Ativo=${cut.asset_id}, Highlight=${cut.highlight_id}, Categoria=${cut.categoria}`);

    // 3. Arquivo RAW de origem
    assert(cut.origem_autorizada && fs.existsSync(cut.origem_autorizada), `Arquivo RAW deve existir no disco: ${cut.origem_autorizada}`);
    console.log(`  ✓ Arquivo RAW comprovado no disco: ${cut.origem_autorizada}`);

    // 4. Caminho do MP4
    const mp4Path = path.resolve(config.paths.root, cut.arquivos.video_mp4);
    assert(fs.existsSync(mp4Path), `Arquivo MP4 deve existir no disco: ${mp4Path}`);
    const statMp4 = fs.statSync(mp4Path);
    assert(statMp4.size > 1024 * 1024, `MP4 deve ter tamanho válido (>1MB): ${statMp4.size} bytes`);
    console.log(`  ✓ MP4 comprovado no disco: ${mp4Path} (${(statMp4.size / 1024 / 1024).toFixed(2)} MB)`);

    // 5. Data de criação
    assert(cut.criado_em_utc, 'criado_em_utc obrigatório');
    console.log(`  ✓ Data de criação UTC: ${cut.criado_em_utc}`);

    // 6. Estado atual
    assert(['Aguardando aprovação', 'Aprovado', 'Reprovado'].includes(cut.status_workflow), `status_workflow inválido: ${cut.status_workflow}`);
    console.log(`  ✓ Estado atual do workflow: ${cut.status_workflow}`);

    // 7. Histórico de aprovação
    assert(cut.aprovacao_humana && typeof cut.aprovacao_humana === 'object', 'aprovacao_humana obrigatória');
    console.log(`  ✓ Registro de aprovação humana: Aprovado=${cut.aprovacao_humana.aprovado}, Aprovador=${cut.aprovacao_humana.aprovado_por}`);

    // 8. Relatório de QA
    const qaPath = path.resolve(config.paths.root, cut.arquivos.qa_json);
    assert(fs.existsSync(qaPath), `Arquivo QA deve existir no disco: ${qaPath}`);
    const qaData = JSON.parse(fs.readFileSync(qaPath, 'utf8'));
    assert.strictEqual(qaData.status, 'PASS (EXCELLENT)');
    assert(qaData.metrics.integratedLufs <= -15.0 && qaData.metrics.integratedLufs >= -18.5);
    console.log(`  ✓ Relatório QA comprovado: Status=${qaData.status}, LUFS=${qaData.metrics.integratedLufs}`);

    // 9. Folha de contato
    const contactPath = path.resolve(config.paths.root, cut.arquivos.conferir_jpg);
    assert(fs.existsSync(contactPath), `Folha de contato deve existir no disco: ${contactPath}`);
    const statContact = fs.statSync(contactPath);
    assert(statContact.size > 20 * 1024, `Folha de contato deve ter tamanho válido (>20KB): ${statContact.size} bytes`);
    console.log(`  ✓ Folha de contato 3x3 comprovada: ${contactPath} (${(statContact.size / 1024).toFixed(1)} KB)`);
  }

  console.log('\n✅ [FASE 3.1 AUDIT] TODOS OS 9 CRITÉRIOS DE PERSISTÊNCIA RELACIONAL ESTÃO 100% CONFORMES!\n');
}

testPersistenceAudit().catch(err => {
  console.error('❌ [FALHA NA AUDITORIA DE PERSISTÊNCIA]', err);
  process.exit(1);
});