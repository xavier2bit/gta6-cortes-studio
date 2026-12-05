/**
 * schedule_20_novos_postforme.js
 * Script oficial para upload e agendamento dos 20 novos cortes Split-Screen no Post For Me.
 * Destinos: Facebook (GG no Chat), Instagram (ggnochat.tv), TikTok (GG no chat).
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

const SCHEDULE_PATH = path.resolve('cortes 20 novos/grade_agendamento_postforme_20.json');
const LOG_PATH = path.resolve('cortes 20 novos/postforme_execucao_log.json');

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
  console.log(`=== AGENDAMENTO POST FOR ME (20 NOVOS CORTES) ===`);
  console.log(`Modo: ${isPublish ? '🚨 PUBLICAÇÃO REAL ATIVA' : '🔍 DRY-RUN / SIMULAÇÃO'}`);
  console.log(`API Key configurada: ${API_KEY ? 'SIM (' + API_KEY.slice(0, 8) + '...)' : 'NÃO'}`);

  if (!API_KEY) {
    console.error('❌ POSTFORME_API_KEY não encontrada!');
    process.exit(1);
  }

  const schedule = JSON.parse(fs.readFileSync(SCHEDULE_PATH, 'utf8'));
  console.log(`Total de cortes na grade: ${schedule.length}\n`);

  if (!isPublish) {
    console.log(`🛡️ Modo Dry-Run finalizado. Use --publish para agendar.`);
    return;
  }

  const results = [];

  for (let idx = 0; idx < schedule.length; idx++) {
    const item = schedule[idx];
    const fullVideoPath = path.resolve(item.video_file);
    const copyContent = fs.readFileSync(item.copy_file, 'utf8');

    let caption = item.titulo + " 🔥\nConfira esse momento insano de GTA 6!\n#GTA6 #GamerNoTikTok #Gameplay #Jogos #Leonida #GGnoChat";
    const parts = copyContent.split('Copy / Legenda de Publicação (1 Clique):');
    if (parts.length > 1) {
      const subParts = parts[1].split('Tags Oficiais (Whitelist Segura):');
      const bodyText = subParts[0].trim();
      const tagsText = subParts.length > 1 ? subParts[1].trim() : '#GTA6 #GamerNoTikTok #Gameplay #Jogos #Leonida #GGnoChat';
      caption = `${bodyText}\n\n${tagsText}`;
    }

    console.log(`\n------------------------------------------------------`);
    console.log(`[${idx + 1}/${schedule.length}] ${item.id} (${item.criador}): "${item.titulo}"`);
    console.log(`Horário BRT: ${item.horario_brt} | UTC: ${item.scheduled_at}`);

    // 1. Obter upload URL
    console.log(`[1/3] Solicitando URL de upload assinada...`);
    let uploadRes = await apiRequest('POST', '/v1/media/create-upload-url', {});
    
    // Tratamento de rate-limit com retry
    if (uploadRes.status === 429) {
      console.log(`⚠️ Rate limit atingido. Aguardando 10 segundos antes de tentar novamente...`);
      await new Promise(r => setTimeout(r, 10000));
      uploadRes = await apiRequest('POST', '/v1/media/create-upload-url', {});
    }

    if (uploadRes.status !== 201 || !uploadRes.data?.upload_url) {
      console.error(`❌ Falha ao obter upload URL:`, uploadRes.data || uploadRes.raw);
      results.push({ id: item.id, success: false, error: 'create_upload_url_failed' });
      continue;
    }

    const { upload_url, media_url } = uploadRes.data;

    // 2. Upload do arquivo
    console.log(`[2/3] Fazendo upload do vídeo...`);
    const uploadOk = await uploadFileToSignedUrl(upload_url, fullVideoPath);
    if (!uploadOk) {
      console.error(`❌ Falha no upload para o storage!`);
      results.push({ id: item.id, success: false, error: 'upload_failed' });
      continue;
    }

    // 3. Criar social-post agendado
    console.log(`[3/3] Criando post social agendado no Post For Me...`);
    const postPayload = {
      social_accounts: ACCOUNTS,
      caption: caption,
      media: [{ url: media_url }],
      scheduled_at: item.scheduled_at
    };

    let postRes = await apiRequest('POST', '/v1/social-posts', postPayload);
    if (postRes.status === 429) {
      console.log(`⚠️ Rate limit no post. Aguardando 10 segundos antes de tentar novamente...`);
      await new Promise(r => setTimeout(r, 10000));
      postRes = await apiRequest('POST', '/v1/social-posts', postPayload);
    }

    if (postRes.status === 200 || postRes.status === 201) {
      const postId = postRes.data?.id || postRes.data?.data?.id || 'OK';
      console.log(`✅ Post agendado com sucesso! ID: ${postId}`);
      results.push({
        id: item.id,
        success: true,
        post_id: postId,
        scheduled_at: item.scheduled_at,
        horario_brt: item.horario_brt
      });
    } else {
      console.error(`❌ Falha ao agendar post:`, postRes.data || postRes.raw);
      results.push({ id: item.id, success: false, error: postRes.data || postRes.raw });
    }

    // Pausa de 3 segundos entre cortes para respeitar a taxa de requisições da API
    await new Promise(r => setTimeout(r, 3000));
  }

  fs.writeFileSync(LOG_PATH, JSON.stringify(results, null, 2), 'utf8');
  console.log(`\n======================================================`);
  console.log(`PROCESSAMENTO CONCLUÍDO!`);
  console.log(`Log salvo em: ${LOG_PATH}`);
  console.log(`======================================================\n`);
}

main().catch(err => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
