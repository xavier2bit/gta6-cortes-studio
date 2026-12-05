/**
 * tests/test_real_server_crash_recovery.js
 * Teste Real de Reinicialização de Servidor (Crash Recovery com kill de processo)
 * Valida o ciclo completo: Boot -> Consulta Masters -> Interrupção com Kill -> Reboot -> Consulta Status Interrompido -> Preservação de Dados
 */

const { spawn, execSync } = require('child_process');
const http = require('http');
const assert = require('assert');
const path = require('path');
const fs = require('fs');

const PORT = 3335;
const ROOT_DIR = path.resolve(__dirname, '..');
const HISTORY_FILE = path.resolve(ROOT_DIR, 'output', 'audiovisual_masters', 'render_history.json');

function httpRequest(method, pathUrl, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path: pathUrl,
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

async function waitForServer(maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await httpRequest('GET', '/api/audiovisual/rendered-cuts');
      if (res.status === 200) return true;
    } catch (_) {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Servidor não inicializou na porta ' + PORT);
}

async function runCrashRecoverySuite() {
  console.log('[REAL CRASH TEST] Iniciando teste real de crash recovery com término de processo...');

  // 1. Iniciar servidor na porta 3335
  console.log('  1. Spawning node server.js (Instância 1)...');
  let serverProcess = spawn('node', ['server.js'], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe'
  });

  await waitForServer();
  console.log('  ✓ Servidor online na porta ' + PORT);

  // 2. Consultar masters existentes
  const initialMasters = await httpRequest('GET', '/api/audiovisual/rendered-cuts');
  assert.strictEqual(initialMasters.status, 200);
  assert(initialMasters.data.cuts.length >= 2, 'Deve listar ao menos 2 masters');
  console.log(`  ✓ Masters consultados: ${initialMasters.data.cuts.length} cortes no catálogo.`);

  // 3. Criar job identificável em andamento
  const testJobId = `job_test_crash_${Date.now()}`;
  let history = [];
  if (fs.existsSync(HISTORY_FILE)) {
    history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
  }
  history.unshift({
    job_id: testJobId,
    corte_id: 'corte_teste_queda_abrupta',
    status: 'Em renderização',
    stage: 'Renderizando FFmpeg 1080x1920 (50%)',
    progress_percent: 50,
    iniciado_em_utc: new Date().toISOString(),
    concluido_em_utc: null,
    erros: []
  });
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf8');
  console.log(`  ✓ Job em andamento simulado: ${testJobId} (status: 'Em renderização')`);

  // 4. Matar processo Node completamente (KILL ABRUPTO)
  console.log(`  4. Matando processo Node abruptamente (PID: ${serverProcess.pid})...`);
  try {
    execSync(`taskkill /F /T /PID ${serverProcess.pid}`);
  } catch (_) {
    serverProcess.kill('SIGKILL');
  }

  // Verifica que o processo morreu (conexão recusada)
  let serverDied = false;
  try {
    await httpRequest('GET', '/api/audiovisual/rendered-cuts');
  } catch (err) {
    serverDied = true;
  }
  assert(serverDied, 'Servidor deve estar completamente offline após kill');
  console.log('  ✓ Processo Node finalizado com sucesso. Servidor offline.');

  // 5. Reiniciar servidor (Instância 2)
  console.log('  5. Reiniciando servidor node server.js (Instância 2 pós-crash)...');
  let rebootedProcess = spawn('node', ['server.js'], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe'
  });

  await waitForServer();
  console.log('  ✓ Servidor reiniciado e respondendo na porta ' + PORT);

  // 6. Consultar o job que estava rodando quando o servidor caiu
  console.log(`  6. Consultando status do job '${testJobId}' pós-reinicialização...`);
  const statusRes = await httpRequest('GET', `/api/audiovisual/render-status/${testJobId}`);
  assert.strictEqual(statusRes.status, 200, 'Endpoint deve retornar 200 para job conhecido');
  assert.strictEqual(statusRes.data.success, true);
  const job = statusRes.data.job;
  
  assert.strictEqual(job.status, 'Interrompido', 'Status deve ter transicionado para "Interrompido"!');
  assert.strictEqual(job.percentual_progresso, 0, 'Progresso deve ser 0%');
  assert(job.erro && job.erro.includes('interrompido'), 'Deve conter descrição do erro de interrupção');
  console.log(`  ✓ Job recuperado com sucesso: status='${job.status}', erro='${job.erro}'`);

  // 7. Consultar catálogo de masters para confirmar integridade
  console.log('  7. Verificando integridade dos masters reais após reboot...');
  const afterRebootMasters = await httpRequest('GET', '/api/audiovisual/rendered-cuts');
  assert.strictEqual(afterRebootMasters.status, 200);
  assert.strictEqual(afterRebootMasters.data.cuts.length, initialMasters.data.cuts.length, 'Total de masters deve ser idêntico');
  for (const c of afterRebootMasters.data.cuts) {
    assert.strictEqual(c.status_workflow, 'Aguardando aprovação', 'Status dos masters reais deve permanecer "Aguardando aprovação"');
    assert.strictEqual(c.aprovacao_humana.aprovado, false);
  }
  console.log(`  ✓ 100% dos masters preservados em 'Aguardando aprovação' (${afterRebootMasters.data.cuts.length} masters).`);

  // 8. Finalizar servidor de teste
  try {
    execSync(`taskkill /F /T /PID ${rebootedProcess.pid}`);
  } catch (_) {
    rebootedProcess.kill('SIGKILL');
  }

  // Limpar job de teste do histórico
  if (fs.existsSync(HISTORY_FILE)) {
    let finalHistory = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    finalHistory = finalHistory.filter(h => h.job_id !== testJobId);
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(finalHistory, null, 2), 'utf8');
  }

  console.log('\n✅ [REAL CRASH TEST] TESTE REAL DE CRASH E RECUPERAÇÃO CONCLUÍDO COM 100% DE SUCESSO!\n');
}

runCrashRecoverySuite().catch(err => {
  console.error('❌ [REAL CRASH TEST FALHA]', err);
  process.exit(1);
});
