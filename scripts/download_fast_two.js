const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const rawDir = path.resolve('cortes terça dia 24/RAW');

const targets = [
  {
    creator: 'Davy Jones',
    url: 'https://www.youtube.com/watch?v=yvB6s8F3i00',
    outFile: path.join(rawDir, 'davy_sendo_roubado.mp4'),
    title: 'DAVY JONES SENDO ROUBADO NO GTA 6'
  },
  {
    creator: 'Paulinho o Loko',
    url: 'https://www.youtube.com/watch?v=BBsTpfRvKJA',
    outFile: path.join(rawDir, 'paulinho_doidao_vice_city.mp4'),
    secStart: '00:00:40',
    secEnd: '00:01:25',
    title: 'PAULINHO TOTALMENTE DOIDÃO NA VICE CITY'
  }
];

for (const t of targets) {
  if (fs.existsSync(t.outFile) && fs.statSync(t.outFile).size > 1000000) {
    console.log(`[PULAR] ${t.title} já existe`);
    continue;
  }
  console.log(`Baixando [${t.creator}]: ${t.title}...`);
  const args = [
    t.url,
    '-f', 'bestvideo[height<=1080]+bestaudio/best[height<=1080]/best',
    '--merge-output-format', 'mp4',
    '-o', t.outFile,
    '--no-warnings'
  ];
  if (t.secStart) {
    args.splice(1, 0, '--download-sections', `*${t.secStart}-${t.secEnd}`, '--force-keyframes-at-cuts');
  }
  spawnSync('yt-dlp', args, { stdio: 'inherit' });
  if (fs.existsSync(t.outFile)) {
    console.log(`  ✅ Salvo: ${path.basename(t.outFile)} (${(fs.statSync(t.outFile).size / 1024 / 1024).toFixed(2)} MB)`);
  }
}
console.log('Finalizado.');
