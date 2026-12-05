---
name: gta6-cortes-orchestrator
description: >
  Skill central de orquestração do GTA VI Cortes Studio / GG NO CHAT.
  Pipeline completo e reproduzível para gerar 50+ cortes verticais únicos por dia
  a partir de múltiplas lives, vídeos do usuário e fontes externas.
  Qualquer modelo de IA que ler este documento deve conseguir executar o pipeline integralmente.
---

# GTA 6 Cortes Studio — Pipeline de Produção Diária

> [!IMPORTANT]
> **Regra de Ouro:** Cada corte DEVE vir de um momento ÚNICO de uma fonte ÚNICA.
> Nunca reembale o mesmo clipe com título diferente. 50 cortes = 50 momentos distintos de vídeo.

---

## 1. Visão Geral

Este skill documenta o pipeline completo para produzir **50+ cortes verticais únicos por dia**
no canal **GG NO CHAT** (TikTok, Reels, Shorts) a partir de conteúdo de GTA VI.

### 1.1. Output Final Esperado

```
LOTE_<DATA>/
├── VIDEOS/          # 50 arquivos MP4 (1080x1920, 9:16, H.264)
├── CONFERIR/        # 50 contact sheets (3x3 thumbnails para QA)
├── METADADOS/       # 50 arquivos .txt (título, gancho, copy, hashtags)
└── GRADE.md         # Tabela de postagem com horários e plataformas
```

---

## 2. Fontes de Conteúdo (INPUT)

O pipeline aceita **3 tipos de fonte**. Cada lote diário deve usar **no mínimo 8 fontes diferentes**:

### 2.1. Lives do YouTube (Fonte Principal)

**Descoberta automática:**
```bash
yt-dlp --flat-playlist --print "%(id)s %(title)s %(view_count)s %(duration)s" \
  "ytsearch20:gta 6 live gameplay" --match-filter "duration>3600"
```

**Critérios de seleção:**
- Lives com 3+ horas de duração (mais momentos para extrair)
- Diferentes streamers (pt-BR, EN, ES — diversidade de idioma)
- Views > 50k (sinal de qualidade)
- Priorizar: Paulinho o LOKO, Alanzoka, Felipe Neto, IShowSpeed, LOUD Coringa, 
  CaseOh, Vegetta777, MKIceAndFire, Comeonitsabdi

### 2.2. Vídeos Enviados pelo Usuário (Fonte Manual)

O usuário pode colocar vídeos em:
```
F:\GTA 6 CORTES\input\         # Pasta de entrada manual
```

Ou enviar URLs via chat. Para vídeos do usuário:
- Pular a etapa de descoberta
- Prosseguir direto para transcrição/análise
- Respeitar exatamente o material sem adições inventadas

### 2.3. Curadoria Externa (CortesGTA.com e similares)

**Referência:** `RADAR_CORTES_GTA_AMANHA.md` para tendências diárias.
- Usar como inspiração editorial, NÃO copiar clipes alheios sem autorização
- Identificar streamers em alta → buscar a live original no YouTube → baixar da fonte

---

## 3. Pipeline por Fonte (Passo a Passo Exato)

### ETAPA 1: Download da Transcrição (7 segundos por live)

```bash
yt-dlp --write-auto-sub --sub-lang "pt-orig,pt,en-orig,en" \
       --sub-format json3 --skip-download \
       -o "lives/<VIDEO_ID>/<VIDEO_ID>" \
       "https://www.youtube.com/watch?v=<VIDEO_ID>"
```

Depois, converter para formato interno:
```bash
python scripts/parse_youtube_json3.py \
  --input "lives/<VIDEO_ID>/<VIDEO_ID>.pt-orig.json3" \
  --output "lives/<VIDEO_ID>/transcricao.json"
```

> [!NOTE]
> `parse_youtube_json3.py` gera `{ frases: [{ s: float, e: float, t: string }] }`.
> Cada `s`/`e` é o timestamp em segundos globais do vídeo original.

### ETAPA 2: Ranking de Momentos Virais

```bash
python scripts/rank_moments.py --input "lives/<VIDEO_ID>/transcricao.json" \
                               --output "lives/<VIDEO_ID>/momentos.json" \
                               --top 12
```

**Algoritmo de scoring (rank_paulinho_moments.py como referência):**
- Janela deslizante de 4-12 sentenças (18s a 58s de duração)
- Pontuação por keywords virais (meu deus=15, explodiu=18, capotou=16, etc.)
- Bônus por exclamações/perguntas (+3 por sinal, máximo +20)
- Bônus por velocidade de fala > 2.5 palavras/segundo (+15)
- Deduplicação por overlap temporal (mantém score mais alto)
- Output: Top 12 momentos não-sobrepostos com score >= 35

### ETAPA 3: Download dos Trechos Selecionados

Para cada momento rankeado:
```bash
yt-dlp --download-sections "*<START_SEC>-<END_SEC>" \
       -f "bestvideo[height<=1080]+bestaudio/best[height<=1080]" \
       -o "lives/<VIDEO_ID>/trechos/<NUMERO>.mp4" \
       "https://www.youtube.com/watch?v=<VIDEO_ID>"
```

**Usar 5-8 momentos por live** para garantir diversidade. Se a live tem 12 momentos bons,
use 6 e reserve 6 para o lote seguinte.

### ETAPA 4: Profiling do Streamer (Webcam Position)

> [!IMPORTANT]
> Cada streamer tem a webcam em posição diferente. SEMPRE extrair um frame de teste:

```bash
ffmpeg -ss <START_SEC> -i "lives/<VIDEO_ID>/trechos/01.mp4" \
       -frames:v 1 -q:v 2 "lives/<VIDEO_ID>/frame_teste.jpg"
```

Inspecionar o frame com `read_file` e anotar as coordenadas da webcam:
```json
// lives/<VIDEO_ID>/profile.json
{
  "streamer": "Paulinho o LOKO",
  "video_id": "cxuF5siTUQw",
  "resolution": "1280x720",
  "webcam": { "x": 10, "y": 10, "w": 230, "h": 320 },
  "webcam_position": "top-left",
  "gameplay_crop_9_16": { "w": 405, "h": 720, "x": 437, "y": 0 },
  "has_webcam": true
}
```

**Tabela de crop 9:16 por resolução:**
| Resolução | Crop Gameplay 9:16  | Scale Final |
|-----------|---------------------|-------------|
| 1280x720  | `crop=405:720:X:0`  | `scale=1080:1920:flags=lanczos` |
| 1920x1080 | `crop=608:1080:X:0` | `scale=1080:1920:flags=lanczos` |
| 2560x1440 | `crop=810:1440:X:0` | `scale=1080:1920:flags=lanczos` |

X = posição horizontal central da ação (geralmente centro da tela excluindo webcam).

### ETAPA 5: Renderização no Padrão Ouro

**Formato aprovado pelo dono do canal (ÚNICO formato em produção):**
- 🎮 **Gameplay Fullscreen 9:16** — sem barras pretas, sem distorção
- 📸 **Webcam Floating PiP** — canto superior com borda neon gradiente + cantos arredondados
- 📝 **Legendas dinâmicas ASS** — Bebas Neue/Anton, 3 palavras por vez, destaque colorido com scale-pop
- 🔊 **Áudio normalizado** — loudnorm -16 LUFS
- 🏷️ **Header pill** — pílula translúcida com nome do canal no topo

**Comando FFmpeg padrão (720p source com webcam top-left):**
```
ffmpeg -ss <START> -i <INPUT_VIDEO> -i <PIP_FRAME_SVG> -i <HEADER_PILL_PNG> \
  -filter_complex "
    [0:v]crop=405:720:437:0,scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game];
    [0:v]crop=230:320:10:10,scale=320:420:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam];
    [cam][1:v]overlay=0:0[cam_framed];
    [game][cam_framed]overlay=720:110[with_pip];
    [with_pip][2:v]overlay=(W-w)/2:25[with_header];
    [with_header]subtitles='<ASS_FILE>':fontsdir='<FONTS_DIR>'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  " -map [v_out] -map [a_out] \
  -c:v libx264 -preset fast -crf 19 -c:a aac -b:a 192k -pix_fmt yuv420p \
  -t <DURATION> -y <OUTPUT.mp4>
```

**Variações por posição de webcam:**
- **Top-left:** `crop=230:320:10:10` → overlay PiP em `720:110` (direita)
- **Top-right:** `crop=230:320:840:10` → overlay PiP em `40:110` (esquerda)
- **Bottom-left:** `crop=230:320:10:400` → overlay PiP em `720:110` (direita)
- **Sem webcam:** Pular PiP, usar gameplay fullscreen puro

**Para vídeos SEM webcam (compilações, gameplays puros):**
```
ffmpeg -i <INPUT> \
  -filter_complex "
    [0:v]crop=W_CALC:H_CALC:X:0,scale=1080:1920:flags=lanczos[game];
    [game]subtitles='<ASS>':fontsdir='<FONTS>'[v_out];
    [0:a]loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]
  " -map [v_out] -map [a_out] \
  -c:v libx264 -preset fast -crf 19 -c:a aac -b:a 192k -pix_fmt yuv420p \
  -t <DUR> -y <OUTPUT.mp4>
```

### ETAPA 6: Geração de Legendas ASS

Usar `lib/subtitle_builder.js` → `buildAssSubtitles()`:
```javascript
const { buildAssSubtitles } = require('../lib/subtitle_builder');

// Montar segments a partir de transcricao.json
buildAssSubtitles(segments, clipStartSec, clipDurationSec, outputPath, {
  marginV: 180,         // Safe zone inferior (acima dos controles do TikTok)
  fontSize: 78,         // Legível em mobile
  fontName: 'Bebas Neue',
  baseColor: '&H00FFFFFF&',
  outlineColor: '&H00000000&',
  outlineWidth: 7
});
```

### ETAPA 7: QA — Contact Sheet

```bash
ffmpeg -i <CORTE.mp4> \
  -vf "select='not(mod(n\\,45))',scale=360:640,tile=3x3" \
  -frames:v 1 -q:v 2 -y <CORTE-conferir.jpg>
```

> [!CAUTION]
> **NUNCA** declare um corte pronto sem gerar e inspecionar a contact sheet.
> Usar `read_file` no JPG para verificar: enquadramento, PiP visível, sem distorção.

### ETAPA 8: Metadados de Postagem

Gerar para cada corte:
```
=====================================================
CORTE #<NN> — GG NO CHAT (@ggnochat)
HORÁRIO: <HH:MM> BRT
ARQUIVO: corte_<NN>.mp4
FONTE: <STREAMER> / <VIDEO_ID>
MOMENTO: <TIMESTAMP_ORIGINAL>
=====================================================

TITULO: <Título viral com emoji, <=80 chars>
GANCHO (0-3.5s): <Frase de abertura que prende>
LEGENDA: <Copy para 1-click com @ggnochat>
HASHTAGS: #gta6 #gtavi #<streamer> #shorts #reels #tiktok ...
```

---

## 4. Regras de Diversidade (CRÍTICO)

> [!WARNING]
> Violar essas regras invalida o lote inteiro. O usuário REJEITOU um lote por repetição.

### 4.1. Diversidade de Fonte
- **50 cortes = mínimo 8 fontes diferentes** (lives/vídeos distintos)
- **Máximo 8 cortes da mesma live** (para lives longas de 7h+)
- **Máximo 5 cortes do mesmo vídeo curto** (< 1h)

### 4.2. Diversidade de Momento
- **Nenhum overlap temporal** entre cortes da mesma fonte
- **Mínimo 60 segundos de separação** entre momentos adjacentes da mesma live
- Cada corte deve ter um **evento distinto** (perseguição ≠ capotagem ≠ tiroteio ≠ diálogo)

### 4.3. Diversidade de Estilo
O lote deve incluir variedade de mood/estilo:
- 🔥 Ação/Caos (perseguições, explosões, fugas) — ~40%
- 😂 Humor/Bug/Glitch (ragdoll, NPCs maluco, bugs) — ~25%
- 😱 Reação/Choque (streamer em choque, momento WTF) — ~20%
- 🏙️ Beleza/Exploração (gráficos, physics, details) — ~15%

### 4.4. Manifesto de Rastreabilidade

Cada lote deve gerar um `MANIFESTO.json`:
```json
{
  "data": "2026-11-23",
  "total_cortes": 50,
  "fontes_usadas": 10,
  "cortes": [
    {
      "numero": 1,
      "arquivo": "corte_01.mp4",
      "fonte_video_id": "cxuF5siTUQw",
      "fonte_streamer": "Paulinho o LOKO",
      "momento_start_s": 9467.0,
      "momento_end_s": 9519.0,
      "momento_descricao": "Ferrari em Vice City",
      "score_viral": 85,
      "hash_md5": "C79C5C06A113E4BF0D8BAA760806C5C9"
    }
  ]
}
```

---

## 5. Plano de Execução Diário (Checklist)

### Fase 1: Coleta (20-30 min)
- [ ] Buscar 8-10 lives recentes de GTA 6 (`yt-dlp ytsearch`)
- [ ] Baixar transcrição json3 de cada uma (~7s cada)
- [ ] Parsear com `parse_youtube_json3.py`
- [ ] Verificar se usuário colocou vídeos em `input/`
- [ ] Consultar `RADAR_CORTES_GTA_AMANHA.md` para tendências

### Fase 2: Análise (10-15 min)
- [ ] Rodar ranking de momentos em cada transcrição
- [ ] Selecionar 5-8 momentos por live (top scores, sem overlap)
- [ ] Verificar diversidade: mínimo 8 fontes, mínimo 50 momentos únicos

### Fase 3: Download de Trechos (15-30 min)
- [ ] Baixar os trechos selecionados com `--download-sections`
- [ ] Extrair frame de teste de cada fonte
- [ ] Preencher `profile.json` de cada streamer (webcam bbox, resolução)

### Fase 4: Renderização (20-40 min)
- [ ] Gerar legendas ASS para cada corte
- [ ] Renderizar com template PiP Neon (ou fullscreen puro se sem webcam)
- [ ] Tempo estimado: ~15s por corte × 50 = ~12 minutos de render puro

### Fase 5: QA & Metadados (10-15 min)
- [ ] Gerar contact sheet de cada corte
- [ ] Inspecionar amostra de 5-10 contact sheets via `read_file`
- [ ] Verificar com `ffprobe` que todos são 1080x1920
- [ ] Gerar metadados (.txt) para cada corte
- [ ] Gerar grade horária de postagem
- [ ] Gerar MANIFESTO.json com rastreabilidade completa

### Fase 6: Entrega
- [ ] Montar pacote final em `LOTE_<DATA>/`
- [ ] Atualizar `memory/CURRENT_STATE.md`
- [ ] Atualizar `memory/HANDOFF.md`
- [ ] Apresentar ao usuário para revisão humana antes de qualquer publicação

---

## 6. Arquivos-Chave do Repositório

| Arquivo | Função |
|---------|--------|
| `lib/config.js` | Caminhos para ffmpeg, ffprobe, yt-dlp, fontes, assets |
| `lib/subtitle_builder.js` | Gerador ASS com karaoke word-highlight |
| `lib/svg_text.js` | SVG text paths para overlays |
| `lib/viral_subtitle_engine.js` | Motor ASS com ganchos e punchlines |
| `scripts/parse_youtube_json3.py` | Parser de json3 do YouTube → transcricao.json |
| `scripts/rank_paulinho_moments.py` | Ranker de momentos virais (modelo de referência) |
| `scripts/render_paulinho_fixed_direct_pip.js` | **TEMPLATE GOLD** — render PiP aprovado pelo usuário |
| `assets/brand/processed/header_pill_clean.png` | Pílula topo com logo do canal |
| `assets/fonts/` | Bebas Neue, Anton, Pricedown, Montserrat |

---

## 7. Especificações Técnicas Fixas

### 7.1. Vídeo
- **Resolução:** 1080×1920 (9:16 vertical nativo)
- **Codec:** H.264 (libx264), CRF 19, preset fast
- **Pixel format:** yuv420p
- **Duração ideal:** 20-55 segundos por corte

### 7.2. Áudio
- **Codec:** AAC, 192 kbps
- **Loudness:** -16.0 LUFS (EBU R128)
- **True Peak:** -1.0 dBTP
- **LRA:** 11.0

### 7.3. Tipografia
- **Gancho (0-3.5s):** Bebas Neue, 84pt, branco com outline preto 8px
- **Legendas:** Bebas Neue ou Anton, 78pt, karaoke word-highlight (amarelo/cyan/pink)
- **Punchline:** Bebas Neue, 90pt, destaque especial no clímax
- **Safe zone inferior:** marginV = 180 (acima dos controles do TikTok/Reels)

### 7.4. PiP Neon
- **Tamanho:** 320×420px
- **Posição padrão:** x=720, y=110 (top-right)
- **Borda:** SVG gradient linear #FF2A85 → #FF7B00 → #00F0FF, 5px, cantos rx=22
- **Glow:** Gaussian blur σ=5

---

## 8. Tratamento de Erros Comuns

| Erro | Causa | Fix |
|------|-------|-----|
| Distorção anamórfica | Crop ≠ 9:16 ratio | Verificar que `w/h = 0.5625` antes de scale |
| Webcam cortando gameplay | Bbox errado | Sempre extrair frame teste e inspecionar |
| PowerShell quebra `node -e` | Aspas duplas escapadas | Usar arquivos .js, nunca inline |
| FFmpeg crop fora dos limites | Resolução source ≠ esperada | `ffprobe` antes de definir crop |
| Legendas fora de safe zone | marginV muito baixo | Manter marginV >= 160 |
| Áudio muito baixo/alto | Sem loudnorm | Sempre aplicar `loudnorm=I=-16:TP=-1:LRA=11` |

---

## 9. Integração com Skills do Projeto

### 9.1. rea-video (Análise Multimodal)
- Usar para análise visual profunda quando transcrição sozinha não é suficiente
- Detecção de cenas de ação, cortes de câmera, mudanças visuais drásticas
- Path: `f:\GTA 6 CORTES\.agents\skills\rea-video\SKILL.md`

### 9.2. earshot (SFX Procedurais)
- Gerar whoosh de abertura, pop de retenção, impact hits
- 100% local em CPU, sem API, sem latência
- Path: `f:\GTA 6 CORTES\.agents\skills\earshot\SKILL.md`

### 9.3. react-three-rapier (Visualizações 3D)
- Para thumbnails animadas ou previews interativos (futuro)
- Path: `f:\GTA 6 CORTES\.agents\skills\react-three-rapier\SKILL.md`

---

## 10. Protocolo de Sessão (AGENTS.md)

Toda sessão de qualquer modelo DEVE seguir:

### Ao Iniciar:
1. Ler `AGENTS.md`
2. Ler `memory/INDEX.md` → `CURRENT_STATE.md` → `HANDOFF.md`
3. Executar o próximo comando testável indicado no handoff

### Ao Finalizar:
1. Atualizar `memory/CURRENT_STATE.md` com resultados reais (verificados, não presumidos)
2. Atualizar `memory/HANDOFF.md` com estado exato e próximo passo
3. Registrar novos aprendizados em `memory/DECISIONS.md` se houver

### Regras Absolutas:
- ❌ NUNCA declarar corte pronto sem `ffprobe` + contact sheet inspecionada
- ❌ NUNCA auto-publicar sem revisão humana explícita
- ❌ NUNCA reutilizar mesmo clipe com nome diferente
- ❌ NUNCA inventar narrativa que não corresponda ao que acontece na imagem
- ✅ SEMPRE verificar output com ferramentas reais
- ✅ SEMPRE registrar origem de cada trecho
- ✅ SEMPRE manter branch `feat/studio-v2-skills-memory`
