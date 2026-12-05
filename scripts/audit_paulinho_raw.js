const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rawDir = path.resolve('50_CORTES_PAULINHO/RAW');
if (!fs.existsSync(rawDir)) {
  console.error("RAW dir does not exist");
  process.exit(1);
}

const files = fs.readdirSync(rawDir).filter(f => f.endsWith('.mp4'));
console.log(`Encontrados ${files.length} arquivos em ${rawDir}:\n`);

const results = [];

for (const f of files) {
  const p = path.join(rawDir, f);
  try {
    const probe = execSync(`ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,duration,codec_name -of json "${p}"`, { encoding: 'utf8' });
    const probeA = execSync(`ffprobe -v error -select_streams a:0 -show_entries stream=sample_rate,channels,codec_name -of json "${p}"`, { encoding: 'utf8' });
    
    const vStream = JSON.parse(probe).streams[0] || {};
    const aStream = JSON.parse(probeA).streams[0] || {};
    
    const isVertical = vStream.height > vStream.width;
    const is1080x1920 = vStream.width === 1080 && vStream.height === 1920;
    const is720x1280 = vStream.width === 720 && vStream.height === 1280;

    results.push({
      file: f,
      video: `${vStream.width}x${vStream.height} (${vStream.r_frame_rate} fps, ${vStream.codec_name})`,
      audio: `${aStream.sample_rate || 'N/A'}Hz, ${aStream.channels || 'N/A'}ch (${aStream.codec_name || 'N/A'})`,
      duration: parseFloat(vStream.duration || 0).toFixed(1) + 's',
      isVertical,
      is1080x1920
    });
  } catch (err) {
    results.push({ file: f, error: err.message });
  }
}

console.table(results);
