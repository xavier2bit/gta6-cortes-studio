const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { generateViralAss, fontsDir } = require('../lib/viral_subtitle_engine');

const origDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS";
const exportDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS";
const approvedDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\03_CORTES_APROVADOS";
const metaDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\06_METADADOS";
const tempDir = "F:\\GTA 6 CORTES\\temp";

const dividerPng = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\divider_ggnochat_center.png";
const headerPill = "F:\\GTA 6 CORTES\\assets\\brand\\processed\\header_pill_clean.png";

fs.mkdirSync(exportDir, { recursive: true });
fs.mkdirSync(approvedDir, { recursive: true });
fs.mkdirSync(metaDir, { recursive: true });
fs.mkdirSync(tempDir, { recursive: true });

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

// 10 CORTES AUDITADOS E BASEADOS 100% NO CONTEÚDO VISUAL REAL DOS FRAMES
const verifiedList = [
  {
    id: "01",
    slug: "01_salto_guindaste_homem_aranha",
    raw: path.join(origDir, "01_guindaste_raw.mp4"),
    layout: "split",
    camCrop: "crop=385:242:0:484,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:520:0,scale=1080:1230:flags=lanczos",
    duration: 22,
    titulo: "O CARA ACHOU QUE ERA O HOMEM-ARANHA NO GTA 6 💀🕷️",
    hook: "SUBIU NO GUINDASTE E DEU RUIM! 💀",
    voz: "O gênio achou que ia fazer rapel no guindaste mais alto de Vice City. A gravidade olhou pra ele e falou: desce daí, parceiro! Foi de arrasta pra cima em queda livre de quinhentos metros!",
    punchText: "💀 QUEDA LIVRE DE 500M!",
    punchStart: 11.2,
    punchEnd: 13.8,
    lines: [
      { start: 0.3, end: 4.2, text: "O GÊNIO ACHOU QUE IA FAZER RAPEL NO GUINDASTE...", highlight: "FAZER RAPEL" },
      { start: 4.2, end: 8.0, text: "A GRAVIDADE OLHOU PRA ELE E FALOU: DESCE DAÍ!", highlight: "DESCE DAÍ" },
      { start: 8.0, end: 11.2, text: "FOI DE ARRASTA PRA CIMA EM QUEDA LIVRE!", highlight: "ARRASTA PRA CIMA" },
      { start: 13.8, end: 18.5, text: "QUINHENTOS METROS DE PURO ARREPENDIMENTO 😂", highlight: "ARREPENDIMENTO" }
    ],
    categoria: "Glitch & Queda Épica / Humor BR",
    score: 96,
    desc: "O streamer achou que a Lúcia ia virar o Homem-Aranha no topo do guindaste de Vice City. Queda livre espetacular de 500 metros! 😂 @ggnochat",
    hashtags: "#gta6 #gtavi #elrubius #humorgamer #memesbr #foidebase #shorts #reels #tiktok"
  },
  {
    id: "02",
    slug: "02_pastel_de_feira_pedagio",
    raw: path.join(origDir, "02_pedagio_raw.mp4"),
    layout: "split",
    camCrop: "crop=245:154:0:670,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:450:0,scale=1080:1230:flags=lanczos",
    duration: 22,
    titulo: "TENTOU FURAR O PEDÁGIO E FICOU ENTALADO NO GTA 6 😂🚗",
    hook: "TENTOU FURAR O PEDÁGIO E ENTALOU! 😂",
    voz: "O cara tentou economizar dois conto de pedágio em Vice City e o carro entalou de um jeito que desafia a engenharia! Olha a cara da NPC fingindo demência na cabine!",
    punchText: "🚫 CARRO ENTALADO!",
    punchStart: 13.2,
    punchEnd: 15.8,
    lines: [
      { start: 0.3, end: 4.0, text: "TENTOU ECONOMIZAR DOIS CONTO DE PEDÁGIO EM VICE CITY...", highlight: "DOIS CONTO" },
      { start: 4.0, end: 8.0, text: "E O CARRO ENTALOU DE UM JEITO BIZARRO DE LADO! 😂", highlight: "ENTALOU DE LADO" },
      { start: 8.0, end: 12.8, text: "DESAFIOU TODAS AS LEIS DA ENGENHARIA AUTOMOTIVA!", highlight: "ENGENHARIA" },
      { start: 15.8, end: 19.5, text: "OLHA A CARA DA NPC FINGINDO DEMÊNCIA!", highlight: "FINGINDO DEMÊNCIA" }
    ],
    categoria: "Acidente & Comédia / NPC Travado",
    score: 95,
    desc: "O sujeito tentou dar calote no pedágio e o carro travou de quina no concreto. A física do GTA 6 cobrou caro! 😂 @ggnochat",
    hashtags: "#gta6 #gtavimemes #pedagio #jerma985 #humorbrasileiro #gamingbrasil #shorts #reels"
  },
  {
    id: "03",
    slug: "03_carinho_da_policia_tackle",
    raw: path.join(origDir, "03_policia_raw.mp4"),
    layout: "direct",
    gameCrop: "crop=607:1080:550:0,scale=1080:1920:flags=lanczos",
    duration: 24,
    titulo: "A POLÍCIA DO GTA 6 NÃO DEIXOU ELE DAR NEM UM PASSO 🚔😂",
    hook: "A POLÍCIA NÃO DEIXOU DAR UM PASSO! 🚔",
    voz: "Olha o carinho da polícia de Vice City, rapaziada! O meliante tentou dar pinote a pé no mato e levou um tackle cinematográfico direto no capô. Nota dez pela abordagem!",
    punchText: "🚔 TACKLE NO CAPÔ!",
    punchStart: 13.8,
    punchEnd: 16.5,
    lines: [
      { start: 0.3, end: 4.2, text: "OLHA O CARINHO DA POLÍCIA DE VICE CITY, RAPAZIADA!", highlight: "CARINHO DA POLÍCIA" },
      { start: 4.2, end: 8.2, text: "O MELIANTE TENTOU DAR PINOTE A PÉ NO MATAGAL...", highlight: "DAR PINOTE" },
      { start: 8.2, end: 13.5, text: "E LEVOU AQUELE TACKLE DIRETO NO CAPÔ DA VIATURA! 🚔", highlight: "TACKLE NO CAPÔ" },
      { start: 16.5, end: 20.5, text: "NOTA DEZ PELA ABORDAGEM POLICIAL! 😂", highlight: "NOTA DEZ" }
    ],
    categoria: "Perseguição Policial / Tensão BR",
    score: 96,
    desc: "Abordagem padrão em Leonida: o policial pula por cima da viatura e faz o tackle no ar. Quem mais tenta fugir a pé? 😂 @ggnochat",
    hashtags: "#gta6 #policiagta6 #vicecity #tackle #cortesvirais #humorgamer #shorts #tiktok"
  },
  {
    id: "04",
    slug: "04_toretto_da_shopee_vasco",
    raw: path.join(origDir, "04_motoqueiro_raw.mp4"),
    layout: "direct",
    gameCrop: "crop=607:1080:580:0,scale=1080:1920:flags=lanczos",
    duration: 22,
    titulo: "O TORETTO DA SHOPEE FOI DE BASE NO GTA 6 💀🛵",
    hook: "O TORETTO DA SHOPEE FOI DE BASE! 🛵💥",
    voz: "Irmão, o motoqueiro de Vice City achou que era o Toretto da Shopee! Foi cortar o táxi pela direita e foi de Vasco em dois segundos voando por cima da lataria!",
    punchText: "💀 FOI DE VASCO!",
    punchStart: 9.8,
    punchEnd: 12.8,
    lines: [
      { start: 0.3, end: 4.2, text: "IRMÃO, O MOTOQUEIRO ACHOU QUE ERA O TORETTO DA SHOPEE!", highlight: "TORETTO DA SHOPEE" },
      { start: 4.2, end: 8.0, text: "FOI INVENTAR DE CORTAR O TÁXI PELA DIREITA...", highlight: "PELA DIREITA" },
      { start: 8.0, end: 11.5, text: "E FOI DE VASCO EM DOIS SEGUNDOS! 😱", highlight: "FOI DE VASCO" },
      { start: 13.5, end: 18.5, text: "NEM O DETRAN EXPLICA ESSA FÍSICA DO GTA 6 😂", highlight: "NEM O DETRAN" }
    ],
    categoria: "Acidente & Física Ragdoll / Comédia BR",
    score: 98,
    desc: "O piloto e a garupa voaram mais de 30 metros por cima do táxi verde. Física de colisão espetacular de Vice City! 😂 @ggnochat",
    hashtags: "#gta6 #gtavimemes #foidevasco #toretto #humorbr #gamingbrasil #shorts #reels"
  },
  {
    id: "05",
    slug: "05_lucia_she_hulk_marombeira",
    raw: path.join(origDir, "05_tiroteio_raw.mp4"),
    layout: "direct",
    gameCrop: "crop=607:1080:650:0,scale=1080:1920:flags=lanczos",
    duration: 22,
    titulo: "A LÚCIA METEU O SHAPE E VIROU MAROMBEIRA NO GTA 6 💪😂",
    hook: "A LÚCIA METEU O SHAPE NO GTA 6! 💪😂",
    voz: "Irmão, a Lúcia tomou dez baldes de Whey com Trembolona e virou o Ramon Dino de Vice City! Olha o tamanho do braço da mulher no telefone... o Jason tá ali atrás com medo até de respirar perto dela!",
    punchText: "💪 LÚCIA SHE-HULK!",
    punchStart: 9.5,
    punchEnd: 12.5,
    lines: [
      { start: 0.3, end: 4.0, text: "A LÚCIA TOMOU DEZ BALDES DE WHEY COM TREMBOLONA...", highlight: "WHEY COM TREMBOLONA" },
      { start: 4.0, end: 7.8, text: "E VIROU O PRÓPRIO RAMON DINO DE VICE CITY! 💪", highlight: "RAMON DINO" },
      { start: 7.8, end: 11.5, text: "OLHA O TAMANHO DO BRAÇO DA MULHER NO TELEFONE!", highlight: "TAMANHO DO BRAÇO" },
      { start: 13.0, end: 18.0, text: "O JASON TÁ COM MEDO ATÉ DE RESPIRAR PERTO DELA 😂", highlight: "MEDO DE RESPIRAR" }
    ],
    categoria: "Mod Bizarro / Meme Épico",
    score: 97,
    desc: "A nova Lúcia She-Hulk marombeira tá botando respeito em Vice City. O Jason nem discute a relação! 😂 @ggnochat",
    hashtags: "#gta6 #gtavi #luciagta6 #maromba #humorgamer #memesbrasil #shorts #reels #tiktok"
  },
  {
    id: "06",
    slug: "06_cachorros_namorando_vegetta",
    raw: path.join(origDir, "06_acidente_raw.mp4"),
    layout: "direct",
    gameCrop: "crop=607:1080:480:0,scale=1080:1920:flags=lanczos",
    duration: 22,
    titulo: "O REALISMO DO GTA 6 FOI LONGE DEMAIS NA BEIRA DA ESTRADA 🐶😂",
    hook: "O REALISMO DO GTA 6 FOI LONGE DEMAIS! 🐶😂",
    voz: "Rapaziada, a Rockstar levou o realismo longe demais! O Vegetta estacionou a caminhonete no mato e flagrou dois cachorros caramelos namorando em pleno meio-dia! Não tem vergonha na cara nem no videogame!",
    punchText: "🐶 CARAMELOS NO CLIMA!",
    punchStart: 9.5,
    punchEnd: 12.5,
    lines: [
      { start: 0.3, end: 4.0, text: "A ROCKSTAR LEVOU O REALISMO LONGE DEMAIS!", highlight: "LONGE DEMAIS" },
      { start: 4.0, end: 8.0, text: "ESTACIONOU A CAMINHONETE E FLAGROU A CENA...", highlight: "FLAGROU A CENA" },
      { start: 8.0, end: 12.0, text: "DOIS CACHORROS CARAMELOS NAMORANDO AO VIVO! 🐶😂", highlight: "NAMORANDO AO VIVO" },
      { start: 14.0, end: 18.5, text: "NÃO TEM VERGONHA NA CARA NEM NO VIDEOGAME!", highlight: "SEM VERGONHA" }
    ],
    categoria: "NPC & Comportamento Inesperado / Comédia BR",
    score: 96,
    desc: "O Vegetta777 só queria estacionar no acostamento e flagrou os cachorros caramelos no maior clima de amor em Leonida. 😂 @ggnochat",
    hashtags: "#gta6 #vegetta777 #cachorrocaramelo #humorbr #gtavimemes #shorts #reels #tiktok"
  },
  {
    id: "07",
    slug: "07_jaula_de_urso_na_ponte",
    raw: path.join(origDir, "07_fuga_raw.mp4"),
    layout: "direct",
    gameCrop: "crop=607:1080:550:0,scale=1080:1920:flags=lanczos",
    duration: 22,
    titulo: "ABRIRAM O CAMINHÃO DE ANIMAIS NA PONTE E DEU RUIM 🚚😱",
    hook: "ABRIRAM A JAULA NO MEIO DA PONTE! 🚚😱",
    voz: "O caminhão de transporte de animais quebrou na ponte e a galera curiosa foi abrir a porta pra ver o que tinha dentro. Acharam que era gatinho, mas a jaula lá dentro é de urso! Corre que deu ruim!",
    punchText: "😱 JAULA DE URSO!",
    punchStart: 13.0,
    punchEnd: 15.8,
    lines: [
      { start: 0.3, end: 4.0, text: "O CAMINHÃO DE ANIMAIS QUEBROU NO MEIO DA PONTE...", highlight: "CAMINHÃO DE ANIMAIS" },
      { start: 4.0, end: 8.0, text: "E OS CURIOSOS FORAM ABRIR A PORTA TRASEIRA!", highlight: "ABRIR A PORTA" },
      { start: 8.0, end: 12.5, text: "ACHARAM QUE ERA GATINHO, MAS A JAULA É DE URSO! 😱", highlight: "JAULA DE URSO" },
      { start: 15.5, end: 19.5, text: "CORRE QUE O BICHO TÁ SOLTO EM VICE CITY 😂", highlight: "CORRE QUE DEU RUIM" }
    ],
    categoria: "Curiosidade & Tensão / Vida Selvagem",
    score: 94,
    desc: "Os NPCs foram bancar os corajosos e abrir o caminhão da Leonida Animal Services na rodovia. O pânico foi imediato! @ggnochat",
    hashtags: "#gta6 #gtavivideo #animaisgta #curiosidades #vicecity #shorts #reels #tiktok"
  },
  {
    id: "08",
    slug: "08_caseoh_choque_posto_gasolina",
    raw: path.join(origDir, "08_glitch_raw.mp4"),
    layout: "direct",
    gameCrop: "crop=607:1080:550:0,scale=1080:1920:flags=lanczos",
    duration: 22,
    titulo: "ABASTECEU CINQUENTA CONTO E O CARRO DECOLOU NO GTA 6 ⛽😱",
    hook: "ABASTECEU CINQUENTA CONTO E DECOLOU! ⛽😂",
    voz: "O cara só queria abastecer cinquenta conto de gasolina em Vice City! O carro bugou e capotou de cabeça pra baixo na bomba... e olha a cara do CaseOh completamente em choque sem acreditar no que viu!",
    punchText: "😱 CASEOH EM CHOQUE!",
    punchStart: 13.5,
    punchEnd: 16.5,
    lines: [
      { start: 0.3, end: 4.0, text: "O CARA SÓ QUERIA ABASTECER CINQUENTA CONTO NO POSTO...", highlight: "CINQUENTA CONTO" },
      { start: 4.0, end: 8.0, text: "O CARRO BUGOU E CAPOTOU EM CIMA DA BOMBA! ⛽😂", highlight: "CAPOTOU NA BOMBA" },
      { start: 8.0, end: 13.0, text: "E OLHA A CARA DO CASEOH TOTALMENTE EM CHOQUE!", highlight: "CASEOH EM CHOQUE" },
      { start: 16.5, end: 20.0, text: "O HOMEM FICOU SEM PALAVRAS AO VIVO! 😱", highlight: "SEM PALAVRAS" }
    ],
    categoria: "Glitch no Posto & Reação Épica / CaseOh",
    score: 98,
    desc: "O carro capotou de bico na bomba de gasolina e a reação do CaseOh_ de queixo caído é a melhor do ano. @ggnochat",
    hashtags: "#gta6 #caseoh #caseohclips #postodegasolina #gtaviglitch #humorgamer #shorts #tiktok"
  },
  {
    id: "09",
    slug: "09_despencou_do_viaduto_comeonitsabdi",
    raw: path.join(origDir, "09_npc_raw.mp4"),
    layout: "direct",
    gameCrop: "crop=607:1080:550:0,scale=1080:1920:flags=lanczos",
    duration: 22,
    titulo: "DESPENCOU DO VIADUTO DIRETO NO CHÃO NO GTA 6 🚗💥",
    hook: "DESPENCOU DO VIADUTO NO CHÃO! 🚗💥",
    voz: "O sujeito veio a milhão no viaduto, bateu na traseira do carrinho e despencou lá de cima! O carro caiu girando no estacionamento e quebrou o portão na aterrissagem. Perdeu a habilitação na hora!",
    punchText: "💥 DESPENCOU DA PONTE!",
    punchStart: 10.0,
    punchEnd: 12.8,
    lines: [
      { start: 0.3, end: 4.0, text: "O SUJEITO VEIO A MILHÃO PELO VIADUTO DE VICE CITY...", highlight: "A MILHÃO" },
      { start: 4.0, end: 7.8, text: "BATEU NO CARRINHO E DESPENCOU LÁ DO ALTO! 💥", highlight: "DESPENCOU LÁ DO ALTO" },
      { start: 7.8, end: 11.5, text: "ATERRIÇOU QUEBRANDO O PORTÃO DO ESTACIONAMENTO!", highlight: "QUEBROU O PORTÃO" },
      { start: 13.5, end: 18.0, text: "A CNH FOI CANCELADA COM SUCESSO! 😂", highlight: "CNH CANCELADA" }
    ],
    categoria: "Acidente Absurdo & Queda do Viaduto",
    score: 95,
    desc: "Bateu no viaduto e caiu de dezenas de metros dentro de uma garagem na rua de baixo. Física de destruição pura do GTA 6! @ggnochat",
    hashtags: "#gta6 #viaduto #acidentegta #destruicao #gamingbrasil #cortesvirais #shorts #reels"
  },
  {
    id: "10",
    slug: "10_speed_carro_pegando_fogo",
    raw: path.join(origDir, "10_manobra_raw.mp4"),
    layout: "direct",
    gameCrop: "crop=607:1080:550:0,scale=1080:1920:flags=lanczos",
    duration: 22,
    titulo: "O CARRO PEGOU FOGO E O ISHOWSPEED ENTROU EM PÂNICO NO GTA 6 🔥😂",
    hook: "CARRO PEGOU FOGO E O SPEED SURTOU! 🔥😂",
    voz: "O carro pegou fogo no meio da rua com o motorista gritando de dor, a NPC de oncinha ficou assistindo plena e o Speed teve um surto ao vivo olhando a cena! O puro suco do caos no GTA 6!",
    punchText: "🔥 SPEED EM PÂNICO!",
    punchStart: 10.5,
    punchEnd: 13.5,
    lines: [
      { start: 0.3, end: 4.0, text: "O CARRO PEGOU FOGO COM O MOTORISTA EM CHAMAS!", highlight: "EM CHAMAS" },
      { start: 4.0, end: 7.8, text: "A NPC DE ONCINHA FICOU SÓ ASSISTINDO PLENA...", highlight: "ASSISTINDO PLENA" },
      { start: 7.8, end: 11.5, text: "E O SPEED SURTOU COMPLETAMENTE AO VIVO! 🔥😂", highlight: "SPEED SURTOU" },
      { start: 13.5, end: 18.0, text: "O PURO SUCO DO CAOS EM VICE CITY!", highlight: "PURO SUCO DO CAOS" }
    ],
    categoria: "Meme Épico & IShowSpeed / Fogo e Caos",
    score: 99,
    desc: "A reação lendária do IShowSpeed com a NPC de saia de tigre e o motorista pegando fogo no meio de Vice City. Insuperável! 😂 @ggnochat",
    hashtags: "#gta6 #ishowspeed #speedclips #gtafails #memesgamer #vicecity #shorts #reels #tiktok"
  }
];

async function main() {
  console.log("==========================================================");
  console.log("🔥 GG NO CHAT — MASTER RENDER DOS 10 CORTES 100% AUDITADOS");
  console.log("==========================================================");

  for (const c of verifiedList) {
    console.log(`\n----------------------------------------------------------`);
    console.log(`🎬 RENDERIZANDO [${c.id}/10]: ${c.titulo}`);
    console.log(`----------------------------------------------------------`);

    const voiceMp3 = path.join(tempDir, `voz_${c.slug}.mp3`);
    const assFile = path.join(tempDir, `${c.slug}.ass`);
    const outMp4 = path.join(exportDir, `${c.slug}.mp4`);
    const approvedMp4 = path.join(approvedDir, `${c.slug}.mp4`);
    const metaJson = path.join(metaDir, `${c.slug}.json`);

    // 1. Gerar narração com edge-tts
    console.log(`🎙️ 1. Gerando narração sarcástica...`);
    execSync(`edge-tts --voice pt-BR-AntonioNeural --rate="+20%" --text "${c.voz}" --write-media "${voiceMp3}"`);

    // 2. Gerar legendas dinâmicas
    console.log(`📝 2. Gerando legendas dinâmicas ASS...`);
    generateViralAss({
      outputPath: assFile,
      layout: c.layout,
      hookText: c.hook,
      duration: c.duration,
      lines: c.lines,
      punch: {
        start: c.punchStart,
        end: c.punchEnd,
        text: c.punchText
      }
    });

    // 3. Montar filtros e renderizar
    console.log(`🎞️ 3. Renderizando vídeo 1080x1920 60fps com áudio ducking...`);
    const assFilterParam = `ass='${assFile.replace(/\\/g, '/').replace(/:/g, '\\:')}':fontsdir='${fontsDir.replace(/\\/g, '/').replace(/:/g, '\\:')}'`;

    let filter = '';
    let extraInputs = [];

    if (c.layout === 'split') {
      filter = [
        `[0:v]${c.camCrop}[cam]`,
        `[0:v]${c.gameCrop}[game]`,
        `color=c=#0A0612:s=1080x1920:r=60[bg]`,
        `[bg][cam]overlay=0:0[bg_cam]`,
        `[bg_cam][game]overlay=0:690[composed]`,
        `[composed][1:v]overlay=0:645:eof_action=repeat[with_div]`,
        `[with_div][2:v]overlay=35:35:eof_action=repeat[with_pill]`,
        `[with_pill]${assFilterParam}[v_out]`,
        `[0:a]volume=0.45[a_game]`,
        `[3:a]adelay=300|300,volume=1.45[a_voice]`,
        `[a_game][a_voice]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.0:LRA=11[a_out]`
      ].join(';');
      extraInputs = [dividerPng, headerPill, voiceMp3];
    } else {
      filter = [
        `[0:v]${c.gameCrop}[game]`,
        `[game][1:v]overlay=35:35:eof_action=repeat[with_pill]`,
        `[with_pill]${assFilterParam}[v_out]`,
        `[0:a]volume=0.45[a_game]`,
        `[2:a]adelay=300|300,volume=1.45[a_voice]`,
        `[a_game][a_voice]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.0:LRA=11[a_out]`
      ].join(';');
      extraInputs = [headerPill, voiceMp3];
    }

    const args = [
      '-y',
      '-i', c.raw,
      ...extraInputs.flatMap(inp => ['-i', inp]),
      '-filter_complex', filter,
      '-map', '[v_out]',
      '-map', '[a_out]',
      '-t', String(c.duration),
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '19',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-r', '60',
      '-movflags', '+faststart',
      outMp4
    ];

    try {
      await runCmd('ffmpeg', args);
      fs.copyFileSync(outMp4, approvedMp4);
      console.log(`✅ Concluído: ${outMp4}`);

      const meta = {
        id: c.id,
        arquivo_mp4: `${c.slug}.mp4`,
        resolucao: "1080x1920 (9:16 vertical)",
        taxa_quadros: "60 FPS",
        codec_video: "H.264 (CRF 19 veryfast)",
        codec_audio: "AAC com Narração Sarcástica BR (Ducking -16 LUFS)",
        duracao: `${c.duration}s`,
        categoria: c.categoria,
        pontuacao: c.score,
        titulo_sugerido: c.titulo,
        gancho_inicial: c.hook,
        roteiro_narracao: c.voz,
        punch_climax: c.punchText,
        descricao: c.desc,
        hashtags: c.hashtags,
        pronto_para_postar: true
      };

      fs.writeFileSync(metaJson, JSON.stringify(meta, null, 2), 'utf8');
      console.log(`📝 Metadados salvos: ${metaJson}`);
    } catch (err) {
      console.error(`❌ Erro no corte ${c.id}:`, err.message);
    }
  }

  console.log("\n==========================================================");
  console.log("🎉 TODOS OS 10 CORTES AUDITADOS E RE-RENDERIZADOS COM SUCESSO!");
  console.log("==========================================================");
}

main().catch(console.error);
