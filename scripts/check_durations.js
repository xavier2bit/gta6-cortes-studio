const { execSync } = require('child_process');
const files = [
  'lives/cxuF5siTUQw/trechos/teste_ferrari.mp4.webm',
  'lives/cxuF5siTUQw/trechos/momento_01_fuga.webm',
  'lives/cxuF5siTUQw/trechos/paulinho_corte_10_assalto.webm',
  'lives/cxuF5siTUQw/trechos/paulinho_corte_05.webm',
  'lives/X2rtbJJEvVE/trechos/paulinho_corte_04.webm',
  'lives/X2rtbJJEvVE/trechos/paulinho_corte_07.webm',
  'lives/X2rtbJJEvVE/trechos/paulinho_corte_09_arrastao.webm'
];
for (const f of files) {
  try {
    const dur = execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`, { encoding: 'utf8' }).trim();
    console.log(`${f} -> ${parseFloat(dur).toFixed(1)}s`);
  } catch (e) {
    console.log(`${f} -> Erro: ${e.message}`);
  }
}
