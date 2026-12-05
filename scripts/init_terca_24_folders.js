const fs = require('fs');
const path = require('path');

const base = path.resolve('cortes terça dia 24');
const subs = ['VIDEOS', 'CONFERIR', 'METADADOS', 'RAW', 'TEMP'];

for (const sub of subs) {
  const p = path.join(base, sub);
  fs.mkdirSync(p, { recursive: true });
}

console.log('Estrutura de diretórios para "cortes terça dia 24" criada com sucesso:');
subs.forEach(s => console.log(`  + ${path.join(base, s)}`));
