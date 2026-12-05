const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

async function renderCut01() {
  const inputVideo = 'F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\01_guindaste_raw.mp4';
  const outVideo = 'F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS\\01_guindaste_lucia_queda.mp4';
  const dividerPng = 'F:\\GTA 6 CORTES\\assets\\brand\\processed\\divider_ggnochat_center.png';
  const tempDir = 'F:\\GTA 6 CORTES\\temp';
  fs.mkdirSync(tempDir, { recursive: true });

  // 1. Generate Hook Top SVG with sharp
  const hookSvgPath = path.join(tempDir, 'hook_cut01.png');
  const hookSvg = `
  <svg width="1080" height="150" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="neon" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#FF2A85" />
        <stop offset="40%" stop-color="#FF7B00" />
        <stop offset="80%" stop-color="#A000FF" />
        <stop offset="100%" stop-color="#00F0FF" />
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="6" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <g filter="url(#glow)">
      <!-- Background banner -->
      <rect x="40" y="20" width="1000" height="100" rx="24" fill="#0A0614" fill-opacity="0.94" stroke="url(#neon)" stroke-width="3"/>
      <!-- GTA VI Pink tag -->
      <rect x="60" y="36" width="130" height="68" rx="14" fill="#FF2A85" />
      <text x="125" y="82" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="28" fill="#FFFFFF" text-anchor="middle">GTA VI</text>
      <!-- Main Hook text -->
      <text x="590" y="83" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="31" fill="#FFFFFF" text-anchor="middle">SUBIU NO GUINDASTE E DEU RUIM! 💀</text>
    </g>
  </svg>
  `;
  await sharp(Buffer.from(hookSvg)).png().toFile(hookSvgPath);

  // 2. Subtitle overlay at bottom (safe zone y=1680)
  const subSvgPath = path.join(tempDir, 'sub_cut01.png');
  const subSvg = `
  <svg width="1080" height="140" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="shadow">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.9"/>
      </filter>
    </defs>
    <g filter="url(#shadow)">
      <rect x="140" y="20" width="800" height="90" rx="20" fill="#0C0714" fill-opacity="0.85" stroke="#FFD60A" stroke-width="2"/>
      <text x="540" y="78" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="34" fill="#FFD60A" text-anchor="middle">QUEDA LIVRE DE 500M EM VICE CITY!</text>
    </g>
  </svg>
  `;
  await sharp(Buffer.from(subSvg)).png().toFile(subSvgPath);

  // 3. Build FFmpeg filter
  // Webcam is: x=0, y=470, w=385, h=242 cropped to fill 1080x690 perfectly without any game scene!
  // Gameplay is x=520, y=0, w=948, h=1080 scaled to 1080x1230!
  // eof_action=repeat on all overlay filters for static images!
  const filter = [
    `[0:v]crop=385:242:0:484,scale=1080:690:flags=lanczos[cam]`,
    `[0:v]crop=948:1080:520:0,scale=1080:1230:flags=lanczos[game]`,
    `color=c=#0A0612:s=1080x1920:r=60[bg]`,
    `[bg][cam]overlay=0:0[bg_cam]`,
    `[bg_cam][game]overlay=0:690[composed]`,
    `[composed][1:v]overlay=0:645:eof_action=repeat[with_divider]`,   // Divider with GG NO CHAT logo in center
    `[with_divider][2:v]overlay=0:0:eof_action=repeat[with_hook]`,    // Top hook banner
    `[with_hook][3:v]overlay=0:1680:eof_action=repeat[v_out]`         // Bottom subtitle
  ].join(';');

  const args = [
    '-y',
    '-i', inputVideo,
    '-i', dividerPng,
    '-i', hookSvgPath,
    '-i', subSvgPath,
    '-filter_complex', filter,
    '-map', '[v_out]',
    '-map', '0:a',
    '-t', '22',
    '-af', 'loudnorm=I=-16:TP=-1.0:LRA=11',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '18',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-r', '60',
    '-movflags', '+faststart',
    outVideo
  ];

  console.log('Iniciando renderização com eof_action=repeat...');
  const ff = spawn('ffmpeg', args);
  let stderr = '';
  ff.stderr.on('data', d => { stderr += d.toString(); });
  ff.on('close', code => {
    if (code === 0) {
      console.log('✅ Renderizado com perfeição:', outVideo);
    } else {
      console.error('❌ Erro FFmpeg:', stderr.slice(-600));
    }
  });
}

renderCut01().catch(console.error);
