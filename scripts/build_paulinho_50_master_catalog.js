const fs = require('fs');
const path = require('path');

const targetDir = path.resolve('50_CORTES_PAULINHO');
const cxuMomentos = require('../lives/cxuF5siTUQw/momentos.json').momentos;
const x2rMomentos = require('../lives/X2rtbJJEvVE/momentos.json').momentos;

const all50 = [];

// 1. Os 5 primeiros já renderizados a partir dos Shorts virais
const pilotShorts = [
  {
    index: 1,
    id: "Dbrak7IDijk",
    source: "Shorts YouTube",
    type: "Shorts Viral",
    title: "PAULINHO ENLOUQUECEU COM O PRÓLOGO DE VICE CITY!",
    hook: "PAULINHO FICOU COMPLETAMENTE MALUCO!",
    duration: 47.1,
    status: "RENDERIZADO_E_CONFERIDO",
    file: "paulinho_short_01.mp4",
    debate: "O prólogo de Vice City dois anos atrás surpreendeu você também?"
  },
  {
    index: 2,
    id: "fGWCFvVNKN4",
    source: "Shorts YouTube",
    type: "Shorts Viral",
    title: "PAULINHO SE EMOCIONOU COM O INÍCIO DO GTA 6!",
    hook: "A REAÇÃO DO PAULINHO NO GTA 6!",
    duration: 30.0,
    status: "RENDERIZADO_E_CONFERIDO",
    file: "paulinho_short_02.mp4",
    debate: "Qual foi o detalhe do GTA 6 que mais te impressionou até agora?"
  },
  {
    index: 3,
    id: "jhCo54PMFmw",
    source: "Shorts YouTube",
    type: "Shorts Viral",
    title: "PAULINHO O LOKO ENCARA 5 ESTRELAS NO GTA 6!",
    hook: "PAULINHO PEGOU 5 ESTRELAS!",
    duration: 36.8,
    status: "RENDERIZADO_E_CONFERIDO",
    file: "paulinho_short_03.mp4",
    debate: "Você acha que a polícia do GTA 6 tá mais apelona ou dá pra fugir de boa?"
  },
  {
    index: 4,
    id: "NfSAEqgfFPI",
    source: "Shorts YouTube",
    type: "Shorts Viral",
    title: "QUEM XINGA O GTA 6 TAMBÉM TÁ CURTINDO!",
    hook: "ATÉ QUEM CRITICA TÁ JOGANDO!",
    duration: 47.9,
    status: "RENDERIZADO_E_CONFERIDO",
    file: "paulinho_short_04.mp4",
    debate: "Tem gente reclamando à toa ou o GTA 6 tem defeitos reais?"
  },
  {
    index: 5,
    id: "xM9zoUmEcBY",
    source: "Shorts YouTube",
    type: "Shorts Viral",
    title: "PAULINHO TESTOU A DIREÇÃO DOS CARROS NO GTA 6!",
    hook: "A FÍSICA DOS CARROS NO GTA 6!",
    duration: 35.7,
    status: "RENDERIZADO_E_CONFERIDO",
    file: "paulinho_short_05.mp4",
    debate: "A física dos carros no GTA 6 tá mais realista que a do GTA 4 ou GTA 5?"
  }
];

all50.push(...pilotShorts);

// 2. Adicionar os momentos de ouro de cxuF5siTUQw (Live 1)
const cxuFiltered = cxuMomentos
  .filter(m => m.dur >= 15 && m.dur <= 65)
  .slice(0, 25);

cxuFiltered.forEach((m) => {
  if (all50.length >= 50) return;
  const num = all50.length + 1;
  const cleanText = m.text.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();
  all50.push({
    index: num,
    id: `cxu_${Math.round(m.start_s)}`,
    source: "Live Oficial cxuF5siTUQw",
    type: "Master Live Clímax",
    start_s: m.start_s,
    end_s: m.end_s,
    duration: m.dur,
    score: m.score,
    title: `PAULINHO O LOKO #${num}: ${cleanText.slice(0, 48)}...`,
    hook: `O PAULINHO NÃO TEM FREIO NO GTA 6!`,
    status: "PRONTO_PARA_RENDER",
    file: `paulinho_corte_${String(num).padStart(2, '0')}.mp4`,
    debate: "Você faria diferente nessa situação no GTA 6?"
  });
});

// 3. Adicionar os momentos de ouro de X2rtbJJEvVE (Live 2)
const x2rFiltered = x2rMomentos
  .filter(m => m.dur >= 15 && m.dur <= 65);

x2rFiltered.forEach((m) => {
  if (all50.length >= 50) return;
  const num = all50.length + 1;
  const cleanText = m.text.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();
  all50.push({
    index: num,
    id: `x2r_${Math.round(m.start_s)}`,
    source: "Live Oficial X2rtbJJEvVE",
    type: "Master Live Clímax",
    start_s: m.start_s,
    end_s: m.end_s,
    duration: m.dur,
    score: m.score,
    title: `PAULINHO O LOKO #${num}: ${cleanText.slice(0, 48)}...`,
    hook: `A ZUEIRA DO PAULINHO NO GTA 6!`,
    status: "PRONTO_PARA_RENDER",
    file: `paulinho_corte_${String(num).padStart(2, '0')}.mp4`,
    debate: "Qual a melhor parte dessa zoeira do Paulinho?"
  });
});

// Se ainda faltar para 50, completar de cxuMomentos
if (all50.length < 50) {
  const remaining = cxuMomentos.filter(m => !all50.some(a => a.id === `cxu_${Math.round(m.start_s)}`));
  for (const m of remaining) {
    if (all50.length >= 50) break;
    const num = all50.length + 1;
    const cleanText = m.text.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();
    all50.push({
      index: num,
      id: `cxu_${Math.round(m.start_s)}`,
      source: "Live Oficial cxuF5siTUQw",
      type: "Master Live Clímax",
      start_s: m.start_s,
      end_s: m.end_s,
      duration: Math.min(58, m.dur),
      score: m.score,
      title: `PAULINHO O LOKO #${num}: ${cleanText.slice(0, 48)}...`,
      hook: `O PAULINHO É IMPREVISÍVEL NO GTA 6!`,
      status: "PRONTO_PARA_RENDER",
      file: `paulinho_corte_${String(num).padStart(2, '0')}.mp4`,
      debate: "O que você achou dessa gameplay do Paulinho?"
    });
  }
}

fs.writeFileSync(path.join(targetDir, 'catalogo_50_paulinho_completo.json'), JSON.stringify(all50, null, 2), 'utf8');

console.log(`Catálogo completo de 50 cortes do Paulinho gerado com sucesso!`);
console.log(`Total: ${all50.length} cortes mapeados.`);
