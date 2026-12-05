# EDITORIAL_CRAFT.md — MANUAL DE ARTESANATO EDITORIAL: GG NO CHAT
**Filosofia do Estúdio:** "A história governa o corte. O áudio comanda a retenção."
**Fonte Canônica:** Mestre de Edição / GTA VI Cortes Studio

---

## 1. A Hierarquia da Narrativa Audiovisual
Todo corte, mesmo um Short de 30 a 50 segundos, deve respeitar a estrutura fractal cinematográfica:
```
Sequência (O Arco Completo do Corte)
 └── Cenas (Locações/Situações da Fuga ou Ação)
      └── Batidas / Beats (Mudanças de estado emocional: calma → susto → perseguição)
           └── Microbatidas / Micro-beats (O segundo exato do clique da arma, a virada de volante, a reação facial)
```

**Regra de Ouro:** Não corte em lugares arbitrários. Cada corte deve ser motivado por uma **microbatida**:
- O momento em que o olho do streamer arregala.
- O frame em que o pneu do carro toca a guia.
- O impacto sonoro de um tiro.

---

## 2. Preparação Antes da Timeline (Edição em Papel)
1. **A Pergunta Fundamental:** *"Qual é o objetivo deste corte? Como alcançar esse objetivo da melhor maneira com o material disponível?"*
2. **Familiarização Total:** Assistir ao material bruto, inspecionar a timeline, extrair os frames-chave e mapear os momentos antes de montar a timeline.
3. **Decupagem Consciente:** Isolar os melhores trechos e traçar a rota emocional do espectador:
   - **0s - 3s (Gancho Magnético):** O evento impossível ou a pergunta irrecusável.
   - **3s - 25s (Escalada de Tensão / Ação):** Microbatidas sucessivas sem respiro morto.
   - **25s - 45s (Clímax / Punchline):** O desfecho chocante ou cômico.
   - **45s - 50s (CTA Motivada):** Chamada de ação ligada organicamente à dor/prazer do vídeo.

---

## 3. Resolução de Problemas & Reuso Criativo
Quando um mesmo trecho ou ângulo precisa ser reaproveitado ou estendido:
- **Punch-in Zoom (1.2x a 1.4x):** Transforma um plano médio em primeiro plano, criando a ilusão de uma segunda câmera.
- **Flip Horizontal:** Espelha a ação (atenção para HUD e textos).
- **Reverse / Speed Ramp:** Toca o movimento em marcha ré ou desacelera no ponto de impacto para enfatizar a física.
- **J-Cut / L-Cut:** O som entra antes da imagem ou a voz se estende sobre a próxima tomada, costurando a cena sem cortes secos e óbvios.

---

## 4. O Primado do Áudio (A Regra dos 80Hz e Ducking)
> *"As pessoas toleram uma imagem ruim se o som for bom. Se o som estiver ruim, elas fecham o vídeo no primeiro segundo."*

### O Pipeline Técnico de Áudio:
1. **Filtro Passa-Alta em 80Hz (High-Pass Filter):**
   - Corta todo o sub-grave abaixo de 80Hz.
   - Remove estalos de mesa, vento de microfone, vibrações de gabinete e ruídos indesejados que fones e soundbars de qualidade revelam.
   - Parâmetro FFmpeg: `highpass=f=80`.
2. **J-Cuts de Áudio Motivados (Sound Lead-in):**
   - O som do evento (sirene, grito, motor acelerando) entra 100ms a 300ms antes do corte visual.
   - Prepara o cérebro do espectador para a transição.
3. **Ducking Dinâmico:**
   - A trilha sonora e o gameplay puro recuam de -4dB a -6dB sempre que houver fala do streamer ou narração.
   - Sobem com força total no momento do impacto ou silêncio tenso.
4. **Compressor & Limiter:**
   - Nivelamento da dinâmica para que gritos histéricos não distorçam e sussurros continuem perfeitamente audíveis.
   - Alvo integrado: **-16.0 LUFS** (EBU R128). True Peak: **-1.0 dBTP**.
5. **Independência Visual da Trilha:**
   - A cena deve prender a atenção mesmo no mudo antes da trilha ser adicionada.

---

## 5. Anatomia de um Gancho e CTA Perfeitos

### Ganchos Visuais (0 - 3s):
- Headline curta e provocativa em **Bebas Neue** (máximo 7 palavras).
- Flash zoom no ponto de tensão (olhos do streamer ou mira da arma).
- Pílula topo discreta `@ggnochat` sem cobrir a câmera.

### Ganchos de Áudio (0 - 1s):
- Impact Whoosh suave ou som diegético da própria cena (pneu cantando, tiro, grito) abrindo o vídeo no primeiro frame.
- Zero silêncio inicial.

### CTAs Fortes e Conversivas (Finais de Vídeo):
- ❌ **Evitar:** "Gostou? Deixa o like e se inscreve." (Fraca, invisível, ignorada).
- ✅ **Boas Práticas:**
  - *Identificação:* "Comenta aí: você encarava essa perseguição ou entregava o carro?"
  - *Desafio:* "Você aguentaria 52 horas de live jogando GTA 6? Segue o GG NO CHAT."
  - *Debate Gamer:* "A física da moto no GTA 6 tá realista ou exagerada? Deixa sua opinião!"

---

## 6. PROTOCOLO ANALÍTICO DE ESTEIRA: NUNCA CORTAR NO ESCURO (DEC-011)
Para garantir escala em massa (50 cortes diários) sem cometer erros primários de timing e contexto:

1. **Mapeamento Palavra a Palavra (Word-Level Timing):**
   - **Proibição Absoluta:** Nunca utilizar o timestamp inicial de blocos genéricos de transcrição (ex: blocos de 1 minuto).
   - **Obrigatório:** Ler o arquivo `.json3` ou `.srt` detalhado buscando os milissegundos exatos onde a ação é anunciada (ex: "Primeira Ferrari" = 9497.6s) e onde o impacto/reação acontece (ex: "eu bati" = 9510.7s).
2. **Estrutura Canônica de 3 Atos com Contexto (20 a 25s):**
   - **Ato 1 — Contexto / Setup (3 a 5s):** O streamer entrando no veículo, anunciando a loucura ou pegando o item (ex: 9494s).
   - **Ato 2 — Clímax / Ação (5 a 7s):** O velocímetro subindo, a curva em alta velocidade e o impacto visual da colisão (9508s).
   - **Ato 3 — Consequência / Reação (5 a 6s):** O carro destruído fumegando e o streamer com a mão na cabeça reagindo em choque (9510s a 9522s).
3. **Gate de Auditoria Visual Obrigatória (Visual Gate):**
   - O pipeline NÃO salva o corte como pronto sem antes inspecionar os frames nos percentis 20%, 50%, 75% e 90%.
   - **Critério de Aprovação:** O objeto prometido no título (ex: Ferrari vermelha) e o clímax da história (ex: batida e fumaça) DEVEM estar visíveis nos frames de 50% a 90%. Se o vídeo acabar antes da ação prometida acontecer, o script rejeita o corte e aborta o salvamento.
