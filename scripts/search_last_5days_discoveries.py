import subprocess
import json
import os
from datetime import datetime, timedelta

with open("scripts/blacklist_ids.json", "r", encoding="utf-8") as f:
    blacklist = set(json.load(f))

# Data limite: ultimos 5 dias (hoje = 2026-12-03 -> desde 20261128)
cutoff_str = "20261128"

queries = [
    "gta 6 descobertas",
    "gta vi segredos easter eggs",
    "gta 6 detalhes ocultos",
    "gta 6 novidades mapa",
    "gta 6 misterios leonida",
    "gta vi curiosidades gameplay",
    "gta 6 vazamentos novidades",
    "gta 6 gameplay ao vivo"
]

os.makedirs("data/research_lab", exist_ok=True)
raw_candidates = []
seen = set()

for q in queries:
    print(f"Buscando (ytsearch10): {q} ...")
    # Adiciona filtro de semana do YouTube se possivel via sp=EgIIAw%253D%253D ou busca normal e verifica
    # sp=EgIIAw%3D%3D = Esta semana (This week) no YouTube
    search_url = f"https://www.youtube.com/results?search_query={q.replace(' ', '+')}&sp=EgIIAw%253D%253D"
    cmd = ["yt-dlp", search_url, "--flat-playlist", "--playlist-end", "12", "--dump-json", "--no-warnings"]
    p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    
    lines = [l for l in p.stdout.strip().split("\n") if l.strip()]
    if not lines:
        # Fallback ytsearch10
        cmd = ["yt-dlp", f"ytsearch10:{q}", "--flat-playlist", "--dump-json", "--no-warnings"]
        p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
        lines = [l for l in p.stdout.strip().split("\n") if l.strip()]

    for line in lines:
        try:
            data = json.loads(line)
            vid_id = data.get("id")
            if vid_id and len(vid_id) == 11 and vid_id not in blacklist and vid_id not in seen:
                seen.add(vid_id)
                dur = data.get("duration") or 0
                raw_candidates.append({
                    "id": vid_id,
                    "title": data.get("title"),
                    "uploader": data.get("uploader") or data.get("channel"),
                    "duration": dur,
                    "view_count": data.get("view_count"),
                    "query": q,
                    "url": f"https://www.youtube.com/watch?v={vid_id}"
                })
        except Exception:
            pass

print(f"\nCandidatos únicos fora da blacklist: {len(raw_candidates)}")
for c in raw_candidates[:25]:
    print(f"[{c['id']}] ({c['duration']}s) {c['uploader']} - {c['title']}")

with open("data/research_lab/candidatos_5dias_raw.json", "w", encoding="utf-8") as f:
    json.dump(raw_candidates, f, indent=2, ensure_ascii=False)
