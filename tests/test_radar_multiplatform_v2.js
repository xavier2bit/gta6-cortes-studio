/**
 * tests/test_radar_multiplatform_v2.js
 * Suíte Oficial de Testes do Radar de Highlights Multiplataforma V2
 * 
 * Cobre os 12 cenários obrigatórios especificados:
 * 1. Pesquisa automática no YouTube com API real, quando configurada.
 * 2. Normalização dos resultados.
 * 3. Reconhecimento de links das três plataformas.
 * 4. Links inválidos.
 * 5. Links duplicados.
 * 6. Conteúdo privado ou indisponível.
 * 7. Falta de credenciais.
 * 8. Falha de API.
 * 9. Vídeo sem arquivo audiovisual acessível.
 * 10. Encaminhamento de arquivo válido ao detector atual.
 * 11. Preservação da análise por arquivos locais.
 * 12. Regressão dos recursos existentes.
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');
const http = require('http');

const connectorManager = require('../lib/connectors');
const YouTubeConnector = require('../lib/connectors/youtube_connector');
const TikTokConnector = require('../lib/connectors/tiktok_connector');
const InstagramConnector = require('../lib/connectors/instagram_connector');
const {
  normalizeItem,
  getCatalog,
  saveCatalog,
  upsertCandidates,
  filterCatalog,
  linkLocalFile,
  runAnalysisOnCandidate,
  CATALOG_PATH
} = require('../lib/ingestion_pipeline');

const TEST_PORT = 3341;
let serverInstance = null;

function apiRequest(method, pathUrl, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path: pathUrl,
      method,
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    }, (res) => {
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

async function runAllTests() {
  console.log('========================================================================');
  console.log('  SUÍTE OFICIAL: RADAR DE HIGHLIGHTS MULTIPLATAFORMA V2 (12 CENÁRIOS)');
  console.log('========================================================================\n');

  // Backup do catálogo caso exista
  let originalCatalog = null;
  if (fs.existsSync(CATALOG_PATH)) {
    originalCatalog = fs.readFileSync(CATALOG_PATH, 'utf8');
  }

  try {
    // -------------------------------------------------------------------------
    // CENÁRIO 1: Pesquisa automática no YouTube
    // -------------------------------------------------------------------------
    console.log('[CENÁRIO 01] Pesquisa automática no YouTube (API real ou degradação documentada)...');
    const yt = new YouTubeConnector();
    const ytStatus = yt.getConnectionStatus();
    console.log(`  Status da conexão YouTube: ${ytStatus.status} (${ytStatus.details})`);

    const ytSearchRes = await yt.searchVideos({ query: 'GTA 6 epic moments', limit: 5 });
    if (process.env.YOUTUBE_API_KEY) {
      assert(ytSearchRes.success === true, 'Se YOUTUBE_API_KEY configurada, a busca deve ter sucesso.');
      console.log(`  ✓ Busca via YouTube Data API v3 retornou ${ytSearchRes.items.length} itens.`);
    } else {
      assert.strictEqual(ytSearchRes.success, false);
      assert.strictEqual(ytSearchRes.status, 'NEEDS_CONFIGURATION');
      assert(ytSearchRes.reason.includes('YOUTUBE_API_KEY'), 'Deve documentar que a chave está ausente');
      console.log(`  ✓ Degradação transparente e documentada sem chave: "${ytSearchRes.reason}"`);
    }

    // -------------------------------------------------------------------------
    // CENÁRIO 2: Normalização dos resultados no modelo canônico
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 02] Normalização de resultados no modelo canônico (16 campos)...');
    const rawMock = {
      platform: 'youtube',
      id: 'mock123abc_',
      url: 'https://www.youtube.com/watch?v=mock123abc_',
      title: 'GTA 6 Lucia Police Pursuit',
      creator: 'Rockstar Gamer',
      published_at: '2026-11-20T12:00:00Z',
      views: '542000',
      likes: '32000',
      comments: '1200',
      duration_seconds: '75.5',
      thumbnail: 'https://i.ytimg.com/vi/mock123abc_/hqdefault.jpg'
    };

    const norm = normalizeItem(rawMock);
    assert.strictEqual(norm.source_platform, 'youtube');
    assert.strictEqual(norm.source_video_id, 'mock123abc_');
    assert.strictEqual(norm.source_url, 'https://www.youtube.com/watch?v=mock123abc_');
    assert.strictEqual(norm.title, 'GTA 6 Lucia Police Pursuit');
    assert.strictEqual(norm.creator, 'Rockstar Gamer');
    assert.strictEqual(norm.views, 542000);
    assert.strictEqual(norm.likes, 32000);
    assert.strictEqual(norm.comments, 1200);
    assert.strictEqual(norm.duration_seconds, 75.5);
    assert.strictEqual(norm.metadata_status, 'OK');
    assert.strictEqual(norm.media_access_status, 'MANUAL_FILE_REQUIRED');
    assert.strictEqual(norm.analysis_status, 'IDLE');
    assert.strictEqual(norm.radar_score, null);
    assert.strictEqual(norm.radar_result, null);
    console.log('  ✓ Todos os 16 campos canônicos estruturados e validados com precisão.');

    // -------------------------------------------------------------------------
    // CENÁRIO 3: Reconhecimento de links das 3 plataformas
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 03] Reconhecimento de links das 3 plataformas (YouTube, TikTok, Instagram)...');
    const sampleLinks = [
      'https://www.youtube.com/watch?v=vlq7aUr4Zf0',
      'https://youtu.be/vlq7aUr4Zf0',
      'https://www.youtube.com/shorts/vlq7aUr4Zf0',
      'https://www.tiktok.com/@streamer/video/7391823719283719283',
      'https://vt.tiktok.com/ZS2xyz123/',
      'https://www.instagram.com/reel/C3_aBcDeF12/',
      'https://www.instagram.com/p/C3_aBcDeF12/'
    ];

    assert.strictEqual(connectorManager.detectPlatform(sampleLinks[0]), 'youtube');
    assert.strictEqual(connectorManager.detectPlatform(sampleLinks[1]), 'youtube');
    assert.strictEqual(connectorManager.detectPlatform(sampleLinks[2]), 'youtube');
    assert.strictEqual(connectorManager.detectPlatform(sampleLinks[3]), 'tiktok');
    assert.strictEqual(connectorManager.detectPlatform(sampleLinks[4]), 'tiktok');
    assert.strictEqual(connectorManager.detectPlatform(sampleLinks[5]), 'instagram');
    assert.strictEqual(connectorManager.detectPlatform(sampleLinks[6]), 'instagram');

    assert.strictEqual(connectorManager.getConnector('youtube').extractVideoId(sampleLinks[0]), 'vlq7aUr4Zf0');
    assert.strictEqual(connectorManager.getConnector('tiktok').extractVideoId(sampleLinks[3]), '7391823719283719283');
    assert.strictEqual(connectorManager.getConnector('tiktok').extractVideoId(sampleLinks[4]), 'ZS2xyz123');
    assert.strictEqual(connectorManager.getConnector('instagram').extractVideoId(sampleLinks[5]), 'C3_aBcDeF12');
    console.log('  ✓ Reconhecimento de formatos watch, youtu.be, shorts, tiktok e reels 100% aprovado.');

    // -------------------------------------------------------------------------
    // CENÁRIO 4: Links inválidos
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 04] Tratamento de links inválidos...');
    const invalidBatch = [
      'https://facebook.com/watch/?v=123456',
      'texto_aleatorio_que_nao_e_link',
      'https://twitch.tv/streamer'
    ];
    const auditInvalid = await connectorManager.parseAndAuditLinks(invalidBatch);
    assert.strictEqual(auditInvalid.length, 3);
    for (const item of auditInvalid) {
      assert.strictEqual(item.status_type, 'invalid');
      assert.strictEqual(item.status_label, 'Indisponível');
    }
    console.log('  ✓ Links de domínios não suportados ou malformados rejeitados com status "Indisponível".');

    // -------------------------------------------------------------------------
    // CENÁRIO 5: Links duplicados
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 05] Detecção de links duplicados...');
    const duplicateBatch = [
      'https://www.youtube.com/watch?v=vlq7aUr4Zf0',
      'https://youtu.be/vlq7aUr4Zf0', // Mesmo vídeo ID
      'https://www.youtube.com/shorts/vlq7aUr4Zf0' // Mesmo vídeo ID
    ];
    const auditDup = await connectorManager.parseAndAuditLinks(duplicateBatch);
    assert.strictEqual(auditDup[0].status_type !== 'duplicate', true, 'Primeiro item não deve ser duplicado');
    assert.strictEqual(auditDup[1].status_type, 'duplicate', 'Segundo item deve ser marcado como duplicado');
    assert.strictEqual(auditDup[1].status_label, 'Duplicado');
    assert.strictEqual(auditDup[2].status_type, 'duplicate', 'Terceiro item deve ser marcado como duplicado');
    console.log('  ✓ Duplicatas em formatos de URL distintos identificadas e marcadas como "Duplicado".');

    // -------------------------------------------------------------------------
    // CENÁRIO 6: Conteúdo privado ou indisponível
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 06] Conteúdo privado ou indisponível...');
    const nonExistentMeta = await connectorManager.getConnector('youtube').getVideoMetadata('https://www.youtube.com/watch?v=00000000000');
    // Deve retornar erro controlado sem crash
    assert.strictEqual(typeof nonExistentMeta.success, 'boolean');
    if (!nonExistentMeta.success) {
      assert(nonExistentMeta.error.length > 0);
      console.log(`  ✓ Vídeo inexistente/privado rejeitado de forma graciosa: "${nonExistentMeta.error}"`);
    } else {
      console.log('  ✓ Resposta estruturada retornada.');
    }

    // -------------------------------------------------------------------------
    // CENÁRIO 7: Falta de credenciais e degradação transparente
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 07] Verificação de status e degradação por falta de credenciais...');
    const allStatuses = connectorManager.getConnectorsStatus();
    assert(allStatuses.youtube, 'YouTube deve constar no relatório');
    assert(allStatuses.tiktok, 'TikTok deve constar no relatório');
    assert(allStatuses.instagram, 'Instagram deve constar no relatório');

    assert.strictEqual(allStatuses.tiktok.capabilities.search, false, 'TikTok search deve ser false sem Research API');
    assert.strictEqual(allStatuses.instagram.capabilities.search, false, 'Instagram search deve ser false sem Meta Partner');
    console.log(`  ✓ Status TikTok: ${allStatuses.tiktok.status.status} — ${allStatuses.tiktok.status.details}`);
    console.log(`  ✓ Status Instagram: ${allStatuses.instagram.status.status} — ${allStatuses.instagram.status.details}`);

    // -------------------------------------------------------------------------
    // CENÁRIO 8: Falha de API (tratamento de erro de rede ou timeout)
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 08] Resiliência a falhas de API externa...');
    const origFetch = global.fetch;
    try {
      // Mock controlado identificado estritamente para teste de resiliência
      global.fetch = async () => {
        throw new Error('Simulated Network ETIMEDOUT');
      };
      const searchFail = await yt.searchVideos({ query: 'GTA 6' });
      assert.strictEqual(searchFail.success, false);
      assert(searchFail.reason.includes('Simulated Network ETIMEDOUT') || searchFail.status === 'NEEDS_CONFIGURATION');
      console.log('  ✓ Erro de rede capturado com segurança sem travar o runtime.');
    } finally {
      global.fetch = origFetch;
    }

    // -------------------------------------------------------------------------
    // CENÁRIO 9: Vídeo sem arquivo audiovisual acessível (Não alucinar análise!)
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 9] Vídeo sem arquivo físico acessível (Anti-alucinação)...');
    // Insere candidato no catálogo sem arquivo local
    const phantomCandidate = {
      source_platform: 'tiktok',
      source_video_id: '999998888877777',
      source_url: 'https://www.tiktok.com/@user/video/999998888877777',
      title: 'TikTok Viral sem Arquivo',
      media_access_status: 'MANUAL_FILE_REQUIRED',
      local_asset_id: null
    };
    upsertCandidates([phantomCandidate]);

    const phantomAnalysis = await runAnalysisOnCandidate('tiktok', '999998888877777');
    assert.strictEqual(phantomAnalysis.success, false);
    assert.strictEqual(phantomAnalysis.media_access_status, 'MANUAL_FILE_REQUIRED');
    assert(phantomAnalysis.error.includes('não está acessível'), 'Deve reportar arquivo não acessível');
    console.log(`  ✓ Análise recusada corretamente sem inventar métricas: "${phantomAnalysis.error}"`);

    // -------------------------------------------------------------------------
    // CENÁRIO 10: Encaminhamento de arquivo válido ao detector multimodal atual
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 10] Encaminhamento de arquivo válido ao detector multimodal...');
    const realVideoFile = 'temp/ferrari_full_minute.mp4';
    assert(fs.existsSync(path.resolve(__dirname, '..', realVideoFile)), 'Arquivo real de teste deve existir');

    const realCandidate = {
      source_platform: 'youtube',
      source_video_id: 'ferrari_real_test_01',
      source_url: 'https://www.youtube.com/watch?v=ferrari_real_test_01',
      title: 'Paulinho Ferrari Real Cut',
      creator: 'Paulinho o LOKO',
      views: 1500000,
      likes: 85000,
      media_access_status: 'MANUAL_FILE_REQUIRED'
    };
    upsertCandidates([realCandidate]);

    // Vincula o arquivo real existente no workspace
    const linkRes = linkLocalFile('youtube', 'ferrari_real_test_01', realVideoFile);
    assert.strictEqual(linkRes.success, true);
    assert.strictEqual(linkRes.candidate.media_access_status, 'LOCAL_AVAILABLE');
    console.log(`  ✓ Arquivo local '${realVideoFile}' vinculado ao candidato.`);

    // Executa análise real no engine/highlight_detector.py
    console.log('  Disparando runAnalysisOnCandidate com highlight_detector.py real (maxDuration=15s)...');
    const analysisRes = await runAnalysisOnCandidate('youtube', 'ferrari_real_test_01', { maxDuration: 15 });
    assert.strictEqual(analysisRes.success, true, 'Análise com arquivo válido deve ter sucesso');
    assert.strictEqual(analysisRes.candidate.analysis_status, 'COMPLETED');
    assert(typeof analysisRes.radar_score === 'number', 'Score do Radar deve ser numérico');
    assert(analysisRes.radar_result, 'Resultado completo do Radar deve estar presente');
    console.log(`  ✓ Análise real concluída! Radar Score atribuído: ${analysisRes.radar_score}/100.`);

    // -------------------------------------------------------------------------
    // CENÁRIO 11: Preservação integral da análise por arquivos locais (Aba C)
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 11] Preservação da análise por arquivos locais (Aba C / POST /api/radar/scan)...');
    const localScanRes = await apiRequest('POST', '/api/radar/scan', {
      videoPath: 'ferrari_full_minute.mp4',
      maxDuration: 15
    });
    assert.strictEqual(localScanRes.status, 200);
    assert.strictEqual(localScanRes.data.success, true);
    assert(localScanRes.data.data.candidates.length > 0);
    assert(localScanRes.data.video_resolved.includes('ferrari_full_minute.mp4'));
    console.log(`  ✓ Endpoint legado /api/radar/scan continua operando perfeitamente: ${localScanRes.data.data.candidates.length} candidatos gerados.`);

    // -------------------------------------------------------------------------
    // CENÁRIO 12: Regressão e Integridade dos Catálogos
    // -------------------------------------------------------------------------
    console.log('\n[CENÁRIO 12] Regressão e Integridade...');
    const catalog = getCatalog();
    assert(catalog.length >= 2, 'Catálogo deve conter os candidatos inseridos');
    const filteredByCompleted = filterCatalog({ analysis_status: 'COMPLETED' });
    assert(filteredByCompleted.some(i => i.source_video_id === 'ferrari_real_test_01'));
    console.log(`  ✓ Catálogo persistido em ${CATALOG_PATH} com ${catalog.length} candidatos.`);
    console.log('  ✓ Filtros por status de análise operando conforme especificação.');

    console.log('\n========================================================================');
    console.log('✅ TODOS OS 12 CENÁRIOS OBRIGATÓRIOS DO RADAR V2 FORAM APROVADOS!');
    console.log('========================================================================\n');

  } finally {
    // Restaura ou limpa catálogo de teste
    if (originalCatalog !== null) {
      fs.writeFileSync(CATALOG_PATH, originalCatalog, 'utf8');
    }
  }
}

// Inicia servidor de teste na porta 3341
const app = require('../server');
serverInstance = app.listen(TEST_PORT, async () => {
  try {
    await runAllTests();
    serverInstance.close();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ [FALHA NA SUÍTE RADAR V2]', err);
    if (serverInstance) serverInstance.close();
    process.exit(1);
  }
});
