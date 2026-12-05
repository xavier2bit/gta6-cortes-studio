const { resetCutToPending } = require('../lib/brief_renderer');

console.log('[FASE 3.2] Revertendo os masters reais para "Aguardando aprovação"...');

const cut1 = resetCutToPending(
  'asset_f3637f668850_brief_asset_f3637f668850_2_funny_moments',
  'Auditoria Fase 3.2: Revertido para Aguardando aprovação humana real (elimina aprovação automatizada por testes)'
);
console.log(`  ✓ Master 1 (Ferrari) revertido: status_workflow='${cut1.status_workflow}', aprovado=${cut1.aprovacao_humana.aprovado}`);

const cut2 = resetCutToPending(
  'asset_87415fc52c2b_brief_asset_87415fc52c2b_1_insane_gameplay',
  'Auditoria Fase 3.2: Revertido para Aguardando aprovação humana real (elimina aprovação automatizada por testes)'
);
console.log(`  ✓ Master 2 (Coringa) revertido: status_workflow='${cut2.status_workflow}', aprovado=${cut2.aprovacao_humana.aprovado}`);

console.log('✅ Ambos os masters reais agora aguardam ação explícita humana no dashboard!');
