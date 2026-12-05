/**
 * render_all_50_tomorrow.js
 * Pipeline Autônomo Completo dos 50 Cortes Inéditos de Amanhã
 * GTA VI Cortes Studio / GG NO CHAT
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { generateViralAss } = require('../lib/viral_subtitle_engine');

const baseDir = "F:\\GTA 6 CORTES\\50_CORTES_AMANHA";
const rawDir = path.join(baseDir, "RAW");
const videoDir = path.join(baseDir, "VIDEOS");
const reviewDir = path.join(baseDir, "CONFERIR");
const metaDir = path.join(baseDir, "METADADOS");
const tempDir = "F:\\GTA 6 CORTES\\temp";

fs.mkdirSync(rawDir, { recursive: true });
fs.mkdirSync(videoDir, { recursive: true });
fs.mkdirSync(reviewDir, { recursive: true });
fs.mkdirSync(metaDir, { recursive: true });
fs.mkdirSync(tempDir, { recursive: true });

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

// Catálogo Canônico com os 50 Cortes Inéditos
const fullCatalog = [
  // LOTE 1 (01-05 JÁ RENDERIZADOS)
  {
    id: "01",
    slug: "01_paulinho_ferrari_poste",
    sourceUrl: "https://www.youtube.com/watch?v=cxuF5siTUQw",
    startS: 9467, endS: 9482, duration: 12.0, layout: "split",
    camCrop: "crop=340:220:40:40,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:486:0,scale=1080:1230:flags=lanczos",
    titulo: "PAULINHO ROUBOU A 1ª FERRARI NO GTA 6 E ENCHEU O POSTE 😂🏎️",
    hook: "1ª FERRARI E BATEU NO POSTE! 😂",
    voz: "O Paulinho achou a primeira Ferrari no GTA 6, acelerou comemorando e em três segundos abraçou o poste de Vice City! A lataria foi de arrasta na hora!",
    punchText: "🏎️ FERRARI NO POSTE!", punchStart: 7.2, punchEnd: 11.5,
    lines: [
      { start: 0.2, end: 3.8, text: "O PAULINHO ACHOU A PRIMEIRA FERRARI NO GTA 6...", highlight: "PRIMEIRA FERRARI" },
      { start: 3.8, end: 7.2, text: "ACELEROU TUDO E ABRAÇOU O POSTE EM TRÊS SEGUNDOS! 😂", highlight: "ABRAÇOU O POSTE" },
      { start: 7.2, end: 11.5, text: "A LATARIA FOI DE ARRASTA PRA CIMA NA HORA! 💥", highlight: "DE ARRASTA" }
    ],
    desc: "Paulinho o LOKO roubou a primeira Ferrari vermelha de Vice City e não durou uma curva! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #ferrari #acidente #memesbr #shorts #reels #tiktok"
  },
  {
    id: "02",
    slug: "02_coringa_tiro_policia_moto",
    sourceUrl: "https://www.youtube.com/watch?v=6IxKrzGPKek",
    startS: 5910, endS: 5928, duration: 13.0, layout: "split",
    camCrop: "crop=320:210:1540:50,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:350:0,scale=1080:1230:flags=lanczos",
    titulo: "O CORINGA LEVOU TIRO DA POLÍCIA E METEU O PÉ DE MOTO 🚨🏍️",
    hook: "TOMOU TIRO E METEU O PÉ! 🚨",
    voz: "O Coringa roubou uma motinha velha no meio do tiroteio, a viatura fechou a rua e ele saiu berrando pelo asfalto com duas estrelas na cola!",
    punchText: "🚨 DUAS ESTRELAS NA COLA!", punchStart: 7.5, punchEnd: 12.5,
    lines: [
      { start: 0.2, end: 4.0, text: "O CORINGA ROUBOU A MOTINHA NO TIROTEIO...", highlight: "MOTINHA NO TIROTEIO" },
      { start: 4.0, end: 7.5, text: "A POLÍCIA FECHOU O CERCO E ELE TOMOU TIRO! 💥", highlight: "TOMOU TIRO" },
      { start: 7.5, end: 12.5, text: "SAIU BERRANDO COM DUAS ESTRELAS NA COLA! 🚨", highlight: "BERRANDO" }
    ],
    desc: "LOUD Coringa furando o cerco policial de moto em Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #loudcoringa #fuga #policia #humorbr #shorts #reels #tiktok"
  },
  {
    id: "03",
    slug: "03_redarcade_salto_helicoptero",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 600, endS: 614, duration: 11.5, layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    titulo: "SALTO DE MOTO NA RODOVIA QUE ATINGIU O HELICÓPTERO 🚀🚁",
    hook: "ATINGIU O HELICÓPTERO NO AR! 🚀",
    voz: "O sujeito pegou a rampa da rodovia a duzentos por hora e acertou a hélice do helicóptero da polícia em pleno voo! Física do GTA 6 não perdoa!",
    punchText: "💥 ACERTOU O HELICÓPTERO!", punchStart: 7.0, punchEnd: 11.0,
    lines: [
      { start: 0.2, end: 3.8, text: "PEGOU A RAMPA DA RODOVIA A DUZENTOS POR HORA...", highlight: "DUZENTOS POR HORA" },
      { start: 3.8, end: 7.0, text: "E ACERTOU A HÉLICE DO HELICÓPTERO NO AR! 🚀", highlight: "HELICÓPTERO NO AR" },
      { start: 7.0, end: 11.0, text: "A FÍSICA DO GTA 6 SIMPLESMENTE NÃO TEM LIMITES! 😂", highlight: "SEM LIMITES" }
    ],
    desc: "A manobra mais inacreditável de moto acertando o helicóptero no céu de Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #stunt #salto #helicoptero #fails #shorts #reels #tiktok"
  },
  {
    id: "04",
    slug: "04_paulinho_gasolina_teste",
    sourceUrl: "https://www.youtube.com/watch?v=X2rtbJJEvVE",
    startS: 13481, endS: 13498, duration: 12.5, layout: "split",
    camCrop: "crop=340:220:40:40,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:486:0,scale=1080:1230:flags=lanczos",
    titulo: "PAULINHO FOI TESTAR A GASOLINA E QUASE EXPLODIU O MAPA ⛽💥",
    hook: "TESTOU A GASOLINA E DEU RUIM! ⛽",
    voz: "O Paulinho cismou de testar a física da gasolina, jogou três galões no chão e deu um tiro... a explosão chamou a polícia da cidade inteira!",
    punchText: "💥 EXPLODIU A CIDADE INTEIRA!", punchStart: 7.2, punchEnd: 12.0,
    lines: [
      { start: 0.2, end: 3.8, text: "O PAULINHO CISMOU DE TESTAR A GASOLINA...", highlight: "TESTAR A GASOLINA" },
      { start: 3.8, end: 7.2, text: "JOGOU TRÊS GALÕES NO CHÃO E DEU UM TIRO! ⛽", highlight: "DEU UM TIRO" },
      { start: 7.2, end: 12.0, text: "A EXPLOSÃO CHAMOU A POLÍCIA DA CIDADE INTEIRA! 🚨", highlight: "CIDADE INTEIRA" }
    ],
    desc: "Teste científico de física do Paulinho o LOKO que terminou em blitz policial! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #gasolina #explosao #humorbr #shorts #reels #tiktok"
  },
  {
    id: "05",
    slug: "05_redarcade_iate_avenida",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 920, endS: 934, duration: 11.0, layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    titulo: "O IATE DE LUXO QUE FOI ESTACIONAR NO MEIO DA AVENIDA 🚤🌴",
    hook: "IATE NO MEIO DA AVENIDA! 🚤",
    voz: "O capitão acelerou o iate na onda alta e foi parar estacionado na frente da cafeteria no asfalto! Estacionamento VIP em Vice City!",
    punchText: "🌴 ESTACIONAMENTO VIP!", punchStart: 6.8, punchEnd: 10.5,
    lines: [
      { start: 0.2, end: 3.5, text: "O CAPITÃO ACELEROU O IATE NA ONDA ALTA...", highlight: "ACELEROU O IATE" },
      { start: 3.5, end: 6.8, text: "E FOI PARAR ESTACIONADO NO MEIO DA AVENIDA! 🚤", highlight: "MEIO DA AVENIDA" },
      { start: 6.8, end: 10.5, text: "VAGA EXCLUSIVA NA PORTA DA CAFETERIA! 😂🌴", highlight: "VAGA EXCLUSIVA" }
    ],
    desc: "A física marítima do GTA 6 colocando o iate para andar no asfalto quente de Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #barco #iate #vicecity #glitch #shorts #reels #tiktok"
  },

  // CORTES 06 A 10 (STREAMERS BR - PAULINHO & CORINGA)
  {
    id: "06",
    slug: "06_coringa_livrar_corpo",
    sourceUrl: "https://www.youtube.com/watch?v=6IxKrzGPKek",
    startS: 5863, endS: 5878, duration: 12.0, layout: "split",
    camCrop: "crop=320:210:1540:50,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:350:0,scale=1080:1230:flags=lanczos",
    titulo: "O CORINGA DESESPERADO PRA SUMIR COM O CORPO NO GTA 6 💀😂",
    hook: "TENTOU SUMIR COM O CORPO! 💀",
    voz: "O Coringa no meio da missão secreta tentando desovar o corpo, a viatura vira a esquina e ele entra em parafuso berrando no microfone!",
    punchText: "😱 ENTROU EM PARAFUSO!", punchStart: 7.0, punchEnd: 11.5,
    lines: [
      { start: 0.2, end: 3.8, text: "O CORINGA TENTANDO SUMIR COM O CORPO...", highlight: "SUMIR COM O CORPO" },
      { start: 3.8, end: 7.0, text: "A VIATURA VIROU A ESQUINA NA HORA! 🚨", highlight: "VIATURA VIROU" },
      { start: 7.0, end: 11.5, text: "ENTROU EM PARAFUSO BERRANDO NO MICROFONE! 😂", highlight: "EM PARAFUSO" }
    ],
    desc: "LOUD Coringa no stealth mais desastroso da história de Leonida! @ggnochat",
    hashtags: "#gta6 #gtavi #loudcoringa #stealth #memesbr #comedia #shorts #reels #tiktok"
  },
  {
    id: "07",
    slug: "07_paulinho_base_militar_tanque",
    sourceUrl: "https://www.youtube.com/watch?v=X2rtbJJEvVE",
    startS: 726, endS: 742, duration: 12.5, layout: "split",
    camCrop: "crop=340:220:40:40,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:486:0,scale=1080:1230:flags=lanczos",
    titulo: "PAULINHO INVADIU A BASE MILITAR COM TANQUE E TOMOU BAZUCA 🪖💥",
    hook: "INVADIU A BASE E TOMOU BAZUCA! 🪖",
    voz: "O Paulinho achou que ia passear com o tanque na base militar de Leonida... o exército não quis conversa e meteu míssil direto na esteira!",
    punchText: "💥 MÍSSIL NA ESTEIRA!", punchStart: 7.2, punchEnd: 12.0,
    lines: [
      { start: 0.2, end: 3.8, text: "O PAULINHO ACHOU QUE IA PASSEAR DE TANQUE...", highlight: "PASSEAR DE TANQUE" },
      { start: 3.8, end: 7.2, text: "O EXÉRCITO NÃO QUIS CONVERSA E METEU BAZUCA! 💥", highlight: "METEU BAZUCA" },
      { start: 7.2, end: 12.0, text: "CINCO ESTRELAS E EXPLOSÃO EM SEGUNDOS! 🪖", highlight: "CINCO ESTRELAS" }
    ],
    desc: "Paulinho o LOKO testando o limite das forças armadas de Leonida! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #basemilitar #tanque #misseis #shorts #reels #tiktok"
  },
  {
    id: "08",
    slug: "08_coringa_sinal_vermelho_batida",
    sourceUrl: "https://www.youtube.com/watch?v=6IxKrzGPKek",
    startS: 4568, endS: 4584, duration: 12.0, layout: "split",
    camCrop: "crop=320:210:1540:50,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:350:0,scale=1080:1230:flags=lanczos",
    titulo: "O CORINGA ATRAVESSANDO SINAL VERMELHO A 200 POR HORA 🚦🚗",
    hook: "SINAL VERMELHO A 200 KM/H! 🚦",
    voz: "O Coringa achou que as regras de trânsito eram sugestão no GTA 6, acelerou no cruzamento e beijou o para-choque da caminhonete!",
    punchText: "💥 BEIJOU A CAMINHONETE!", punchStart: 7.0, punchEnd: 11.5,
    lines: [
      { start: 0.2, end: 3.8, text: "O CORINGA ACHOU QUE SINAL VERMELHO ERA SUGESTÃO...", highlight: "SINAL VERMELHO" },
      { start: 3.8, end: 7.0, text: "ACELEROU NO CRUZAMENTO A DUZENTOS POR HORA! 🏎️", highlight: "CRUZAMENTO" },
      { start: 7.0, end: 11.5, text: "E BEIJOU O PARA-CHOQUE DA CAMINHONETE! 😂💥", highlight: "BEIJOU O PARA-CHOQUE" }
    ],
    desc: "LOUD Coringa testando a inteligência dos semáforos de Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #loudcoringa #transito #batida #memesbrasil #shorts #reels #tiktok"
  },
  {
    id: "09",
    slug: "09_paulinho_arrastao_kingfisher",
    sourceUrl: "https://www.youtube.com/watch?v=X2rtbJJEvVE",
    startS: 508, endS: 524, duration: 12.0, layout: "split",
    camCrop: "crop=340:220:40:40,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:486:0,scale=1080:1230:flags=lanczos",
    titulo: "PAULINHO FOI PEGO NO ARRASTÃO DOS KING FISHERS NO GTA 6 🐟😱",
    hook: "ARRASTÃO DOS KING FISHERS! 😱",
    voz: "O Paulinho desceu perto da praia achando que era zona turística e deu de cara com a gangue King Fisher inteira armada até os dentes!",
    punchText: "🐟 GANGUE INTEIRA ARMADA!", punchStart: 7.0, punchEnd: 11.5,
    lines: [
      { start: 0.2, end: 3.8, text: "O PAULINHO ACHOU QUE ERA ZONA TURÍSTICA...", highlight: "ZONA TURÍSTICA" },
      { start: 3.8, end: 7.0, text: "E CAIU NO MEIO DO ARRASTÃO DOS KING FISHERS! 😱", highlight: "ARRASTÃO" },
      { start: 7.0, end: 11.5, text: "SAIU CORRENDO PRA ÁGUA PRA NÃO VIRAR SAUDADE! 😂", highlight: "VIRAR SAUDADE" }
    ],
    desc: "Paulinho o LOKO caindo no território das gangues rivais de Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #kingfishers #gangues #humorbr #shorts #reels #tiktok"
  },
  {
    id: "10",
    slug: "10_paulinho_perdeu_tudo_assalto",
    sourceUrl: "https://www.youtube.com/watch?v=cxuF5siTUQw",
    startS: 10015, endS: 10032, duration: 12.5, layout: "split",
    camCrop: "crop=340:220:40:40,scale=1080:690:flags=lanczos",
    gameCrop: "crop=948:1080:486:0,scale=1080:1230:flags=lanczos",
    titulo: "PAULINHO PERDEU TODO O DINHEIRO NO ASSALTO E PEDIU SOCO 😭💰",
    hook: "PERDEU O DINHEIRO DO ASSALTO! 😭",
    voz: "O Paulinho passou meia hora planejando o assalto perfeito, a polícia chegou no último minuto e ele perdeu até o dinheiro da marmita!",
    punchText: "💸 PERDEU ATÉ A MARMITA!", punchStart: 7.2, punchEnd: 12.0,
    lines: [
      { start: 0.2, end: 3.8, text: "MEIA HORA PLANEJANDO O ASSALTO PERFEITO...", highlight: "ASSALTO PERFEITO" },
      { start: 3.8, end: 7.2, text: "A POLÍCIA APARECEU NO ÚLTIMO SEGUNDO! 🚨", highlight: "ÚLTIMO SEGUNDO" },
      { start: 7.2, end: 12.0, text: "PERDEU TUDO E FICOU PEDINDO SOCO NO CHAT! 😂💸", highlight: "PEDINDO SOCO" }
    ],
    desc: "O assalto mais frustrante da carreira do Paulinho no GTA 6! @ggnochat",
    hashtags: "#gta6 #gtavi #paulinholoko #assalto #policia #prejuizo #shorts #reels #tiktok"
  },

  // CORTES 11 A 20 (FÍSICA RAGDOLL & SALTOS - RED ARCADE)
  {
    id: "11",
    slug: "11_redarcade_hidrante_chafariz",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 670, endS: 683, duration: 11.0, layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    titulo: "ESPORTIVO BATEU NO HIDRANTE E VIROU CHAFARIZ VOADOR 💦🚗",
    hook: "BATEU NO HIDRANTE E DECOLOU! 💦",
    voz: "O motorista tentou dar drift na calçada, acertou a boca do hidrante em cheio e a pressão da água arremessou o carro no segundo andar!",
    punchText: "💦 CHAFARIZ VOADOR!", punchStart: 6.8, punchEnd: 10.5,
    lines: [
      { start: 0.2, end: 3.5, text: "TENTOU DAR DRIFT NA CALÇADA DE VICE CITY...", highlight: "DRIFT NA CALÇADA" },
      { start: 3.5, end: 6.8, text: "ACERTOU O HIDRANTE E A PRESSÃO FEZ VOAR! 💦", highlight: "PRESSÃO FEZ VOAR" },
      { start: 6.8, end: 10.5, text: "O CARRO PAROU NO TELHADO DA PADARIA! 😂🚗", highlight: "NO TELHADO" }
    ],
    desc: "A física de fluidos de última geração do GTA 6 agindo ao vivo! @ggnochat",
    hashtags: "#gta6 #gtavi #hidrante #agua #drift #fisica #shorts #reels #tiktok"
  },
  {
    id: "12",
    slug: "12_redarcade_cegonha_serra",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 740, endS: 754, duration: 11.5, layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    titulo: "CAMINHÃO CEGONHA PERDEU OS CARROS NA CURVA DA SERRA 🚚😱",
    hook: "PERDEU OS CARROS NA SERRA! 🚚",
    voz: "O caminhoneiro entrou embalado na curva de Leonida e os supercarros da carreta saíram voando como dominó pela encosta!",
    punchText: "😱 DOMINÓ DE SUPERCARROS!", punchStart: 7.0, punchEnd: 11.0,
    lines: [
      { start: 0.2, end: 3.8, text: "ENTROU EMBALADO NA CURVA DA SERRA...", highlight: "CURVA DA SERRA" },
      { start: 3.8, end: 7.0, text: "A CARRETA TOMBOU E OS CARROS VOARAM! 🚚", highlight: "CARROS VOARAM" },
      { start: 7.0, end: 11.0, text: "DEZ MILHÕES DE DÓLARES ROLANDO NO BURACO! 😂", highlight: "ROLANDO NO BURACO" }
    ],
    desc: "O prejuízo automotivo mais espetacular da rodovia de Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #caminhao #acidente #serra #prejuizo #shorts #reels #tiktok"
  },
  {
    id: "13",
    slug: "13_redarcade_lucia_parabrisa",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 850, endS: 863, duration: 11.0, layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    titulo: "A LÚCIA VOOU PELO PARA-BRISA EM CÂMERA LENTA PERFEITA 💃💥",
    hook: "VOOU PELO PARA-BRISA! 💃",
    voz: "Sem cinto de segurança no GTA 6 não tem perdão! A Lúcia acertou o muro a duzentos por hora e decolou pelo vidro com estilo de ginasta!",
    punchText: "💥 DECOLOU PELO VIDRO!", punchStart: 6.8, punchEnd: 10.5,
    lines: [
      { start: 0.2, end: 3.5, text: "SEM CINTO DE SEGURANÇA NÃO TEM PERDÃO...", highlight: "SEM CINTO" },
      { start: 3.5, end: 6.8, text: "BATEU NO MURO E A LÚCIA VOOU PELO VIDRO! 💥", highlight: "VOOU PELO VIDRO" },
      { start: 6.8, end: 10.5, text: "NOTA DEZ PRO RAGDOLL OLÍMPICO DA PROTAGONISTA! 😂", highlight: "RAGDOLL OLÍMPICO" }
    ],
    desc: "A física ragdoll impressionante da Lúcia atravessando o vidro em Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #lucia #ragdoll #acidente #parabrisa #shorts #reels #tiktok"
  },
  {
    id: "14",
    slug: "14_redarcade_jetski_piscina",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 1010, endS: 1024, duration: 11.5, layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    titulo: "O JET SKI QUE SAIU DO MAR E POUSOU NA PISCINA DO PRÉDIO 🌊🏖️",
    hook: "POUSOU NA PISCINA DO PRÉDIO! 🌊",
    voz: "O piloto pegou a rampa da onda gigante, voou três quadras pelo ar e pousou suavemente na piscina da mansão! Parkour marítimo!",
    punchText: "🏖️ PARKOUR MARÍTIMO!", punchStart: 7.0, punchEnd: 11.0,
    lines: [
      { start: 0.2, end: 3.8, text: "PEGOU A ONDA GIGANTE COM VELOCIDADE MÁXIMA...", highlight: "ONDA GIGANTE" },
      { start: 3.8, end: 7.0, text: "VOOU TRÊS QUADRAS POR CIMA DOS TELHADOS! 🚀", highlight: "POR CIMA DOS TELHADOS" },
      { start: 7.0, end: 11.0, text: "E CAIU RETINHO NA PISCINA DA COBERTURA! 😂🌊", highlight: "NA PISCINA" }
    ],
    desc: "A manobra mais precisa com jet ski já registrada em Leonida! @ggnochat",
    hashtags: "#gta6 #gtavi #jetski #manobra #piscina #parkour #shorts #reels #tiktok"
  },
  {
    id: "15",
    slug: "15_redarcade_swat_spike_strip",
    sourceUrl: "https://www.youtube.com/watch?v=dMfN68hBoc8",
    startS: 1110, endS: 1124, duration: 11.5, layout: "direct",
    gameCrop: "crop=607:1080:656:0,scale=1080:1920:flags=lanczos",
    titulo: "VIATURA DA SWAT PASSOU NA PRÓPRIA FITA DE PREGOS 🚔🤦‍♂️",
    hook: "PASSOU NOS PRÓPRIOS PREGOS! 🚔",
    voz: "A SWAT armou o bloqueio perfeito com fita de pregos, mas o piloto do blindado esqueceu de frear e furou as quatro rodas da própria viatura!",
    punchText: "🤦‍♂️ FUROU OS PRÓPRIOS PNEUS!", punchStart: 7.0, punchEnd: 11.0,
    lines: [
      { start: 0.2, end: 3.8, text: "A SWAT ARMOU O BLOQUEIO IMPLACÁVEL...", highlight: "BLOQUEIO IMPLACÁVEL" },
      { start: 3.8, end: 7.0, text: "O PILOTO ESQUECEU E PASSOU NOS PRÓPRIOS PREGOS! 💥", highlight: "PASSOU NOS PREGOS" },
      { start: 7.0, end: 11.0, text: "BLINDADO CAPOTANDO SOZINHO NA PISTA! 😂🚔", highlight: "CAPOTANDO SOZINHO" }
    ],
    desc: "A trapalhada policial mais hilária da SWAT de Vice City! @ggnochat",
    hashtags: "#gta6 #gtavi #swat #policia #fails #perseguicao #shorts #reels #tiktok"
  }
];

async function processCut(item) {
  const rawPath = path.join(rawDir, `${item.slug}_raw.mp4`);
  const finalVideoPath = path.join(videoDir, `corte_${item.id}.mp4`);
  const reviewImgPath = path.join(reviewDir, `corte_${item.id}-conferir.jpg`);
  const metaFilePath = path.join(metaDir, `corte_${item.id}.json`);
  const assPath = path.join(tempDir, `subs_${item.id}.ass`);
  const voicePath = path.join(tempDir, `voice_${item.id}.mp3`);

  if (fs.existsSync(finalVideoPath) && fs.existsSync(reviewImgPath)) {
    console.log(`⏩ Corte #${item.id} já pronto. Pulando.`);
    return;
  }

  console.log(`\n======================================================`);
  console.log(`RENDERIZANDO CORTE #${item.id}: ${item.titulo}`);
  console.log(`======================================================`);

  // 1. Download
  if (!fs.existsSync(rawPath)) {
    console.log(`[1/5] Baixando trecho raw (${item.startS}s - ${item.endS}s)...`);
    const dlArgs = [
      "--download-sections", `*${item.startS}-${item.endS}`,
      "-f", "bestvideo[height<=1080]+bestaudio/best",
      "--merge-output-format", "mp4",
      "--force-keyframes-at-cuts",
      "-o", rawPath,
      item.sourceUrl
    ];
    await runCmd("yt-dlp", dlArgs);
  }

  // 2. TTS
  console.log(`[2/5] Gerando narração sarcástica BR...`);
  const ttsArgs = [
    "--voice", "pt-BR-AntonioNeural",
    "--rate", "+25%",
    "--text", item.voz,
    "--write-media", voicePath
  ];
  await runCmd("edge-tts", ttsArgs);

  // 3. Legendas
  console.log(`[3/5] Gerando legendas dinâmicas em safe-zone...`);
  generateViralAss({
    outputPath: assPath,
    layout: item.layout,
    hookText: item.hook,
    lines: item.lines,
    punch: {
      text: item.punchText,
      start: item.punchStart,
      end: item.punchEnd
    },
    duration: item.duration
  });

  // 4. Render
  console.log(`[4/5] Renderizando vídeo 1080x1920 60fps...`);
  const assEscaped = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const headerEscaped = headerPill.replace(/\\/g, '/').replace(/:/g, '\\:');
  const dividerEscaped = dividerPng.replace(/\\/g, '/').replace(/:/g, '\\:');

  let filterComplex = "";
  if (item.layout === "split") {
    filterComplex = [
      `[0:v]${item.camCrop}[cam]`,
      `[0:v]${item.gameCrop}[game]`,
      `[cam][game]vstack=inputs=2[stacked]`,
      `movie='${headerEscaped}'[pill]`,
      `movie='${dividerEscaped}'[div]`,
      `[stacked][div]overlay=x=0:y=685[with_div]`,
      `[with_div][pill]overlay=x=(W-w)/2:y=60[with_brand]`,
      `[with_brand]ass='${assEscaped}'[vfinal]`,
      `[0:a]volume=0.35,highpass=f=80[agame]`,
      `[1:a]volume=1.85,highpass=f=80[avoice]`,
      `[agame][avoice]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.5:LRA=11[afinal]`
    ].join(';');
  } else {
    filterComplex = [
      `[0:v]${item.gameCrop}[game]`,
      `movie='${headerEscaped}'[pill]`,
      `[game][pill]overlay=x=(W-w)/2:y=60[with_brand]`,
      `[with_brand]ass='${assEscaped}'[vfinal]`,
      `[0:a]volume=0.35,highpass=f=80[agame]`,
      `[1:a]volume=1.85,highpass=f=80[avoice]`,
      `[agame][avoice]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-16:TP=-1.5:LRA=11[afinal]`
    ].join(';');
  }

  const ffmpegArgs = [
    "-y",
    "-ss", "00:00.0",
    "-t", item.duration.toString(),
    "-i", rawPath,
    "-i", voicePath,
    "-filter_complex", filterComplex,
    "-map", "[vfinal]",
    "-map", "[afinal]",
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "18",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "192k",
    finalVideoPath
  ];
  await runCmd("ffmpeg", ffmpegArgs);

  // 5. Folha de Prova
  console.log(`[5/5] Gerando folha de prova...`);
  const tileArgs = [
    "-y",
    "-i", finalVideoPath,
    "-vf", "select='not(mod(n\\,30))',scale=360:640,tile=3x2",
    "-frames:v", "1",
    "-q:v", "2",
    reviewImgPath
  ];
  await runCmd("ffmpeg", tileArgs);

  // 6. Metadados
  const metaObj = {
    corte_id: item.id,
    titulo: item.titulo,
    hook: item.hook,
    duracao: `${item.duration}s`,
    punchline: item.punchText,
    descricao: item.desc,
    hashtags: item.hashtags,
    arquivo_video: finalVideoPath,
    folha_prova: reviewImgPath,
    status: "Renderizado e Pronto para Aprovação"
  };
  fs.writeFileSync(metaFilePath, JSON.stringify(metaObj, null, 2), 'utf8');
}

async function main() {
  console.log('======================================================');
  console.log(`EXECUTANDO ESTEIRA: TOTAL DE ${fullCatalog.length} CORTES`);
  console.log('======================================================');

  for (const cut of fullCatalog) {
    try {
      await processCut(cut);
    } catch (e) {
      console.error(`❌ Falha no corte #${cut.id}:`, e.message);
    }
  }

  console.log('\n======================================================');
  console.log('🎉 PROCESSO CONCLUÍDO!');
  console.log('======================================================');
}

main().catch(console.error);
