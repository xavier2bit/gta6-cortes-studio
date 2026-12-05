const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const svgTopBottom = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#08040F" />
      <stop offset="100%" stop-color="#120B1F" />
    </linearGradient>
    <linearGradient id="neonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF2A85" />
      <stop offset="50%" stop-color="#FF7B00" />
      <stop offset="100%" stop-color="#00F0FF" />
    </linearGradient>
  </defs>

  <!-- Top bar background -->
  <rect x="0" y="0" width="1080" height="371" fill="url(#bgGrad)" />

  <!-- Headline in top bar -->
  <text x="540" y="180" font-family="Bebas Neue, sans-serif" font-size="58" font-weight="bold" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">ASSALTARAM A LOJA COM UMA BANANA NO GTA 6?!</text>
  <text x="540" y="250" font-family="Bebas Neue, sans-serif" font-size="44" fill="#FFD700" text-anchor="middle" letter-spacing="2">O ATENDENTE NÃO ACREDITOU! 🍌🏪</text>

  <!-- Neon divider top -->
  <rect x="0" y="368" width="1080" height="4" fill="url(#neonGrad)" />

  <!-- Neon divider bottom -->
  <rect x="0" y="978" width="1080" height="4" fill="url(#neonGrad)" />

  <!-- Bottom bar background -->
  <rect x="0" y="980" width="1080" height="370" fill="url(#bgGrad)" />

  <!-- CTA Box in bottom bar -->
  <rect x="60" y="1030" width="960" height="260" rx="24" fill="#181028" stroke="url(#neonGrad)" stroke-width="2" />

  <!-- Badge -->
  <rect x="90" y="1060" width="280" height="44" rx="12" fill="#FF2A85" />
  <text x="230" y="1091" font-family="Bebas Neue, sans-serif" font-size="28" font-weight="bold" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">💬 DEBATE GG NO CHAT</text>

  <!-- CTA question -->
  <text x="540" y="1170" font-family="Bebas Neue, sans-serif" font-size="52" fill="#FFFFFF" text-anchor="middle">SE VOCÊ FOSSE O CAIXA...</text>
  <text x="540" y="1235" font-family="Bebas Neue, sans-serif" font-size="48" fill="#00F0FF" text-anchor="middle">ENTREGAVA A GRANA OU IA PRA CIMA? 👇</text>
</svg>`;

fs.mkdirSync('temp/feed_prototype', { recursive: true });
fs.writeFileSync('temp/feed_prototype/feed_overlay.svg', svgTopBottom, 'utf8');

const res = spawnSync('ffmpeg', [
  '-y',
  '-loop', '1', '-i', 'temp/inspect/banana_zoom_16.jpg',
  '-i', 'assets/brand/processed/header_pill_clean.png',
  '-i', 'temp/feed_prototype/feed_overlay.svg',
  '-filter_complex', `
    color=c=#08040F:s=1080x1350:d=1[bg];
    [0:v]scale=1080:608:flags=lanczos[game];
    [bg][game]overlay=0:371[with_game];
    [with_game][2:v]overlay=0:0[with_svg];
    [with_svg][1:v]overlay=(W-w)/2:35[out]
  `,
  '-map', '[out]',
  '-frames:v', '1',
  'temp/feed_prototype/banana_feed_4x5_preview.jpg'
], { stdio: 'inherit' });

console.log('Finished 4:5 preview render!');
