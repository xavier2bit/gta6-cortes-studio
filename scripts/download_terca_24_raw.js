const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rawDir = path.resolve('cortes terça dia 24/RAW');
fs.mkdirSync(rawDir, { recursive: true });

// Seleção de 6 vídeos inéditos e frescos do trio
const SELECTION = [
  {
    creator: 'Paulinho o Loko',
    id: 'BBsTpfRvKJA',
    label: 'paulinho_doidao_vice_city',
    secStart: '00:00:30',
    secEnd: '00:01:15', // 45s
    title: 'PAULINHO TOTALMENTE DOIDÃO NA VICE CITY DO GTA 6!'
  },
  {
    creator: 'Paulinho o Loko',
    id: '2kPTY64nTJ4',
    label: 'paulinho_policial_jacares',
    secStart: '00:01:00',
    secEnd: '00:01:45', // 45s
    title: 'PAULINHO LEVOU O POLICIAL PRO MEIO DOS JACARÉS!'
  },
  {
    creator: 'Sidão Games',
    id: 'NxZbp6gNkbY',
    label: 'sidao_fisica_realista',
    secStart: '00:00:15',
    secEnd: '00:00:55', // 40s
    title: 'O GTA 6 TÁ REALISTA ATÉ DEMAIS SEGUNDO O SIDÃO!'
  },
  {
    creator: 'Sidão Games',
    id: 'mgn9fLoFlIc',
    label: 'sidao_gta6_vs_gta5',
    secStart: '00:00:20',
    secEnd: '00:01:05', // 45s
    title: 'GTA 6 VS GTA 5: 13 ANOS DE EVOLUÇÃO ABSURDA!'
  },
  {
    creator: 'Davy Jones',
    id: '0npxV9_9fsI',
    label: 'davy_os_furries',
    secStart: '00:00:10',
    secEnd: '00:00:55', // 45s
    title: 'DAVY JONES RACHANDO DE RIR COM OS FURRIES DO GTA 6!'
  },
  {
    creator: 'Davy Jones',
    id: 'XZP6iTlK6Og',
    label: 'davy_todo_perdido',
    secStart: '00:00:15',
    secEnd: '00:00:55', // 40s
    title: 'DAVY JONES TOTALMENTE PERDIDO NO GTA 6 É BOM DEMAIS!'
  }
];

console.log('=== BAIXANDO NOVOS TRECHOS INÉDITOS DO TRIO (GTA 6) ===\n');

for (const item of SELECTION) {
  const outFile = path.join(rawDir, `${item.label}.mp4`);
  if (fs.existsSync(outFile) && fs.statSync(outFile).size > 1000000) {
    console.log(`[PULAR] Arquivo já existe: ${item.label}.mp4`);
    continue;
  }

  console.log(`Baixando [${item.creator}]: ${item.title} (ID: ${item.id})...`);
  const args = [
    `https://www.youtube.com/watch?v=${item.id}`,
    '--download-sections', `*${item.secStart}-${item.secEnd}`,
    '--force-keyframes-at-cuts',
    '-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
    '--merge-output-format', 'mp4',
    '-o', outFile,
    '--no-warnings'
  ];

  const res = spawnSync('yt-dlp', args, { stdio: 'inherit' });
  if (res.status === 0 && fs.existsSync(outFile)) {
    console.log(`  ✅ Baixado com sucesso: ${item.label}.mp4 (${(fs.statSync(outFile).size / 1024 / 1024).toFixed(2)} MB)\n`);
  } else {
    console.error(`  ❌ Falha ao baixar ${item.label}\n`);
  }
}

console.log('Download concluído.');
