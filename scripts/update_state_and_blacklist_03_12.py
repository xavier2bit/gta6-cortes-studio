import json

# 1. Atualizar blacklist_ids.json
with open("scripts/blacklist_ids.json", "r", encoding="utf-8") as f:
    bl = json.load(f)

new_ids = ["QJZMDS25mm8", "NQ3W-VFuNGI", "-27kVOSDBko", "Evxi2k4S66k", "dfcgQz5VpO4"]
for nid in new_ids:
    if nid not in bl:
        bl.append(nid)

with open("scripts/blacklist_ids.json", "w", encoding="utf-8") as f:
    json.dump(sorted(bl), f, indent=2)
print(f"Blacklist atualizada: {len(bl)} IDs bloqueados.")

# 2. Atualizar CURRENT_STATE.md
with open("memory/CURRENT_STATE.md", "r", encoding="utf-8") as f:
    current = f.read()

new_section = """# CURRENT_STATE.md — ESTADO REAL VERIFICADO DO SISTEMA
**Última Atualização:** 03/12/2026 | 21:28 BRT  
**Branch:** feat/studio-v2-skills-memory  
**Responsável Técnico:** Antigravity (Engenheiro Líder / Diretor Técnico)

---

## 0. Lote de 12 Cortes de Descobertas no GTA VI — Últimos 5 Dias (cortes descobertas 03-12/)
- **Status da Operação:** 100% Concluída, Auditada Neuralmente (YuNet) e Aguardando Aprovação Humana!
- **Janela Temporal das Fontes:** 28/11/2026 a 02/12/2026 (últimos 5 dias).
- **Criadores Brasileiros Selecionados (100% com Facecam Contínua):**
  - **DMenor11 (`QJZMDS25mm8` - 02/12):** 3 cortes (Terra Oca / Cratera, Sombra Misteriosa na Porta, Mistério do Clone Dr. Merly).
  - **OsielCDB (`NQ3W-VFuNGI` - 28/11):** 3 cortes (Teto Retrátil do Estádio, Arena de Miami Recriada, Pulo Dentro do Estádio).
  - **Zero (`-27kVOSDBko` - 29/11):** 2 cortes (Cratera Gigante no Mapa, Detalhe Secreto nos Carros de Jason e Lucia).
  - **Ewerton Frazão (`Evxi2k4S66k` - 02/12):** 2 cortes (Local Secreto de Carros e Helicóptero, Mansão Gigante Escondida).
  - **Diogo Matheus (`dfcgQz5VpO4` - 29/11):** 2 cortes (Experimentos Secretos com Caranguejos, Caranguejo Gigante na Frente).
- **Auditoria e Polimento Visual:**
  - Pré-auditoria com YuNet detectou mudança de webcam do DMenor11 no `corte_01` (direita) e ajustou dinamicamente antes do render final.
  - Descarte de 130px no rodapé da gameplay (`y=950..1080`) para remoção de legendas originais do jogo e banners.
  - Inspeção visual em folhas 3x3 ajustou o enquadramento do Frazão (queixo/óculos) e isolou o gameplay/webcam do Diogo Matheus.
  - 100% das copys e hashtags blindadas com a Whitelist Segura TikTok (DEC-021).
  - Blacklist expandida para 74 IDs.
- **Artefatos Gerados:**
  - `cortes descobertas 03-12/VIDEOS/`: 12 MP4 1080x1920 (9.22 MB a 62.81 MB, AAC 48kHz, -16 LUFS, `+faststart`).
  - `cortes descobertas 03-12/CONFERIR/`: 12 folhas de contato 3x3.
  - `cortes descobertas 03-12/METADADOS/`: 12 copys prontas com hashtags seguras.
  - `cortes descobertas 03-12/PAINEL_APROVACAO_03_12.md`: painel unificado para revisão humana.

---
"""

lines = current.split("\n")
idx_old = 0
for i, l in enumerate(lines):
    if "## 0. Supergrade de 20 Novos Cortes Split-Screen Calibrados" in l:
        idx_old = i
        break

rest = "\n".join(lines[idx_old:]) if idx_old > 0 else current
with open("memory/CURRENT_STATE.md", "w", encoding="utf-8") as f:
    f.write(new_section + rest)
print("CURRENT_STATE.md atualizado!")
