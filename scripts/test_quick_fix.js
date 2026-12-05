const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const videoDir = path.resolve('50_CORTES_PAULINHO/VIDEOS');
const testIn = path.join(videoDir, 'paulinho_short_01.mp4');
const testOut = path.join(videoDir, 'paulinho_short_01_fixed.mp4');

console.log('Aplicando correção em paulinho_short_01...');
execSync(`ffmpeg -y -i "${testIn}" -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart "${testOut}"`, { stdio: 'inherit' });

console.log('\nInspecionando resultado corrigido:');
const probe = JSON.parse(execSync(`ffprobe -v error -show_streams -of json "${testOut}"`, { encoding: 'utf8' }));
const v = probe.streams.find(s => s.codec_type === 'video');
const a = probe.streams.find(s => s.codec_type === 'audio');

console.log(`Vídeo: ${v.codec_name}, PixFmt: ${v.pix_fmt}, FPS: ${v.r_frame_rate}`);
console.log(`Áudio: ${a.codec_name}, SampleRate: ${a.sample_rate}Hz, Channels: ${a.channels}`);

// Verificar se tem moov no início
const fd = fs.openSync(testOut, 'r');
const buf = Buffer.alloc(1024);
fs.readSync(fd, buf, 0, 1024, 0);
fs.closeSync(fd);
console.log(`Moov no início (+faststart): ${buf.includes('moov')}`);
