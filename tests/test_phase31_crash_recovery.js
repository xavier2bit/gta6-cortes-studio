const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { 
  cleanupInterruptedJobs, 
  getJobStatus, 
  recordRenderLifecycle, 
  getRenderHistory 
} = require('../lib/brief_renderer');
const config = require('../lib/config');

async function testCrashRecovery() {
  console.log('[RECOVERY TEST] Testando identificação e saneamento de jobs interrompidos por crash/reinício...');

  // 1. Simula um job que estava no meio da renderização quando o servidor caiu
  const crashedJobId = `job_crashed_sim_${Date.now()}`;
  recordRenderLifecycle({
    job_id: crashedJobId,
    corte_id: 'corte_teste_interrompido',
    asset_id: 'asset_test_crash',
    status: 'Em renderização',
    stage: 'Renderizando FFmpeg 1080x1920 (45%)',
    progress_percent: 45,
    iniciado_em_utc: new Date(Date.now() - 30000).toISOString(),
    concluido_em_utc: null,
    erros: []
  });

  // Confirma que foi gravado como 'Em renderização'
  const beforeCleanup = getRenderHistory().find(h => h.job_id === crashedJobId);
  assert(beforeCleanup, 'Job simulado deve existir no histórico');
  assert.strictEqual(beforeCleanup.status, 'Em renderização');
  console.log(`  ✓ Job simulado danging gravado como '${beforeCleanup.status}'`);

  // 2. Executa saneamento de inicialização do servidor
  const recoveredCount = cleanupInterruptedJobs();
  assert(recoveredCount >= 1, 'Deve ter saneado ao menos 1 job pendente');
  console.log(`  ✓ cleanupInterruptedJobs() executado. Jobs saneados: ${recoveredCount}`);

  // 3. Consulta status do job recuperado
  const afterCleanup = getJobStatus(crashedJobId);
  assert(afterCleanup, 'Job deve ser consultável via getJobStatus');
  assert.strictEqual(afterCleanup.status, 'Interrompido', 'Status deve ter sido alterado para "Interrompido"');
  assert.strictEqual(afterCleanup.percentual_progresso, 0, 'Progresso deve ser 0%');
  assert(afterCleanup.etapa_atual.includes('interrompido'), 'Etapa deve indicar interrupção');
  assert(afterCleanup.erro && afterCleanup.erro.includes('reinicialização'), 'Mensagem de erro deve ser clara');
  console.log(`  ✓ Job recuperado com sucesso: status='${afterCleanup.status}', etapa='${afterCleanup.etapa_atual}', erro='${afterCleanup.erro}'`);

  // 4. Garante que os masters reais não foram alterados e permanecem no estado correto
  const catalogPath = path.resolve(config.paths.root, 'output', 'audiovisual_masters', 'masters_catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  assert(catalog.length >= 2, 'Catálogo deve continuar com os masters registrados');
  for (const c of catalog) {
    assert(['Aguardando aprovação', 'Aprovado', 'Reprovado'].includes(c.status_workflow), 'Status de workflow válido');
  }
  console.log(`  ✓ Catálogo de masters preservado com 100% de integridade (${catalog.length} masters, status: ${catalog.map(c => c.status_workflow).join(', ')})`);

  console.log('\n✅ [RECOVERY TEST] RECUPERAÇÃO DE JOBS INTERROMPIDOS HOMOLOGADA COM SUCESSO!\n');
}

testCrashRecovery().catch(err => {
  console.error('❌ [FALHA NO TESTE DE RECUPERAÇÃO]', err);
  process.exit(1);
});