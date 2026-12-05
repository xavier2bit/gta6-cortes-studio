const http = require('http');
const assert = require('assert');
const app = require('../server'); // Express app

let server;
const PORT = 3334;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (_) {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log('[FASE 3.1 TEST] Iniciando auditoria dos 4 endpoints da API...');

  // 1. GET /api/audiovisual/rendered-cuts
  const listRes = await request('GET', '/api/audiovisual/rendered-cuts');
  assert.strictEqual(listRes.status, 200, 'GET /rendered-cuts deve retornar 200');
  assert(listRes.data.success, 'GET /rendered-cuts deve ter success: true');
  assert(Array.isArray(listRes.data.cuts), 'cuts deve ser um array');
  console.log(`  ✓ GET /api/audiovisual/rendered-cuts funcional (${listRes.data.count} cortes no catálogo)`);

  // 2. GET /api/audiovisual/render-status/job_inexistente (deve retornar 404)
  const notFoundStatus = await request('GET', '/api/audiovisual/render-status/job_inexistente_123');
  assert.strictEqual(notFoundStatus.status, 404, 'Job inexistente deve retornar 404');
  assert.strictEqual(notFoundStatus.data.success, false);
  console.log('  ✓ GET /api/audiovisual/render-status/:job_id retorna 404 para jobs inexistentes');

  // 3. POST /api/audiovisual/render com erro de brief (deve retornar 400 ou 404)
  const badRenderRes = await request('POST', '/api/audiovisual/render', { asset_id: '', highlight_id: '' });
  assert.strictEqual(badRenderRes.status, 400, 'Brief sem asset_id deve retornar 400');
  console.log('  ✓ POST /api/audiovisual/render validação fail-fast funcional (HTTP 400)');

  // 4. POST /api/audiovisual/render (modo assíncrono padrão com highlight real)
  const renderInitRes = await request('POST', '/api/audiovisual/render', {
    asset_id: 'asset_f3637f668850',
    highlight_id: 'highlight_2_35s'
  });
  assert.strictEqual(renderInitRes.status, 200, 'Início de render assíncrono deve retornar 200');
  assert(renderInitRes.data.success, 'Resposta deve conter success: true');
  assert(renderInitRes.data.job_id, 'Resposta deve conter job_id gerado');
  const jobId = renderInitRes.data.job_id;
  console.log(`  ✓ POST /api/audiovisual/render iniciou job assíncrono: ${jobId}`);

  // 5. GET /api/audiovisual/render-status/:job_id imediato
  const initialStatus = await request('GET', `/api/audiovisual/render-status/${jobId}`);
  assert.strictEqual(initialStatus.status, 200, 'Status do job ativo deve retornar 200');
  assert.strictEqual(initialStatus.data.success, true);
  assert(initialStatus.data.job.progress_percent >= 0, 'progress_percent deve ser numérico');
  console.log(`  ✓ GET /api/audiovisual/render-status/${jobId}: status='${initialStatus.data.job.status}', progresso=${initialStatus.data.job.progress_percent}%, etapa='${initialStatus.data.job.stage}'`);

  // 6. Polling real até conclusão
  let finished = false;
  let attempts = 0;
  let lastPct = -1;
  const stagesSeen = [];
  let finalJob = null;

  while (!finished && attempts < 90) {
    await new Promise(r => setTimeout(r, 1000));
    attempts++;
    const s = await request('GET', `/api/audiovisual/render-status/${jobId}`);
    if (s.data && s.data.job) {
      const j = s.data.job;
      finalJob = j;
      if (!stagesSeen.includes(j.stage)) {
        stagesSeen.push(j.stage);
        console.log(`    [Progresso Real] ${j.progress_percent}% | Etapa: ${j.stage} | Tempo: ${j.elapsed_seconds}s`);
      }
      if (j.status === 'Aguardando aprovação' || j.status === 'Falha') {
        finished = true;
        assert.strictEqual(j.status, 'Aguardando aprovação', `Job finalizou com status: ${j.status}`);
        assert.strictEqual(j.progress_percent, 100, 'Progresso final deve ser 100%');
        console.log(`  ✓ Job finalizado com sucesso em ${j.elapsed_seconds}s!`);
      }
    }
  }
  assert(finished, 'Job deve finalizar dentro da janela esperada');
  assert(stagesSeen.length >= 3, 'Deve haver transições de múltiplos estágios reais');

  // 7. Teste de POST /api/audiovisual/approve-cut e POST /api/audiovisual/reject-cut
  // Usamos um mock isolado para garantir que testes automatizados NUNCA aprovem masters reais de produção
  const fs = require('fs');
  const path = require('path');
  const mastersDir = path.resolve(__dirname, '..', 'output', 'audiovisual_masters');
  const mockCorteId = 'mock_endpoint_approval_cut';
  const mockMetaFile = path.join(mastersDir, `${mockCorteId}-meta.json`);
  const catalogFile = path.join(mastersDir, 'masters_catalog.json');

  fs.writeFileSync(mockMetaFile, JSON.stringify({
    corte_id: mockCorteId,
    job_id: 'job_mock_endpoint_test',
    status_workflow: 'Aguardando aprovação',
    aprovacao_humana: { aprovado: false, aprovado_por: null, data_aprovacao_utc: null },
    duracao_corte_segundos: 15.0,
    arquivos: { video_mp4: 'output/audiovisual_masters/mock.mp4' },
    qa: { status: 'PASS (EXCELLENT)', largura: 1080, altura: 1920 }
  }, null, 2));

  try {
    // 7.1 POST /api/audiovisual/approve-cut
    const approveRes = await request('POST', '/api/audiovisual/approve-cut', {
      corte_id: mockCorteId,
      approver: 'Diretor Homologador Teste',
      notes: 'Aprovado via teste de endpoint'
    });
    assert.strictEqual(approveRes.status, 200, 'POST /approve-cut deve retornar 200');
    assert.strictEqual(approveRes.data.success, true);
    assert.strictEqual(approveRes.data.meta.status_workflow, 'Aprovado');
    assert.strictEqual(approveRes.data.meta.aprovacao_humana.aprovado, true);
    console.log(`  ✓ POST /api/audiovisual/approve-cut aprovou formalmente '${mockCorteId}'`);

    // 7.2 POST /api/audiovisual/reject-cut
    const rejectRes = await request('POST', '/api/audiovisual/reject-cut', {
      corte_id: mockCorteId,
      operator: 'Supervisor Teste',
      reason: 'Reprovado para validar endpoint'
    });
    assert.strictEqual(rejectRes.status, 200, 'POST /reject-cut deve retornar 200');
    assert.strictEqual(rejectRes.data.success, true);
    assert.strictEqual(rejectRes.data.meta.status_workflow, 'Reprovado');
    assert.strictEqual(rejectRes.data.meta.reprovacao_humana.reprovado, true);
    console.log(`  ✓ POST /api/audiovisual/reject-cut reprovou formalmente '${mockCorteId}'`);

    // 8. Re-consultar GET /rendered-cuts e checar persistência
    const updatedCatalogRes = await request('GET', '/api/audiovisual/rendered-cuts');
    const catalogItem = updatedCatalogRes.data.cuts.find(c => c.corte_id === mockCorteId);
    assert(catalogItem, 'Corte mock deve constar no catálogo');
    assert.strictEqual(catalogItem.status_workflow, 'Reprovado');
    console.log('  ✓ Persistência relacional de workflow confirmada no catálogo de masters');
  } finally {
    if (fs.existsSync(mockMetaFile)) fs.unlinkSync(mockMetaFile);
    if (fs.existsSync(catalogFile)) {
      let cat = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
      cat = cat.filter(c => c.corte_id !== mockCorteId);
      fs.writeFileSync(catalogFile, JSON.stringify(cat, null, 2));
    }
  }

  // 9. Confirma que o master real de produção permanece estritamente em 'Aguardando aprovação'
  const realCatalogRes = await request('GET', '/api/audiovisual/rendered-cuts');
  const realPilot = realCatalogRes.data.cuts.find(c => c.corte_id === finalJob.corte_id);
  if (realPilot) {
    assert.strictEqual(realPilot.status_workflow, 'Aguardando aprovação', 'Master real de produção NUNCA deve ser aprovado por testes automatizados!');
    console.log(`  ✓ Master real '${finalJob.corte_id}' preservado estritamente como '${realPilot.status_workflow}'`);
  }

  console.log('\n✅ [FASE 3.1] TODOS OS ENDPOINTS E O PROCESSO DE STATUS REAL FORAM HOMOLOGADOS COM SUCESSO!\n');
}

// Iniciar servidor em porta separada para os testes
server = app.listen(PORT, async () => {
  try {
    await runTests();
    server.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ [FASE 3.1 FALHA]', err);
    server.close();
    process.exit(1);
  }
});