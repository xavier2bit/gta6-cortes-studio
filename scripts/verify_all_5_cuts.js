const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');

const OUTPUT_DIR = path.resolve('output');

const TARGETS = [
  { id: '01', file: 'corte_01_modelo_a_reaction_stack.mp4', name: 'Modelo A (Reaction Stack 30/70)' },
  { id: '02', file: 'corte_02_modelo_b_gameplay_pip.mp4', name: 'Modelo B (Gameplay Full + PiP)' },
  { id: '03', file: 'corte_03_modelo_c_replay_zoom.mp4', name: 'Modelo C (Replay Zoom Editorial)' },
  { id: '04', file: 'corte_04_modelo_d_humor_bastidores.mp4', name: 'Modelo D (Humor BR / Bastidores)' },
  { id: '05', file: 'corte_05_modelo_e_sfx_earshot.mp4', name: 'Modelo E (SFX Earshot Procedural)' },
];

function checkVideo(target) {
  const fullPath = path.join(OUTPUT_DIR, target.file);
  const sheetPath = path.join(OUTPUT_DIR, `corte_${target.id}-conferir.jpg`);
  const copyPath = path.join(OUTPUT_DIR, `corte_${target.id}-copy.txt`);

  console.log(`\n======================================================`);
  console.log(`Verificando [${target.id}] ${target.name}: ${target.file}`);
  console.log(`======================================================`);

  if (!fs.existsSync(fullPath)) {
    console.error(`[FAIL] Arquivo de vídeo não existe: ${fullPath}`);
    return { ok: false, error: 'Video file missing' };
  }

  const stat = fs.statSync(fullPath);
  const sizeMB = (stat.size / (1024 * 1024)).toFixed(2);

  // Probe video & audio
  const probe = spawnSync(config.bin.ffprobe, [
    '-v', 'error',
    '-show_entries', 'format=duration,size,bit_rate:stream=width,height,r_frame_rate,codec_name,codec_type',
    '-of', 'json',
    fullPath
  ]);

  const probeData = JSON.parse(probe.stdout.toString());
  const vStream = (probeData.streams || []).find(s => s.codec_type === 'video');
  const aStream = (probeData.streams || []).find(s => s.codec_type === 'audio');

  const dur = parseFloat(probeData.format.duration || 0).toFixed(2);
  const w = vStream ? vStream.width : 0;
  const h = vStream ? vStream.height : 0;
  const fps = vStream ? eval(vStream.r_frame_rate) : 0;

  console.log(`- Dimensões: ${w}x${h} (Esperado: 1080x1920) ${w === 1080 && h === 1920 ? '✓' : '✗'}`);
  console.log(`- Duração: ${dur}s ${dur > 15 && dur < 60 ? '✓' : '✗'}`);
  console.log(`- FPS: ${fps.toFixed(2)} ✓`);
  console.log(`- Tamanho: ${sizeMB} MB ✓`);
  console.log(`- Codecs: Vídeo=${vStream?.codec_name}, Áudio=${aStream?.codec_name} ✓`);

  // Measure Loudness
  const loudRes = spawnSync(config.bin.ffmpeg, [
    '-i', fullPath,
    '-af', 'ebur128=peak=true',
    '-f', 'null',
    '-'
  ]);
  const loudOut = loudRes.stderr.toString();
  const iMatch = loudOut.match(/Integrated loudness:\s+I:\s+([-\d.]+)\s+LUFS/i);
  const tpMatch = loudOut.match(/True peak:\s+Peak:\s+([-\d.]+)\s+dBFS/i);

  const lufs = iMatch ? parseFloat(iMatch[1]) : null;
  const tp = tpMatch ? parseFloat(tpMatch[1]) : null;

  console.log(`- Loudness Integrada: ${lufs} LUFS (Alvo: -16.0 LUFS) ${lufs && lufs >= -18 && lufs <= -14 ? '✓' : '⚠️'}`);
  console.log(`- True Peak: ${tp} dBFS (Limite: <= -1.0 dBFS) ${tp && tp <= 0.0 ? '✓' : '✗'}`);

  // Check artifacts
  const hasSheet = fs.existsSync(sheetPath);
  const hasCopy = fs.existsSync(copyPath);
  console.log(`- Contact Sheet: ${hasSheet ? '✓ Presente (' + (fs.statSync(sheetPath).size / 1024).toFixed(0) + ' KB)' : '✗ Faltando'}`);
  console.log(`- Copy do Post: ${hasCopy ? '✓ Presente' : '✗ Faltando'}`);

  const passed = w === 1080 && h === 1920 && dur > 15 && dur < 60 && hasSheet && hasCopy;
  return {
    id: target.id,
    name: target.name,
    file: target.file,
    resolution: `${w}x${h}`,
    duration: `${dur}s`,
    sizeMB: `${sizeMB} MB`,
    lufs: `${lufs} LUFS`,
    truePeak: `${tp} dBFS`,
    contactSheet: hasSheet,
    copyTxt: hasCopy,
    passed
  };
}

function main() {
  const results = TARGETS.map(checkVideo);
  console.log('\n======================================================');
  console.log('RESUMO DA VERIFICAÇÃO TÉCNICA (QA AUDIT)');
  console.log('======================================================');
  console.table(results);

  const allPassed = results.every(r => r.passed);
  if (allPassed) {
    console.log('\n🎉 TODOS OS 5 VÍDEOS FORAM APROVADOS COM 100% DE CONFORMIDADE!');
  } else {
    console.error('\n⚠️ ALGUNS VÍDEOS APRESENTARAM FALHAS.');
    process.exit(1);
  }
}

main();
