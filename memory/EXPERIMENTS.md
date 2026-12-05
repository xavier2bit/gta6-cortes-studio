# EXPERIMENTS.md — REGISTRO DE EXPERIMENTOS E BENCHMARKS

## EXP-001: Comparativo de Formatos Verticais (Momento 4 — Assalto GTA 6)
* **Data:** 22/11/2026
* **Hipótese:** Um layout Split Screen 40/60 com gameplay focado na Lúcia e webcam no topo retém mais que um recorte direto centrado no rosto do streamer.
* **Métricas Medidas:**
  - *Formato Legado (Crop Rosto):* Gameplay cortado em 75%; streamer ocupando 80% do espaço; zero visibilidade da arma ou do caixa.
  - *Formato Split Screen V2 (Smart Crop):* 100% da ação do assalto visível; webcam isolada no topo em widescreen; legendas em safe zone sem tapar os personagens.
* **Resultado:** Hipótese confirmada visualmente. O formato Split Screen V2 foi aprovado como padrão para cenas de assalto e perseguição.
* **Artefato de Prova:** [output/preview_momento_04.jpg](file:///F:/GTA%206%20CORTES/output/preview_momento_04.jpg)

---

## EXP-002: Desempenho do Motor de Renderização FFmpeg Studio V2
* **Data:** 22/11/2026
* **Configuração:** 1080x1920 @ 30fps, H.264 High Profile, áudio EBU R128 (-16 LUFS), Legendas ASS com karaoke word-highlight.
* **Hardware:** AMD Ryzen 5 5500 + AMD Radeon RX 7600
* **Duração do Trecho:** 6.0 segundos
* **Tempo de Render:** 7.0 segundos (~0.85x tempo real)
* **Status:** Concluído com zero erros de codec ou sincronismo.
