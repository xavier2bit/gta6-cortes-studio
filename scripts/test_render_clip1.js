const path = require('path');
const { renderClip } = require('../lib/renderer');

async function test() {
  const inputVideo = 'F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS\\01_guindaste_raw.mp4';
  const outVideo = 'F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS\\01_guindaste_lucia_queda.mp4';

  console.log('Iniciando renderClip para Corte 01...');
  await renderClip({
    inputVideoPath: inputVideo,
    model: 'split',
    outputPath: outVideo,
    clipStartSec: 0,
    clipDurationSec: 22,
    hookText: 'QUEDA LIVRE NO TOPO DE VICE CITY 💀',
    badgeText: 'GTA 6',
    channelTag: '@ggnochat',
    framePreset: 'no_frame',
    facecamCrop: { x: 0.0, y: 0.35, w: 0.28, h: 0.40 },
    gameplayCrop: { x: 0.28, y: 0.0, w: 0.60, h: 1.0 },
    subtitles: [
      {
        start: 0,
        end: 22,
        words: [
          { word: "O", startMs: 500, endMs: 800 },
          { word: "CARA", startMs: 800, endMs: 1200 },
          { word: "SUBIU", startMs: 1200, endMs: 1600 },
          { word: "NO", startMs: 1600, endMs: 1900 },
          { word: "GUINDASTE", startMs: 1900, endMs: 2700 },
          { word: "E", startMs: 2700, endMs: 2900 },
          { word: "CAIU", startMs: 2900, endMs: 3600 }
        ]
      }
    ]
  });

  console.log('Finalizado com sucesso:', outVideo);
}

test().catch(err => {
  console.error('ERRO:', err);
  process.exit(1);
});
