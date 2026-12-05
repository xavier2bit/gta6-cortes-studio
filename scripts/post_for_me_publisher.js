/**
 * post_for_me_publisher.js — Publicador e agendador oficial do Post For Me
 * GTA VI Cortes Studio / GG NO CHAT
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Carregar .env se existir
const envPath = path.resolve('.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const [k, ...v] = trimmed.split('=');
      process.env[k.trim()] = v.join('=').trim();
    }
  }
}

const SCHEDULE_FILE = path.resolve('output/novos_masters/postforme_schedule.json');
const RESULTS_FILE = path.resolve('output/novos_masters/postforme_results.json');
const API_KEY = process.env.POSTFORME_API_KEY || '';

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
    if (data) {
      options.headers['Content-Length'] = Buffer.byteLength(data);
    }

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (d) => body += d);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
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
      let body = '';
      res.on('data', (d) => body += d);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log(`[UPLOAD SUCESSO] Código: ${res.statusCode}`);
          resolve(true);
        } else {
          console.error(`[UPLOAD ERRO] Código: ${res.statusCode} - ${body}`);
          resolve(false);
        }
      });
    });

    req.on('error', reject);
    const stream = fs.createReadStream(filePath);
    stream.pipe(req);
  });
}

async function main() {
  console.log('======================================================');
  console.log('POST FOR ME — INTEGRAÇÃO E DISPARO OFICIAL');
  console.log('CANAL: GG NO CHAT (@ggnochat)');
  console.log('======================================================');

  if (!API_KEY) {
    console.error('❌ POSTFORME_API_KEY não encontrada!');
    process.exit(1);
  }

  // 1. Obter contas conectadas
  console.log('\n[1/4] Consultando contas sociais conectadas...');
  const accountsRes = await apiRequest('GET', '/v1/social-accounts');
  if (accountsRes.status !== 200 || !accountsRes.data || !accountsRes.data.data) {
    console.error('Falha ao consultar contas sociais:', accountsRes);
    process.exit(1);
  }

  const accounts = accountsRes.data.data;
  console.log(`✅ Contas conectadas encontradas (${accounts.length}):`);
  for (const acc of accounts) {
    console.log(`   - ${acc.platform.toUpperCase()}: ${acc.username} (ID: ${acc.id})`);
  }

  const accountIds = accounts.map(a => a.id);

  // 2. Carregar a grade de agendamento
  console.log('\n[2/4] Carregando grade de postagem...');
  const schedule = JSON.parse(fs.readFileSync(SCHEDULE_FILE, 'utf8'));
  console.log(`Total de cortes a publicar: ${schedule.posts.length}`);

  const results = [];

  // 3. Processar cada post
  for (const post of schedule.posts) {
    console.log(`\n------------------------------------------------------`);
    console.log(`PROCESSANDO CORTE: ${post.id}`);
    console.log(`Título: ${post.title}`);
    console.log(`Arquivo: ${post.videoPath}`);

    if (!fs.existsSync(post.videoPath)) {
      console.error(`❌ Arquivo não encontrado: ${post.videoPath}`);
      continue;
    }

    // Criar upload URL
    console.log('[PASSO A] Solicitando URL de upload assinada...');
    const uploadUrlRes = await apiRequest('POST', '/v1/media/create-upload-url', {});
    if (uploadUrlRes.status !== 201 || !uploadUrlRes.data || !uploadUrlRes.data.upload_url) {
      console.error('Erro ao criar URL de upload:', uploadUrlRes);
      continue;
    }

    const { upload_url, media_url } = uploadUrlRes.data;

    // Fazer upload do binário
    console.log('[PASSO B] Transmitindo arquivo para storage...');
    const uploaded = await uploadFileToSignedUrl(upload_url, post.videoPath);
    if (!uploaded) {
      console.error('Falha no upload do arquivo');
      continue;
    }

    // Criar Social Post no Post For Me
    console.log('[PASSO C] Criando publicação no Post For Me...');
    const postPayload = {
      social_accounts: accountIds,
      caption: `${post.title}\n\n${post.caption}\n\n${post.hashtags}`,
      media: [
        { url: media_url }
      ]
    };
    if (post.scheduled_at) {
      postPayload.scheduled_at = post.scheduled_at;
      console.log(`[AGENDAMENTO] Agendado para UTC: ${post.scheduled_at}`);
    } else {
      console.log(`[DISPARO] Publicação imediata (instantânea)`);
    }

    const createPostRes = await apiRequest('POST', '/v1/social-posts', postPayload);
    console.log(`[STATUS CRIAÇÃO]: ${createPostRes.status}`);
    console.log(`[RESPOSTA]:`, JSON.stringify(createPostRes.data || createPostRes.raw));

    results.push({
      post_id: post.id,
      title: post.title,
      scheduled_at: post.scheduled_at || 'immediate',
      media_url: media_url,
      api_response: createPostRes
    });
  }

  // 4. Salvar resultados
  fs.writeFileSync(RESULTS_FILE, JSON.stringify({ published_at: new Date().toISOString(), results }, null, 2), 'utf8');
  console.log('\n======================================================');
  console.log(`✅ PROCESSO FINALIZADO! Resultados gravados em:`);
  console.log(`👉 ${RESULTS_FILE}`);
  console.log('======================================================');
}

main().catch(console.error);
