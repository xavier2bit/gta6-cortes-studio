const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const config = require('../lib/config');
const { buildAssSubtitles } = require('../lib/subtitle_builder');
const { inspectVideoQA, generateContactSheet } = require('../lib/qa_checker');

async function render() {
  console.log('[Render] Starting Model 2 (Stop-The-Scroll) for Detail #35 (Física de Líquidos)...');

  const rawClip = path.resolve('temp/corte_galao_synced.mp4');
  const tempDir = path.resolve('temp');
  const outputVideo = path.resolve('output/corte_1_galao_stop_the_scroll.mp4');
  const durationSec = 18.0;

  // 1. Build ASS Subtitles with word highlighting
  const segments = JSON.parse(fs.readFileSync('temp/galao_segments.json', 'utf8'));
  const assPath = path.join(tempDir, 'subtitles_galao.ass');
  
  // Custom karaoke subtitles
  buildAssSubtitles(segments, 0.0, durationSec, assPath, {
    fontName: 'Bebas Neue',
    fontSize: 78,
    marginV: 400, // Safe zone above native social media action buttons
    baseColor: '&H00FFFFFF&',
    outlineColor: '&H000A0612&',
    outlineWidth: 7
  });

  // 2. High-Impact Editorial Header SVG (Top y=140..340)
  const headerSvgPath = path.join(tempDir, 'header_galao.svg');
  const headerSvg = `<svg width="1080" height="400" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="hookGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#FF2A85"/>
        <stop offset="50%" stop-color="#FF7B00"/>
        <stop offset="100%" stop-color="#00F0FF"/>
      </linearGradient>
      <filter id="cardGlow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.85"/>
      </filter>
    </defs>

    <g filter="url(#cardGlow)" transform="translate(131, 140)">
      <rect width="817" height="190" rx="20" fill="#0C0716" stroke="url(#hookGrad)" stroke-width="2.5"/>
      
      <!-- Breaking Badge -->
      <rect x="25" y="20" width="220" height="34" rx="8" fill="#FF2A85"/>
      <text x="135" y="43" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="900" fill="#FFFFFF" text-anchor="middle">🚨 DETALHE #35 NOVO</text>
      
      <!-- Channel Handle -->
      <text x="790" y="43" font-family="'Segoe UI', Arial, sans-serif" font-size="15" font-weight="bold" fill="#00F0FF" text-anchor="end">@ggnochat</text>

      <!-- Main Headline -->
      <text x="25" y="98" font-family="'Segoe UI', Arial, sans-serif" font-size="32" font-weight="900" fill="#FFFFFF">A FÍSICA DE LÍQUIDOS NO GTA 6!</text>
      
      <!-- Subtitle -->
      <text x="25" y="138" font-family="'Segoe UI', Arial, sans-serif" font-size="19" font-weight="700" fill="#FF7B00">CADA TIRO CRIA UM NOVO VAZAMENTO REALISTA</text>
      <text x="25" y="166" font-family="'Segoe UI', Arial, sans-serif" font-size="13" font-weight="600" fill="#A89BB8">Análise de Detalhes • Gameplay Oficial em 4K</text>
    </g>
  </svg>`;
  fs.writeFileSync(headerSvgPath, headerSvg, 'utf8');

  // 3. Dynamic Visual Callout Pointers SVG (directly on gameplay y=560..1660)
  const calloutSvgPath = path.join(tempDir, 'callouts_galao.svg');
  const calloutSvg = `<svg width="817" height="1100" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pillGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#00F0FF"/>
        <stop offset="100%" stop-color="#FF2A85"/>
      </linearGradient>
      <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>

    <!-- Callout 1: Pointer at the gallon water streams -->
    <g transform="translate(480, 280)" filter="url(#neonGlow)">
      <circle cx="0" cy="0" r="18" fill="none" stroke="#00F0FF" stroke-width="2.5" stroke-dasharray="4,2"/>
      <circle cx="0" cy="0" r="4" fill="#00F0FF"/>
      <line x1="-18" y1="0" x2="-65" y2="0" stroke="#00F0FF" stroke-width="2"/>
      <rect x="-295" y="-18" width="230" height="36" rx="8" fill="#0C0716" fill-opacity="0.9" stroke="#00F0FF" stroke-width="1.5"/>
      <text x="-180" y="6" font-family="'Segoe UI', Arial, sans-serif" font-size="13" font-weight="bold" fill="#00F0FF" text-anchor="middle">💧 ÁGUA DINÂMICA REAL</text>
    </g>

    <!-- Callout 2: Pointer at bullet puncture -->
    <g transform="translate(490, 480)" filter="url(#neonGlow)">
      <circle cx="0" cy="0" r="18" fill="none" stroke="#FF2A85" stroke-width="2.5"/>
      <circle cx="0" cy="0" r="4" fill="#FF2A85"/>
      <line x1="18" y1="0" x2="65" y2="0" stroke="#FF2A85" stroke-width="2"/>
      <rect x="65" y="-18" width="240" height="36" rx="8" fill="#0C0716" fill-opacity="0.9" stroke="#FF2A85" stroke-width="1.5"/>
      <text x="185" y="6" font-family="'Segoe UI', Arial, sans-serif" font-size="13" font-weight="bold" fill="#FFFFFF" text-anchor="middle">🎯 CADA TIRO = NOVO FURO</text>
    </g>

    <!-- Bottom Engagement Pill -->
    <rect x="180" y="1000" width="457" height="50" rx="14" fill="#0E0818" fill-opacity="0.95" stroke="url(#pillGrad)" stroke-width="2"/>
    <text x="408" y="1032" font-family="'Segoe UI', Arial, sans-serif" font-size="18" font-weight="900" fill="#FFFFFF" text-anchor="middle">REPARE NA DIFERENÇA PRO GTA 5! 👀</text>
  </svg>`;
  fs.writeFileSync(calloutSvgPath, calloutSvg, 'utf8');

  // 4. Alpha Frame & Assets
  const framePath = path.resolve('assets/brand/processed/overlay_subtle_dark.png');
  const lofiPath = path.resolve('assets/audio/lofi/lofi_beat.mp3');
  const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const fontsDir = config.paths.fonts.replace(/\\/g, '/').replace(/:/g, '\\:');

  // 5. FFmpeg Command with 80% dominant gameplay, overlays, lofi audio, and EBU R128 loudnorm
  const ffmpegCmd = [
    'ffmpeg -y',
    `-ss 0 -t ${durationSec} -i "${rawClip}"`,
    `-i "${framePath}"`,
    `-i "${calloutSvgPath}"`,
    `-i "${headerSvgPath}"`,
    `-stream_loop -1 -i "${lofiPath}"`,
    `-filter_complex "`,
    `[0:v]crop=iw*0.55:ih*1.0:iw*0.15:0,scale=817:1100:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_large];`,
    `color=c=#0A0612:s=1080x1920:r=60[bg];`,
    `[bg][game_large]overlay=131:560[bg_game];`,
    `[bg_game][2:v]overlay=131:560[game_with_callouts];`,
    `[game_with_callouts][1:v]overlay=0:0[framed];`,
    `[framed][3:v]overlay=0:0[with_header];`,
    `[with_header]subtitles='${escapedAss}':fontsdir='${fontsDir}'[v_out];`,
    `[0:a]volume=1.0[voice];`,
    `[4:a]volume=0.08[lofi];`,
    `[voice][lofi]amix=inputs=2:duration=first:dropout_transition=2[mixed_a];`,
    `[mixed_a]loudnorm=I=-16:TP=-1.0:LRA=11[a_out]`,
    `"`,
    `-map "[v_out]" -map "[a_out]"`,
    `-c:v libx264 -preset fast -crf 19`,
    `-c:a aac -b:a 192k`,
    `-t ${durationSec}`,
    `"${outputVideo}"`
  ].join(' ');

  console.log('[Render] Executing FFmpeg pipeline...');
  const t0 = Date.now();
  execSync(ffmpegCmd, { stdio: 'inherit' });
  const tElapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[Render] Successfully rendered ${outputVideo} in ${tElapsed}s!`);

  // 6. QA Verification
  console.log('[QA] Running QA compliance check...');
  const qaReport = inspectVideoQA(outputVideo, {
    minLoudnessLUFS: -19,
    maxLoudnessLUFS: -14,
    maxTruePeakDBTP: -0.5,
    expectedWidth: 1080,
    expectedHeight: 1920
  });

  console.log(`[QA] Loudness: ${qaReport.audio.integrated_lufs} LUFS (Target: -16)`);
  console.log(`[QA] True Peak: ${qaReport.audio.true_peak_dbtp} dBTP (Target: <= -1.0)`);
  console.log(`[QA] Resolution: ${qaReport.video.width}x${qaReport.video.height} @ ${qaReport.video.fps}fps`);

  // 7. Generate Contact Sheet
  const contactSheet = path.resolve('output/contact_sheet_corte_1.jpg');
  generateContactSheet(outputVideo, contactSheet, { columns: 4, rows: 2 });
  console.log(`[QA] Contact sheet saved to ${contactSheet}`);
}

render().catch(err => {
  console.error('[Render Error]:', err);
  process.exit(1);
});
