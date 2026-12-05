const path = require('path');
const { renderClip } = require('../lib/renderer');
const { spawn } = require('child_process');

async function main() {
  const inputVideo = path.resolve('lives/tO2qUggzukM/trechos/04.mp4');
  const outputVideo = path.resolve('output/preview_momento_04.mp4');

  console.log('Rendering sample clip with Studio Split Screen Template V2...');
  
  await renderClip({
    inputVideoPath: inputVideo,
    model: 'split',
    outputPath: outputVideo,
    clipStartSec: 8,
    clipDurationSec: 6,
    hookText: 'PRIMEIRO ASSALTO NO GTA 6',
    badgeText: 'GG NO CHAT',
    channelTag: '@ggnochat',
    // Felipe Neto coordinates on right side of 1280x720:
    facecamCrop: { x: 0.67, y: 0.10, w: 0.33, h: 0.62 },
    // Gameplay coordinates centered on Lucia & Cashier (x=100..880):
    gameplayCrop: { x: 0.078, y: 0.0, w: 0.61, h: 1.0 },
    framePreset: 'no_frame',
    subtitles: [
      {
        words: [
          { word: 'ATENÇÃO!', startMs: 8500, endMs: 9500 },
          { word: 'ISSO', startMs: 9600, endMs: 10100 },
          { word: 'É', startMs: 10100, endMs: 10400 },
          { word: 'UM', startMs: 10400, endMs: 10800 },
          { word: 'ASSALTO!', startMs: 10800, endMs: 12500 }
        ]
      }
    ]
  });

  console.log('Render finished! Extracting preview frames...');

  // Extract preview frame at 3.2 seconds (when 'ASSALTO!' is highlighted)
  const previewJpg = path.resolve('output/preview_momento_04.jpg');
  const proc = spawn('ffmpeg', [
    '-y',
    '-ss', '3.2',
    '-i', outputVideo,
    '-vframes', '1',
    '-q:v', '2',
    previewJpg
  ]);

  proc.on('close', (code) => {
    if (code === 0) {
      console.log('Preview image generated at:', previewJpg);
    } else {
      console.error('Failed to extract frame');
    }
  });
}

main().catch(console.error);
