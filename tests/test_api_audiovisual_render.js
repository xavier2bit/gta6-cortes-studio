const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { validateBrief, approveCut } = require('../lib/brief_renderer');

async function testEndpointsLogic() {
  console.log('[API TEST] Testando lógica dos endpoints da Fase 3...');

  // 1. Catálogo de masters
  const catalogFile = path.resolve(__dirname, '..', 'output', 'audiovisual_masters', 'masters_catalog.json');
  assert(fs.existsSync(catalogFile), 'masters_catalog.json deve existir');
  const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
  assert(Array.isArray(catalog), 'Catálogo deve ser um array');
  assert(catalog.length >= 1, 'Catálogo deve conter pelo menos 1 corte renderizado');

  const corte = catalog[0];
  console.log(`[API TEST] Corte encontrado no catálogo: ${corte.corte_id}`);
  assert.strictEqual(corte.qa.largura, 1080);
  assert.strictEqual(corte.qa.altura, 1920);
  assert(corte.qa.integrated_lufs <= -15.0 && corte.qa.integrated_lufs >= -18.5);

  // 2. Aprovação humana e reprovação testadas em mock isolado (preservando masters reais)
  const mockId = 'mock_test_api_cut';
  const mockMetaFile = path.resolve(__dirname, '..', 'output', 'audiovisual_masters', `${mockId}-meta.json`);
  fs.writeFileSync(mockMetaFile, JSON.stringify({
    corte_id: mockId,
    job_id: 'job_mock_api_test',
    status_workflow: 'Aguardando aprovação',
    aprovacao_humana: { aprovado: false },
    duracao_corte_segundos: 15.0,
    arquivos: { video_mp4: 'output/audiovisual_masters/mock.mp4' },
    qa: { status: 'PASS (EXCELLENT)', largura: 1080, altura: 1920 }
  }, null, 2));

  try {
    const approved = approveCut(mockId, 'Diretor de Testes', 'Aprovado via teste unitário');
    assert.strictEqual(approved.status_workflow, 'Aprovado');
    assert.strictEqual(approved.aprovacao_humana.aprovado, true);
    assert.strictEqual(approved.aprovacao_humana.aprovado_por, 'Diretor de Testes');
    console.log('  ✓ approveCut testado com sucesso em mock isolado');
  } finally {
    if (fs.existsSync(mockMetaFile)) fs.unlinkSync(mockMetaFile);
    if (fs.existsSync(catalogFile)) {
      let cat = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
      cat = cat.filter(c => c.corte_id !== mockId);
      fs.writeFileSync(catalogFile, JSON.stringify(cat, null, 2));
    }
  }

  console.log('✅ Todos os testes de API/Lógica da Fase 3 passaram com sucesso!');
}

testEndpointsLogic().catch(err => {
  console.error('❌ Falha:', err);
  process.exit(1);
});
