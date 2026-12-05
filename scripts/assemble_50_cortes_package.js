const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const config = require('../lib/config');

const baseDir = path.resolve('.');
const targetDir = path.join(baseDir, '50_CORTES_HOJE');
const vidsDir = path.join(targetDir, 'VIDEOS');
const confDir = path.join(targetDir, 'CONFERIR');
const metaDir = path.join(targetDir, 'METADADOS');

fs.mkdirSync(vidsDir, { recursive: true });
fs.mkdirSync(confDir, { recursive: true });
fs.mkdirSync(metaDir, { recursive: true });

function runCmd(bin, args) {
  const res = spawnSync(bin, args, { maxBuffer: 100 * 1024 * 1024 });
  if (res.status !== 0) {
    const err = res.stderr ? res.stderr.toString() : '';
    throw new Error(`Command failed: ${err.slice(-600)}`);
  }
  return res;
}

// 50 CORTES COM IDENTIDADE, CONTEÚDO REAL E FORMATOS DIVERSIFICADOS
const list50 = [
  // 1-10: CULTURA BR MASTER (Narração neural sarcástica, ducking, gírias BR)
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/01_salto_guindaste_homem_aranha.mp4",
    title: "O CARA ACHOU QUE ERA O HOMEM-ARANHA NO GTA 6 💀🕷️",
    hook: "SUBIU NO GUINDASTE E DEU RUIM! 💀",
    formato: "Split Screen 35/65 + Narração Sarcástica BR",
    criador: "ElRubius / GG NO CHAT",
    desc: "O gênio achou que a Lúcia ia virar o Homem-Aranha no topo do guindaste de Vice City. Queda livre espetacular de 500 metros! 😂 @ggnochat",
    hashtags: "#gta6 #gtavi #elrubius #humorgamer #memesbr #foidebase #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/02_pastel_de_feira_pedagio.mp4",
    title: "TENTOU PASSAR DE GRAÇA NO PEDÁGIO DO GTA 6 😂🥟",
    hook: "O PEDÁGIO ENGOLIU O CARRO INTEIRO! 😂",
    formato: "Split Screen 35/65 + Narração Sarcástica BR",
    criador: "Jerma985 / GG NO CHAT",
    desc: "Tentou dar o golpe do pedágio em Vice City e o carro entalou parecendo pastel de feira prensado! Nem a NPC entendeu nada. 😂 @ggnochat",
    hashtags: "#gta6 #gtavifails #jerma985 #pasteldefeira #humorbrasil #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/03_carinho_da_policia_tackle.mp4",
    title: "O CARINHO DA POLÍCIA DO GTA 6 NO SUSPEITO 🚔💥",
    hook: "A POLÍCIA NÃO DEIXOU BARATO! 🚔",
    formato: "Direct Cut 9:16 + Narração Sarcástica BR",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Cerco policial pesado na floresta de Leonida! O cara achou que ia fugir a pé e tomou um tackle cinematográfico no capô. 😂🚔 @ggnochat",
    hashtags: "#gta6 #policiagta #gtavimoments #fuga #perseguicao #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/04_toretto_da_shopee_vasco.mp4",
    title: "TORETTO DA SHOPEE FOI DE VASCO NO GTA 6 💀🏍️",
    hook: "METEU O LOUCO DE MOTO E FOI DE BASE! 💀",
    formato: "Direct Cut 9:16 + Narração Sarcástica BR",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "O motoboy de Vice City achou que tava no Velozes e Furiosos. Enfiou a moto de frente no poste e voou pro além sem seguro de vida! 😂🏍️ @ggnochat",
    hashtags: "#gta6 #gtavimotors #toretto #foidebase #foidevasco #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/05_tiroteio_mira_de_botequim.mp4",
    title: "TIROTEIO COM MIRA DE BOTEQUIM NO GTA 6 💥🎯",
    hook: "MIRANDO NO INIMIGO E ACERTOU O PÉ! 😂",
    formato: "Direct Cut 9:16 + Narração Sarcástica BR",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Mira calibrada a base de Corote! O sujeito descarregou o pente inteiro na parede e a granada voltou direto no pé dele. 😂🎯 @ggnochat",
    hashtags: "#gta6 #gtavigameplay #tiroteio #miraruim #memesbr #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/06_rotatoria_virou_aviao.mp4",
    title: "METEU O LOUCO NA ROTATÓRIA E VIROU AVIÃO 🚀✈️",
    hook: "A ROTATÓRIA VIROU RAMPA DA NASA! 🚀",
    formato: "Direct Cut 9:16 + Narração Sarcástica BR",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Errou a entrada da rotatória e decolou pro espaço sideral! A física de veículos do GTA 6 não perdoa quem bebe e dirige. 😂🚀 @ggnochat",
    hashtags: "#gta6 #gtavifails #voandoalto #nasa #humorgamer #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/07_fuga_mais_ridicula_sarjeta.mp4",
    title: "A FUGA MAIS RIDÍCULA DA HISTÓRIA DO GTA 6 🤦‍♂️🏃",
    hook: "TENTOU PULAR O MURO E PRENSOU A CARA! 😂",
    formato: "Direct Cut 9:16 + Narração Sarcástica BR",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Tentando bancar o parkour na frente de três viaturas! Tropeçou na guia, beijou o asfalto e foi preso de graça. Vergonha alheia total! 😂 @ggnochat",
    hashtags: "#gta6 #fugafail #vergonhaalheia #policia #cortesdegta #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/08_carro_possuido_padre_kelmon.mp4",
    title: "CHAMA O PADRE QUE O CARRO TÁ POSSUÍDO NO GTA 6 ✝️🚗",
    hook: "O CARRO COMEÇOU A GIRAR SOZINHO! 🤯",
    formato: "Direct Cut 9:16 + Narração Sarcástica BR",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Glitch bizarro no posto de combustível! O carro começou a levitar em 360 graus parecendo o Exorcista automotivo de Vice City. 😂👻 @ggnochat",
    hashtags: "#gta6 #glitchgta #carropossuido #exorcista #humorbr #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/09_npc_sem_decimo_terceiro.mp4",
    title: "NPC DE OVO VIRADO E SEM DÉCIMO TERCEIRO NO GTA 6 😡💥",
    hook: "ESSE NPC NÃO TEM AMOR À VIDA! 😡",
    formato: "Direct Cut 9:16 + Narração Sarcástica BR",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Você esbarra no NPC e ele puxa uma doze do bolso sem falar bom dia! A inteligência artificial de Leonida tá estressada demais. 😂💥 @ggnochat",
    hashtags: "#gta6 #npcbravo #semdecimoterceiro #estresse #gtavi #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/10_salto_do_seculo_beijou_arvore.mp4",
    title: "O SALTO DO SÉCULO QUE BEIJOU A PALMEIRA NO GTA 6 🌴💀",
    hook: "SALTO PERFEITO ATÉ BATER NA PALMEIRA! 🌴",
    formato: "Direct Cut 9:16 + Narração Sarcástica BR",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Aceleração máxima na ponte de Vice City! O salto foi lindo, a trajetória impecável, mas tinha uma palmeira exatamente no meio do caminho! 😂🌴 @ggnochat",
    hashtags: "#gta6 #saltoperfeito #beijouaarvore #fails #memesgamer #shorts #reels #tiktok"
  },

  // 11-15: PAULINHO O LOKO (Fullscreen 9:16 Nativo + PiP Neon Pro)
  {
    src: "output/paulinho_corte_02_fuga_pip.mp4",
    title: "PAULINHO O LOKO NA FUGA MAIS INSANA DO GTA 6! 🚨💀",
    hook: "SAI DA RUA RAPAZ! VAZA MALUCO! 🚨💥",
    formato: "9:16 Fullscreen Nativo + PiP Neon",
    criador: "Paulinho o LOKO",
    desc: "Paulinho o LOKO na fuga mais desesperada de Vice City atropelando tudo e tomando tiro de fuzil: 'O cara sentou o aço meu amigo!' 😂🚔💥 @ggnochat",
    hashtags: "#gta6 #paulinhooloko #gtavi #cortes #fuga #policia #humor #games #ggnochat"
  },
  {
    src: "output/paulinho_corte_01_fullscreen_pip.mp4",
    title: "PAULINHO O LOKO ROUBOU A 1ª FERRARI NO GTA 6 E BATEU! 🏎️💥",
    hook: "PRIMEIRA FERRARI NO GTA 6 E BATEU! 🏎️💥",
    formato: "9:16 Fullscreen Nativo + PiP Neon",
    criador: "Paulinho o LOKO",
    desc: "Paulinho o LOKO roubou a Grotti Itali RSX no GTA 6 e nem 10 segundos depois conseguiu capotar o supercarro no guard rail! 😂🏎️ @ggnochat",
    hashtags: "#gta6 #paulinhooloko #ferrari #gtavi #cortes #games #humor #ggnochat"
  },
  {
    src: "output/extra_01_gta6_pro.mp4",
    title: "TIROTEIO INSANO NO BECO DE VICE CITY 💥🔫",
    hook: "ENTROU NO BECO E TOMOU CHUVA DE BALA! 💥",
    formato: "Direct Cut 9:16 Nativo + Safe Subtitles",
    criador: "Gameplay Puro",
    desc: "Tiroteio cerrado nos becos escuros de Vice City! A inteligência artificial dos inimigos no GTA 6 cerca de verdade. 💥🔫 @ggnochat",
    hashtags: "#gta6 #tiroteio #combate #gtavi #vicecity #shorts #reels #tiktok"
  },
  {
    src: "output/extra_02_gta6_pro.mp4",
    title: "BATIDA A 300 KM/H QUE FEZ O CARRO DECOLAR 🚀💥",
    hook: "ACELEROU TUDO E BATEU DE FRENTE! 🚀",
    formato: "Direct Cut 9:16 Nativo + Safe Subtitles",
    criador: "Gameplay Puro",
    desc: "Teste de velocidade insano na rodovia de Leonida. Colisão em alta velocidade que mandou o carro pra estratosfera! 🚀💥 @ggnochat",
    hashtags: "#gta6 #acidente #fisicagta #colisao #supercarros #shorts #reels #tiktok"
  },
  {
    src: "output/extra_03_gta6_pro.mp4",
    title: "A FUGA MAIS DESESPERADA DE VICE CITY 🚔🏃‍♂️",
    hook: "TENTOU DRIBLAR TRÊS VIATURAS! 🚔",
    formato: "Direct Cut 9:16 Nativo + Safe Subtitles",
    criador: "Gameplay Puro",
    desc: "Cerco policial pesado na esquina! O jogador meteu a marcha ré no desespero e quase escapou do cerco. 🚔🏃‍♂️ @ggnochat",
    hashtags: "#gta6 #fuga #policia #perseguicao #vicecity #shorts #reels #tiktok"
  },

  // 16-25: FELIPE NETO (Humor, Diálogos e Reações Exclusivas de Stream)
  {
    src: "lives/tO2qUggzukM/cortes/01-regra-basica-da-vida-no-gta-6.mp4",
    title: "A REGRA BÁSICA DA VIDA NO GTA 6 SEGUNDO FELIPE NETO 😂",
    hook: "A REGRA DE OURO DO GTA 6! 😂",
    formato: "Split Screen Pro + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "Felipe Neto jogando GTA 6 e ensinando a regra básica de sobrevivência em Leonida: não confie em ninguém na rua! 😂 @ggnochat",
    hashtags: "#gta6 #felipeneto #gtavibrasil #humor #regrasdavida #shorts #reels #tiktok"
  },
  {
    src: "lives/tO2qUggzukM/cortes/02-aqui-no-brasil-e-lucia.mp4",
    title: "AQUI NO BRASIL É LÚCIA! 😂🇧🇷",
    hook: "PRONÚNCIA BRASILEIRA DA LÚCIA! 🇧🇷",
    formato: "Split Screen Pro + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "Gringo fala 'Lúcia' com sotaque chique, mas aqui no Brasil é Lúcia da quebrada! Felipe Neto reagindo à protagonista. 😂🇧🇷 @ggnochat",
    hashtags: "#gta6 #felipeneto #lucia #brasil #humorgamer #shorts #reels #tiktok"
  },
  {
    src: "lives/tO2qUggzukM/cortes/03-meu-publico-nao-e-de-gta.mp4",
    title: "MEU PÚBLICO NÃO É DE GTA? OLHA A REAÇÃO! 😂🎮",
    hook: "QUANDO O STREAMER TENTA JOGAR SÉRIO! 😂",
    formato: "Split Screen Pro + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "Felipe Neto tentando explicar o jogo enquanto o caos absoluto acontece ao vivo na tela! 😂🎮 @ggnochat",
    hashtags: "#gta6 #felipeneto #livegta #gameplaybrasil #shorts #reels #tiktok"
  },
  {
    src: "lives/tO2qUggzukM/cortes/04-primeiro-assalto-no-gta-6.mp4",
    title: "O PRIMEIRO ASSALTO DE JASON E LÚCIA NO GTA 6 🔫💰",
    hook: "PRIMEIRO ASSALTO DA HISTÓRIA! 💰",
    formato: "Split Screen Pro + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "O momento mais aguardado da história dos games: Jason e Lúcia entrando na lojinha de conveniência no primeiro assalto do GTA 6! 🔫💰 @ggnochat",
    hashtags: "#gta6 #felipeneto #assalto #jasonelucia #historiagta #shorts #reels #tiktok"
  },
  {
    src: "lives/tO2qUggzukM/cortes/05-sai-daqui-que-eu-sou-o-fiuk.mp4",
    title: "SAI DAQUI QUE EU SOU O FIUK! 😂🚗",
    hook: "CONFUNDIU O PERSONAGEM COM O FIUK! 😂",
    formato: "Split Screen Pro + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "O visual do Jason em Leonida rendeu a melhor zoeira da live do Felipe Neto: 'Sai daqui que eu sou o Fiuk!' 😂🚗 @ggnochat",
    hashtags: "#gta6 #felipeneto #fiuk #memesbr #jason #shorts #reels #tiktok"
  },
  {
    src: "lives/tO2qUggzukM/cortes/06-respeitando-as-leis-no-gta-6.mp4",
    title: "TENTANDO RESPEITAR AS LEIS DE TRÂNSITO NO GTA 6 🚦😇",
    hook: "TENTOU ANDAR NA LINHA E OLHA O QUE DEU! 🚦",
    formato: "Split Screen Pro + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "Ele tentou parar no sinal vermelho e respeitar os pedestres... até um NPC maluco passar por cima do capô! Não dá pra ser certinho no GTA 6. 😂🚦 @ggnochat",
    hashtags: "#gta6 #felipeneto #transito #leisdegta #humor #shorts #reels #tiktok"
  },
  {
    src: "lives/tO2qUggzukM/cortes/07-o-jason-e-bonito-demais-pro-gta.mp4",
    title: "O JASON É BONITO DEMAIS PRO GTA 6? 😂🔥",
    hook: "ANALISANDO A BELEZA DO PROTAGONISTA! 😂",
    formato: "Split Screen Pro + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "Felipe Neto analisando os detalhes gráficos surreais do rosto e da postura do Jason no GTA 6. Rockstar caprichou demais! 🔥 @ggnochat",
    hashtags: "#gta6 #felipeneto #jason #graficos #rockstargames #shorts #reels #tiktok"
  },
  {
    src: "lives/tO2qUggzukM/cortes/08-cobrando-aluguel-no-gta-6.mp4",
    title: "COBRANDO O ALUGUEL NO GTA 6 ESTILO SEU BARRIGA 🏠💰",
    hook: "CHEGOU COBRANDO O ALUGUEL! 💰",
    formato: "Split Screen Pro + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "Momento cômico na vizinhança de Vice City: 'Cadê o dinheiro do aluguel?' Ninguém escapa da cobrança! 😂🏠 @ggnochat",
    hashtags: "#gta6 #felipeneto #aluguel #humorbrasil #cortes #shorts #reels #tiktok"
  },
  {
    src: "output/extra_07_gta6_pro.mp4",
    title: "FELIPE NETO DESCOBRINDO A FÍSICA DO GTA 6 😂💥",
    hook: "TENTOU ANDAR RETO E CAPOTOU! 😂",
    formato: "Direct Cut 9:16 Nativo + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "Primeiros minutos explorando Vice City e a física do carro cobrou caro! Não tem como andar em linha reta em Leonida. 😂 @ggnochat",
    hashtags: "#gta6 #felipeneto #fisica #capotou #memesgta #shorts #reels #tiktok"
  },
  {
    src: "output/extra_08_gta6_pro.mp4",
    title: "O PRIMEIRO TIROTEIO DO FELIPE NETO NO GTA 6 🔫💥",
    hook: "MIROU PRA UM LADO E O TIRO FOI PRO OUTRO! 😂",
    formato: "Direct Cut 9:16 Nativo + Safe Subtitles",
    criador: "Felipe Neto",
    desc: "O recoil das armas no GTA 6 tá pesado demais! Felipe Neto tentando acertar o alvo e descarregando nas nuvens. 😂🔫 @ggnochat",
    hashtags: "#gta6 #felipeneto #tiroteio #miradescalibrada #shorts #reels #tiktok"
  },

  // 26-35: STREAMERS INTERNACIONAIS & SHOWCASE ÉPICO (Reações Caóticas, Emoção e Glitches)
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/01_guindaste_lucia_queda.mp4",
    title: "ELE ACHOU QUE IA ESCAPAR NO TOPO DO MUNDO 💀",
    hook: "500 METROS DE ALTURA EM VICE CITY! 😱",
    formato: "Split Screen 40/60 Cinema Pro",
    criador: "ElRubius",
    desc: "O streamer subiu até a ponta do guindaste mais alto de Leonida e a queda livre foi espetacular! Reação impagável. 😂💀 @ggnochat",
    hashtags: "#gta6 #elrubius #quedalivre #guindaste #viral #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/02_pedagio_carro_preso.mp4",
    title: "ISSO NÃO PODIA TER ACONTECIDO NO GTA 6 😂",
    hook: "O PEDÁGIO ENGOLIU O CARRO INTEIRO! 😂",
    formato: "Split Screen 40/60 Cinema Pro",
    criador: "Jerma985",
    desc: "Tentou furar o pedágio na velocidade máxima e o carro entalou na cabine da NPC! Nem os bugs do GTA 5 chegavam a esse nível. 😂 @ggnochat",
    hashtags: "#gta6 #jerma985 #fails #glitch #comedy #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/03_policia_blitz_floresta.mp4",
    title: "A POLÍCIA DO GTA 6 VEIO COM SANGUE NOS OLHOS 🚔",
    hook: "A POLÍCIA NÃO DEIXOU BARATO! 🚔",
    formato: "Direct Cut 9:16 Fullscreen",
    criador: "Gameplay Internacional",
    desc: "Cerco policial cinematográfico na mata densa de Leonida. A inteligência artificial dos policiais do GTA 6 não dá trégua! 🚔 @ggnochat",
    hashtags: "#gta6 #policia #fuga #floresta #perseguicao #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/04_acidente_motoqueiro_ragdoll.mp4",
    title: "A FÍSICA RAGDOLL DO GTA 6 SIMPLESMENTE QUEBROU 😂",
    hook: "O CARA VOOU DUAS QUADRAS NO IMPACTO! 💥",
    formato: "Direct Cut 9:16 Fullscreen",
    criador: "Gameplay Internacional",
    desc: "Acidente inacreditável de moto em Vice City! O boneco voou por cima de três carros e caiu em pé na calçada. Física pura da Rockstar! 😂 @ggnochat",
    hashtags: "#gta6 #ragdoll #acidente #moto #fails #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/05_lucia_she_hulk_marombeira.mp4",
    title: "LÚCIA VIROU A SHE-HULK NO MEIO DA RUA NO GTA 6 🥊💃",
    hook: "LÚCIA BOTOU TODO MUNDO PRA DORMIR! 🥊",
    formato: "Split Screen 40/60 Cinema Pro",
    criador: "Showcase Internacional",
    desc: "A força bruta da Lúcia no combate corpo a corpo! Distribuiu soco em todo mundo na praia de Vice City sem tomar um arranhão. 🥊💃 @ggnochat",
    hashtags: "#gta6 #lucia #shehulk #combate #boxe #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/06_cachorros_namorando_vegetta.mp4",
    title: "VEGETTA777 NÃO ACREDITOU NO QUE VIU NO GTA 6 😂🐕",
    hook: "OS ANIMAIS DO GTA 6 TÃO MUITO REAIS! 😂",
    formato: "Split Screen 40/60 Cinema Pro",
    criador: "Vegetta777",
    desc: "Vegetta777 passeando pelas ruas de Vice City e encontrando a cena mais inusitada do reino animal digital! Reação hilária. 😂🐕 @ggnochat",
    hashtags: "#gta6 #vegetta777 #memes #animais #humorgamer #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/07_jaula_de_urso_na_ponte.mp4",
    title: "CRIARAM UMA ARMADILHA MORTAL NA PONTE DO GTA 6 🌉😱",
    hook: "BLOQUEOU A PONTE COM O CARRO E OLHA ISSO! 😱",
    formato: "Direct Cut 9:16 Fullscreen",
    criador: "Gameplay Internacional",
    desc: "Engavetamento monstro na ponte principal de Vice City! Explosões em cadeia dignas de filme de Hollywood. 🌉💥 @ggnochat",
    hashtags: "#gta6 #ponte #explosao #engavetamento #acao #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/08_caseoh_choque_posto_gasolina.mp4",
    title: "CASEOH CAUSOU A MAIOR EXPLOSÃO DO GTA 6 💥🍔",
    hook: "EXPLODIU O POSTO INTEIRO DE UMA VEZ! 💥",
    formato: "Split Screen 40/60 Cinema Pro",
    criador: "CaseOh",
    desc: "A reação lendária do CaseOh ao encostar de raspão na bomba de gasolina e mandar o quarteirão inteiro pelos ares! Gritaria pura. 😂💥 @ggnochat",
    hashtags: "#gta6 #caseoh #explosao #posto #humor #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/09_despencou_do_viaduto_comeonitsabdi.mp4",
    title: "ELE ACHOU QUE O VIADUTO TINHA SAÍDA NO GTA 6 💀",
    hook: "DESPENCOU DO VIADUTO NA VELOCIDADE MÁXIMA! 💀",
    formato: "Split Screen 40/60 Cinema Pro",
    criador: "Comeonitsabdi",
    desc: "Seguiu o GPS cegamente e o viaduto tava em obras! Queda espetacular direto na água. A reação do streamer vale ouro! 😂 @ggnochat",
    hashtags: "#gta6 #fails #viaduto #quedalivre #cortesdegta #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/10_speed_carro_pegando_fogo.mp4",
    title: "ISHOWSPEED DESESPERADO COM O CARRO PEGANDO FOGO 🚒🔥",
    hook: "O CARRO DO SPEED PEGOU FOGO DO NADA! 🔥",
    formato: "Split Screen 40/60 Cinema Pro",
    criador: "IShowSpeed",
    desc: "Speed tentando apagar o fogo do motor e buzinando desesperado enquanto a polícia cerca o carro. Caos total em Vice City! 😂🔥 @ggnochat",
    hashtags: "#gta6 #ishowspeed #speed #fogo #humor #gritaria #shorts #reels #tiktok"
  },

  // 36-45: LABORATÓRIO CRIATIVO (Modelos Replay Zoom, SFX Earshot, Stop the Scroll)
  {
    src: "output/corte_03_modelo_c_replay_zoom.mp4",
    title: "REPLAY COM ZOOM DRAMÁTICO NA BATIDA DO GTA 6 🔍💥",
    hook: "OLHA ESSE DETALHE EM CÂMERA LENTA! 🔍",
    formato: "Modelo C (Replay Zoom & Slow Motion)",
    criador: "GG NO CHAT Lab",
    desc: "Análise frame a frame da deformação do metal no GTA 6 com zoom 2x no exato instante do impacto. O nível de física é absurdo! 🔍💥 @ggnochat",
    hashtags: "#gta6 #replay #zoom #slowmotion #fisicagta #shorts #reels #tiktok"
  },
  {
    src: "output/corte_05_modelo_e_sfx_earshot.mp4",
    title: "O IMPACTO SONORO DA FÍSICA DO GTA 6 🔊💥",
    hook: "OUVE O SOM DESSA PANCADA NO GTA 6! 🔊",
    formato: "Modelo E (Sound Design Punch Earshot)",
    criador: "GG NO CHAT Lab",
    desc: "Trabalho sonoro com impactos procedurais pesados nas curvas e colisões de Vice City. Use fones de ouvido para sentir a pressão! 🔊💥 @ggnochat",
    hashtags: "#gta6 #sounddesign #earshot #sfx #audio #shorts #reels #tiktok"
  },
  {
    src: "output/corte_01_modelo_a_reaction_stack.mp4",
    title: "A REAÇÃO AO VIVO MAIS VIRAL DO GTA 6 😱⚡",
    hook: "A REAÇÃO DELE AO VER ESSE GRÁFICO! 😱",
    formato: "Modelo A (Reaction Stack 35/65)",
    criador: "GG NO CHAT Lab",
    desc: "O streamer boquiaberto ao contemplar a iluminação volumétrica do pôr do sol em Vice City pela primeira vez! 🔥 @ggnochat",
    hashtags: "#gta6 #reacao #graficos #vicecity #nextgen #shorts #reels #tiktok"
  },
  {
    src: "output/corte_02_modelo_b_gameplay_pip.mp4",
    title: "COMO PILOTAR SUPERCARRO NO GTA 6 SEM BATER 🏎️💨",
    hook: "PILOTAGEM CIRÚRGICA NA RODOVIA! 🏎️",
    formato: "Modelo B (Fullscreen + PiP Streamer)",
    criador: "GG NO CHAT Lab",
    desc: "Costurando o trânsito da Ocean Drive a mais de 250 km/h sem encostar em um único retrovisor! 🏎️💨 @ggnochat",
    hashtags: "#gta6 #pilotagem #supercarros #drift #habilidade #shorts #reels #tiktok"
  },
  {
    src: "output/corte_04_modelo_d_humor_bastidores.mp4",
    title: "BASTIDORES E ZOEEIRA NO MAPA DO GTA 6 😂🌴",
    hook: "COISAS QUE VOCÊ NÃO REPAROU NO CENÁRIO! 🌴",
    formato: "Modelo D (Humor & Curiosidades)",
    criador: "GG NO CHAT Lab",
    desc: "Easter eggs escondidos e piadas sutis espalhadas nas placas de publicidade de Leonida. Rockstar nunca decepciona! 😂 @ggnochat",
    hashtags: "#gta6 #eastereggs #curiosidades #vicecity #detalhes #shorts #reels #tiktok"
  },
  {
    src: "output/corte_1_galao_stop_the_scroll.mp4",
    title: "O GALÃO DE GASOLINA MAIS EXPLOSIVO DO GTA 6 ⛽💥",
    hook: "TIROU NO GALÃO E OLHA O RESULTADO! ⛽",
    formato: "Stop the Scroll High Retention",
    criador: "GG NO CHAT Lab",
    desc: "A física de fluidos e fogo do GTA 6 reagindo à faísca do fuzil. Retenção pura nos primeiros segundos! ⛽💥 @ggnochat",
    hashtags: "#gta6 #galao #gasolina #fogo #explosao #shorts #reels #tiktok"
  },
  {
    src: "output/v2_modelo_1_split.mp4",
    title: "SPLIT SCREEN VICE CITY NIGHTLIFE NO GTA 6 🌃✨",
    hook: "A VIDA NOTURNA DE VICE CITY TÁ INSANA! 🌃",
    formato: "Split Screen Pro Neon Edition",
    criador: "GG NO CHAT Lab",
    desc: "A noite neon de Vice City vista em formato vertical dinâmico. Reflexos ray-tracing na pista molhada! ✨ @ggnochat",
    hashtags: "#gta6 #nightlife #neon #vicecity #raytracing #shorts #reels #tiktok"
  },
  {
    src: "output/v2_modelo_2_web_analise.mp4",
    title: "ANÁLISE RÁPIDA: A IA DOS PEDESTRES NO GTA 6 🚶‍♂️🧠",
    hook: "OS PEDESTRES AGORA REAGEM DE VERDADE! 🧠",
    formato: "Análise Dinâmica 9:16",
    criador: "GG NO CHAT Lab",
    desc: "Os NPCs de Vice City agora conversam entre si, tiram selfie e reagem até ao barulho do motor do seu carro! 🧠🚶‍♂️ @ggnochat",
    hashtags: "#gta6 #inteligenciaartificial #npcs #tecnologia #shorts #reels #tiktok"
  },
  {
    src: "output/v2_modelo_3_direct_short.mp4",
    title: "A VELOCIDADE BRUTA DOS MUSCLE CARS NO GTA 6 🏁🔥",
    hook: "OUVE O RONCO DESSE V8 EM LEONIDA! 🔥",
    formato: "Direct Short 9:16 Immersive",
    criador: "GG NO CHAT Lab",
    desc: "Aceleração em linha reta na ponte interestadual. O som do motor V8 ecoando pelo mapa! 🏁🔥 @ggnochat",
    hashtags: "#gta6 #musclecar #v8 #ronco #velocidade #shorts #reels #tiktok"
  },
  {
    src: "output/v2_modelo_4_framed_edition.mp4",
    title: "VICE CITY GOLD EDITION: O TOPO DO CRIME 👑💰",
    hook: "O IMPÉRIO DO CRIME EM LEONIDA COMEÇA AQUI! 👑",
    formato: "Framed Luxury Edition 9:16",
    criador: "GG NO CHAT Lab",
    desc: "Visão cinematográfica das mansões e coberturas de luxo em Vice City. Jason e Lúcia no comando! 👑💰 @ggnochat",
    hashtags: "#gta6 #luxo #mansoes #imperio #vicecity #shorts #reels #tiktok"
  },

  // 46-50: CORTES EXTRAS PRO (Glitches, Manobras e Combate de Alta Intensidade)
  {
    src: "output/extra_04_gta6_pro.mp4",
    title: "O GLITCH MAIS BIZARRO JÁ VISTO NO GTA 6 🤯🕳️",
    hook: "O CARRO ATRAVESSOU A TERRA! 🤯",
    formato: "Direct Cut 9:16 Nativo + Safe Subtitles",
    criador: "Gameplay Puro",
    desc: "Ele bateu de leve na calçada e o chão simplesmente desapareceu! Queda infinita no submundo de Vice City. 😂🕳️ @ggnochat",
    hashtags: "#gta6 #glitch #bug #limbo #humor #shorts #reels #tiktok"
  },
  {
    src: "output/extra_05_gta6_pro.mp4",
    title: "ESSE NPC DECIDIU COMPRAR BRIGA NO GTA 6 🥊😡",
    hook: "O NPC NÃO LEVOU DESAFORO PRA CASA! 🥊",
    formato: "Direct Cut 9:16 Nativo + Safe Subtitles",
    criador: "Gameplay Puro",
    desc: "Jason esbarrou sem querer no tiozão e o NPC puxou um soco direto no queixo! NPCs de Leonida não têm paciência nenhuma. 😂🥊 @ggnochat",
    hashtags: "#gta6 #npcbravo #briga #soco #leonida #shorts #reels #tiktok"
  },
  {
    src: "output/extra_06_gta6_pro.mp4",
    title: "O DRIFT MAIS LIMPO QUE VOCÊ VAI VER HOJE 🔥🏎️",
    hook: "CURVA PERFEITA A 200 POR HORA! 🔥",
    formato: "Direct Cut 9:16 Nativo + Safe Subtitles",
    criador: "Gameplay Puro",
    desc: "Entrando de lado na Ocean Drive e tirando tinta do poste a mais de 200 km/h! Pilotagem nível Toretto profissional. 🚀🏎️ @ggnochat",
    hashtags: "#gta6 #drift #pilotagem #toretto #curvaperfeita #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/03_policia_narracao_sarcasmo.mp4",
    title: "QUANDO A POLÍCIA DO GTA 6 NÃO TE DÁ SEGUNDA CHANCE 🚔💀",
    hook: "CERCO POLICIAL IMPLACÁVEL! 🚔",
    formato: "Direct Cut 9:16 + Narração Sarcástica",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Tiroteio e perseguição implacável no meio da vegetação densa. O cerco fechou em 10 segundos! 🚔💀 @ggnochat",
    hashtags: "#gta6 #policia #fuga #perseguicao #gtavi #shorts #reels #tiktok"
  },
  {
    src: "GTA6_HIGHLIGHTS/05_EXPORTADOS/04_motoqueiro_cultura_br.mp4",
    title: "O MOTOBOY DE VICE CITY NÃO TEM UM DIA DE PAZ 🏍️😂",
    hook: "MOTOBOY DE LEONIDA É DIFERENCIADO! 🏍️",
    formato: "Direct Cut 9:16 + Narração Sarcástica",
    criador: "Gameplay Puro / GG NO CHAT",
    desc: "Entregador do iFood em Vice City tentando fazer o corre do dia e voando por cima da fiação elétrica! 😂🏍️ @ggnochat",
    hashtags: "#gta6 #motoboy #entrega #humorbrasil #cortes #shorts #reels #tiktok"
  }
];

console.log(`======================================================`);
console.log(`MONTANDO PACOTE OFICIAL DE 50 CORTES PARA HOJE`);
console.log(`======================================================\n`);

// Schedule calculation for TODAY (from 15:50 to 23:55 BRT, ~9.5 minutes apart)
const startHour = 15;
const startMinute = 50;
const totalMinutes = (23 * 60 + 55) - (startHour * 60 + startMinute); // 485 mins
const interval = totalMinutes / (list50.length - 1);

let markdownTable = `# 🚀 GRADE DE POSTAGEM DE HOJE — 50 CORTES MASTERS GG NO CHAT (@ggnochat)
**Data:** 22/11/2026 | **Meta:** 50 Cortes Verticais (Shorts, Reels, TikTok)  
**Padrão Técnico:** 1080x1920 (9:16 Nativo), H.264, Áudio Normalizado (-16 LUFS), Safe Zones Respeitadas.

---

## 📅 Tabela de Publicação Diária (15:50 até 23:55 BRT)

| # | Horário | Arquivo de Vídeo | Formato / Estilo | Título do Corte | Gancho Inicial (0-3s) |
|---|---|---|---|---|---|
`;

list50.forEach((item, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  const targetMp4 = path.join(vidsDir, `corte_${num}.mp4`);
  const targetConf = path.join(confDir, `corte_${num}-conferir.jpg`);
  const targetTxt = path.join(metaDir, `corte_${num}.txt`);

  // Calculate posting time
  const currentTotalMin = Math.round((startHour * 60 + startMinute) + (idx * interval));
  const h = String(Math.floor(currentTotalMin / 60)).padStart(2, '0');
  const m = String(currentTotalMin % 60).padStart(2, '0');
  const horaPost = `${h}:${m}`;

  // Copy MP4
  const sourceMp4 = path.resolve(item.src);
  if (!fs.existsSync(sourceMp4)) {
    throw new Error(`Arquivo fonte não encontrado: ${sourceMp4}`);
  }
  fs.copyFileSync(sourceMp4, targetMp4);

  // Generate or copy contact sheet
  runCmd(config.bin.ffmpeg, [
    '-i', targetMp4,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    '-y',
    targetConf
  ]);

  // Build metadata .txt content
  const metaContent = `=====================================================
CORTE #${num} — GG NO CHAT (@ggnochat)
HORÁRIO RECOMENDADO DE HOJE: ${horaPost} BRT
ARQUIVO: corte_${num}.mp4
FORMATO: ${item.formato}
CRIADOR / FONTE: ${item.criador}
=====================================================

TITULO:
${item.title}

GANCHO VISUAL (0-3.5s):
${item.hook}

LEGENDA PARA POSTAGEM (1-CLICK COPY):
${item.desc}

HASHTAGS:
${item.hashtags}
`;
  fs.writeFileSync(targetTxt, metaContent, 'utf8');

  // Add to markdown table
  markdownTable += `| **${num}** | \`${horaPost}\` | [corte_${num}.mp4](file:///${targetMp4.replace(/\\/g, '/')}) | ${item.formato} | ${item.title} | *${item.hook}* |\n`;

  console.log(`[${num}/50] [${horaPost}] Pronto: corte_${num}.mp4 | ${item.title.slice(0, 40)}...`);
});

// Append quick copy details to markdown
markdownTable += `\n\n---\n\n## 📝 Textos Prontos de 1-Click Copy para Todos os 50 Cortes:\n\n`;

list50.forEach((item, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  const currentTotalMin = Math.round((startHour * 60 + startMinute) + (idx * interval));
  const h = String(Math.floor(currentTotalMin / 60)).padStart(2, '0');
  const m = String(currentTotalMin % 60).padStart(2, '0');
  const horaPost = `${h}:${m}`;
  const targetMp4 = path.join(vidsDir, `corte_${num}.mp4`);
  const targetConf = path.join(confDir, `corte_${num}-conferir.jpg`);

  markdownTable += `### Corte #${num} — Postagem às ${horaPost} BRT
- **Vídeo:** [corte_${num}.mp4](file:///${targetMp4.replace(/\\/g, '/')})
- **Folha de Prova:** [corte_${num}-conferir.jpg](file:///${targetConf.replace(/\\/g, '/')})
- **Formato:** ${item.formato} (${item.criador})

\`\`\`text
${item.title}

${item.desc}

${item.hashtags}
\`\`\`

---
`;
});

const mdPath = path.join(targetDir, 'GRADE_COMPLETA_50_CORTES_HOJE.md');
fs.writeFileSync(mdPath, markdownTable, 'utf8');

console.log(`\n======================================================`);
console.log(`✅ PACOTE DE 50 CORTES DE HOJE FINALIZADO COM SUCESSO!`);
console.log(`- Diretório de Vídeos: ${vidsDir} (50 arquivos MP4)`);
console.log(`- Folhas de Prova: ${confDir} (50 contact sheets JPG)`);
console.log(`- Metadados: ${metaDir} (50 arquivos TXT)`);
console.log(`- Grade de Postagem Consolidada: ${mdPath}`);
console.log(`======================================================\n`);
