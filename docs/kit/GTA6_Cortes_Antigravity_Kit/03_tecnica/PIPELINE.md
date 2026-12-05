# Pipeline técnico e práticas de engenharia

## Inputs / outputs
Input: VOD/clipe com permissão documentada (arquivo local ou link autorizado), marca do streamer se aplicável, idioma, VOD source, nota de licença, fps, canal, configurações dos assets existentes.
Output: `candidate.json`, `shotlist.csv`, `timeline.json`, `master.mp4`, `preview_3s.mp4`, `poster.png`, `ffprobe.json`, `qa.json`, `sources.json`.

## Fases
### 1) Audit / ingest
- Verificar origem, id, licença, `sha256`, resolução, fps nominal/real, canais de áudio, duracao e screenshots do original.
- Detectar se fonte é mesmo GTA VI; screenshots, voz ou nome de arquivo não são prova. Evidência deve combinar game, VOD e contexto.
- Normalizar cache sem substituir arquivo original; trabalhar com cópia.
- Registrar se há música ao fundo, direitos musicais e trechos de cutscene; escalonar incertezas.

### 2) Triagem multimodal
- `faster-whisper` com VAD para fala, timestamps por palavra quando confiáveis; fallback `WhisperX` onde for preciso alinhamento refinado.
- Audio: energia RMS e picos, variação de dinâmica, risadas/sustos quando identificáveis; não confundir áudio alto com evento bom.
- Visual: histogramas/cuts via PySceneDetect, diferença de movimento por optical flow/frames, detecção de facecam, eventos relevantes por timestamp.
- Priorizar janelas de 12–60 segundos com 3–8 segundos extras antes/depois do evento original. Cortar baseado em contexto, não apenas em picos de volume.
- Gerar tabela de candidatos com explicação textual e scores.

### 3) Inspeção temporal
**Problema a evitar:** 'ver um frame e inventar o que aconteceu nos próximos 3s'.
- Triagem econômica: 1–2 FPS ao longo do VOD para localizar sequências + áudio completo.
- Reestudo: >=8–12 FPS em janelas candidatas; trechos rápidos (colisão, expressão, texto) analisados na cadência nativa, por exemplo 30/60 FPS, na faixa localizada.
- Registrar evento a cada 0.10–0.25s em janelas críticas se necessário, com objeto/posição/ação/som/continuidade.
- Supervisionar com transcript e VOD; sem confirmação de semântica, não narrar o suposto evento.

### 4) Seletor de história
Score interno 0–5 para cada variável: `hook_visual`, `clareza`, `tensao`, `payoff`, `qualidade_av`; somar 0–25. Preferir >=19 para teste, mas evitar fingir precisão científica; ajustar após piloto. `rights_ok` é filtro obrigatório independente do score.
- Classificar `reaction`, `fail`, `npc`, `physics`, `chase`, `comparison`, `meme`, `discovery`.
- Criar resumo literal (o que acontece), hipótese de gancho e marcação `hook_is_true`.
- Payoff é o evento real (não apenas grito ou texto fake).
- Duração depender da história. A opção curta é preferível apenas se mantém setup/payoff inteligíveis.

### 5) Design de crop
- Determinar centro visual no recorte e elementos periféricos essenciais (carro, polícia, facecam, HUD, NPC).
- `cover` só quando mantém informação; se 16:9 original perder ação em 9:16, usar recorte acompanhado de painel secundário, smart pan ou fundo tratado. Não fabricar upscale capaz de recuperar informação não presente.
- Facecam pode ser desacoplada do frame se tiver bounding box/recorte e qualidade suficiente; cuidado para não duplicar webcam na gameplay de fundo.
- Rastreio e easing; não 'saltar' câmera entre x diferentes em 1 frame.
- Revisar se o HUD ou gameplay foi coberto por copy.

### 6) Montagem
- Preferir componentes React/Remotion existentes no repo; `OffthreadVideo` para vídeo base, `Sequence` para trechos, captions nativas com fonte local ou assets já instalados.
- FFmpeg para cortes, normalização, proxies, preview e export. Se GPU causar instabilidade, render por CPU é fallback.
- Legendas completas podem usar `WhisperX/faster-whisper`; revisar PT-BR manualmente. Gírias/nomes próprios errados devem ser corrigidos.
- SFX musicais ou recursos devem ter licença e origem documentadas. Não acrescentar música se disputa com voz ou gera direitos adicionais.
- Exportar master sem marca de rede; cópias por plataforma podem diferir em capa, descrição ou timing, não precisam receber bordas diferentes.

### 7) QA de reprodução e aprovação
- Abrir o MP4 inteiro, escutar com fones, revisar sem som, confirmar fonte.
- ffprobe: duração>0, codec h264, dimensões 1080x1920, áudio aac, fps coerente; teste 24–60fps dependendo do original.
- Detectar black/duplicate/freeze frames com filtros e inspeção visual; verificar se falha de fonte legítima não gera falso alarme.
- Validar legenda com transcrição e inspeção temporal de frases, verificar sobreposição com botões no preview simulado.
- `qa.json` possui razões de rejeição e um `approved_by_human=false` inicial.
- Nunca enviar automaticamente para rede antes da aprovação real.

## Comandos demonstrativos (Windows PowerShell ou bash, adaptar paths)
### Inspecionar arquivo
`ffprobe -v error -show_format -show_streams -of json input.mp4 > ffprobe.json`
### Gerar proxy leve para inspeção, preservando original
`ffmpeg -i input.mp4 -vf "scale=960:-2" -c:v libx264 -preset veryfast -crf 25 -c:a aac -b:a 128k proxy.mp4`
### Criar master 9:16 só para inspeção com padding SEM crop (não é layout final)
`ffmpeg -i input.mp4 -vf "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2" -c:v libx264 -crf 19 -preset medium -c:a aac -b:a 192k padded_preview.mp4`
### Testar silêncio, não cortar automaticamente pausas cômicas
`ffmpeg -i input.mp4 -af silencedetect=noise=-35dB:d=0.35 -f null -`
### Verificar blackframes (pode indicar transição legítima)
`ffmpeg -i master.mp4 -vf "blackdetect=d=0.20:pix_th=0.10" -an -f null -`

## Recomendações de export (não regra imutável)
- Canvas: 1080x1920, 9:16; frames progressivos.
- H.264, yuv420p, AAC 48 kHz, MP4 +faststart.
- FPS: usar frame rate original preferencialmente 30 ou 60. Não converter 30 para 60 e vender como suavidade adicional.
- CRF 18–22 em x264 conforme custo/qualidade e VBR em hardware; conferir artefatos em gameplay com movimento.
- Loudness: mirar nível consistente (-14 a -16 LUFS integrados como ponto de partida editorial, NÃO especificação universal de plataformas), limite true peak apropriado e evitar clipping.
- Foco no preview real em dispositivos: cena escura, rosto, movimento e textos devem ser legíveis.

## Segurança e direitos
- Rockstar permite em termos específicos que fãs compartilhem gameplay próprio de caráter ocasional não comercial, com limites para cutscenes isoladas. Não cobre automaticamente uso comercial/repost de lives alheias. Pedir autorização de streamer/licença e checar política atual.
- YouTube e Facebook tratam conteúdo reutilizado/sem valor substantivo de forma diferente de original. Mesmo com permissão, política de monetização e originalidade pode impor limites.
- Não automatizar download de fontes não autorizadas. Usar os repositórios como ferramenta, não licença de reutilização.
