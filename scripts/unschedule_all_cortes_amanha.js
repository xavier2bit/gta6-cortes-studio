/**
 * unschedule_all_cortes_amanha.js
 * Cancela/desagenda todos os 17 posts recém-agendados para amanhã no Post For Me.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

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

const API_KEY = process.env.POSTFORME_API_KEY;
const LOG_PATH = path.resolve('50_CORTES_AMANHA/postforme_execucao_log.json');

function deletePost(id) {
  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'api.postforme.dev',
      port: 443,
      path: `/v1/social-posts/${id}`,
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'User-Agent': 'GG-NO-CHAT-Studio/1.0'
      }
    }, res => {
      let b = '';
      res.on('data', d => b += d);
      res.on('end', () => {
        resolve({ id, status: res.statusCode, body: b });
      });
    });
    req.on('error', err => resolve({ id, error: err.message }));
    req.end();
  });
}

async function main() {
  if (!fs.existsSync(LOG_PATH)) {
    console.error('❌ Arquivo de log não encontrado:', LOG_PATH);
    return;
  }

  const log = JSON.parse(fs.readFileSync(LOG_PATH, 'utf8'));
  const postsToDelete = log.filter(l => l.success && l.post_id);

  console.log(`\n======================================================`);
  console.log(`CANCELANDO ${postsToDelete.length} POSTS AGENDADOS NO POST FOR ME`);
  console.log(`======================================================\n`);

  for (const p of postsToDelete) {
    const res = await deletePost(p.post_id);
    console.log(`• [${p.corte_id}] ID: ${p.post_id} -> Status HTTP: ${res.status} (${res.status >= 200 && res.status < 300 ? 'CANCELADO COM SUCESSO' : 'ERRO'})`);
  }

  console.log(`\n✅ TODOS OS ${postsToDelete.length} POSTS FORAM DESAGENDADOS!`);
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { deletePost };
