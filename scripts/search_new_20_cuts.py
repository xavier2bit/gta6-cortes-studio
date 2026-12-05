import subprocess
import json
import os

with open("scripts/blacklist_ids.json", "r", encoding="utf-8") as f:
    blacklist = set(json.load(f))

queries = [
    '"gameplayrj" "gta" live',
    '"paulinho o loko" "gta"',
    '"sidao do game" "gta 6"',
    '"loud coringa" "gta"',
    '"lipaogamer" "gta 6"',
    '"alanzoka" "gta"'
]

os.makedirs("data/research_lab", exist_ok=True)
results = []
seen = set()

for q in queries:
    print(f"Buscando: {q}...")
    cmd = ["yt-dlp", f"ytsearch8:{q}", "--dump-json", "--flat-playlist", "--no-warnings"]
    p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    for line in p.stdout.strip().split("\n"):
        if line:
            try:
                data = json.loads(line)
                vid_id = data.get("id")
                if vid_id and vid_id not in blacklist and vid_id not in seen:
                    seen.add(vid_id)
                    results.append({
                        "id": vid_id,
                        "title": data.get("title"),
                        "uploader": data.get("uploader"),
                        "duration": data.get("duration"),
                        "view_count": data.get("view_count"),
                        "url": f"https://www.youtube.com/watch?v={vid_id}"
                    })
            except Exception:
                pass

print(f"Total de novos videos encontrados: {len(results)}")
for r in results[:20]:
    print(f"[{r['id']}] {r['uploader']} - {r['title']} ({r.get('duration')}s)")

with open("data/research_lab/candidatos_20_novos_cortes.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, ensure_ascii=False)
