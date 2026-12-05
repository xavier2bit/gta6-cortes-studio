/**
 * tests/test_phase33_real_ffmpeg_crash.js
 * Fase 3.3 — Teste de Crash durante Renderização REAL com FFmpeg Ativo
 * 
 * Protocolo:
 * 1. Inicia instância isolada de node server.js na porta 3338.
 * 2. Inicia renderização REAL de um brief válido (Ferrari).
 * 3. Confirma via HTTP que o job foi criado e FFmpeg iniciou o encodamento.
 * 4. Captura o PID do servidor e o PID real do FFmpeg ativo no SO.
 * 5. Aguarda o progresso real ultrapassar 0% (ex: 20-40% na etapa de encodamento).
 * 6. Encerra abruptamente o servidor e o processo FFmpeg via taskkill.
 * 7. Reinicia o servidor.
 * 8. Consulta o status do job pós-reinício (confirma 'Interrompido' e 0%).
 * 9. Confirma que nenhum master incompleto foi adicionado ao catálogo.
 * 10. Confirma que os masters reais (Ferrari e Coringa) permanecem 100% intactos em 'Aguardando aprovação'.
 */

const { spawn, execSync } = require('child_process');
const http = require('http');
const assert = require('assert');
const path = require('path');
const fs = require('fs');

const PORT = 3338;
const ROOT_DIR = path.resolve(__dirname, '..');
const EVIDENCE_FILE = path.resolve(ROOT_DIR, 'data', 'phase33_real_crash_test_evidence.json');
const MASTERS_CATALOG_FILE = path.resolve(ROOT_DIR, 'output', 'audiovisual_masters', 'masters_catalog.json');
const HISTORY_FILE = path.resolve(ROOT_DIR, 'output', 'audiovisual_masters', 'render_history.json');

function httpRequest(method, pathUrl, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path: pathUrl,
      method,
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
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
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('HTTP request timeout'));
    });
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function waitForServer(maxAttempts = 40) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await httpRequest('GET', '/api/audiovisual/rendered-cuts');
      if (res.status === 200) return true;
    } catch (_) {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error(`Servidor não respondeu na porta ${PORT}`);
}

function getFfmpegPids() {
  try {
    const stdout = execSync('tasklist /FI "IMAGENAME eq ffmpeg.exe" /FO CSV /NH', { encoding: 'utf8' });
    const lines = stdout.trim().split('\n').map(l => l.trim()).filter(Boolean);
    const pids = [];
    for (const line of lines) {
      if (line.includes('ffmpeg.exe')) {
        const parts = line.split(',');
        if (parts.length >= 2) {
          const pid = parseInt(parts[1].replace(/"/g, '').trim(), 10);
          if (!isNaN(pid)) pids.push(pid);
        }
      }
    }
    return pids;
  } catch (_) {
    return [];
  }
}

async function runRealFfmpegCrashTest() {
  console.log('================================================================');
  console.log('  FASE 3.3 — TESTE DE CRASH DURANTE RENDERIZAÇÃO REAL COM FFMPEG');
  console.log('================================================================\n');

  const evidence = {
    test_name: 'Crash durante renderização real com FFmpeg ativo',
    timestamp_inicio_utc: new Date().toISOString(),
    porta: PORT,
    servidor_pid_instancia_1: null,
    ffmpeg_pid_detectado: null,
    job_id: null,
    corte_id: 'crash_test_victim_real_corte',
    solicitacao_render_http: null,
    progresso_antes_do_crash: null,
    etapa_antes_do_crash: null,
    timestamp_crash_utc: null,
    servidor_pid_instancia_2_reboot: null,
    consulta_job_pos_reboot_http: null,
    verificacao_catalogo_pos_reboot: null,
    conclusao_teste: null
  };

  // 1. Iniciar servidor isolado
  console.log(`[1/10] Iniciando instância isolada de node server.js na porta ${PORT}...`);
  const serverProcess = spawn('node', ['server.js'], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe'
  });
  evidence.servidor_pid_instancia_1 = serverProcess.pid;
  console.log(`  ✓ Servidor iniciado com PID: ${serverProcess.pid}`);

  await waitForServer();
  console.log(`  ✓ Servidor online e respondendo em http://127.0.0.1:${PORT}`);

  // 2. Iniciar renderização real
  console.log('\n[2/10] Disparando renderização real via POST /api/audiovisual/render...');
  const renderReqBody = {
    asset_id: 'asset_f3637f668850',
    highlight_id: 'highlight_2_35s',
    customSlug: 'crash_test_victim_real_corte'
  };

  const renderStartRes = await httpRequest('POST', '/api/audiovisual/render', renderReqBody);
  assert.strictEqual(renderStartRes.status, 200, 'POST /render deve retornar HTTP 200');
  assert(renderStartRes.data.success, 'POST /render deve ter success: true');
  assert(renderStartRes.data.job_id, 'POST /render deve retornar job_id');

  const jobId = renderStartRes.data.job_id;
  evidence.job_id = jobId;
  evidence.solicitacao_render_http = renderStartRes;
  console.log(`  ✓ Job real iniciado com sucesso: ${jobId}`);

  // 3 & 4 & 5 & 6. Monitorar e capturar processo FFmpeg ativo com progresso > 0%
  console.log('\n[3/10] Monitorando inicialização do FFmpeg e aguardando progresso real > 0%...');
  let ffmpegActive = false;
  let detectedFfmpegPid = null;
  let lastStatus = null;
  let attempts = 0;

  while (attempts < 60) {
    await new Promise(r => setTimeout(r, 250));
    attempts++;

    try {
      const statusRes = await httpRequest('GET', `/api/audiovisual/render-status/${jobId}`);
      if (statusRes.status === 200 && statusRes.data && statusRes.data.job) {
        lastStatus = statusRes.data.job;
        const currentPids = getFfmpegPids();
        
        if (currentPids.length > 0) {
          detectedFfmpegPid = currentPids[0];
          ffmpegActive = true;
        }

        console.log(`  [Monitoramento] Progresso: ${lastStatus.percentual_progresso}% | Etapa: '${lastStatus.etapa_atual}' | FFmpeg PIDs ativos: [${currentPids.join(', ')}]`);

        // Critério de parada para o kill: FFmpeg ativo E progresso de encodamento avançando (ex: >= 25%)
        if (ffmpegActive && lastStatus.percentual_progresso >= 25) {
          console.log(`  🎯 Ponto ideal de crash atingido! FFmpeg ativo (PID: ${detectedFfmpegPid}), Progresso: ${lastStatus.percentual_progresso}%`);
          break;
        }
      }
    } catch (pollErr) {
      console.warn('  [Poll Warning]', pollErr.message);
    }
  }

  // Comprovação formal de que o FFmpeg estava efetivamente renderizando
  if (!ffmpegActive || !detectedFfmpegPid) {
    throw new Error('TESTE INCONCLUSIVO: Não foi possível comprovar a existência de processo FFmpeg ativo antes do encerramento!');
  }
  if (!lastStatus || lastStatus.percentual_progresso <= 0) {
    throw new Error('TESTE INCONCLUSIVO: O progresso do FFmpeg não ultrapassou 0% antes do encerramento!');
  }

  evidence.ffmpeg_pid_detectado = detectedFfmpegPid;
  evidence.progresso_antes_do_crash = lastStatus.percentual_progresso;
  evidence.etapa_antes_do_crash = lastStatus.etapa_atual;
  evidence.timestamp_crash_utc = new Date().toISOString();

  // 7. Encerramento abrupto forçado (KILL) do servidor e do FFmpeg
  console.log(`\n[4/10] Executando ENCERRAMENTO ABRUPTO FORÇADO do Servidor (PID: ${serverProcess.pid}) e FFmpeg (PID: ${detectedFfmpegPid})...`);
  try {
    execSync(`taskkill /F /T /PID ${serverProcess.pid}`);
    console.log(`  ✓ Servidor (PID: ${serverProcess.pid}) e árvore de processos mortos via taskkill`);
  } catch (err) {
    console.warn('  [taskkill warning]', err.message);
  }

  try {
    execSync(`taskkill /F /PID ${detectedFfmpegPid}`);
    console.log(`  ✓ FFmpeg (PID: ${detectedFfmpegPid}) encerrado`);
  } catch (_) {
    // Já deve ter morrido pelo /T da árvore
  }

  // Verifica que o servidor está 100% morto
  let serverOffline = false;
  try {
    await httpRequest('GET', '/api/audiovisual/rendered-cuts');
  } catch (_) {
    serverOffline = true;
  }
  assert(serverOffline, 'Servidor deve estar completamente offline após o kill');
  console.log('  ✓ Comprovado: servidor desligado abruptamente durante o render do FFmpeg.');

  // 8. Reinicializar servidor
  console.log(`\n[5/10] Reiniciando servidor node server.js na porta ${PORT} (Instância 2 pós-crash)...`);
  const rebootProcess = spawn('node', ['server.js'], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe'
  });
  evidence.servidor_pid_instancia_2_reboot = rebootProcess.pid;
  console.log(`  ✓ Nova instância do servidor iniciada com PID: ${rebootProcess.pid}`);

  await waitForServer();
  console.log(`  ✓ Servidor reiniciado com sucesso na porta ${PORT}`);

  // 9. Consultar o mesmo job_id pós-reinicialização
  console.log(`\n[6/10] Consultando o mesmo job_id '${jobId}' pós-reinicialização via GET /api/audiovisual/render-status/:job_id...`);
  const postRebootStatusRes = await httpRequest('GET', `/api/audiovisual/render-status/${jobId}`);
  assert.strictEqual(postRebootStatusRes.status, 200, 'GET /render-status deve retornar 200');
  assert.strictEqual(postRebootStatusRes.data.success, true);

  const recoveredJob = postRebootStatusRes.data.job;
  evidence.consulta_job_pos_reboot_http = postRebootStatusRes;

  console.log('  ✓ Resposta pós-reinicialização recebida:');
  console.log(`      • Status: '${recoveredJob.status}' (Esperado: 'Interrompido')`);
  console.log(`      • Progresso: ${recoveredJob.percentual_progresso}% (Esperado: 0%)`);
  console.log(`      • Etapa: '${recoveredJob.etapa_atual}'`);
  console.log(`      • Erro registrado: '${recoveredJob.erro}'`);

  // 10. Asserções do job recuperado
  assert.strictEqual(recoveredJob.status, 'Interrompido', 'O job interrompido deve ser marcado estritamente como "Interrompido"!');
  assert.strictEqual(recoveredJob.percentual_progresso, 0, 'O progresso do job interrompido deve ser redefinido para 0%!');
  assert(recoveredJob.erro && recoveredJob.erro.includes('interrompido'), 'Deve conter descrição do erro de interrupção');

  // 11. Confirmar que nenhum MP4 incompleto foi incluído no catálogo de masters válidos
  console.log('\n[7/10] Verificando integridade de masters_catalog.json pós-crash...');
  const catalogRes = await httpRequest('GET', '/api/audiovisual/rendered-cuts');
  assert.strictEqual(catalogRes.status, 200);
  const catalog = catalogRes.data.cuts;

  const incompleteMaster = catalog.find(c => c.corte_id === 'crash_test_victim_real_corte' || c.job_id === jobId);
  assert.strictEqual(incompleteMaster, undefined, 'NENHUM MP4 incompleto ou interrompido pode constar em masters_catalog.json!');
  console.log('  ✓ Comprovado: O corte interrompido NÃO foi adicionado ao catálogo de masters.');

  // 12. Confirmar que os dois masters reais, Ferrari e Coringa, continuam intactos e aguardando aprovação
  console.log('\n[8/10] Verificando integridade e gate humano dos masters reais (Ferrari e Coringa)...');
  const ferrari = catalog.find(c => c.corte_id === 'asset_f3637f668850_brief_asset_f3637f668850_2_funny_moments');
  const coringa = catalog.find(c => c.corte_id === 'asset_87415fc52c2b_brief_asset_87415fc52c2b_1_insane_gameplay');

  assert(ferrari, 'Master Ferrari deve existir no catálogo');
  assert(coringa, 'Master Coringa deve existir no catálogo');

  assert.strictEqual(ferrari.status_workflow, 'Aguardando aprovação');
  assert.strictEqual(ferrari.aprovacao_humana.aprovado, false);
  assert.strictEqual(ferrari.aprovacao_humana.aprovado_por, null);
  assert.strictEqual(ferrari.aprovacao_humana.data_aprovacao_utc, null);
  console.log(`  ✓ Ferrari: status='${ferrari.status_workflow}', aprovado=${ferrari.aprovacao_humana.aprovado}, aprovador=${ferrari.aprovacao_humana.aprovado_por}`);

  assert.strictEqual(coringa.status_workflow, 'Aguardando aprovação');
  assert.strictEqual(coringa.aprovacao_humana.aprovado, false);
  assert.strictEqual(coringa.aprovacao_humana.aprovado_por, null);
  assert.strictEqual(coringa.aprovacao_humana.data_aprovacao_utc, null);
  console.log(`  ✓ Coringa: status='${coringa.status_workflow}', aprovado=${coringa.aprovacao_humana.aprovado}, aprovador=${coringa.aprovacao_humana.aprovado_por}`);

  evidence.verificacao_catalogo_pos_reboot = {
    total_masters: catalog.length,
    ferrari_status: ferrari.status_workflow,
    ferrari_aprovado: ferrari.aprovacao_humana.aprovado,
    coringa_status: coringa.status_workflow,
    coringa_aprovado: coringa.aprovacao_humana.aprovado,
    master_incompleto_no_catalogo: false
  };

  // 13. Limpeza do ambiente de teste
  console.log('\n[9/10] Encerrando servidor de teste pós-reboot e limpando arquivos temporários...');
  try {
    execSync(`taskkill /F /T /PID ${rebootProcess.pid}`);
  } catch (_) {
    rebootProcess.kill('SIGKILL');
  }

  // Remove arquivo .mp4 parcial se gerado no disco
  const partialMp4 = path.resolve(ROOT_DIR, 'output', 'audiovisual_masters', 'crash_test_victim_real_corte.mp4');
  if (fs.existsSync(partialMp4)) {
    const sz = fs.statSync(partialMp4).size;
    console.log(`  ✓ Removendo arquivo MP4 parcial do disco (${(sz / 1024).toFixed(1)} KB): ${partialMp4}`);
    fs.unlinkSync(partialMp4);
  }

  // Remove entradas de teste do render_history.json
  if (fs.existsSync(HISTORY_FILE)) {
    let hist = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    hist = hist.filter(h => h.job_id !== jobId && h.corte_id !== 'crash_test_victim_real_corte');
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(hist, null, 2), 'utf8');
    console.log('  ✓ Histórico saneado (entrada de teste de crash removida)');
  }

  evidence.timestamp_fim_utc = new Date().toISOString();
  evidence.conclusao_teste = 'SUCESSO_HOMOLOGADO';

  fs.mkdirSync(path.dirname(EVIDENCE_FILE), { recursive: true });
  fs.writeFileSync(EVIDENCE_FILE, JSON.stringify(evidence, null, 2), 'utf8');
  console.log(`\n[10/10] Evidências formais salvas em: ${EVIDENCE_FILE}`);

  console.log('\n================================================================');
  console.log('✅ TESTE DE CRASH DURANTE RENDERIZAÇÃO REAL 100% HOMOLOGADO!');
  console.log('================================================================\n');
}

runRealFfmpegCrashTest().catch(err => {
  console.error('\n❌ [FALHA NO TESTE DE CRASH REAL]', err);
  process.exit(1);
});
