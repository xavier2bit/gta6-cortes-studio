const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rawDir = path.resolve('50_CORTES_PAULINHO/RAW');
const auditDir = path.resolve('50_CORTES_PAULINHO/AUDIT');

// Configurações de crop de webcam com base na resolução
const configs = {
  'jhCo54PMFmw.mp4': { crop: 'w=350:h=480:x=10:y=10' },   // 1920x1080
  'fGWCFvVNKN4.mp4': { crop: 'w=350:h=480:x=10:y=10' },   // 1920x1080
  'NfSAEqgfFPI.mp4': { crop: 'w=350:h=480:x=10:y=10' },   // 1920x1080
  'Dbrak7IDijk.mp4': { crop: 'w=350:h=440:x=10:y=10' },   // 1920x864
  'xM9zoUmEcBY.mp4': { crop: 'w=470:h=640:x=15:y=15' },   // 2560x1440
};

for (const [file, conf] of Object.entries(configs)) {
  const p = path.join(rawDir, file);
  const outJpg = path.join(auditDir, file.replace('.mp4', '_webcam.jpg'));
  try {
    execSync(`ffmpeg -y -ss 00:00:05 -i "${p}" -vf "crop=${conf.crop}" -vframes 1 -q:v 2 "${outJpg}"`, { stdio: 'ignore' });
    console.log(`Webcam extraída: ${file} -> ${path.basename(outJpg)}`);
  } catch (e) {
    console.error(`Erro em ${file}: ${e.message}`);
  }
}
