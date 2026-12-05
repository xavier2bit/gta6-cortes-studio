const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const origDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\01_ORIGINAIS";
const cleanDir = "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\cortes_precisos";
fs.mkdirSync(cleanDir, { recursive: true });

// Tabela de corte exato de CENA ÚNICA (sem misturar clipes diferentes do Red Arcade)
const exactCuts = [
  {
    id: "01",
    file: "01_guindaste_raw.mp4",
    outName: "01_elrubius_guindaste_clean.mp4",
    ss: "00:00.0",
    to: "00:11.2",
    desc: "ElRubius arremessa Lúcia do guindaste de 500m em queda livre e fica em choque"
  },
  {
    id: "02",
    file: "02_pedagio_raw.mp4",
    outName: "02_jerma_pedagio_clean.mp4",
    ss: "00:00.0",
    to: "00:11.2",
    desc: "Jerma985 entala carro no pedágio e a cobradora sai da cabine encarando em choque"
  },
  {
    id: "03",
    file: "03_policia_raw.mp4",
    outName: "03_peanut_policia_clean.mp4",
    ss: "00:03.6", // CORTA FORA O TUBARÃO / WASTED!
    to: "00:23.8",
    desc: "TheBurntPeanut para o Porsche pra ver maluco no capô da polícia ameaçando voar e levando taser"
  },
  {
    id: "04",
    file: "04_motoqueiro_raw.mp4",
    outName: "04_peanut_moto_taxi_clean.mp4",
    ss: "00:05.2", // CORTA FORA O DOMDAJEBEST!
    to: "00:14.8", // CORTA ANTES DA TELA PRETA / RESPAWN!
    desc: "TheBurntPeanut e Lúcia na moto colidindo de frente com táxi verde e voando em ragdoll"
  },
  {
    id: "05",
    file: "05_tiroteio_raw.mp4",
    outName: "05_lucia_shehulk_clean.mp4",
    ss: "00:07.4", // CORTA FORA O TÁXI NO ESCURO!
    to: "00:21.8",
    desc: "Lúcia She-Hulk marombeira bombada falando no celular enquanto Jason tenta abraçar com medo"
  },
  {
    id: "06",
    file: "06_acidente_raw.mp4",
    outName: "06_vegetta_cachorros_clean.mp4",
    ss: "00:08.8", // CORTA FORA QUEDA DO BARCO E CAMIONETE ESMAGANDO MOTO!
    to: "00:21.8",
    desc: "Vegetta777 chega de caminhonete e flagra dois cachorros namorando no meio da rua"
  },
  {
    id: "07",
    file: "07_fuga_raw.mp4",
    outName: "07_milu_urso_clean.mp4",
    ss: "00:00.0",
    to: "00:21.8",
    desc: "Jason atira no cadeado do caminhão do Leonida Animal Services pra libertar a jaula do urso"
  },
  {
    id: "08",
    file: "08_glitch_raw.mp4",
    outName: "08_caseoh_tubarao_clean.mp4",
    ss: "00:13.2", // CORTA FORA O POSTO DO TRASHYFS!
    to: "00:21.8",
    desc: "CaseOh mergulhando no oceano profundo com tubarões e ficando com a boca aberta de pavor"
  },
  {
    id: "09",
    file: "09_npc_raw.mp4",
    outName: "09_abdi_viaduto_clean.mp4",
    ss: "00:00.0",
    to: "00:11.2", // CORTA ANTES DO PRÓXIMO EPISÓDIO
    desc: "Comeonitsabdi toma pit de SUV no viaduto, capota sobre a mureta e despenca no abismo"
  },
  {
    id: "10",
    file: "10_manobra_raw.mp4",
    outName: "10_speed_fogo_clean.mp4",
    ss: "00:00.0",
    to: "00:16.8", // CORTA ANTES DO CARA DORMINDO
    desc: "IShowSpeed entra em pânico com mulher olhando carro em chamas com motorista pegando fogo"
  }
];

console.log("✂️ Cortando com precisão cirúrgica os 10 clipes...");
for (const cut of exactCuts) {
  const inPath = path.join(origDir, cut.file);
  const outPath = path.join(cleanDir, cut.outName);
  const cmd = `ffmpeg -y -ss ${cut.ss} -to ${cut.to} -i "${inPath}" -c:v libx264 -preset veryfast -crf 18 -c:a aac -b:a 192k "${outPath}"`;
  try {
    execSync(cmd, { stdio: 'ignore' });
    const dur = execSync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${outPath}"`).toString().trim();
    console.log(`✅ [${cut.id}] ${cut.outName} -> Duração exata: ${parseFloat(dur).toFixed(2)}s | ${cut.desc}`);
  } catch(e) {
    console.error(`❌ Erro no corte ${cut.id}:`, e.message);
  }
}
