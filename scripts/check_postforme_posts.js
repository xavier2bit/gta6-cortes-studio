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

const API_KEY = process.env.POSTFORME_API_KEY || '';
if (!API_KEY) {
  console.error('POSTFORME_API_KEY não configurada no .env');
  process.exit(1);
}

const options = {
  hostname: 'api.postforme.dev',
  path: '/v1/social-posts?limit=50',
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${API_KEY}`,
    'User-Agent': 'GG-NO-CHAT-Studio/1.0'
  }
};

https.get(options, res => {
  console.log('Status code:', res.statusCode);
  let b = '';
  res.on('data', d => b += d);
  res.on('end', () => {
    try {
      const data = JSON.parse(b);
      const posts = data.data || [];
      console.log(`Total de posts encontrados na conta: ${posts.length}`);
      posts.forEach((p, idx) => {
        const caption = (p.caption || '').replace(/\n/g, ' ').slice(0, 100);
        console.log(`#${idx + 1} [${p.id}] Status: ${p.status || 'unknown'} | Criado: ${p.created_at} | Scheduled: ${p.scheduled_at || 'immediate'}`);
        console.log(`   Caption: ${caption}...`);
      });
    } catch (e) {
      console.log('Erro ao parsear JSON:', e.message);
      console.log('Raw:', b.slice(0, 500));
    }
  });
}).on('error', err => {
  console.error('Erro na requisição:', err.message);
});
