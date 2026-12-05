# DECISIONS.md — REGISTRO HISTÓRICO DE DECISÕES

## DEC-001: Blindagem de Branches e Preservação de Assets
* **Data:** 22/11/2026
* **Decisão:** Todo trabalho de engenharia, integração de skills e pilotos deve ocorrer na branch `feat/studio-v2-skills-memory`, mantendo a branch `main` e os renders antigos preservados.

---

## DEC-002: Hierarquia Visual Inegociável para GTA VI
* **Data:** 22/11/2026
* **Decisão:** A gameplay de GTA VI deve sempre ocupar a posição dominante (mínimo de 60-70% da tela útil no modelo Split Screen, e 100% no modelo Full/PiP).

---

## DEC-003: Isolamento de Novas Tecnologias em `lab/`
* **Data:** 22/11/2026
* **Decisão:** `rea-video`, `hyperframes`, `earshot` e `react-three-rapier` devem ser instalados e testados em ambientes isolados (`lab/` e venvs separados).

---

## DEC-004: Isolamento Cirúrgico de Webcam e Divisória Neon com Logo GG NO CHAT
* **Data:** 22/11/2026
* **Decisão:** No layout Split Screen, a webcam é isolada via crop exato da janela do streamer e a divisória central neon utiliza o logo circular oficial do canal.

---

## DEC-005: Tipografia de Alta Retenção (Bebas Neue + Anton via Libass) e Topo Clean em Pílula
* **Data:** 22/11/2026
* **Decisão:** Substituição de overlays estáticos por legendas dinâmicas em `.ass` via `libass` nativo com fontes `Bebas Neue` e `Anton`. O topo adota uma pílula flutuante translúcida moderna de 310x54px (`header_pill_clean.png`), liberando 100% da webcam do streamer.

---

## DEC-006: Descoberta de Coordenadas de Facecam Cirúrgica em Transmissões
* **Data:** 22/11/2026
* **Decisão:** A localização do streamer nas transmissões da live em análise deve ser perfilada frame a frame antes de fixar parâmetros de crop em qualquer lote.

---

## DEC-007: Padrão Ouro Multi-Fonte: Fullscreen 9:16 + PiP Neon Dinâmico
* **Data:** 22/11/2026
* **Decisão:** O formato aprovado definitivo para a produção diária é Gameplay 9:16 Fullscreen Nativo (1080x1920) com Floating PiP Neon dinamicamente posicionado, evitando qualquer obstrução de ação central.

---

## DEC-008: Formalização de Perfis em `engine/profiles.json`
* **Data:** 22/11/2026
* **Decisão:** Criado catálogo central de streamers contendo resolução, coordenadas de webcam, crop de gameplay e posicionamento de PiP.

---

## DEC-010: Resolução Definitiva de Playback Universal (AAC 48kHz + FastStart)
* **Data:** 23/11/2026
* **Problema:** Reprodutores de mídia do Windows e navegadores travavam com tela preta ou erro de decodificação.
* **Causa-Raiz:** O filtro `loudnorm` reamostrava áudio para 96.000 Hz por padrão e a ausência de `-movflags +faststart` deixava o átomo `moov` no final do arquivo.
* **Decisão:** Todos os renders devem obrigatoriamente conter `-ar 48000` (ou `aresample=48000`) e `-movflags +faststart` no comando FFmpeg.

---

## DEC-012: Padrão Ouro Split-Screen 1080x1920 (Webcam Sempre Visível + Gameplay Nativo)
* **Data:** 24/11/2026
* **Problema:** Em compilações anteriores, a gameplay sofria compressão/borrão e a webcam do streamer sumia em trechos narrados ou sem facecam contínua.
* **Decisão Arquitetural Inegociável:**
  1. *Webcam 100% Presente:* Os criadores selecionados devem obrigatoriamente ter facecam contínua durante todo o gameplay (ex: Paulinho o LOKO e Davy Jones).
  2. *Split-Screen Proporcional:*
     - Topo (1080x640): Webcam do streamer recortada com precisão de pixels e ampliada, centralizada e nítida, com o Header Pill oficial (`header_pill_clean.png`) em `y=25`.
     - Base (1080x1280): Gameplay do jogo em 1080p60 nativo, sem corte de laterais críticas, sem distorção e sem barras pretas/borrões.
  3. *Qualidade Máxima de Stream:* Download forçado em `bestvideo[height<=1080][fps>=60]+bestaudio` e renderização com CRF 18, bitrate de vídeo de 8000k a 10000k e áudio AAC 48.000 Hz (-16 LUFS) com `-movflags +faststart`.
  4. *Legendas Lipsync:* Transcrição Faster-Whisper base com word timestamps e ritmo dinâmico de 2 a 3 palavras na safe-zone (`MarginV=540`).
 Legendas Dinâmicas Ouro com Sincronia Estrita de Lipsync e Anti-Sobreposição
* **Data:** 23/11/2026
* **Decisão:** Legendas são geradas automaticamente via Faster-Whisper (modelo `base` int8) com timestamps por palavra (`word_timestamps=True`).
* **Regras de Ouro de Lipsync:**
  1. *Blocos Curtos:* Agrupamento de 2 a 3 palavras no máximo por bloco para leitura acelerada e ritmo dinâmico.
  2. *Corte de Silêncio:* Qualquer pausa respiratória ou silêncio > 0.3s quebra o bloco e some com a legenda, reaparecendo apenas na próxima fala.
  3. *Zero Sobreposição:* Nenhum bloco invade o timestamp do bloco subsequente (`chunk[i].end <= chunk[i+1].start - 0.04s`), impedindo frases empilhadas.
  4. *Estilo Visual:* Fonte `Arial Black` em caixa alta, tamanho 74, alternando entre amarelo canário (`&H0000FFFF`) e branco puro (`&H00FFFFFF`) com contorno preto sólido de 7px (`&H00000000`) e sombra suave em `MarginV=540`.
  5. *Composição Imersiva:* Gameplay central 9:16 nativo (1080x1920) com facecam ampliada no topo em PiP e Header Pill oficial em `y=25`.
 Integração de Publicação Post For Me Desacoplada
* **Data:** 22/11/2026
* **Decisão:** Disparo direto via REST API em `scripts/post_for_me_publisher.js` com upload binário assinado e publicação em redes sociais vinculadas.

---

## DEC-010: Princípios de Artesanato Editorial e Limpeza Acústica
* **Data:** 22/11/2026
* **Decisão:** Incorporação obrigatória das regras de edição profissional no pipeline:
  1. **Microbatidas Narrativas:** O corte visual deve ser motivado pela ação ou reação humana, nunca arbitrário.
  2. **Tratamento Acústico de 80Hz:** Aplicação de filtro passa-alta `highpass=f=80` em toda a cadeia de render para eliminar rumble, ruído de baixa frequência e vibrações de microfone.
  3. **Zero Sobreposição & Sincronismo Exato:** Legendas em blocos de 2-3 palavras estritamente monotônicas via `lib/exact_subtitle_engine.js`.
  4. **Ganchos Auditivos e Visuais Integrados:** Abertura com impacto sonoro e gancho magnético de 0-3s.
  5. **CTAs Conversivas de Debate:** Substituição de pedidos genéricos de like por perguntas provocativas sobre a jogabilidade e decisões do streamer.

---

## DEC-012: Padrão Ouro Split-Screen 1080x1920 (Webcam Sempre Visível + Gameplay Nativo)
* **Data:** 24/11/2026
* **Problema:** Em compilações anteriores, a gameplay sofria compressão/borrão e a webcam do streamer sumia em trechos narrados ou sem facecam contínua.
* **Decisão Arquitetural Inegociável:**
  1. *Webcam 100% Presente:* Os criadores selecionados devem obrigatoriamente ter facecam contínua durante todo o gameplay (ex: Paulinho o LOKO e Davy Jones).
  2. *Split-Screen Proporcional:*
     - Topo (1080x640): Webcam do streamer recortada com precisão de pixels e ampliada, centralizada e nítida, com o Header Pill oficial (`header_pill_clean.png`) em `y=25`.
     - Base (1080x1280): Gameplay do jogo em 1080p60 nativo, sem corte de laterais críticas, sem distorção e sem barras pretas/borrões.
  3. *Qualidade Máxima de Stream:* Download forçado em `bestvideo[height<=1080][fps>=60]+bestaudio` e renderização com CRF 18, bitrate de vídeo de 8000k a 10000k e áudio AAC 48.000 Hz (-16 LUFS) com `-movflags +faststart`.
  4. *Legendas Lipsync:* Transcrição Faster-Whisper base com word timestamps e ritmo dinâmico de 2 a 3 palavras na safe-zone (`MarginV=540`).
 Normalização Obrigatória de PTS em Slices de Live (`setpts=PTS-STARTPTS`)
* **Data:** 22/11/2026
* **Decisão:** Slices de transmissões fatiados via `yt-dlp` ou containers WebM/MP4 mantêm offsets de apresentação temporal (PTS) não nulos (ex: 9.48s). No FFmpeg, filtros como `subtitles` (`libass`) avaliam eventos baseados no PTS do frame. Sem reset, eventos iniciais (ganchos de 0-3.5s) são considerados expirados e ignorados. Fica estabelecida a obrigatoriedade de aplicar `setpts=PTS-STARTPTS` no vídeo e `asetpts=PTS-STARTPTS` no áudio em todos os renders da esteira.


---

## DEC-012: Normalização Pré-Filtro de Escala de Entrada (`scale=1280:720,split=2`)
* **Data:** 22/11/2026
* **Decisão:** Na extração automatizada de trechos via `yt-dlp`, variações no formato retornado pelo YouTube (como fallback para 360p) podem disparar erros de coordenadas fora de alcance (`Parsed_crop_1: Invalid argument`) caso os perfis em `engine/profiles.json` tenham sido calibrados para 720p. A partir deste ponto, todo pipeline FFmpeg deve normalizar o stream de entrada com `[0:v]scale=1280:720,setpts=PTS-STARTPTS,split=2[game_in][cam_in]`, garantindo robustez universal independente da resolução do slice original.


---

## DEC-013: Eliminação de Sangria de Clipes Adjacentes em Compilações Virais
* **Data:** 22/11/2026
* **Decisão:** Na mineração de vídeos de compilação multi-clipes (como "TOP 250 WTF Moments"), fatiar por timestamps brutos pode trazer vestígios do clipe anterior (ex: primeiros 2 segundos de uma batida de avião antes do assalto à loja) ou do clipe posterior (ex: introdução de um novo streamer antes do WASTED terminar). Fica estabelecido que todo clipe minerado de compilações deve passar por validação de folha de contato (`read_file` em 9 frames) e refino com re-aparamento cirúrgico de início/fim (`-ss` / `-t`) para garantir que o corte vertical comece exatamente no gatilho narrativo e termine milissegundos após o clímax/punchline.


---

## DEC-014: Calibração Anatômica de Facecam e Deslocamento Anti-Colisão de Ganchos (`\pos(540, 480)`)
* **Data:** 22/11/2026
* **Decisão:** Identificado que ganchos visuais em `\pos(540, 165)` colidiam horizontalmente com o floating PiP dos streamers (`y=110..440`). O gancho de abertura (0-3.5s) foi padronizado em `\pos(540, 480)` com alinhamento `\an8`, posicionando o texto logo abaixo da webcam, mantendo o gameplay central limpo e eliminando 100% das sobreposições. Além disso, as coordenadas de crop das webcams em `engine/profiles.json` e scripts foram re-calibradas pixel a pixel com headroom adequado para nunca cortar cabelo, queixo ou expressão facial de nenhum streamer.

---

## DEC-015: Regras Canônicas de Proveniência e Isolamento Estrito de Metadados Externos
* **Data:** 23/11/2026
* **Decisão:** Fica formalmente estabelecido o modelo quádruplo de proveniência de conteúdo audiovisual:
  1. `VERIFIED_SOURCE`: Origem comprovadamente correspondente com evidência documental formal. Somente este status pode atribuir métricas externas à mídia física local e aos masters gerados.
  2. `TEST_FIXTURE`: Arquivos de teste e mocks utilizados para validar infraestrutura técnica e estabilidade de renderizadores (ex: arquivos em `temp/`, `scratch/`, etc.). Mantêm identificação explícita de fixture em todo o histórico.
  3. `SOURCE_MISMATCH`: Candidato remoto e arquivo físico comprovadamente não correspondem (ex: candidato `vlq7aUr4Zf0` do Red Arcade associado à fixture de Paulinho o LOKO).
  4. `UNVERIFIED_SOURCE`: Status padrão seguro para associações sem comprovação documental formal.
* **Isolamento de Métricas:** Métricas externas coletadas de APIs remotas (views, likes, comentários, nome de canal ou título da transmissão) pertencem estritamente ao bloco `external_metrics` e NUNCA poluem o arquivo de vídeo local nem são atribuídas aos masters como métricas de criação própria, a menos que o status seja `VERIFIED_SOURCE`. Masters mantêm sua própria procedência auditada.

---

## DEC-016: Ingestão Automatizada e Promoção a Fonte Verificada via Download Direto para `VIDEOS RAIZ/`
* **Data:** 23/11/2026
* **Decisão:** Quando o candidato do Radar Multiplataforma pertencer ao YouTube (`media_access_status: "DOWNLOADABLE"`) e não possuir arquivo local previamente vinculado, o botão `✂️ GERAR CORTES DESTA LIVE` realiza o download automático diretamente para o diretório gerenciado `VIDEOS RAIZ/` utilizando `yt-dlp` com os seguintes parâmetros canônicos:
  1. `-f "bestvideo[ext=mp4][height<=1080]+bestaudio[ext=m4a]/best[ext=mp4]/best"` com merge MP4 e caminhos canônicos do FFmpeg.
  2. Validação obrigatória pós-download: tamanho > 10KB e cálculo de hash SHA-256 via `calculateFileSha256`.
  3. Promoção Canônica de Proveniência: Como o arquivo é obtido diretamente da URL canônica do vídeo e verificado na íntegra, o candidato e o job são classificados como `VERIFIED_SOURCE` (`is_verified: true`, `source_type: "YOUTUBE_YTDLP_TO_VIDEOS_RAIZ"`), habilitando `attributed_to_local_source: true` e `attributed_to_master: true`.
  4. Preservação do Isolamento: Plataformas sem download automático autorizado (TikTok, Instagram) ou falhas na obtenção do vídeo continuam exigindo alocação manual ou falham de forma segura sem promover status falso.
  5. Ciclo de Vida do Arquivo Gerenciado: O arquivo baixado em `VIDEOS RAIZ/` permanece estritamente bloqueado contra exclusão acidental ou prematura enquanto houver cortes gerados pendentes de aprovação ou rejeição humana.

---

## DEC-017: UX/UI de Revisão Humana com Player 9:16 Embutido, HUD Viral e Legendas Interativas Sincronizadas
* **Data:** 24/11/2026
* **Decisão:** O modal de revisão e aprovação humana de cortes da live (`Cortes da Live — Revisão & Aprovação Humana`) abandona a abertura de links em novas abas e adota um layout split de duas colunas integrado:
  1. **Player 9:16 Embutido (Esquerda):** `<video class="live-cut-inline-player">` com proporção vertical nativa (270x480px, border-radius 14px), controles padrão, auto-pause exclusivo (ao iniciar a reprodução de um corte, pausa automaticamente qualquer outro player na tela).
  2. **HUD Viral com 4 Indicadores (Direita):** Apresentação do score editorial (0-100) com selo dinâmico de potencial (`🔥 ALTO POTENCIAL VIRAL` >= 80, `⚡ BOM POTENCIAL` >= 65, `📊 POTENCIAL MODERADO` < 65) e 4 mini-barras visuais com gradientes para `Gancho Inicial`, `Qualidade do Clímax`, `Reação e Desfecho` e `Retenção Prevista`.
  3. **Legendas Relativas e Seek Interativo:** Extração no orquestrador das falas de IA (`falas_transcritas`) mapeadas para timestamps relativos ao corte (`Math.max(0, seg.timestamp_inicio - brief.in_point)`). No frontend, a caixa com scroll suave (`max-height: 145px`) exibe timestamps e texto; no evento `timeupdate`, a linha ativa é destacada em ciano/amarelo com auto-scroll; o clique em qualquer linha executa seek imediato no player (`video.currentTime = start_rel; video.play()`).
  4. **Retrocompatibilidade Garantida:** Cortes legados que possuam apenas `transcricao_completa` têm suas falas fatiadas automaticamente por regex de timestamps (`"frase" (35.2s)`) ou divisão harmônica por pipe (`|`).
  5. **Operação e Lightbox Interno:** Folha de contato 3x3 aberta em lightbox sobreposto interno sem desviar a atenção do usuário da fila de revisão editorial. Decisão de aprovação ou reprovação preserva o bloqueio de segurança em `VIDEOS RAIZ/`.

---

## DEC-018: Resiliência de Download Automático do YouTube, Detecção Anti-Bot e Autenticação por Cookies
* **Data:** 24/11/2026
* **Decisão:** Para mitigar e contornar desafios automatizados do YouTube (`Sign in to confirm you're not a bot` / `HTTP 403 Forbidden`) na ingestão via `yt-dlp` sem degradar o isolamento de proveniência nem travar o ambiente de desenvolvimento:
  1. **Verificação Offline Prévia (`findExistingVideoForId`):** Antes de bater na rede, o orquestrador verifica diretórios locais (`VIDEOS RAIZ/`, `50_CORTES_AMANHA/RAW/`, `50_CORTES_AMANHA/RAW_20/`, `50_CORTES_HOJE/`, `50_CORTES_PAULINHO/`, `temp/`). Se já existir `.mp4` íntegro (> 10KB) correspondente ao `videoId`, o arquivo é copiado ou reutilizado em `VIDEOS RAIZ/` e validado com SHA-256 instantaneamente, sem bater na rede ou sofrer bloqueio anti-bot. IDs de teste sem arquivo (`no_file`) são excluídos da busca para garantir a fidelidade de testes negativos.
  2. **Cascata Inteligente de 3 Tentativas:**
     - **Tentativa 1:** Se houver cookies de arquivo (`process.env.YOUTUBE_COOKIES_FILE` ou `youtube_cookies.txt`/`cookies.txt` na raiz), executa com `--cookies`. Caso contrário, executa com `--extractor-args "youtube:player_client=android,ios"`.
     - **Tentativa 2 (Fallback Navegadores Windows):** Acionada exclusivamente se a Tentativa 1 falhar com desafio anti-bot ou erro 403. Tenta cookies de navegador (`--cookies-from-browser <browser>`) na sequência: browser configurado em `YOUTUBE_COOKIES_BROWSER`, ou fallback `edge`, `firefox`, `chrome`. Cada navegador é isolado em try/catch para contornar locks de arquivo SQLite exclusivos no Windows (ex: Chrome em execução).
     - **Tentativa 3 (Fallback tv_embedded,mweb):** Última tentativa de cliente alternativo com `--extractor-args "youtube:player_client=tv_embedded,mweb"`.
  3. **Limpeza Automática de Incompletos (`cleanupIncompleteFiles`):** Remoção garantida de resíduos `.part`, `.ytdl` ou arquivos com menos de 10KB antes e entre as tentativas para evitar corrupção de mídia.
  4. **Mensagens Limpas e Sem Redundância:** Em caso de bloqueio anti-bot persistente, o erro é higienizado sem repetições de prefixo, informando claramente que é necessário adicionar um arquivo `youtube_cookies.txt` exportado na raiz do projeto ou vincular manualmente um arquivo de vídeo físico (.mp4).


---

## DEC-019: Mineração por Clusters Semânticos de Descobertas com Higienização Lexical das Legendas ASS
* **Data:** 26/11/2026
* **Problema:** 
  1. A transcrição neural crua do Whisper em transmissões rápidas com gírias e termos técnicos de jogos frequentemente alucina nomes próprios ou gera repetições fonéticas (ex: "Mount Chiliad" -> "Monte de Chile de", "cutscene" -> "cantecínica", "alienígena" -> "linja", repetições em loop).
  2. Lives longas de 3 a 10 horas de streamers brasileiros possuem longos trechos de deslocamento ou telas de espera onde nada relevante acontece.
* **Decisão Arquitetural:**
  1. **Mineração por Densidade de Palavras-Chave (Clusters Semânticos):**
     - O sistema extrai e analisa as legendas com vocabulário orientado a mistérios (`alien`, `easter egg`, `segredo`, `tempestade`, `vice city`, `chiliad`, `pé grande`, `maleta`, `mapa`, `inacreditável`).
     - Momentos com concentração de termos a menos de 25s de distância são agrupados em clusters com folga de gancho (-3s) e desfecho (+15s), garantindo cortes verticais autônomos entre 35s e 45s.
  2. **Higienização Lexical Estrita das Legendas ASS:**
     - Nenhuma legenda vai para o render com repetições ou palavras sem sentido.
     - Aplicação de revisão contextual com pontuação viral, destaque em amarelo canário (`&H0000FFFF`) e branco puro (`&H00FFFFFF`), contorno sólido de 7px (`&H00000000`) e alinhamento na safe-zone `MarginV=540`.
  3. **Composição Visual Split-Screen Proporcional:**
     - Topo (1080x640): Facecam contínua com enquadramento anatômico e Header Pill `header_pill_clean.png` centralizado em `y=25`.
     - Base (1080x1280): Gameplay nativo 1080p sem corte de HUD crítico.


---

## DEC-020: Layout Split-Screen de Webcam Dupla Lado a Lado e Detecção Neural Preventiva YuNet
* **Data:** 26/11/2026
* **Problema:**
  1. Em transmissões com dois streamers (ex: Flow Games com SanInPlay e Davy Jones), ou em transmissões sem facecam (apenas voz), a aplicação de crop estático genérico duplicava a imagem do gameplay com zoom no topo da tela ou cortava os apresentadores pela metade.
  2. O usuário estabeleceu como diretriz inegociável: *'se houver duas webcam, coloque em cima uma do lado da outra, no frame debaixo apenas o jogo e legenda'*, e nunca duplicar o gameplay com zoom no topo.
* **Decisão Arquitetural:**
  1. **Auditoria Neural Preventiva com YuNet:** Antes de renderizar qualquer corte em Split-Screen, a presença e localização das faces é obrigatoriamente validada com o detector neural ONNX face_detection_yunet_2023mar.onnx. Se não houver facecam humana, o vídeo não pode usar template Split-Screen com crop de webcam.
  2. **Pipeline de Webcam Dupla Lado a Lado (webcam_type: 'dual'):**
     - As duas câmeras individuais são recortadas com precisão em seus respectivos quadrantes originais.
     - Ambas são redimensionadas para 540x640 e unidas horizontalmente via filtro FFmpeg hstack=inputs=2, compondo perfeitamente o topo de 1080x640.
  3. **Pipeline de Webcam Única (webcam_type: 'single'):**
     - A facecam do criador é recortada e centralizada no topo 1080x640.
  4. **Base Livre e Limpa:**
     - A base (1080x1280) é dedicada exclusivamente ao gameplay nativo 1080p, com legendas dinâmicas ASS na safe-zone MarginV=540.


---

## DEC-021: Sanitização Preventiva de Hashtags e Políticas de Segurança do TikTok/Reels
* **Data:** 26/11/2026
* **Problema:**
  1. O algoritmo de moderação automática do TikTok e Instagram sinaliza ou aplica shadowban em postagens de games que utilizem palavras de violência ou atividades ilegais cruas nas legendas ou hashtags (ex: #tiro, #armas, #crime, #roubo, #assalto, #morte, #banco, #policia).
  2. Uma das postagens anteriores do canal sofreu violação de diretrizes por conta de hashtags de risco não-sanitizadas.
* **Decisão Arquitetural e Editorial:**
  1. **Whitelist Estrita de Hashtags para Gaming:**
     - Nenhuma hashtag fora da whitelist segura deve ser publicada:
       #GTA6 #GamerNoTikTok #Gameplay #Jogos #Leonida #GGnoChat + tag do criador (ex: #PaulinhooLoko).
     - A hashtag #GamerNoTikTok é o sinal oficial da comunidade de games do TikTok Brasil, garantindo distribuição sem gatilhos de segurança.
  2. **Sanitização Semântica de Títulos e Copys:**
     - Substituição de termos associados a crimes reais por termos do universo de missões e desafios do game:
       - 'Roubo / Assalto' -> 'Missão / Desafio'
       - 'Armas / Tiroteio' -> 'Combate / Gameplay / Balística'
       - 'Polícia implacável' -> 'Nível de perseguição / Cerco'
       - 'Golpe / Dinheiro sujo' -> 'Recompensa / Tesouro / Maior saque'
  3. **Validação Pré-Publicação:**
     - Todo lote de publicação deve passar obrigatoriamente por scripts/sanitize_tiktok_hashtags.py antes de qualquer envio ao Post For Me.
