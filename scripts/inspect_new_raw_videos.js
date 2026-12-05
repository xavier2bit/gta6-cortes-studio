const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const rawDir = path.resolve('cortes terça dia 24/RAW');
const files = fs.readdirSync(rawDir).filter(f => f.endsWith('.mp4'));

console.log('=== INSPEÇÃO DOS NOVOS VÍDEOS RAW ===\n');

for (const f of files) {
  const p = path.join(rawDir, f);
  const probe = JSON.parse(execSync(`ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration,r_frame_rate -of json "${p}"`, { encoding: 'utf8' }));
  const s = probe.streams[0];
  console.log(`${f} -> ${s.width}x${s.height} | ${parseFloat(s.duration).toFixed(1)}s | ${s.r_frame_rate}`);
}
