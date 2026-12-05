const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { generateViralAss } = require('../lib/viral_subtitle_engine');

const origDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS";
const cleanDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\cortes_precisos";
const exportDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS";
const approvedDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\03_CORTES_APROVADOS";
const metaDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\06_METADADOS";
const tempDir = "F:\\GTA 6 CORTES\\temp";

const headerPill = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\header_pill_clean.png";
const dividerPng = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\divider_ggnochat_center.png";

function runCmd(cmd, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { windowsHide: true });
    let stderr = '';
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      if (code === 0) resolve(true);
      else reject(new Error(`Failed code ${code}: ${stderr.slice(-600)}`));
    });
  });
}

async function fixTwo() {
  // 1. Re-trim 08 com precisão para começar exatamente no mergulho do CaseOh (14.8s)
  const cut08Clean = path.join(cleanDir, "08_caseoh_tubarao_clean.mp4");
  execSync(`ffmpeg -y -ss 00:14.8 -to 00:21.8 -i "${path.join(origDir, '08_glitch_raw.mp4')}" -c:v libx264 -preset veryfast -crf 18 -c:a aac -b:a 192k "${cut08Clean}"`, { stdio: 'ignore' });
  console.log("✅ 08_caseoh_tubarao_clean re-cortado (sem posto e sem estática)");

  // Itens para re-renderizar
  const items = [
    {
      id: "08",
      slug: "08_caseoh_tubarao_clean",
      raw: cut08Clean,
      layout: "split",
      camCrop: "crop=440:340:0:210,scale=1080:690:flags=lanczos",
      gameCrop: "crop=860:1080:750:0,scale=1080:1230:flags=lanczos",
      duration: 7.0,
      rate: "+30%",
      titulo: "O CASEOH MERGULHOU COM TUBARÃO E ENTROU EM CHOQUE 🦈😱",
      hook: "CASEOH MERGULHOU COM TUBARÃO! 🦈😱",
      voz: "O CaseOh foi fazer mergulho no oceano do GTA 6, brotou tubarão do fundo do mar e ele travou de boca aberta no terror total!",
      punchText: "😱 TRAVOU NO TERROR!",
      punchStart: 4.5,
      punchEnd: 6.8,
      lines: [
        { start: 0.2, end: 2.8, text: "O CASEOH FOI FAZER MERGULHO NO GTA 6...", highlight: "MERGULHO NO GTA 6" },
        { start: 2.8, end: 4.8, text: "BROTOU TUBARÃO NO FUNDO DO MAR! 🦈", highlight: "BROTOU TUBARÃO" },
        { start: 4.8, end: 6.8, text: "E ELE TRAVOU DE BOCA ABERTA NO TERROR! 😱", highlight: "TERROR TOTAL" }
      ],
      desc: "CaseOh foi mergulhar com cilindro no oceano de Leonida e quase teve um infarto com os tubarões. @ggnochat",
      hashtags: "#gta6 #caseoh #tubarao #terror #caseohclips #shorts #reels #tiktok"
    },
    {
      id: "10",
      slug: "10_speed_fogo_clean",
      raw: path.join(cleanDir, "10_speed_fogo_clean.mp4"),
      layout: "split",
      camCrop: "crop=480:400:0:580,scale=1080:690:flags=lanczos",
      gameCrop: "crop=948:1080:450:0,scale=1080:1230:flags=lanczos",
      duration: 16.8,
      rate: "+20%",
      titulo: "O SPEED EM PÂNICO COM O CARRO PEGANDO FOGO NO GTA 6 🔥😱",
      hook: "O SPEED EM PÂNICO TOTAL! 🔥😱",
      voz: "A mulher de vestido de tigre olhando a maior tragédia em Vice City: o carro pegando fogo e o motorista virando tocha humana! E o Speed na câmera entrando em surto e pânico total ao vivo!",
      punchText: "🔥 O MOTORISTA PEGANDO FOGO!",
      punchStart: 9.0,
      punchEnd: 16.2,
      lines: [
        { start: 0.3, end: 4.5, text: "A MULHER OLHANDO A MAIOR TRAGÉDIA DE VICE CITY...", highlight: "MAIOR TRAGÉDIA" },
        { start: 4.5, end: 9.2, text: "O CARRO EM CHAMAS E O MOTORISTA PEGANDO FOGO! 🔥", highlight: "PEGANDO FOGO" },
        { start: 9.2, end: 16.2, text: "E O SPEED NA CÂMERA ENTRANDO EM SURTO TOTAL AO VIVO! 😱", highlight: "SURTO TOTAL" }
      ],
      desc: "Carro em chamas na rua com o motorista em fogo enquanto a mulher assiste impassível e o IShowSpeed surta na live. @ggnochat",
      hashtags: "#gta6 #ishowspeed #speedclips #gtavimemes #fogo #humorgamer #shorts #tiktok"
    }
  ];

  for (const item of items) {
    const ttsMp3 = path.join(tempDir, `exact_tts_${item.id}.mp3`);
    execSync(`edge-tts --voice "pt-BR-AntonioNeural" --rate="${item.rate}" --text "${item.voz}" --write-media "${ttsMp3}"`);
    
    const assPath = path.join(tempDir, `exact_sub_${item.id}.ass`);
    generateViralAss({
      outputPath: assPath,
      layout: item.layout,
      hookText: item.hook,
      lines: item.lines,
      punch: {
        start: item.punchStart,
        end: item.punchEnd,
        text: item.punchText
      },
      duration: item.duration
    });
    const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');

    const filterComplex = `[0:v]${item.camCrop}[cam]; ` +
                          `[0:v]${item.gameCrop}[game]; ` +
                          `[cam][game]vstack=inputs=2[stacked]; ` +
                          `[stacked][2:v]overlay=0:670[div]; ` +
                          `[div][3:v]overlay=35:35[branded]; ` +
                          `[branded]ass='${escapedAss}'[outv]; ` +
                          `[0:a]volume=0.35[gameplay_a]; ` +
                          `[1:a]volume=1.45[voice_a]; ` +
                          `[gameplay_a][voice_a]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.5:LRA=11[outa]`;

    const outMp4 = path.join(exportDir, `${item.slug}.mp4`);
    const approvedMp4 = path.join(approvedDir, `${item.slug}.mp4`);

    await runCmd('ffmpeg', [
      '-y',
      '-i', item.raw,
      '-i', ttsMp3,
      '-i', dividerPng,
      '-i', headerPill,
      '-filter_complex', filterComplex,
      '-map', '[outv]',
      '-map', '[outa]',
      '-t', String(item.duration),
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '19',
      '-c:a', 'aac',
      '-b:a', '192k',
      outMp4
    ]);
    fs.copyFileSync(outMp4, approvedMp4);
    console.log(`✅ [${item.id}] Re-renderizado com crop corrigido: ${item.slug}.mp4`);
  }
}

fixTwo().catch(console.error);
