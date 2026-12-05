import json
import os
import re

PROBE_DIR = "data/research_lab/probe_5days"

FILES = [
    {"id": "QJZMDS25mm8", "criador": "DMenor11"},
    {"id": "-27kVOSDBko", "criador": "Zero"},
    {"id": "Evxi2k4S66k", "criador": "Ewerton Frazão"},
    {"id": "NQ3W-VFuNGI", "criador": "OsielCDB"}
]

DISCOVERY_KW = {
    "segredo": 25, "escondido": 25, "escondida": 25, "descobri": 28, "descobrir": 20,
    "easter egg": 35, "mistério": 30, "misterio": 30, "bizarro": 22, "estranho": 18,
    "caraca": 16, "olha isso": 24, "olha esse": 20, "olha essa": 20, "meu deus": 18,
    "nossa": 12, "inacreditável": 25, "impossível": 20, "mapa": 15, "detalhe": 22,
    "estádio": 24, "estadio": 24, "helicóptero": 18, "subterrâneo": 25, "caverna": 25,
    "monstro": 25, "alien": 30, "ovni": 30, "fantasma": 28, "lenda": 25,
    "ilha": 18, "cofre": 20, "referência": 24, "referencia": 24, "vice city": 20,
    "cuidado": 12, "mano": 10, "mentira": 20, "verdade": 12, "realista": 22,
    "gigante": 20, "secreto": 28, "secreta": 28, "oculto": 25, "porta": 14, "submarino": 24
}

def parse_json3(path):
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    segments = []
    for ev in data.get("events", []):
        if "segs" in ev and "tStartMs" in ev:
            text = "".join(s.get("utf8", "") for s in ev["segs"]).replace("\n", " ").strip()
            text = re.sub(r"\s+", " ", text)
            if text and not text.startswith("["):
                start = ev["tStartMs"] / 1000.0
                dur = (ev.get("dDurationMs") or 2000) / 1000.0
                segments.append({"start": start, "end": start + dur, "text": text})
    return segments

def format_ts(sec):
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    return f"{h:02d}:{m:02d}:{s:02d}"

all_candidates = {}

for item in FILES:
    vid = item["id"]
    p1 = os.path.join(PROBE_DIR, f"{vid}.pt-orig.json3")
    p2 = os.path.join(PROBE_DIR, f"{vid}.pt.json3")
    path = p1 if os.path.exists(p1) else (p2 if os.path.exists(p2) else None)
    if not path:
        print(f"[{item['criador']}] Legenda nao encontrada!")
        continue
        
    segs = parse_json3(path)
    print(f"\n=== {item['criador']} ({vid}) - {len(segs)} segmentos ===")
    
    # Janelas deslizantes de ~35-42s
    windows = []
    i = 0
    while i < len(segs):
        start_t = segs[i]["start"]
        if start_t < 60:  # Pular intro inicial de 1 min
            i += 1
            continue
        texts = []
        j = i
        while j < len(segs) and (segs[j]["end"] - start_t) <= 42.0:
            texts.append(segs[j]["text"])
            j += 1
        end_t = segs[j-1]["end"] if j > i else start_t + 38.0
        dur = end_t - start_t
        if dur >= 25.0 and len(texts) >= 4:
            full_text = " ".join(texts)
            low = full_text.lower()
            score = 0
            matched = []
            for kw, pts in DISCOVERY_KW.items():
                if kw in low:
                    score += pts
                    matched.append(kw)
            # Densidade de palavras
            wc = len(full_text.split())
            if wc > 45:
                score += 10
            if score >= 45:
                windows.append({
                    "start_sec": start_t,
                    "start_hms": format_ts(start_t),
                    "duration": min(44, max(34, int(round(dur)))),
                    "score": score,
                    "keywords": matched,
                    "preview": full_text[:240]
                })
        i += 3

    # Deduplicar por overlap de 90s
    windows.sort(key=lambda x: x["score"], reverse=True)
    selected = []
    for w in windows:
        if all(abs(w["start_sec"] - s["start_sec"]) >= 90 for s in selected):
            selected.append(w)
        if len(selected) >= 8:
            break
            
    all_candidates[vid] = selected
    for idx, s in enumerate(selected, 1):
        print(f"  #{idx} [Score {s['score']}] {s['start_hms']} ({s['duration']}s) | KW: {s['keywords']}")
        print(f"      Texto: {s['preview']}")

with open(os.path.join(PROBE_DIR, "momentos_minerados_5dias.json"), "w", encoding="utf-8") as f:
    json.dump(all_candidates, f, indent=2, ensure_ascii=False)
