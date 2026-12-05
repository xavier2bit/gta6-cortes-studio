/**
 * cancel_duplicate_posts.js — Remove os 4 posts antigos repetidos do Paulinho da fila do Post For Me
 */
const https = require('https');
const path = require('path');
const fs = require('fs');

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
const DUPLICATE_POST_IDS = [
  'sp_UF75GwGHwroGQTaRY9HJt', // Paulinho tenta abrir cofre
  'sp_rD2Un5kE8W0L6noj93zDo', // Paulinho pega martelo
  'sp_iQ2StOphr2gSGVp3Z6Wt', // Paulinho se perde no celular
  'sp_BC4Gm3TYnwChz8E8oRYys'  // Paulinho acha molotov
];

function deletePost(id) {
  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'api.postforme.dev',
      port: 443,
      path: `/v1/social-posts/${id}`,
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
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
  console.log('Removendo posts duplicados do Post For Me...');
  for (const id of DUPLICATE_POST_IDS) {
    const res = await deletePost(id);
    console.log(`Post ${id} removido. Status: ${res.status}`);
  }
  console.log('Limpeza concluída!');
}

if (require.main === module) {
  main();
}

module.exports = { deletePost, DUPLICATE_POST_IDS };
