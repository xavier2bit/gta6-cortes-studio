---
name: rea-video
description: Video understanding and multimodal reverse-engineering tool using LLMs, computer vision, face tracking, and shot detection.
---

# rea-video Skill

## Visão Geral
O `rea-video` decompõe vídeos brutos em estruturas editáveis com análise multimodal:
- Detecção e segmentação de tomadas (shots)
- Extração de áudio, fala e música
- Rastreamento facial (YuNet) e enquadramento inteligente
- Geração de relatórios editoriais estruturados (`VIDEO.md`, `report.html`)

## Localização no Projeto
- Caminho: `lab/rea-video`
- Ambiente Virtual: `lab/rea-video/.venv/Scripts/python.exe`
- Executável: `lab/rea-video/.venv/Scripts/rea-video.exe`

## Comandos Principais
```powershell
# Probe rápido de vídeo
& "lab/rea-video/.venv/Scripts/rea-video.exe" probe "caminho/do/video.mp4"

# Decomposição completa sem VLM (rápida, local com ONNX)
& "lab/rea-video/.venv/Scripts/rea-video.exe" decompose "caminho/do/video.mp4" -o "output/rea_out" --no-vlm --lang pt

# Decomposição com Gemini/OpenAI VLM
& "lab/rea-video/.venv/Scripts/rea-video.exe" decompose "caminho/do/video.mp4" -o "output/rea_out" --gemini-api-key $env:GEMINI_API_KEY
```

## Uso no Pipeline GTA VI Cortes
1. Usado para decompor sequências complexas de gameplay e detectar cortes automáticos de câmera.
2. Fornece bounding boxes para transições e pontos de impacto para sincronização de SFX e legendas.
