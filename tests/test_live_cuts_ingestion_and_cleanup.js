/**
 * tests/test_live_cuts_ingestion_and_cleanup.js
 * Suíte de Testes Automatizados com 15 Cenários Obrigatórios:
 * Ingestão Automática em VIDEOS RAIZ/ e Limpeza Segura Pós-Aprovação.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const liveCutsOrchestrator = require('../lib/live_cuts_orchestrator');
const { ROOT_DIR } = require('../lib/video_resolver');

console.log('=== INICIANDO SUÍTE: INGESTÃO AUTOMÁTICA & LIMPEZA PÓS-APROVAÇÃO ===\n');

let passedTests = 0;
let totalTests = 15;

const FIXTURES_DIR = path.resolve(ROOT_DIR, 'temp', 'test_ingestion_fixtures');
if (!fs.existsSync(FIXTURES_DIR)) fs.mkdirSync(FIXTURES_DIR, { recursive: true });

// Arquivo de teste de 1.2 MB simulando vídeo válido
const DUMMY_SOURCE_MP4 = path.join(FIXTURES_DIR, 'source_dummy_video.mp4');
fs.writeFileSync(DUMMY_SOURCE_MP4, Buffer.alloc(1024 * 1024 * 1.2, 0x42));

// Master simulado válido para testes de limpeza
const MASTERS_DIR = path.resolve(ROOT_DIR, 'output', 'audiovisual_masters');
if (!fs.existsSync(MASTERS_DIR)) fs.mkdirSync(MASTERS_DIR, { recursive: true });
const DUMMY_MASTER_MP4 = path.join(MASTERS_DIR, 'mock_approved_master_test.mp4');
fs.writeFileSync(DUMMY_MASTER_MP4, Buffer.alloc(1024 * 1024 * 2.5, 0x55));

(async function runAllTests() {
  try {
    // -------------------------------------------------------------
    // CENÁRIO 1: Ingestão automática de arquivo local válido
    // -------------------------------------------------------------
    console.log('[Teste 01] Ingestão automática de arquivo local válido...');
    const candidate1 = {
      source_platform: 'youtube',
      source_video_id: 'test_cand_01',
      title: 'GTA 6 Test Candidato 01',
      creator: 'TestChannel',
      local_asset_id: DUMMY_SOURCE_MP4
    };

    const ing1 = await liveCutsOrchestrator.ingestCandidateSource(candidate1);
    assert.strictEqual(ing1.success, true, 'Ingestão deveria retornar success: true');
    assert.strictEqual(ing1.method, 'LOCAL_COPY_TO_VIDEOS_RAIZ', 'Método deveria ser cópia para VIDEOS RAIZ/');
    assert.ok(fs.existsSync(ing1.managedPath), 'Arquivo copiado deve existir fisicamente em VIDEOS RAIZ/');
    assert.ok(fs.existsSync(DUMMY_SOURCE_MP4), 'Arquivo original DEVE ser preservado sem alterações');
    assert.strictEqual(fs.statSync(ing1.managedPath).size, fs.statSync(DUMMY_SOURCE_MP4).size, 'Tamanho deve coincidir perfeitamente');
    console.log('  ✓ Passou: Arquivo copiado com segurança para VIDEOS RAIZ/ e original intacto.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 2: Criação automática da pasta VIDEOS RAIZ/
    // -------------------------------------------------------------
    console.log('\n[Teste 02] Criação automática da pasta VIDEOS RAIZ/...');
    const managedDir = liveCutsOrchestrator.ensureManagedVideosDir();
    assert.ok(fs.existsSync(managedDir), 'VIDEOS RAIZ/ deve existir no sistema');
    assert.strictEqual(path.basename(managedDir), 'VIDEOS RAIZ', 'Nome da pasta deve ser VIDEOS RAIZ');
    console.log('  ✓ Passou: Pasta VIDEOS RAIZ/ garantida na raiz do projeto.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 3: Não sobrescrever arquivos com nomes iguais (Collision Proofing)
    // -------------------------------------------------------------
    console.log('\n[Teste 03] Não sobrescrever arquivos com nomes iguais...');
    const f1 = liveCutsOrchestrator.getUniqueManagedFilename(DUMMY_SOURCE_MP4, 'youtube', 'test_cand_01');
    fs.writeFileSync(f1.fullPath, 'Conteudo original 1');

    const f2 = liveCutsOrchestrator.getUniqueManagedFilename(DUMMY_SOURCE_MP4, 'youtube', 'test_cand_01');
    fs.writeFileSync(f2.fullPath, 'Conteudo original 2');

    assert.notStrictEqual(f1.fullPath, f2.fullPath, 'Caminhos gerados para nomes idênticos devem ser únicos');
    assert.strictEqual(fs.readFileSync(f1.fullPath, 'utf8'), 'Conteudo original 1', 'f1 não pode ter sido sobrescrito');
    assert.strictEqual(fs.readFileSync(f2.fullPath, 'utf8'), 'Conteudo original 2', 'f2 deve ser independente');

    // Limpa os arquivos temporários de colisão
    fs.unlinkSync(f1.fullPath);
    fs.unlinkSync(f2.fullPath);
    console.log('  ✓ Passou: Nomes idênticos recebem sufixos únicos sem colisão.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 4: Não baixar fontes sem autorização ou acesso permitido
    // -------------------------------------------------------------
    console.log('\n[Teste 04] Não baixar fontes sem autorização ou sem arquivo físico...');
    const candidateNoFile = {
      source_platform: 'youtube',
      source_video_id: 'no_auth_stream_999',
      title: 'GTA 6 Live Sem Arquivo Local',
      creator: 'RandomStreamer',
      local_asset_id: null
    };

    const ingNoFile = await liveCutsOrchestrator.ingestCandidateSource(candidateNoFile);
    assert.strictEqual(ingNoFile.success, false, 'Deve falhar com clareza');
    assert.strictEqual(ingNoFile.requires_manual_action, true, 'Deve solicitar ação manual');
    assert.ok(ingNoFile.error.includes('não possui arquivo de vídeo local disponível'), 'Mensagem de erro deve ser explicativa e honesta');
    console.log('  ✓ Passou: Recusa simulação fictícia e exige ação manual explicada.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 5: Iniciar análise sem solicitar nova alocação após ingestão
    // -------------------------------------------------------------
    console.log('\n[Teste 05] Iniciar análise sem solicitar nova alocação após ingestão...');
    const candidateValid = {
      source_platform: 'youtube',
      source_video_id: 'autostart_video_100',
      title: 'GTA 6 Autostart Video',
      creator: 'AutoChannel',
      local_asset_id: DUMMY_SOURCE_MP4
    };

    // Salva temporariamente no catálogo para ser encontrado por startLiveCutsJob
    const { getCatalog, saveCatalog } = require('../lib/ingestion_pipeline');
    const catalog = getCatalog();
    catalog.push(candidateValid);
    saveCatalog(catalog);

    // Invocamos startLiveCutsJob com maxAnalysisDuration pequena para simulação rápida
    const startRes = await liveCutsOrchestrator.startLiveCutsJob('youtube', 'autostart_video_100', {
      maxCuts: 1,
      maxAnalysisDuration: 2
    });

    assert.strictEqual(startRes.success, true, 'startLiveCutsJob deve retornar sucesso direto');
    assert.strictEqual(startRes.status, 'EM_PROCESSAMENTO', 'Status deve ser EM_PROCESSAMENTO');
    assert.strictEqual(startRes.processing_state, 'SOURCE_READY', 'Estado de processamento granular deve ser SOURCE_READY');
    assert.ok(startRes.managed_path.includes('VIDEOS RAIZ'), 'Arquivo gerenciado deve estar em VIDEOS RAIZ/');
    console.log('  ✓ Passou: Ingestão confirmada e análise iniciada diretamente.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 6: Impedir exclusão quando existir corte pendente
    // -------------------------------------------------------------
    console.log('\n[Teste 06] Impedir exclusão quando existir corte pendente...');
    const managedTestFile6 = path.join(managedDir, 'test_file_pending_6.mp4');
    fs.writeFileSync(managedTestFile6, 'video data 6');

    liveCutsOrchestrator.updateJobState('job_test_pending_06', {
      job_id: 'job_test_pending_06',
      managed_source_path: managedTestFile6,
      status: 'AWAITING_APPROVAL',
      cuts: [
        { corte_id: 'cut_6_1', status_workflow: 'Aprovado', video_mp4: 'output/audiovisual_masters/mock_approved_master_test.mp4' },
        { corte_id: 'cut_6_2', status_workflow: 'Aguardando aprovação', video_mp4: 'output/audiovisual_masters/mock_approved_master_test.mp4' }
      ]
    });

    const cleanRes6 = liveCutsOrchestrator.cleanupSourceAfterReview('job_test_pending_06');
    assert.strictEqual(cleanRes6.success, false, 'Limpeza deve ser rejeitada com corte pendente');
    assert.ok(cleanRes6.error.includes('aguardando aprovação humana'), 'Erro deve informar cortes pendentes');
    assert.ok(fs.existsSync(managedTestFile6), 'Arquivo DEVE permanecer intacto em VIDEOS RAIZ/');
    console.log('  ✓ Passou: Exclusão bloqueada enquanto houver corte pendente.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 7: Permitir exclusão após todos os cortes terem sido avaliados
    // -------------------------------------------------------------
    console.log('\n[Teste 07] Permitir exclusão após todos os cortes avaliados e revisão concluída...');
    const managedTestFile7 = path.join(managedDir, 'test_file_completed_7.mp4');
    fs.writeFileSync(managedTestFile7, 'video data 7');

    liveCutsOrchestrator.updateJobState('job_test_completed_07', {
      job_id: 'job_test_completed_07',
      managed_source_path: managedTestFile7,
      status: 'REVIEW_COMPLETED',
      cuts: [
        { corte_id: 'cut_7_1', status_workflow: 'Aprovado', video_mp4: 'output/audiovisual_masters/mock_approved_master_test.mp4' },
        { corte_id: 'cut_7_2', status_workflow: 'Reprovado', video_mp4: 'output/audiovisual_masters/mock_approved_master_test.mp4' }
      ]
    });

    const cleanRes7 = liveCutsOrchestrator.cleanupSourceAfterReview('job_test_completed_07');
    assert.strictEqual(cleanRes7.success, true, 'Limpeza deve ser aprovada');
    assert.ok(!fs.existsSync(managedTestFile7), 'Arquivo em VIDEOS RAIZ/ deve ter sido excluído fisicamente');
    const updatedJob7 = liveCutsOrchestrator.getJobStatus('job_test_completed_07');
    assert.strictEqual(updatedJob7.status, 'SOURCE_DELETED', 'Estado do job deve transicionar para SOURCE_DELETED');
    console.log('  ✓ Passou: Arquivo de VIDEOS RAIZ/ excluído após revisão concluída.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 8: Impedir exclusão se master aprovado estiver ausente ou corrompido
    // -------------------------------------------------------------
    console.log('\n[Teste 08] Impedir exclusão se algum master aprovado estiver ausente...');
    const managedTestFile8 = path.join(managedDir, 'test_file_missing_master_8.mp4');
    fs.writeFileSync(managedTestFile8, 'video data 8');

    liveCutsOrchestrator.updateJobState('job_test_missing_master_08', {
      job_id: 'job_test_missing_master_08',
      managed_source_path: managedTestFile8,
      status: 'REVIEW_COMPLETED',
      cuts: [
        { corte_id: 'cut_8_1', status_workflow: 'Aprovado', video_mp4: 'output/audiovisual_masters/inexistente_9999.mp4' }
      ]
    });

    const cleanRes8 = liveCutsOrchestrator.cleanupSourceAfterReview('job_test_missing_master_08');
    assert.strictEqual(cleanRes8.success, false, 'Limpeza deve ser bloqueada se master ausente');
    assert.ok(cleanRes8.error.includes('não foi encontrado'), 'Erro deve informar master ausente');
    assert.ok(fs.existsSync(managedTestFile8), 'Arquivo de origem deve ser preservado para segurança');
    fs.unlinkSync(managedTestFile8);
    console.log('  ✓ Passou: Exclusão bloqueada quando master aprovado não existe.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 9: Impedir exclusão de arquivo fora de VIDEOS RAIZ/
    // -------------------------------------------------------------
    console.log('\n[Teste 09] Impedir exclusão de arquivo fora de VIDEOS RAIZ/...');
    const outsideFile = path.join(FIXTURES_DIR, 'outside_forbidden_file.mp4');
    fs.writeFileSync(outsideFile, 'important outside file');

    liveCutsOrchestrator.updateJobState('job_test_outside_09', {
      job_id: 'job_test_outside_09',
      managed_source_path: outsideFile,
      status: 'REVIEW_COMPLETED',
      cuts: [
        { corte_id: 'cut_9_1', status_workflow: 'Aprovado', video_mp4: 'output/audiovisual_masters/mock_approved_master_test.mp4' }
      ]
    });

    const cleanRes9 = liveCutsOrchestrator.cleanupSourceAfterReview('job_test_outside_09');
    assert.strictEqual(cleanRes9.success, false, 'Deve bloquear exclusão fora de VIDEOS RAIZ/');
    assert.ok(cleanRes9.error.includes('não pertence à pasta gerenciada VIDEOS RAIZ/'), 'Erro deve citar violação de diretório');
    assert.ok(fs.existsSync(outsideFile), 'Arquivo externo NÃO PODE ser excluído');
    fs.unlinkSync(outsideFile);
    console.log('  ✓ Passou: Arquivos fora de VIDEOS RAIZ/ são blindados contra exclusão.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 10: Impedir path traversal (tentativa com ..)
    // -------------------------------------------------------------
    console.log('\n[Teste 10] Impedir path traversal...');
    const traversalPath = path.join(managedDir, '..', 'temp', 'test_ingestion_fixtures', 'traversal_target.mp4');
    fs.writeFileSync(traversalPath, 'traversal target');

    liveCutsOrchestrator.updateJobState('job_test_traversal_10', {
      job_id: 'job_test_traversal_10',
      managed_source_path: traversalPath,
      status: 'REVIEW_COMPLETED',
      cuts: [
        { corte_id: 'cut_10_1', status_workflow: 'Aprovado', video_mp4: 'output/audiovisual_masters/mock_approved_master_test.mp4' }
      ]
    });

    const cleanRes10 = liveCutsOrchestrator.cleanupSourceAfterReview('job_test_traversal_10');
    assert.strictEqual(cleanRes10.success, false, 'Path traversal deve ser categoricamente bloqueado');
    assert.ok(fs.existsSync(traversalPath), 'Alvo de traversal deve permanecer intacto');
    fs.unlinkSync(traversalPath);
    console.log('  ✓ Passou: Tentativa de path traversal bloqueada com sucesso.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 11: Recuperar estado após reinicialização do servidor
    // -------------------------------------------------------------
    console.log('\n[Teste 11] Recuperar estado após reinicialização do servidor...');
    liveCutsOrchestrator.updateJobState('job_test_crashed_11', {
      job_id: 'job_test_crashed_11',
      status: 'RENDERING',
      cuts: []
    });
    liveCutsOrchestrator.updateJobState('job_test_safe_11', {
      job_id: 'job_test_safe_11',
      status: 'AWAITING_APPROVAL',
      cuts: []
    });

    const recovery = liveCutsOrchestrator.recoverLiveCutsJobs();
    assert.ok(recovery.recoveredCount >= 1, 'Deve marcar job que estava em renderização como interrompido');
    assert.strictEqual(liveCutsOrchestrator.getJobStatus('job_test_crashed_11').status, 'PROCESSING_FAILED');
    assert.strictEqual(liveCutsOrchestrator.getJobStatus('job_test_safe_11').status, 'AWAITING_APPROVAL');
    console.log('  ✓ Passou: Jobs em andamento saneados e jobs aguardando decisão preservados.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 12: Repetir a limpeza sem causar erro (Idempotência)
    // -------------------------------------------------------------
    console.log('\n[Teste 12] Repetir a limpeza sem causar erro (Idempotência)...');
    const cleanRepeat = liveCutsOrchestrator.cleanupSourceAfterReview('job_test_completed_07');
    assert.strictEqual(cleanRepeat.success, true, 'Chamada repetida deve retornar sucesso');
    assert.strictEqual(cleanRepeat.already_deleted, true, 'Deve indicar que o arquivo já havia sido excluído');
    console.log('  ✓ Passou: Idempotência confirmada em chamadas repetidas.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 13: Preservar masters, briefs e histórico pós-exclusão
    // -------------------------------------------------------------
    console.log('\n[Teste 13] Preservar masters e histórico pós-exclusão...');
    assert.ok(fs.existsSync(DUMMY_MASTER_MP4), 'Master aprovado DEVE continuar no disco após exclusão da fonte');
    const jobPersisted = liveCutsOrchestrator.getJobStatus('job_test_completed_07');
    assert.ok(jobPersisted.cleanup_history, 'Histórico de limpeza deve estar persistido no job');
    assert.strictEqual(jobPersisted.cleanup_history.success, true);
    console.log('  ✓ Passou: Masters e metadados históricos 100% preservados.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 14: Impedir limpeza enquanto houver renderização em andamento
    // -------------------------------------------------------------
    console.log('\n[Teste 14] Impedir limpeza enquanto houver renderização em andamento...');
    const managedFile14 = path.join(managedDir, 'test_file_rendering_14.mp4');
    fs.writeFileSync(managedFile14, 'video data 14');

    liveCutsOrchestrator.updateJobState('job_test_rendering_14', {
      job_id: 'job_test_rendering_14',
      managed_source_path: managedFile14,
      status: 'RENDERING',
      cuts: []
    });

    const cleanRes14 = liveCutsOrchestrator.cleanupSourceAfterReview('job_test_rendering_14');
    assert.strictEqual(cleanRes14.success, false, 'Deve bloquear exclusão durante renderização');
    assert.ok(cleanRes14.error.includes('ainda está em processamento'), 'Erro deve informar processamento ativo');
    assert.ok(fs.existsSync(managedFile14), 'Arquivo DEVE permanecer intacto');
    fs.unlinkSync(managedFile14);
    console.log('  ✓ Passou: Bloqueio ativo durante processo de renderização.');
    passedTests++;

    // -------------------------------------------------------------
    // CENÁRIO 15: Jobs diferentes não compartilham nem excluem arquivos uns dos outros
    // -------------------------------------------------------------
    console.log('\n[Teste 15] Jobs diferentes não compartilham nem excluem arquivos uns dos outros...');
    const fileA = path.join(managedDir, 'isolated_job_A.mp4');
    const fileB = path.join(managedDir, 'isolated_job_B.mp4');
    fs.writeFileSync(fileA, 'data A');
    fs.writeFileSync(fileB, 'data B');

    liveCutsOrchestrator.updateJobState('job_isolated_A', {
      job_id: 'job_isolated_A',
      managed_source_path: fileA,
      status: 'REVIEW_COMPLETED',
      cuts: [{ corte_id: 'c_A', status_workflow: 'Aprovado', video_mp4: 'output/audiovisual_masters/mock_approved_master_test.mp4' }]
    });
    liveCutsOrchestrator.updateJobState('job_isolated_B', {
      job_id: 'job_isolated_B',
      managed_source_path: fileB,
      status: 'AWAITING_APPROVAL',
      cuts: [{ corte_id: 'c_B', status_workflow: 'Aguardando aprovação', video_mp4: 'output/audiovisual_masters/mock_approved_master_test.mp4' }]
    });

    // Limpa Job A
    const cleanA = liveCutsOrchestrator.cleanupSourceAfterReview('job_isolated_A');
    assert.strictEqual(cleanA.success, true);
    assert.ok(!fs.existsSync(fileA), 'Arquivo A deve ter sido excluído');
    assert.ok(fs.existsSync(fileB), 'Arquivo B NUNCA pode ser tocado pela limpeza de Job A');

    // Tenta limpar Job B (deve ser bloqueado porque cut_B ainda está aguardando)
    const cleanB = liveCutsOrchestrator.cleanupSourceAfterReview('job_isolated_B');
    assert.strictEqual(cleanB.success, false);
    assert.ok(fs.existsSync(fileB), 'Arquivo B continua protegido');

    fs.unlinkSync(fileB);
    console.log('  ✓ Passou: Isolamento estrito entre jobs comprovado.');
    passedTests++;

    // Limpeza das fixtures de teste
    if (fs.existsSync(DUMMY_SOURCE_MP4)) fs.unlinkSync(DUMMY_SOURCE_MP4);
    if (fs.existsSync(DUMMY_MASTER_MP4)) fs.unlinkSync(DUMMY_MASTER_MP4);
    if (fs.existsSync(FIXTURES_DIR)) fs.rmSync(FIXTURES_DIR, { recursive: true, force: true });

    // Remove candidateValid do catálogo
    const cleanedCatalog = getCatalog().filter(c => c.source_video_id !== 'autostart_video_100');
    saveCatalog(cleanedCatalog);

    // Remove do histórico os jobs mock de teste mantendo os reais
    const realHistory = liveCutsOrchestrator.getJobsHistory().filter(j => j && j.job_id && !j.job_id.startsWith('job_test_') && !j.job_id.startsWith('job_isolated_'));
    require('fs').writeFileSync(path.resolve(ROOT_DIR, 'data', 'radar_live_cuts_history.json'), JSON.stringify(realHistory, null, 2));

    console.log(`\n======================================================`);
    console.log(`SUCESSO TOTAL: ${passedTests}/${totalTests} CENÁRIOS APROVADOS (100%)`);
    console.log(`======================================================`);
  } catch (err) {
    console.error('\n❌ FALHA NO TESTE:', err);
    process.exit(1);
  }
})();
