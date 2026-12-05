# ARCHITECTURE.md — ARQUITETURA TÉCNICA DO STUDIO

## 1. Diagrama Geral do Pipeline

```mermaid
flowchart TD
    A["VOD / Live Autorizada (16:9 MP4)"] --> B["Ingestão & Metadados (ffprobe, sha256)"]
    B --> C["Proxy Leve (720p 30fps)"]
    
    C --> D1["Detecção de Áudio (faster-whisper + VAD + picos dB)"]
    C --> D2["Detecção Visual (PySceneDetect + YuNet face tracker)"]
    C --> D3["Análise Estrutural (rea-video: report.html, VIDEO.md)"]
    
    D1 & D2 & D3 --> E["Motor de Ranking Editorial (Score 0-100, Hook, Payoff)"]
    E --> F{"Decisão de Layout"}
    
    F -->|"Reação Forte"| L1["Modelo A: Reaction Stack (30/70)"]
    F -->|"Gameplay Dominante"| L2["Modelo B: Gameplay Full + PiP"]
    F -->|"Detalhe / Ação Rápida"| L3["Modelo C: Replay Zoom Editorial"]
    
    L1 & L2 & L3 --> G["Mixagem & Efeitos Sonoros (EBU R128 -16 LUFS + earshot SFX)"]
    G --> H["Renderizador (FFmpeg Studio V2 / HyperFrames Lab)"]
    H --> I["QA Automatizado (ffprobe, safe-zones, contact sheets)"]
    I --> J["Galeria de Revisão Humana (Localhost:3333)"]
```

---

## 2. Modelos de Composição Visual (1080x1920)

### Modelo A: Reaction Stack (30/70)
* **Topo (Y: 0 a 600px):** Webcam widescreen do streamer com blur suave de transição nas bordas.
* **Divisória:** Barra neon Vice City com badge vetorizado GTA VI.
* **Base (Y: 600 a 1920px):** Gameplay do GTA 6 em 70% da tela, sem interferência da webcam.
* **Legendas:** Y: 1650 a 1750 (safe zone inferior).

### Modelo B: Gameplay Full + Facecam Minimizada (PiP)
* **Fundo:** Gameplay 100% vertical (1080x1920) com rastreamento inteligente da mira/personagem.
* **Webcam:** Card PiP flutuante no canto superior (320x220px com borda neon e cantos arredondados).
* **Uso:** Tiroteios intensos, perseguições de carro em alta velocidade, bugs ou NPCs bizarros.

### Modelo C: Replay Zoom Editorial
* **Estrutura:** Exibição da jogada original seguida de replay com desaceleração (0.8x) e zoom suave (1.15x a 1.25x) com indicação "OLHA DE NOVO".

---

## 3. Especificações de Áudio e Legendas
- **Loudness:** Normalização via `loudnorm` para -16.0 LUFS, True Peak <= -1.0 dBTP, LRA <= 11.
- **Ducking:** Trilha lofi reduzida automaticamente em -12 dB durante a fala do streamer.
- **Legendas Cinéticas:** Fonte Bebas Neue (84pt), texto branco com contorno preto 8px e palavra ativa em Ciano `#00F0FF` ou Amarelo `#00FFFF`.
