const fs = require('fs');
const { spawnSync } = require('child_process');

const svg1 = `<svg width="1080" height="120" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF2A85"/>
      <stop offset="50%" stop-color="#FFD60A"/>
      <stop offset="100%" stop-color="#00F0FF"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000000" flood-opacity="0.85"/>
    </filter>
  </defs>
  <g filter="url(#shadow)">
    <rect x="90" y="10" width="900" height="95" rx="22" fill="#0B0716" fill-opacity="0.94" stroke="url(#grad)" stroke-width="3.5"/>
    <text x="540" y="73" font-family="Montserrat, Impact, Arial Black, sans-serif" font-weight="900" font-size="44" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">E O SPEED que DELETOU SEU SAVE 😱</text>
  </g>
</svg>`;
fs.writeFileSync('temp/label_test1.svg', svg1, 'utf8');

spawnSync('ffmpeg', ['-y', '-i', 'temp/label_test1.svg', 'temp/label_test1.png'], { stdio: 'inherit' });

spawnSync('ffmpeg', [
  '-y',
  '-i', 'temp/corte16_frame10.jpg',
  '-i', 'temp/label_test1.png',
  '-filter_complex', '[0:v][1:v]overlay=0:395',
  'temp/frame_with_label1.jpg'
], { stdio: 'inherit' });

console.log('Done test label 1!');
