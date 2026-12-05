const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const videoDir = path.resolve('50_CORTES_PAULINHO/VIDEOS');
const files = fs.readdirSync(videoDir).filter(f => f.endsWith('.mp4'));

console.log('=== DIAGNÓSTICO DE PLAYBACK DOS VÍDEOS ===\n');

for (const f of files.slice(0, 3)) {
  const p = path.join(videoDir, f);
  console.log(`--- Arquivo: ${f} ---`);
  try {
    const probe = execSync(`ffprobe -v error -show_format -show_streams -of json "${p}"`, { encoding: 'utf8' });
    const data = JSON.parse(probe);
    
    const vStream = data.streams.find(s => s.codec_type === 'video');
    const aStream = data.streams.find(s => s.codec_type === 'audio');
    
    console.log(`Formato: ${data.format.format_name}, Duração: ${data.format.duration}s, Size: ${(data.format.size / 1024 / 1024).toFixed(2)} MB, Bitrate: ${data.format.bit_rate}`);
    if (vStream) {
      console.log(`Vídeo: ${vStream.codec_name} (${vStream.profile}), PixFmt: ${vStream.pix_fmt}, Res: ${vStream.width}x${vStream.height}, FPS: ${vStream.r_frame_rate}, StartTime: ${vStream.start_time}`);
    }
    if (aStream) {
      console.log(`Áudio: ${aStream.codec_name} (${aStream.profile}), SampleRate: ${aStream.sample_rate}Hz, Channels: ${aStream.channels}, StartTime: ${aStream.start_time}`);
    }

    // Verificar se tem moov atom no início (faststart)
    // Lê os primeiros 1024 bytes
    const fd = fs.openSync(p, 'r');
    const buffer = Buffer.alloc(1024);
    fs.readSync(fd, buffer, 0, 1024, 0);
    fs.closeSync(fd);
    
    const hasMoovAtStart = buffer.includes('moov');
    const hasFtypAtStart = buffer.includes('ftyp');
    console.log(`Cabeçalho MP4: ftyp=${hasFtypAtStart}, moov_no_inicio=${hasMoovAtStart}`);
    if (!hasMoovAtStart) {
      console.log(`⚠️ ALERTA: O arquivo NÃO tem o átomo 'moov' no início (+faststart ausente)! Navegadores e players de streaming podem falhar ao reproduzir!`);
    }
  } catch (e) {
    console.error(`Erro ao analisar ${f}: ${e.message}`);
  }
  console.log('');
}
