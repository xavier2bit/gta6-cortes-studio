/**
 * tests/test_youtube_api_v3.js
 * Suíte de Testes da Integração Oficial da YouTube Data API v3
 * 
 * Cobre os 10 cenários obrigatórios:
 * 1. Chave ausente
 * 2. Chave inválida
 * 3. API indisponível / erro de rede
 * 4. Quota excedida
 * 5. Pesquisa mockada bem-sucedida com enriquecimento de estatísticas
 * 6. Vídeo sem likes ou comentários disponíveis
 * 7. Paginação e controle de limites
 * 8. Deduplicação
 * 9. Persistência no catálogo
 * 10. Proteção da chave contra exposição
 * 
 * + Teste de integração real condicional se YOUTUBE_API_KEY estiver configurada no .env.
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');
const YouTubeConnector = require('../lib/connectors/youtube_connector');
const {
  normalizeItem,
  getCatalog,
  saveCatalog,
  upsertCandidates,
  filterCatalog,
  CATALOG_PATH
} = require('../lib/ingestion_pipeline');

async function runTestSuite() {
  console.log('========================================================================');
  console.log('  SUÍTE DE TESTES: YOUTUBE DATA API V3 (10 CENÁRIOS OBRIGATÓRIOS)');
  console.log('========================================================================\n');

  const connector = new YouTubeConnector();
  const originalApiKey = process.env.YOUTUBE_API_KEY;
  const originalFetch = global.fetch;

  // Backup do catálogo para não poluir dados reais
  let originalCatalog = null;
  if (fs.existsSync(CATALOG_PATH)) {
    originalCatalog = fs.readFileSync(CATALOG_PATH, 'utf8');
  }

  try {
    // -------------------------------------------------------------------------
    // CENÁRIO 1: Chave ausente
    // -------------------------------------------------------------------------
    console.log('[TESTE 01] Chave ausente...');
    delete process.env.YOUTUBE_API_KEY;
    const statusNoKey = connector.getConnectionStatus();
    assert.strictEqual(statusNoKey.status, 'NEEDS_CONFIGURATION');
    assert(statusNoKey.missingCredentials.includes('YOUTUBE_API_KEY'));

    const searchNoKey = await connector.searchVideos({ query: 'GTA 6' });
    assert.strictEqual(searchNoKey.success, false);
    assert.strictEqual(searchNoKey.status, 'NEEDS_CONFIGURATION');
    assert(searchNoKey.reason.includes('YOUTUBE_API_KEY'));
    console.log('  ✓ Chave ausente tratada com status NEEDS_CONFIGURATION e mensagem explicativa.');

    // -------------------------------------------------------------------------
    // CENÁRIO 2: Chave inválida
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 02] Chave inválida...');
    process.env.YOUTUBE_API_KEY = 'AIzaSyFakeInvalidKey1234567890123456789';
    
    // Mock simulando resposta de erro HTTP 400 API_KEY_INVALID do Google
    global.fetch = async (url) => {
      return {
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            code: 400,
            message: 'API key not valid. Please pass a valid API key.',
            errors: [{ reason: 'API_KEY_INVALID', message: 'API key not valid.' }]
          }
        })
      };
    };

    const searchInvalidKey = await connector.searchVideos({ query: 'GTA 6' });
    assert.strictEqual(searchInvalidKey.success, false);
    assert.strictEqual(searchInvalidKey.status, 'INVALID_API_KEY');
    assert(searchInvalidKey.reason.includes('inválida'));
    console.log('  ✓ Erro 400 com chave inválida capturado com status INVALID_API_KEY.');

    // -------------------------------------------------------------------------
    // CENÁRIO 3: API indisponível / erro de rede
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 03] API indisponível / falha de rede...');
    global.fetch = async () => {
      throw new Error('ETIMEDOUT: connect to www.googleapis.com:443');
    };

    const searchNetFail = await connector.searchVideos({ query: 'GTA 6' });
    assert.strictEqual(searchNetFail.success, false);
    assert.strictEqual(searchNetFail.status, 'API_ERROR');
    assert(searchNetFail.reason.includes('ETIMEDOUT'));
    console.log('  ✓ Timeout ou falha de rede tratados graciosamente sem quebra de processo.');

    // -------------------------------------------------------------------------
    // CENÁRIO 4: Quota excedida
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 04] Quota diária excedida...');
    global.fetch = async () => {
      return {
        ok: false,
        status: 403,
        json: async () => ({
          error: {
            code: 403,
            message: 'The request cannot be completed because you have exceeded your quota.',
            errors: [{ reason: 'quotaExceeded', message: 'Quota exceeded.' }]
          }
        })
      };
    };

    const searchQuotaFail = await connector.searchVideos({ query: 'GTA 6' });
    assert.strictEqual(searchQuotaFail.success, false);
    assert.strictEqual(searchQuotaFail.status, 'QUOTA_EXCEEDED');
    assert(searchQuotaFail.reason.includes('cota diária'));
    console.log('  ✓ Resposta HTTP 403 quotaExceeded convertida em status QUOTA_EXCEEDED.');

    // -------------------------------------------------------------------------
    // CENÁRIO 5: Pesquisa mockada bem-sucedida (search.list + videos.list)
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 05] Pesquisa mockada bem-sucedida com enriquecimento de dados...');
    process.env.YOUTUBE_API_KEY = 'AIzaSyValidMockKeyForUnitTests1234567890';
    
    // Mock simulando chamada de search.list e posterior chamada de videos.list
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/search')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            pageInfo: { totalResults: 2 },
            nextPageToken: 'CAUQAA',
            items: [
              {
                id: { videoId: 'dQw4w9WgXcQ' },
                snippet: {
                  title: 'GTA VI - Official Trailer Breakdown',
                  channelTitle: 'Rockstar Insider',
                  publishedAt: '2026-11-20T10:00:00Z',
                  description: 'Análise detalhada do novo trailer de GTA 6 em Leonida.',
                  thumbnails: {
                    high: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' }
                  }
                }
              },
              {
                id: { videoId: 'Ks-_Mh1QhMc' },
                snippet: {
                  title: 'GTA 6 Funny Moments & Fails #12',
                  channelTitle: 'Leonida Chaos',
                  publishedAt: '2026-11-21T15:30:00Z',
                  description: 'Melhores bugs e momentos engraçados de GTA 6.',
                  thumbnails: {
                    high: { url: 'https://i.ytimg.com/vi/Ks-_Mh1QhMc/hqdefault.jpg' }
                  }
                }
              }
            ]
          })
        };
      } else if (urlStr.includes('/videos')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'dQw4w9WgXcQ',
                contentDetails: { duration: 'PT1M30S' },
                statistics: {
                  viewCount: '1500000',
                  likeCount: '85000',
                  commentCount: '4200'
                }
              },
              {
                id: 'Ks-_Mh1QhMc',
                contentDetails: { duration: 'PT25S' },
                statistics: {
                  viewCount: '320000',
                  // likeCount omitido propositalmente para o Cenário 6
                  // commentCount omitido
                }
              }
            ]
          })
        };
      }
      throw new Error(`URL não mockada: ${urlStr}`);
    };

    const mockSuccess = await connector.searchVideos({
      query: 'GTA VI',
      limit: 10,
      periodDays: 30,
      order: 'relevance',
      regionCode: 'BR',
      relevanceLanguage: 'pt',
      forceRefresh: true
    });

    assert.strictEqual(mockSuccess.success, true);
    assert.strictEqual(mockSuccess.items.length, 2);
    assert.strictEqual(mockSuccess.estimated_quota_cost, 101);

    const v1 = mockSuccess.items[0];
    assert.strictEqual(v1.source_video_id, 'dQw4w9WgXcQ');
    assert.strictEqual(v1.title, 'GTA VI - Official Trailer Breakdown');
    assert.strictEqual(v1.creator, 'Rockstar Insider');
    assert.strictEqual(v1.views, 1500000);
    assert.strictEqual(v1.likes, 85000);
    assert.strictEqual(v1.comments, 4200);
    assert.strictEqual(v1.duration_seconds, 90);
    assert.strictEqual(v1.media_access_status, 'DOWNLOADABLE');
    console.log('  ✓ Pesquisa mockada executou search.list + videos.list, calculando 101 unidades de cota.');

    // -------------------------------------------------------------------------
    // CENÁRIO 6: Vídeo sem likes ou comentários disponíveis
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 06] Vídeo sem likes ou comentários (sem alucinação de métricas)...');
    const v2 = mockSuccess.items[1];
    assert.strictEqual(v2.source_video_id, 'Ks-_Mh1QhMc');
    assert.strictEqual(v2.views, 320000);
    assert.strictEqual(v2.likes, null, 'Like count ausente deve ser rigorosamente null');
    assert.strictEqual(v2.comments, null, 'Comment count ausente deve ser rigorosamente null');
    assert.strictEqual(v2.duration_seconds, 25);
    console.log('  ✓ Métricas não fornecidas pela API permaneceram como null (zero alucinação).');

    // -------------------------------------------------------------------------
    // CENÁRIO 7: Paginação e controle de limites
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 07] Paginação e controle de limites (maxResults 1..50)...');
    assert.strictEqual(mockSuccess.nextPageToken, 'CAUQAA');
    
    // Testa clamp do limit
    let capturedSearchUrl = '';
    const oldFetch = global.fetch;
    global.fetch = async (url) => {
      const urlStr = String(url);
      if (urlStr.includes('/search')) {
        capturedSearchUrl = urlStr;
      }
      return oldFetch(url);
    };

    await connector.searchVideos({ query: 'GTA 6', limit: 1000, forceRefresh: true }); // Pediu 1000
    assert(capturedSearchUrl.includes('maxResults=50'), 'Limite deve ser travado no teto oficial de 50');
    console.log('  ✓ Limite de resultados limitado estritamente a 50 (máximo oficial da API).');

    // -------------------------------------------------------------------------
    // CENÁRIO 8: Deduplicação de candidatos no catálogo
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 08] Deduplicação por (source_platform, source_video_id)...');
    const sync1 = upsertCandidates(mockSuccess.items);
    assert.strictEqual(sync1.added, 2);

    // Re-insere os mesmos vídeos com visualizações atualizadas
    const updatedItems = mockSuccess.items.map(i => ({ ...i, views: (i.views || 0) + 5000 }));
    const sync2 = upsertCandidates(updatedItems);
    assert.strictEqual(sync2.added, 0, 'Nenhum vídeo novo deve ser adicionado');
    assert.strictEqual(sync2.updated, 2, 'Os 2 vídeos devem ser apenas atualizados');
    console.log('  ✓ Deduplicação comprovada: registros existentes foram atualizados sem duplicar.');

    // -------------------------------------------------------------------------
    // CENÁRIO 9: Persistência e filtros no catálogo
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 09] Persistência em disco e filtros de catálogo...');
    const cat = getCatalog();
    assert(cat.some(i => i.source_video_id === 'dQw4w9WgXcQ'));
    const filtered = filterCatalog({ platform: 'youtube', query: 'Breakdown' });
    assert.strictEqual(filtered.length, 1);
    assert.strictEqual(filtered[0].source_video_id, 'dQw4w9WgXcQ');
    console.log('  ✓ Candidatos gravados e recuperados via filterCatalog com sucesso.');

    // -------------------------------------------------------------------------
    // CENÁRIO 10: Proteção da chave contra exposição
    // -------------------------------------------------------------------------
    console.log('\n[TESTE 10] Proteção da chave contra vazamento...');
    const sensitiveKey = 'AIzaSySecretTokenNeverExposeToUser12345';
    process.env.YOUTUBE_API_KEY = sensitiveKey;

    const statusCheck = connector.getConnectionStatus();
    assert(!JSON.stringify(statusCheck).includes(sensitiveKey), 'Objeto de status NUNCA deve conter a chave crua');
    assert.strictEqual(statusCheck.maskedKey, 'AIzaSy...2345');

    const sanitizedErr = connector.sanitizeErrorString(`https://www.googleapis.com/youtube/v3/search?part=snippet&key=${sensitiveKey}&q=gta`);
    assert(!sanitizedErr.includes(sensitiveKey));
    assert(sanitizedErr.includes('key=[PROTECTED]'));
    console.log('  ✓ Chave mascarada em logs, status e strings de erro (vazamento 100% prevenido).');

    console.log('\n========================================================================');
    console.log('✅ TODOS OS 10 CENÁRIOS OBRIGATÓRIOS DA YOUTUBE DATA API FORAM APROVADOS!');
    console.log('========================================================================\n');

    // -------------------------------------------------------------------------
    // TESTE REAL DE INTEGRAÇÃO (SE CHAVE REAL ESTIVER PRESENTE)
    // -------------------------------------------------------------------------
    global.fetch = originalFetch; // Restaura fetch real
    if (originalApiKey && originalApiKey.trim() !== '') {
      process.env.YOUTUBE_API_KEY = originalApiKey;
      console.log('------------------------------------------------------------------------');
      console.log('  TESTE REAL DE INTEGRAÇÃO COM A YOUTUBE DATA API V3');
      console.log('------------------------------------------------------------------------');
      console.log(`  Executando consulta real 'GTA VI funny moments' com chave ${connector.maskApiKey(originalApiKey)}...`);

      const realResult = await connector.searchVideos({
        query: 'GTA VI funny moments',
        limit: 5,
        periodDays: 30,
        regionCode: 'BR',
        relevanceLanguage: 'pt',
        forceRefresh: true
      });

      if (realResult.success) {
        console.log(`  ✓ Sucesso! Total de vídeos retornados pela API: ${realResult.items.length}`);
        realResult.items.forEach((item, idx) => {
          console.log(`    #${idx + 1} [${item.source_video_id}] ${item.title}`);
          console.log(`       Canal: ${item.creator} | Duração: ${item.duration_seconds}s | Views: ${item.views} | Likes: ${item.likes}`);
        });
        // Sincroniza com o catálogo
        upsertCandidates(realResult.items);
      } else {
        console.warn(`  ⚠️ Requisição real retornou erro da API: ${realResult.reason}`);
      }
    } else {
      console.log('------------------------------------------------------------------------');
      console.log('ℹ️ TESTE REAL EM ESPERA: Variável YOUTUBE_API_KEY vazia no .env.');
      console.log('   Para executar a busca ao vivo na YouTube Data API v3, adicione sua');
      console.log('   chave oficial do Google Cloud no arquivo .env:');
      console.log('   YOUTUBE_API_KEY=AIzaSy...');
      console.log('------------------------------------------------------------------------');
    }

  } finally {
    global.fetch = originalFetch;
    if (originalApiKey !== undefined) {
      process.env.YOUTUBE_API_KEY = originalApiKey;
    } else {
      delete process.env.YOUTUBE_API_KEY;
    }
    if (originalCatalog !== null) {
      fs.writeFileSync(CATALOG_PATH, originalCatalog, 'utf8');
    }
  }
}

runTestSuite()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('\n❌ [FALHA NO TESTE YOUTUBE API]', err);
    process.exit(1);
  });
