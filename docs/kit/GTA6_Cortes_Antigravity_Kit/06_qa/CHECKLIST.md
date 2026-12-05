# QA — 4 fases, nenhuma pode ser pulada

## 1. Fonte e direitos
- [ ] GTA VI confirmado (e não V, footage de trailer rotulado como gameplay de live etc.).
- [ ] Autor do gameplay e do streamer identificado; permissão para republicação/comercial validada conforme caso.
- [ ] Músicas, overlays e materiais de terceiros verificados.
- [ ] Não é somente duplicação com legenda/borda/zoom.
- [ ] Spoilers, conteúdo sensível e eventuais restrições de plataformas avaliados.

## 2. Conteúdo
- [ ] O primeiro segundo traz informação de alta relevância ou tensão real.
- [ ] O gancho é verdadeiro e tem payoff dentro do corte.
- [ ] A audiência entende por que aquilo importa sem ter visto a live.
- [ ] Há começo, escalada e desfecho, ou descoberta com prova.
- [ ] Não há pausa sem função; pausas cômicas necessárias continuam.
- [ ] Não foram inventadas falas, acontecimentos, reações ou dados de audiência.

## 3. Arte e técnica
- [ ] 1080x1920 / 9:16, mp4 H264 AAC; fps coerente.
- [ ] Contraste e legibilidade de texto no celular; poucos elementos simultâneos.
- [ ] Títulos/legendas fora das áreas de botões previsíveis.
- [ ] Facecam e centro de ação legíveis; HUD importante não cortado.
- [ ] Legendas revisadas, com timing preciso e palavras corretamente destacadas.
- [ ] Nenhum frame preto, congelamento, áudio cortado, volume estridente ou duplicidade acidental.
- [ ] Replay é factual, breve e não altera o sentido da cena.
- [ ] Dispositivos: testado em simulação de preview vertical sem áudio e com áudio.

## 4. Prova de entrega
- [ ] Exports efetivos existem e possuem tamanho >0; ffprobe validado.
- [ ] Vídeos vistos na íntegra; screenshots e contact sheets NÃO substituem vídeo.
- [ ] Rastreabilidade de código/asset/URL e licença.
- [ ] Galeria de revisão tem URLs realmente acessíveis localmente.
- [ ] `approved_by_human` é `false` até aprovação explícita do operador.
- [ ] Nenhum post publicado automaticamente.

## Exemplo de `qa.json`
```json
{
  "status": "needs_human_review",
  "source_rights": "pending",
  "game_verified": false,
  "frame_errors": [],
  "audio_clipping": false,
  "caption_checked": false,
  "hook_truthful": false,
  "payoff_present": false,
  "approved_by_human": false,
  "export_ffprobe_passed": false,
  "notes": ["Preencher com verificação real, nunca inferir aprovação automática"]
}
```
