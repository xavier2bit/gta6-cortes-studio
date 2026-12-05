const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const list = [
  'lives/cxuF5siTUQw/trechos/teste_ferrari.mp4.webm',
  'lives/cxuF5siTUQw/trechos/momento_01_fuga.webm',
  'lives/cxuF5siTUQw/trechos/paulinho_corte_10_assalto.webm',
  'lives/cxuF5siTUQw/trechos/paulinho_corte_05.webm',
  'lives/X2rtbJJEvVE/trechos/paulinho_corte_04.webm',
  'lives/X2rtbJJEvVE/trechos/paulinho_corte_07.webm',
  'lives/X2rtbJJEvVE/trechos/paulinho_corte_09_arrastao.webm',
  'lives/X2rtbJJEvVE/trechos/teste_paulinho2.mp4.webm'
];

console.log('=== AUDITORIA DE TRECHOS MASTER DO PAULINHO NO DISCO ===\n');
const results = [];
for (const rel of list) {
  const p = path.resolve(rel);
  if (!fs.existsSync(p)) continue;
  try {
    const probe = execSync(`ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration,r_frame_rate -of json "${p}"`, { encoding: 'utf8' });
    const s = JSON.parse(probe).streams[0];
    results.push({
      arquivo: path.basename(rel),
      resolucao: `${s.width}x${s.height}`,
      duracao: parseFloat(s.duration).toFixed(1) + 's',
      fps: s.r_frame_rate,
      caminho: rel
    });
  } catch (e) {
    results.push({ arquivo: path.basename(rel), erro: e.message });
  }
}
console.table(results);
