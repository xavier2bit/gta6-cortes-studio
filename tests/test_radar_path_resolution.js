/**
 * tests/test_radar_path_resolution.js
 * Suíte de Testes da Correção Cirúrgica do Radar de Highlights
 * 
 * Verifica os 7 cenários obrigatórios:
 * 1. Varredura com caminho absoluto válido.
 * 2. Varredura com caminho relativo válido.
 * 3. Varredura com identificador de vídeo registrado no sistema.
 * 4. Arquivo inexistente (ex: 'hd_clip.mp4').
 * 5. Caminho inválido (vazio ou diretório).
 * 6. Arquivo com extensão não suportada (ex: .txt, .pdf).
 * 7. Execução a partir de um diretório de trabalho diferente.
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');
const { resolveVideoPath, getRegisteredVideos, ROOT_DIR } = require('../lib/video_resolver');

const TEST_PORT = 3339;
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

async function runTests() {
  console.log('========================================================================');
  console.log('  TESTES OBRIGATÓRIOS: RESOLUÇÃO E VARREDURA DO RADAR DE HIGHLIGHTS');
  console.log('========================================================================\n');

  // Identifica um vídeo real do projeto para os testes
  const realVideoRel = 'temp/ferrari_full_minute.mp4';
  const realVideoAbs = path.resolve(ROOT_DIR, realVideoRel);
  const realVideoFilename = 'ferrari_full_minute.mp4';

  assert(fs.existsSync(realVideoAbs), `Arquivo de teste real deve existir: ${realVideoAbs}`);

  // -------------------------------------------------------------------------
  // TESTE 1: Varredura com caminho absoluto válido
  // -------------------------------------------------------------------------
  console.log('[TESTE 1] Varredura com caminho absoluto válido...');
  const res1 = resolveVideoPath(realVideoAbs);
  assert.strictEqual(res1.valid, true);
  assert.strictEqual(path.normalize(res1.resolvedPath).toLowerCase(), path.normalize(realVideoAbs).toLowerCase());
  assert(fs.existsSync(res1.resolvedPath));
  console.log(`  ✓ Resolvido com sucesso: ${res1.resolvedPath}`);

  // -------------------------------------------------------------------------
  // TESTE 2: Varredura com caminho relativo válido
  // -------------------------------------------------------------------------
  console.log('\n[TESTE 2] Varredura com caminho relativo válido...');
  const res2 = resolveVideoPath(realVideoRel);
  assert.strictEqual(res2.valid, true);
  assert.strictEqual(path.normalize(res2.resolvedPath).toLowerCase(), path.normalize(realVideoAbs).toLowerCase());
  assert(fs.existsSync(res2.resolvedPath));
  console.log(`  ✓ Resolvido com sucesso a partir de relativo '${realVideoRel}': ${res2.resolvedPath}`);

  // -------------------------------------------------------------------------
  // TESTE 3: Varredura com identificador de vídeo registrado no sistema
  // -------------------------------------------------------------------------
  console.log('\n[TESTE 3] Varredura com identificador de vídeo registrado no sistema...');
  const registered = getRegisteredVideos();
  assert(registered.length > 0, 'Deve haver ao menos um vídeo registrado no sistema');
  const sample = registered.find(v => v.nome === realVideoFilename) || registered[0];
  const res3 = resolveVideoPath(sample.nome);
  assert.strictEqual(res3.valid, true);
  assert.strictEqual(path.normalize(res3.resolvedPath).toLowerCase(), path.normalize(sample.caminho_absoluto).toLowerCase());
  assert(fs.existsSync(res3.resolvedPath));
  console.log(`  ✓ Identificador '${sample.nome}' resolvido para: ${res3.resolvedPath}`);

  // -------------------------------------------------------------------------
  // TESTE 4: Arquivo inexistente (ex: 'hd_clip.mp4' e caminhos fantasmas)
  // -------------------------------------------------------------------------
  console.log('\n[TESTE 4] Arquivo inexistente (erro controlado sem crash)...');
  const res4a = resolveVideoPath('hd_clip.mp4');
  assert.strictEqual(res4a.valid, false);
  assert(res4a.error.includes('não encontrado'), 'Erro deve informar não encontrado');
  assert(res4a.checkedPaths.length > 0, 'Deve listar os caminhos verificados');
  console.log(`  ✓ 'hd_clip.mp4' rejeitado de forma controlada: "${res4a.error}"`);

  const res4b = resolveVideoPath('temp/video_fantasma_inexistente.mp4');
  assert.strictEqual(res4b.valid, false);
  assert(res4b.error.includes('não encontrado'));
  console.log(`  ✓ 'video_fantasma_inexistente.mp4' rejeitado: "${res4b.error}"`);

  // -------------------------------------------------------------------------
  // TESTE 5: Caminho inválido (vazio ou apontando para pasta)
  // -------------------------------------------------------------------------
  console.log('\n[TESTE 5] Caminho inválido (vazio ou diretório)...');
  const res5a = resolveVideoPath('');
  assert.strictEqual(res5a.valid, false);
  console.log(`  ✓ String vazia rejeitada: "${res5a.error}"`);

  const res5b = resolveVideoPath('temp'); // Diretório, sem extensão suportada
  assert.strictEqual(res5b.valid, false);
  console.log(`  ✓ Diretório rejeitado: "${res5b.error}"`);

  // -------------------------------------------------------------------------
  // TESTE 6: Arquivo com extensão não suportada
  // -------------------------------------------------------------------------
  console.log('\n[TESTE 6] Arquivo com extensão não suportada (.txt, .pdf)...');
  const res6a = resolveVideoPath('documento.txt');
  assert.strictEqual(res6a.valid, false);
  assert(res6a.error.includes('não suportado'));
  console.log(`  ✓ '.txt' rejeitado: "${res6a.error}"`);

  const res6b = resolveVideoPath('relatorio.pdf');
  assert.strictEqual(res6b.valid, false);
  assert(res6b.error.includes('não suportado'));
  console.log(`  ✓ '.pdf' rejeitado: "${res6b.error}"`);

  // -------------------------------------------------------------------------
  // TESTE 7: Execução a partir de um diretório de trabalho diferente
  // -------------------------------------------------------------------------
  console.log('\n[TESTE 7] Execução a partir de um diretório de trabalho diferente (CWD isolado)...');
  const tempDir = os.tmpdir();
  const originalCwd = process.cwd();
  try {
    process.chdir(tempDir);
    assert.strictEqual(process.cwd(), tempDir, 'CWD deve ser diferente do ROOT_DIR');

    // Mesmo com CWD em tempDir, o resolver deve apontar para ROOT_DIR
    const res7 = resolveVideoPath(realVideoRel);
    assert.strictEqual(res7.valid, true);
    assert.strictEqual(path.normalize(res7.resolvedPath).toLowerCase(), path.normalize(realVideoAbs).toLowerCase());
    console.log(`  ✓ CWD alterado para '${tempDir}'. Resolução permaneceu exata para: ${res7.resolvedPath}`);
  } finally {
    process.chdir(originalCwd);
  }

  // -------------------------------------------------------------------------
  // TESTE 8 (END-TO-END VIA HTTP): Fluxo real da interface até o Radar
  // -------------------------------------------------------------------------
  console.log('\n[TESTE 8] Fluxo End-to-End via API REST (POST /api/radar/scan)...');
  
  // 8.1 Rejeição de arquivo inexistente via HTTP
  const httpBadRes = await apiRequest('POST', '/api/radar/scan', { videoPath: 'hd_clip.mp4' });
  assert.strictEqual(httpBadRes.status, 404, 'Arquivo inexistente deve retornar HTTP 404');
  assert.strictEqual(httpBadRes.data.success, undefined);
  assert(httpBadRes.data.error.includes('não encontrado'), 'Erro deve detalhar que arquivo não foi encontrado');
  console.log(`  ✓ POST /api/radar/scan com 'hd_clip.mp4' retornou HTTP 404 com erro controlado: "${httpBadRes.data.error}"`);

  // 8.2 Rejeição de extensão não suportada via HTTP
  const httpExtRes = await apiRequest('POST', '/api/radar/scan', { videoPath: 'arquivo.txt' });
  assert.strictEqual(httpExtRes.status, 400, 'Extensão inválida deve retornar HTTP 400');
  console.log(`  ✓ POST /api/radar/scan com '.txt' retornou HTTP 400: "${httpExtRes.data.error}"`);

  // 8.3 Execução real do Radar com vídeo existente e maxDuration limitado (15s para teste ágil)
  console.log(`  Executando análise real do Radar em '${realVideoFilename}' (maxDuration=15s)...`);
  const httpRealRes = await apiRequest('POST', '/api/radar/scan', {
    videoPath: realVideoFilename,
    maxDuration: 15
  });

  assert.strictEqual(httpRealRes.status, 200, 'POST /api/radar/scan com vídeo válido deve retornar HTTP 200');
  assert.strictEqual(httpRealRes.data.success, true);
  assert(httpRealRes.data.data, 'Resposta deve conter dados do Radar');
  assert(httpRealRes.data.data.candidates, 'Resposta deve conter lista de candidates');
  assert(httpRealRes.data.video_resolved, 'Resposta deve confirmar o caminho resolvido');
  console.log(`  ✓ Radar concluiu com sucesso! Total de candidatos identificados: ${httpRealRes.data.data.candidates.length}`);
  console.log(`  ✓ Caminho físico verificado no backend: ${httpRealRes.data.video_resolved}`);

  console.log('\n========================================================================');
  console.log('✅ TODOS OS 7 TESTES OBRIGATÓRIOS E A INTEGRAÇÃO E2E FORAM APROVADOS!');
  console.log('========================================================================\n');
}

// Inicia servidor de teste na porta 3339
const app = require('../server');
serverInstance = app.listen(TEST_PORT, async () => {
  try {
    await runTests();
    serverInstance.close();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ [FALHA NOS TESTES]', err);
    if (serverInstance) serverInstance.close();
    process.exit(1);
  }
});
