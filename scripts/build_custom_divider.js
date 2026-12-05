const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function createDivider() {
  const w = 1080;
  const h = 90;
  const logoPath = path.resolve('assets/brand/processed/avatar_gg_circle_128.png');
  const outPath = path.resolve('assets/brand/processed/divider_ggnochat_center.png');

  // Resize logo to 86x86
  const logoBuf = await sharp(logoPath).resize(86, 86).toBuffer();

  const svgLine = `
  <svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="neon" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#FF2A85" />
        <stop offset="30%" stop-color="#FF7B00" />
        <stop offset="50%" stop-color="#FFFFFF" />
        <stop offset="70%" stop-color="#A000FF" />
        <stop offset="100%" stop-color="#00F0FF" />
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <!-- Background glow lines -->
    <rect x="0" y="42" width="${w}" height="6" fill="url(#neon)" filter="url(#glow)"/>
    <rect x="0" y="44" width="${w}" height="2" fill="#FFFFFF"/>

    <!-- Central circle badge backing -->
    <circle cx="540" cy="45" r="48" fill="#0C0714" stroke="url(#neon)" stroke-width="3" filter="url(#glow)"/>
  </svg>
  `;

  const svgBuf = Buffer.from(svgLine);

  await sharp(svgBuf)
    .composite([
      {
        input: logoBuf,
        top: 2,
        left: 497
      }
    ])
    .png()
    .toFile(outPath);

  console.log('Saved custom divider with GG NO CHAT logo to:', outPath);
}

createDivider().catch(err => {
  console.error(err);
  process.exit(1);
});
