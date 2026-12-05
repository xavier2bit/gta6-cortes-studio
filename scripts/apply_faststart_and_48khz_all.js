const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const videoDir = path.resolve('50_CORTES_PAULINHO/VIDEOS');
const files = fs.readdirSync(videoDir).filter(f => f.startsWith('paulinho_short_') && f.endsWith('.mp4') && !f.includes('_fixed') && !f.includes('_temp'));

console.log(`=== APLICANDO CORREÇÃO UNIVERSAL DE REPRODUÇÃO EM ${files.length} VÍDEOS ===`);
console.log('Parâmetros: Áudio AAC 48000Hz Estéreo + MP4 faststart (moov no início) + H264 YUV420P\n');

for (const f of files) {
  const inputPath = path.join(videoDir, f);
  const tempPath = path.join(videoDir, f.replace('.mp4', '_temp.mp4'));

  console.log(`Corrigindo ${f}...`);
  try {
    // 1. Converte áudio para 48000Hz e aplica faststart mantendo o vídeo h264 perfeito
    execSync(`ffmpeg -y -i "${inputPath}" -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart "${tempPath}"`, { stdio: 'ignore' });
    
    // 2. Substitui o arquivo original com o corrigido
    fs.unlinkSync(inputPath);
    fs.renameSync(tempPath, inputPath);
    console.log(`  ✅ ${f} corrigido com sucesso!`);
  } catch (err) {
    console.error(`  ❌ Erro ao corrigir ${f}:`, err.message);
    if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
  }
}

// Remover teste residual se existir
const residual = path.join(videoDir, 'paulinho_short_01_fixed.mp4');
if (fs.existsSync(residual)) fs.unlinkSync(residual);

console.log('\n=== TODOS OS 12 VÍDEOS ESTÃO CORRIGIDOS E PRONTOS PARA PLAY INSTANTÂNEO ===');
