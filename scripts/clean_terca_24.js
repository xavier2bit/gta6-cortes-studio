const fs = require('fs');
const path = require('path');

const baseDir = path.resolve('cortes terça dia 24');
const folders = ['VIDEOS', 'CONFERIR', 'METADADOS', 'TEMP'];

for (const folder of folders) {
  const dirPath = path.join(baseDir, folder);
  if (fs.existsSync(dirPath)) {
    const files = fs.readdirSync(dirPath);
    for (const f of files) {
      fs.unlinkSync(path.join(dirPath, f));
    }
  }
}

const painel = path.join(baseDir, 'PAINEL_APROVACAO_TERCA_24.md');
if (fs.existsSync(painel)) {
  fs.unlinkSync(painel);
}

console.log('Pasta "cortes terça dia 24" limpa com sucesso. Todos os cortes anteriores foram deletados.');
