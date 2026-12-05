const fs = require('fs');
const path = require('path');

const candidates = [
  "output/paulinho_corte_02_fuga_pip.mp4",
  "output/paulinho_corte_01_fullscreen_pip.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/01_salto_guindaste_homem_aranha.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/02_pastel_de_feira_pedagio.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/03_carinho_da_policia_tackle.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/04_toretto_da_shopee_vasco.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/05_tiroteio_mira_de_botequim.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/06_rotatoria_virou_aviao.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/07_fuga_mais_ridicula_sarjeta.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/08_carro_possuido_padre_kelmon.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/09_npc_sem_decimo_terceiro.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/10_salto_do_seculo_beijou_arvore.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/01_guindaste_lucia_queda.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/02_pedagio_carro_preso.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/03_policia_blitz_floresta.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/04_acidente_motoqueiro_ragdoll.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/05_lucia_she_hulk_marombeira.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/06_cachorros_namorando_vegetta.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/07_jaula_de_urso_na_ponte.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/08_caseoh_choque_posto_gasolina.mp4",
  "GTA6_HIGHLIGHTS/05_EXPORTADOS/09_despencou_do_viaduto_comeonitsabdi.mp4",
  "output/corte_01_modelo_a_reaction_stack.mp4",
  "output/corte_02_modelo_b_gameplay_pip.mp4",
  "output/corte_03_modelo_c_replay_zoom.mp4",
  "output/corte_04_modelo_d_humor_bastidores.mp4",
  "output/corte_05_modelo_e_sfx_earshot.mp4",
  "output/corte_1_galao_stop_the_scroll.mp4",
  "output/v2_modelo_1_split.mp4",
  "output/v2_modelo_2_web_analise.mp4",
  "output/v2_modelo_3_direct_short.mp4",
  "output/v2_modelo_4_framed_edition.mp4",
  "lives/tO2qUggzukM/cortes/01-regra-basica-da-vida-no-gta-6.mp4",
  "lives/tO2qUggzukM/cortes/04-primeiro-assalto-no-gta-6.mp4",
  "lives/tO2qUggzukM/cortes/05-sai-daqui-que-eu-sou-o-fiuk.mp4",
  "lives/tO2qUggzukM/cortes/06-respeitando-as-leis-no-gta-6.mp4"
];

console.log("Total candidate files listed:", candidates.length);
let okCount = 0;
candidates.forEach((c, i) => {
  const full = path.resolve(c);
  const exists = fs.existsSync(full);
  if (exists) okCount++;
  const size = exists ? (fs.statSync(full).size / (1024*1024)).toFixed(2) + " MB" : "MISSING";
  console.log(`${i+1}. [${exists ? "OK" : "MISSING"}] ${c} (${size})`);
});
console.log(`\nVerified existing: ${okCount} / ${candidates.length}`);
