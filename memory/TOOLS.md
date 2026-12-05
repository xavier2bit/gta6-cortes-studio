# TOOLS.md — INVENTÁRIO DE FERRAMENTAS E COMANDOS

## 1. Ferramentas de Produção do Studio V2

### FFmpeg / FFprobe
- **Caminho:** `C:\Users\Admin\AppData\Local\Microsoft\WinGet\Packages\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-N-127043-g5a54fcf75e-win64-gpl\bin\ffmpeg.EXE`
- **Capacidades:** `libass`, `harfbuzz`, `freetype`, `libx264`, `libx265`, `svt-av1`, filtros `loudnorm`, `boxblur`, `vstack`, `overlay`, `blend`, `adelay`, `asplit`, `amix`.

### Node.js & Dependências
- **Versão:** v26.13.0
- **Módulos no package.json:** `express` (v4.21.2), `opentype.js` (v2.0.0), `sharp` (v0.35.5).
- **Scripts Principais:**
  - `node scripts/produce_5_diverse_cuts.js`: Renderizador automatizado dos 5 formatos de corte vertical.
  - `node scripts/verify_all_5_cuts.js`: Auditor de conformidade técnica (resolução, duração, codecs, EBU R128 loudness, contact sheets, copies).

---

## 2. Tecnologias Integradas (Gate 2)

### `JuneYaooo/rea-video`
- **Função:** Análise reversa de vídeo cena a cena, classificação de tomadas, blueprint `VIDEO.md`, separação de stems de áudio (vocais/música) e relatório visual `report.html`.
- **Caminho:** `F:\GTA 6 CORTES\lab\rea-video`
- **Executável:** `lab/rea-video/.venv/Scripts/rea-video.exe`
- **Comandos Validados:**
  - `rea-video probe <video.mp4>` (Probe de metadata e streams)
  - `rea-video decompose <video.mp4> -o output/rea_video --no-vlm --lang pt` (Decomposição ONNX completa)
- **Skill:** `F:\GTA 6 CORTES\.agents\skills\rea-video\SKILL.md`

### `heygen-com/hyperframes`
- **Função:** Framework de composição de vídeo frame-accurate em HTML/CSS/JS e WebGL.
- **Caminho:** `F:\GTA 6 CORTES\lab\hyperframes`
- **CLI Global / NPX:** `npx hyperframes` (v0.9.81)
- **Comandos Validados:**
  - `npx hyperframes --help`
  - `npx hyperframes skills` (Instalou 9 skills nativas para o agente)
- **Skills Instaladas:** `~/.agents/skills/hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`, `figma`, `remotion-to-hyperframes`, `slideshow`.

### `Leonxlnx/earshot`
- **Função:** Síntese procedural de efeitos sonoros locais (whooshes, clicks, impacts, pops) via CPU com calibração acústica a -16 LUFS broadcast.
- **Caminho:** `F:\GTA 6 CORTES\lab\earshot`
- **Executável:** `lab/earshot/.venv/Scripts/earshot.exe`
- **Comandos Validados:**
  - `earshot sounds` (Lista catálogo procedural)
  - `earshot make whoosh/blade` -> `assets/audio/sfx/transition_whoosh.wav`
  - `earshot make punch/body` -> `assets/audio/sfx/hit_punch.wav`
  - `earshot make ui_pop/blip` -> `assets/audio/sfx/ui_pop.wav`
- **Skill:** `F:\GTA 6 CORTES\.agents\skills\earshot\SKILL.md`

### `pmndrs/react-three-rapier`
- **Função:** Física 3D rígida para React Three Fiber (R3F) com motor Rapier (WASM), para vinhetas 3D de alta dinâmica e exportação alfa.
- **Caminho:** `F:\GTA 6 CORTES\lab\r3f-rapier`
- **Demo Validada:** `lab/r3f-rapier/demo` com React 19, R3F v9 e `@react-three/rapier` v2.2.0.
- **Skill:** `F:\GTA 6 CORTES\.agents\skills\react-three-rapier\SKILL.md`
