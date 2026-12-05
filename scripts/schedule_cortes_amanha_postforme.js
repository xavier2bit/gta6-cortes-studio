/**
 * schedule_cortes_amanha_postforme.js
 * Script oficial para agendamento em lote dos cortes aprovados no Post For Me.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Carregar .env
const envPath = path.resolve('.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const [k, ...v] = trimmed.split('=');
      process.env[k.trim()] = v.join('=').trim();
    }
  }
}

const API_KEY = process.env.POSTFORME_API_KEY || '';
const ACCOUNTS = [
  'spc_I0rDchYhOXpMbmdwiI3p', // Facebook (GG no Chat)
  'spc_3oc3mHasi4UeEhLvxAU1', // Instagram (ggnochat.tv)
  'spc_tJxVIvrEmbtFDB3VpYMEP'  // TikTok (GG no chat)
];

const SCHEDULE_PATH = path.resolve('50_CORTES_AMANHA/grade_agendamento_postforme_amanha.json');
const LOG_PATH = path.resolve('50_CORTES_AMANHA/postforme_execucao_log.json');

function apiRequest(method, endpoint, payload = null) {
  return new Promise((resolve, reject) => {
    const data = payload ? JSON.stringify(payload) : null;
    const options = {
      hostname: 'api.postforme.dev',
      port: 443,
      path: endpoint,
      method: method,
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'User-Agent': 'GG-NO-CHAT-Studio/1.0'
      }
    };
    if (data) options.headers['Content-Length'] = Buffer.byteLength(data);

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (d) => body += d);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function uploadFileToSignedUrl(uploadUrl, filePath) {
  return new Promise((resolve, reject) => {
    const stats = fs.statSync(filePath);
    const parsedUrl = new URL(uploadUrl);
    const client = parsedUrl.protocol === 'https:' ? https : http;

    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'PUT',
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': stats.size
      }
    };

    console.log(`[UPLOAD] Enviando ${path.basename(filePath)} (${(stats.size / 1024 / 1024).toFixed(1)} MB)...`);
    const req = client.request(options, (res) => {
      res.on('data', () => {});
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log(`[UPLOAD SUCESSO] Status HTTP ${res.statusCode}`);
          resolve(true);
        } else {
          console.error(`[UPLOAD ERRO] Status HTTP ${res.statusCode}`);
          resolve(false);
        }
      });
    });

    req.on('error', reject);
    fs.createReadStream(filePath).pipe(req);
  });
}

async function main() {
  const isPublish = process.argv.includes('--publish');
  console.log(`\n======================================================`);
  console.log(`POST FOR ME — AGENDAMENTO DE CORTES PARA AMANHÃ (23/11)`);
  console.log(`MODO: ${isPublish ? '🚀 PUBLICAÇÃO REAL ATIVADA' : '🛡️ DRY-RUN / AUDITORIA SEGURA'}`);
  console.log(`======================================================\n`);

  if (!API_KEY) {
    console.error('❌ POSTFORME_API_KEY não encontrada!');
    process.exit(1);
  }

  const items = JSON.parse(fs.readFileSync(SCHEDULE_PATH, 'utf8'));
  console.log(`Carregados ${items.length} cortes para agendamento:\n`);

  let readyCount = 0;
  for (const item of items) {
    const fullPath = path.resolve(item.video_file);
    const exists = fs.existsSync(fullPath);
    const size = exists ? (fs.statSync(fullPath).size / 1024 / 1024).toFixed(1) + ' MB' : 'ARQUIVO NÃO ENCONTRADO';
    console.log(`• [${item.corte_id}] ${item.scheduled_time_brt} BRT: ${item.title}`);
    console.log(`  Arquivo: ${item.video_file} (${size}) | Status: ${exists ? 'PRONTO' : 'FALHA'}`);
    if (exists) readyCount++;
  }

  console.log(`\nResumo: ${readyCount}/${items.length} vídeos prontos e validados em disco.`);

  if (!isPublish) {
    console.log(`\n🛡️ MODO DRY-RUN CONCLUÍDO. Nenhum post foi enviado à API.`);
    console.log(`👉 Para disparar o agendamento real para amanhã, execute com:`);
    console.log(`   node scripts/schedule_cortes_amanha_postforme.js --publish\n`);
    return;
  }

  console.log(`\n🚀 INICIANDO PROCESSAMENTO DE UPLOAD E AGENDAMENTO...`);
  const results = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const fullVideoPath = path.resolve(item.video_file);
    console.log(`\n------------------------------------------------------`);
    console.log(`[${i+1}/${items.length}] Processando ${item.corte_id}: ${item.title}`);
    console.log(`Horário: ${item.scheduled_time_brt} BRT (${item.scheduled_at_utc} UTC)`);

    // 1. Obter URL de upload assinada
    console.log(`[1/3] Solicitando URL de upload assinada...`);
    const uploadRes = await apiRequest('POST', '/v1/media/create-upload-url', {});

    if (uploadRes.status !== 201 || !uploadRes.data?.upload_url) {
      console.error(`❌ Falha ao obter upload URL:`, uploadRes.data || uploadRes.raw);
      results.push({ corte_id: item.corte_id, success: false, error: 'create_upload_url_failed' });
      continue;
    }

    const { upload_url, media_url } = uploadRes.data;

    // 2. Upload do arquivo
    console.log(`[2/3] Fazendo upload do vídeo para o storage seguro...`);
    const uploadOk = await uploadFileToSignedUrl(upload_url, fullVideoPath);
    if (!uploadOk) {
      console.error(`❌ Falha no upload para storage!`);
      results.push({ corte_id: item.corte_id, success: false, error: 'upload_failed' });
      continue;
    }

    // 3. Criar post agendado
    console.log(`[3/3] Criando post agendado no Post For Me...`);
    const postPayload = {
      social_accounts: ACCOUNTS,
      caption: item.caption,
      media: [
        { url: media_url }
      ],
      scheduled_at: item.scheduled_at_utc
    };

    const postRes = await apiRequest('POST', '/v1/social-posts', postPayload);
    if (postRes.status === 200 || postRes.status === 201) {
      const postId = postRes.data?.id || postRes.data?.data?.id || 'OK';
      console.log(`✅ Post agendado com sucesso! ID: ${postId}`);
      results.push({
        corte_id: item.corte_id,
        success: true,
        post_id: postId,
        scheduled_at_brt: item.scheduled_time_brt,
        scheduled_at_utc: item.scheduled_at_utc,
        media_url
      });
    } else {
      console.error(`❌ Falha ao criar post:`, postRes.data || postRes.raw);
      results.push({ corte_id: item.corte_id, success: false, error: postRes.data || postRes.raw });
    }

    // Intervalo de segurança entre envios
    await new Promise(r => setTimeout(r, 1500));
  }

  fs.writeFileSync(LOG_PATH, JSON.stringify(results, null, 2), 'utf8');
  console.log(`\n======================================================`);
  console.log(`TODOS OS CORTES FORAM PROCESSADOS!`);
  console.log(`Log salvo em: ${LOG_PATH}`);
  console.log(`======================================================\n`);
}

main().catch(err => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
