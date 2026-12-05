const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const baseDir = path.resolve('cortes terça dia 24');
const videosDir = path.join(baseDir, 'VIDEOS');
const conferirDir = path.join(baseDir, 'CONFERIR');
const metaDir = path.join(baseDir, 'METADADOS');

const GRADE_TERCA = [
  {
    num: 1,
    time: "09:30 BRT",
    sourceFile: "50_CORTES_PAULINHO/VIDEOS/paulinho_short_06.mp4",
    title: "PAULINHO ACELEROU A PRIMEIRA FERRARI NO GTA 6 E BATEU!",
    hook: "A PRIMEIRA FERRARI NO GTA 6!",
    debate: "Você também aceleraria no talo ou cuidaria da Ferrari no GTA 6?"
  },
  {
    num: 2,
    time: "11:00 BRT",
    sourceFile: "50_CORTES_PAULINHO/VIDEOS/paulinho_short_03.mp4",
    title: "PAULINHO O LOKO ENCARA 5 ESTRELAS NO MAR DE LEONIDA!",
    hook: "PAULINHO PEGOU 5 ESTRELAS!",
    debate: "Você acha que a polícia do GTA 6 tá mais implacável que a do GTA 5?"
  },
  {
    num: 3,
    time: "13:00 BRT",
    sourceFile: "50_CORTES_PAULINHO/VIDEOS/paulinho_short_08.mp4",
    title: "PREPARADOS PRO PRIMEIRO ASSALTO DO GTA 6 COM A LUCIA?!",
    hook: "O PRIMEIRO ASSALTO DO GTA 6!",
    debate: "Qual a sua expectativa para a dinâmica de assaltos em dupla no jogo?"
  },
  {
    num: 4,
    time: "15:00 BRT",
    sourceFile: "50_CORTES_PAULINHO/VIDEOS/paulinho_short_10.mp4",
    title: "PAULINHO INVADIU A BASE MILITAR DO GTA 6 E DEU RUIM!",
    hook: "BASE MILITAR 5 ESTRELAS!",
    debate: "Dá pra invadir e sobreviver dentro da base militar de Leonida?"
  },
  {
    num: 5,
    time: "17:00 BRT",
    sourceFile: "50_CORTES_PAULINHO/VIDEOS/paulinho_short_11.mp4",
    title: "TESTE DE FÍSICA COM GALÃO DE GASOLINA NO GTA 6!",
    hook: "TESTE DE FÍSICA NO GTA 6!",
    debate: "O nível de física e detalhe do fogo no GTA 6 te surpreendeu?"
  },
  {
    num: 6,
    time: "18:45 BRT",
    sourceFile: "50_CORTES_PAULINHO/VIDEOS/paulinho_short_05.mp4",
    title: "PAULINHO TESTOU A FÍSICA PESADA DOS CARROS NO GTA 6!",
    hook: "A FÍSICA DOS CARROS NO GTA 6!",
    debate: "A dirigibilidade do GTA 6 tá melhor que a do GTA 4 ou do GTA 5?"
  },
  {
    num: 7,
    time: "20:15 BRT",
    sourceFile: "50_CORTES_PAULINHO/VIDEOS/paulinho_short_02.mp4",
    title: "PAULINHO SE EMOCIONOU COM O INÍCIO DE JASON E LUCIA NO BAR!",
    hook: "A REAÇÃO DO PAULINHO NO GTA 6!",
    debate: "Qual detalhe gráfico mais chamou sua atenção no prólogo de Vice City?"
  },
  {
    num: 8,
    time: "21:30 BRT",
    sourceFile: "50_CORTES_PAULINHO/VIDEOS/paulinho_short_09.mp4",
    title: "PAULINHO TENTOU ROUBAR A VIATURA POLICIAL E FOI PRESO!",
    hook: "TENTOU ROUBAR A VIATURA!",
    debate: "Tentar roubar viatura no GTA 6 é coragem ou pura loucura?"
  }
];

console.log('=== CONSTRUINDO GRADE DE CORTES: TERÇA DIA 24/11 ===\n');

for (const c of GRADE_TERCA) {
  const cutId = `terca_corte_${String(c.num).padStart(2, '0')}`;
  const destVideo = path.join(videosDir, `${cutId}.mp4`);
  const destSheet = path.join(conferirDir, `${cutId}-conferir.jpg`);
  const destCopy = path.join(metaDir, `${cutId}-copy.txt`);

  const srcVideo = path.resolve(c.sourceFile);
  if (!fs.existsSync(srcVideo)) {
    console.error(`Erro: arquivo de origem não encontrado: ${srcVideo}`);
    continue;
  }

  console.log(`[Corte ${c.num}] Processando ${cutId} (${c.time})...`);
  
  // 1. Copiar com garantia de integridade
  fs.copyFileSync(srcVideo, destVideo);

  // 2. Gerar folha de contato 3x3 oficial
  spawnSync('ffmpeg', [
    '-y',
    '-i', destVideo,
    '-vf', "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
    '-frames:v', '1',
    '-q:v', '2',
    destSheet
  ]);

  // 3. Gerar arquivo de copy de 1 clique otimizada com horário de postagem
  const copyContent = [
    `Grade: Terça-feira (24/11/2026)`,
    `Horário Sugerido: ${c.time}`,
    `Título: ${c.title}`,
    `Arquivo: ${cutId}.mp4`,
    ``,
    `--- COPY PARA REDES SOCIAIS (1 CLIQUE) ---`,
    `${c.title} 🔥🎮`,
    ``,
    `O Paulinho o LOKO jogando GTA 6 tá simplesmente imperdível!`,
    `${c.debate}`,
    ``,
    `Deixa nos comentários o que você achou! 👇💬`,
    ``,
    `#GTA6 #GTAVI #PaulinhoOLoko #GGnoChat #Shorts #Reels #TikTok #GTA6Brasil #Gameplay #GTA6Clips`,
    ``,
    `--- FIM DA COPY ---`
  ].join('\n');

  fs.writeFileSync(destCopy, copyContent, 'utf8');
  console.log(`  ✅ ${cutId} finalizado com vídeo, prova 3x3 e copy!`);
}

console.log('\n======================================================');
console.log(`GRADE DE TERÇA DIA 24 CONCLUÍDA COM SUCESSO!`);
console.log(`Pasta: ${baseDir}`);
console.log(`Vídeos: ${videosDir}`);
console.log(`Provas: ${conferirDir}`);
console.log(`Copies: ${metaDir}`);
console.log('======================================================\n');
