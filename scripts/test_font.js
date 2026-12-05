const fs = require('fs');
const sharp = require('sharp');
const path = require('path');

const bebasBuf = fs.readFileSync('F:\\GTA 6 CORTES\\assets\\fonts\\BebasNeue-Regular.ttf').toString('base64');
const pricedownBuf = fs.readFileSync('F:\\GTA 6 CORTES\\assets\\fonts\\pricedown.otf').toString('base64');
const antonBuf = fs.readFileSync('F:\\GTA 6 CORTES\\assets\\fonts\\Anton-Regular.ttf').toString('base64');

const svg = `
<svg width="1080" height="300" xmlns="http://www.w3.org/2000/svg">
  <style>
    @font-face {
      font-family: 'BebasNeue';
      src: url('data:font/ttf;base64,${bebasBuf}') format('truetype');
    }
    @font-face {
      font-family: 'Pricedown';
      src: url('data:font/otf;base64,${pricedownBuf}') format('opentype');
    }
    @font-face {
      font-family: 'Anton';
      src: url('data:font/ttf;base64,${antonBuf}') format('truetype');
    }
  </style>
  <rect width="1080" height="300" fill="#0A0612"/>
  <text x="540" y="70" font-family="Pricedown" font-size="52" fill="#FF2A85" text-anchor="middle">GRAND THEFT AUTO VI</text>
  <text x="540" y="160" font-family="BebasNeue" font-size="64" fill="#00F0FF" text-anchor="middle">SUBIU NO GUINDASTE E DEU RUIM! 💀</text>
  <text x="540" y="240" font-family="Anton" font-size="44" fill="#FFD60A" text-anchor="middle">QUEDA LIVRE DE 500M EM VICE CITY</text>
</svg>
`;

sharp(Buffer.from(svg))
  .png()
  .toFile('F:\\GTA 6 CORTES\\temp\\test_fonts_render.png')
  .then(() => console.log('FONTS RENDERED SUCCESSFULLY'))
  .catch(err => console.error(err));
