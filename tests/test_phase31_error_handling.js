const http = require('http');
const path = require('path');
const assert = require('assert');
const app = require('../server');
const { getRenderHistory } = require('../lib/brief_renderer');

let server;
const PORT = 3335;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: { 'Content-Type': 'application/json' }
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

async function testErrorHandling() {
  console.log('[FASE 3.1 ERROR TEST] Testando comportamento e resiliência a falhas de renderização...');

  // 1. Brief inválido enviado diretamente (arquivo inexistente)
  const brokenBrief = {
    brief_id: 'brief_broken_test',
    asset_id: 'asset_broken',
    origem_autorizada: 'F:\\GTA 6 CORTES\\temp\\arquivo_que_nao_existe_jamais.mp4',
    in_point: 5.0,
    out_point: 15.0,
    duracao_total_origem_segundos: 60.0,
    duration: 10.0,
    climax_point: 8.0,
    category: 'Fails',
    hook_title: 'TESTE DE FALHA CONTROLADA'
  };

  const renderInit = await request('POST', '/api/audiovisual/render', {
    brief: brokenBrief
  });

  assert.strictEqual(renderInit.status, 200, 'POST deve aceitar o disparo do job');
  assert(renderInit.data.job_id, 'Deve retornar job_id');
  const jobId = renderInit.data.job_id;
  console.log(`  ✓ Job com erro intencional disparado: ${jobId}`);

  // 2. Aguarda job processar e falhar
  let jobFailed = false;
  let attempts = 0;
  let finalStatus = null;

  while (!jobFailed && attempts < 15) {
    await new Promise(r => setTimeout(r, 400));
    attempts++;
    const res = await request('GET', `/api/audiovisual/render-status/${jobId}`);
    if (res.data && res.data.job) {
      finalStatus = res.data.job;
      if (finalStatus.status === 'Falha') {
        jobFailed = true;
      }
    }
  }

  assert(jobFailed, 'Job deve transicionar para status "Falha"');
  assert.strictEqual(finalStatus.status, 'Falha');
  assert(finalStatus.erros && finalStatus.erros.length > 0, 'Deve conter registro do erro');
  assert(finalStatus.erros[0].includes('não existe no disco') || finalStatus.erros[0].includes('Contrato do Brief inválido'), 'Mensagem de erro deve ser clara');
  console.log(`  ✓ Falha capturada e registrada com sucesso: "${finalStatus.erros[0]}"`);

  // 3. Checa persistência do erro no render_history.json
  const history = getRenderHistory();
  const historyEntry = history.find(h => h.job_id === jobId);
  assert(historyEntry, 'Histórico deve conter o registro da falha');
  assert.strictEqual(historyEntry.status, 'Falha');
  console.log('  ✓ Histórico de ciclo de vida persistiu estado de Falha sem corromper o sistema.');

  // 4. Garante que NENHUM master falso ou corrompido foi adicionado ao catálogo
  const fs = require('fs');
  const catalogPath = path.resolve(__dirname, '..', 'output', 'audiovisual_masters', 'masters_catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const fakeMaster = catalog.find(c => c.corte_id && c.corte_id.includes('broken'));
  assert(!fakeMaster, 'Catálogo de masters NÃO deve conter corte de job falho');
  console.log('  ✓ Ausência de master falso ou incompleto no catálogo confirmada.');

  console.log('\n✅ [FASE 3.1 ERROR TEST] TRATAMENTO DE ERROS HOMOLOGADO COM SUCESSO!\n');
}

server = app.listen(PORT, async () => {
  try {
    await testErrorHandling();
    server.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ [FALHA NO TESTE DE ERRO]', err);
    server.close();
    process.exit(1);
  }
});