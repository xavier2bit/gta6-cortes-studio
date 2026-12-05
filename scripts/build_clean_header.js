const fs = require('fs');
const sharp = require('sharp');
const path = require('path');

const brandDir = 'F:\\GTA 6 CORTES\\assets\\brand\\processed';
const logoCircle = path.join(brandDir, 'avatar_gg_circle_128.png');
const outPill = path.join(brandDir, 'header_pill_clean.png');

async function buildCleanHeader() {
  const w = 310;
  const h = 54;

  const logoBuf = await sharp(logoCircle).resize(38, 38).toBuffer();

  const svg = `
  <svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pillBorder" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#FF2A85" />
        <stop offset="50%" stop-color="#9A00FF" />
        <stop offset="100%" stop-color="#00F0FF" />
      </linearGradient>
      <filter id="subtleGlow">
        <feGaussianBlur stdDeviation="2.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <g filter="url(#subtleGlow)">
      <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="27" fill="#0A0612" fill-opacity="0.90" stroke="url(#pillBorder)" stroke-width="1.8"/>
      <text x="56" y="34" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="17" fill="#FFFFFF" letter-spacing="1">GG NO CHAT</text>
      <circle cx="198" cy="28.5" r="3" fill="#FF2A85"/>
      <text x="214" y="34" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="16" fill="#00F0FF" letter-spacing="0.8">GTA VI</text>
    </g>
  </svg>
  `;

  await sharp(Buffer.from(svg))
    .composite([{ input: logoBuf, top: 8, left: 8 }])
    .png()
    .toFile(outPill);

  console.log('Compact Clean Header Pill built at:', outPill);
}

buildCleanHeader().catch(console.error);
