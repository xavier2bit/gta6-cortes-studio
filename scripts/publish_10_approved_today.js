/**
 * publish_10_approved_today.js
 * Publica/agenda os 10 cortes mestres auditados e aprovados para hoje no Post For Me
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Carregar .env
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

// 10 cortes aprovados com horários planejados para hoje (22/11/2026 BRT)
// Horário atual: ~17:30 BRT (20:30 UTC)
const APPROVED_CUTS = [
  {
    id: "01",
    metaFile: "01_elrubius_guindaste_clean.json",
    videoFile: "01_elrubius_guindaste_clean.mp4",
    scheduled_at: null // Imediato (agora!)
  },
  {
    id: "02",
    metaFile: "02_jerma_pedagio_clean.json",
    videoFile: "02_jerma_pedagio_clean.mp4",
    scheduled_at: "2026-11-22T21:15:00.000Z" // 18:15 BRT
  },
  {
    id: "03",
    metaFile: "03_peanut_policia_clean.json",
    videoFile: "03_peanut_policia_clean.mp4",
    scheduled_at: "2026-11-22T21:45:00.000Z" // 18:45 BRT
  },
  {
    id: "04",
    metaFile: "04_peanut_moto_taxi_clean.json",
    videoFile: "04_peanut_moto_taxi_clean.mp4",
    scheduled_at: "2026-11-22T22:10:00.000Z" // 19:10 BRT
  },
  {
    id: "05",
    metaFile: "05_lucia_shehulk_clean.json",
    videoFile: "05_lucia_shehulk_clean.mp4",
    scheduled_at: "2026-11-22T22:45:00.000Z" // 19:45 BRT
  },
  {
    id: "06",
    metaFile: "06_vegetta_cachorros_clean.json",
    videoFile: "06_vegetta_cachorros_clean.mp4",
    scheduled_at: "2026-11-22T23:15:00.000Z" // 20:15 BRT
  },
  {
    id: "07",
    metaFile: "07_milu_urso_clean.json",
    videoFile: "07_milu_urso_clean.mp4",
    scheduled_at: "2026-11-22T23:45:00.000Z" // 20:45 BRT
  },
  {
    id: "08",
    metaFile: "08_caseoh_tubarao_clean.json",
    videoFile: "08_caseoh_tubarao_clean.mp4",
    scheduled_at: "2026-11-23T00:30:00.000Z" // 21:30 BRT
  },
  {
    id: "09",
    metaFile: "09_abdi_viaduto_clean.json",
    videoFile: "09_abdi_viaduto_clean.mp4",
    scheduled_at: "2026-11-23T01:00:00.000Z" // 22:00 BRT
  },
  {
    id: "10",
    metaFile: "10_speed_fogo_clean.json",
    videoFile: "10_speed_fogo_clean.mp4",
    scheduled_at: "2026-11-23T01:30:00.000Z" // 22:30 BRT
  }
];

async function main() {
  console.log('======================================================');
  console.log('DISPARO OFICIAL DOS 10 CORTES CIRÚRGICOS APROVADOS');
  console.log('CANAL: GG NO CHAT (@ggnochat)');
  console.log('======================================================');

  if (!API_KEY) {
    console.error('❌ POSTFORME_API_KEY não encontrada!');
    process.exit(1);
  }

  // 1. Obter contas sociais
  const accountsRes = await apiRequest('GET', '/v1/social-accounts');
  if (accountsRes.status !== 200 || !accountsRes.data || !accountsRes.data.data) {
    console.error('Falha ao consultar contas sociais:', accountsRes);
    process.exit(1);
  }

  const accounts = accountsRes.data.data;
  const accountIds = accounts.map(a => a.id);
  console.log(`✅ Contas conectadas (${accounts.length}): ${accounts.map(a => `${a.platform} (${a.username})`).join(', ')}`);

  const results = [];
  const metaDir = path.resolve('GTA6_HIGHLIGHTS/06_METADADOS');
  const videoDir = path.resolve('GTA6_HIGHLIGHTS/05_EXPORTADOS');

  for (const item of APPROVED_CUTS) {
    const metaPath = path.join(metaDir, item.metaFile);
    const videoPath = path.join(videoDir, item.videoFile);

    if (!fs.existsSync(metaPath) || !fs.existsSync(videoPath)) {
      console.error(`❌ Arquivos não encontrados para item ${item.id}:`, { metaPath, videoPath });
      continue;
    }

    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    console.log(`\n------------------------------------------------------`);
    console.log(`PROCESSANDO CORTE #${item.id}: ${meta.titulo}`);
    console.log(`Arquivo: ${item.videoFile}`);

    // Obter signed URL
    console.log('[1/3] Gerando URL assinada para upload...');
    const uploadUrlRes = await apiRequest('POST', '/v1/media/create-upload-url', {});
    if (uploadUrlRes.status !== 201 || !uploadUrlRes.data || !uploadUrlRes.data.upload_url) {
      console.error('Erro ao criar URL de upload:', uploadUrlRes);
      continue;
    }
    const { upload_url, media_url } = uploadUrlRes.data;

    // Upload
    console.log('[2/3] Fazendo upload do MP4...');
    const uploaded = await uploadFileToSignedUrl(upload_url, videoPath);
    if (!uploaded) {
      console.error('Falha no upload do arquivo');
      continue;
    }

    // Criar Social Post
    console.log('[3/3] Criando publicação no Post For Me...');
    const captionText = `${meta.titulo}\n\n${meta.descricao}\n\n${meta.hashtags}`;
    const payload = {
      social_accounts: accountIds,
      caption: captionText,
      media: [{ url: media_url }]
    };

    if (item.scheduled_at) {
      payload.scheduled_at = item.scheduled_at;
      console.log(`[AGENDAMENTO] Agendado para UTC: ${item.scheduled_at}`);
    } else {
      console.log(`[DISPARO] Publicação imediata (instantânea)`);
    }

    const createPostRes = await apiRequest('POST', '/v1/social-posts', payload);
    console.log(`[STATUS CRIAÇÃO]: ${createPostRes.status}`);
    const postId = (createPostRes.data && createPostRes.data.data && createPostRes.data.data.id) 
      ? createPostRes.data.data.id 
      : (createPostRes.data ? createPostRes.data.id : 'desconhecido');
    console.log(`[POST ID]: ${postId}`);

    results.push({
      corte_id: item.id,
      post_id: postId,
      titulo: meta.titulo,
      scheduled_at: item.scheduled_at || 'immediate',
      status: createPostRes.status,
      media_url: media_url
    });
  }

  const outResultPath = path.resolve('output/disparo_10_aprovados_hoje.json');
  fs.writeFileSync(outResultPath, JSON.stringify({ timestamp: new Date().toISOString(), results }, null, 2), 'utf8');
  console.log('\n======================================================');
  console.log(`🎉 DISPARO DOS 10 CORTES FINALIZADO COM SUCESSO!`);
  console.log(`Resultados salvos em: ${outResultPath}`);
  console.log('======================================================');
}

main().catch(console.error);
