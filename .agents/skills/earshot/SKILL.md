---
name: earshot
description: Procedural sound effects (SFX) generator running 100% locally on CPU without models or network calls.
---

# earshot Skill

## Visão Geral
O `earshot` é uma engine de síntese de efeitos sonoros procedurais:
- Gera whooshes, impacts, pops, risers, sweeps, lasers e drones via síntese digital direta.
- Não depende de modelos neurais pesados nem conexões externas (100% local, milissegundos).
- Calibração de loudness padrão broadcast (-16 LUFS integrado).

## Localização no Projeto
- Caminho: `lab/earshot`
- Ambiente Virtual: `lab/earshot/.venv/Scripts/python.exe`
- Executável: `lab/earshot/.venv/Scripts/earshot.exe`

## Comandos Principais
```powershell
# Listar todos os presets sonoros disponíveis
& "lab/earshot/.venv/Scripts/earshot.exe" sounds

# Sintetizar um efeito sonoro procedural
& "lab/earshot/.venv/Scripts/earshot.exe" make whoosh --out "assets/audio/sfx/transicao.wav" --duration 0.6
& "lab/earshot/.venv/Scripts/earshot.exe" make pop --out "assets/audio/sfx/pop.wav"
& "lab/earshot/.venv/Scripts/earshot.exe" make hit --out "assets/audio/sfx/impacto.wav"
```

## Uso no Pipeline GTA VI Cortes
1. Inserção de `whoosh` no início de cortes rápidos e transições de tela.
2. Inserção de `pop` no surgimento de stickers, cards e palavras-chave de destaque.
3. Sincronização procedural de áudio para retenção em plataformas verticais (Shorts, Reels, TikTok).
