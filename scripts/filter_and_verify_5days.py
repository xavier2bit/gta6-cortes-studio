import subprocess
import json
import os
from concurrent.futures import ThreadPoolExecutor

with open("scripts/blacklist_ids.json", "r", encoding="utf-8") as f:
    blacklist = set(json.load(f))

with open("data/research_lab/candidatos_5dias_raw.json", "r", encoding="utf-8") as f:
    existing = json.load(f)

seen = set(x["id"] for x in existing)

# Queries focadas no Brasil e recentes
br_queries = [
    '"gta 6" descobertas 2026',
    '"gta 6" segredos misterios brasil',
    '"gta 6" easter eggs portugues',
    '"davy jones" "gta 6" segredos',
    '"saninplay" "gta 6"',
    '"maxmrm" "gta 6"',
    '"dmenor11" "gta 6"',
    '"combo infinito" "gta 6"',
    '"gigaton" "gta 6"'
]

for q in br_queries:
    search_url = f"https://www.youtube.com/results?search_query={q.replace(' ', '+')}&sp=EgIIAw%253D%253D"
    cmd = ["yt-dlp", search_url, "--flat-playlist", "--playlist-end", "8", "--dump-json", "--no-warnings"]
    p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    for line in p.stdout.strip().split("\n"):
        if line.strip():
            try:
                data = json.loads(line)
                vid_id = data.get("id")
                if vid_id and len(vid_id) == 11 and vid_id not in blacklist and vid_id not in seen:
                    seen.add(vid_id)
                    existing.append({
                        "id": vid_id,
                        "title": data.get("title"),
                        "uploader": data.get("uploader") or data.get("channel"),
                        "duration": data.get("duration") or 0,
                        "view_count": data.get("view_count"),
                        "query": q,
                        "url": f"https://www.youtube.com/watch?v={vid_id}"
                    })
            except Exception:
                pass

print(f"Total acumulado de candidatos únicos: {len(existing)}")

# Pre-filtrar candidatos com nomes ou títulos em português ou canais BR conhecidos
br_keywords = [
    "segredo", "descoberta", "mistério", "misterio", "detalhes", "novidade", "oculto", "escondido",
    "mapa", "gta 6", "gta vi", "gameplay", "alanzoka", "davy", "saninplay", "maxmrm", "dmenor",
    "paulinho", "lipao", "sidao", "gigaton", "combo infinito", "flow games", "osiel", "diogo",
    "meu canal", "games eduuu", "reviews de games", "albino", "dousg", "encontrei", "entrei", "olha isso",
    "bizarro", "inacreditável", "surreal", "revelado"
]

filtered = []
for c in existing:
    text = f"{c.get('title', '')} {c.get('uploader', '')}".lower()
    if any(k in text for k in br_keywords):
        filtered.append(c)

print(f"Candidatos pre-filtrados para checagem de data real (upload_date >= 20261128): {len(filtered)}")

def check_meta(c):
    cmd = ["yt-dlp", "--dump-json", "--no-download", "--no-warnings", c["url"]]
    p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    if p.stdout.strip():
        try:
            d = json.loads(p.stdout.strip().split("\n")[0])
            up_date = d.get("upload_date", "")
            lang = d.get("language") or ""
            return {
                "id": c["id"],
                "title": d.get("title"),
                "uploader": d.get("uploader") or d.get("channel"),
                "upload_date": up_date,
                "duration": d.get("duration"),
                "view_count": d.get("view_count"),
                "language": lang,
                "url": c["url"],
                "has_pt_subs": "pt" in str(d.get("automatic_captions", {}).keys()) or "pt" in str(d.get("subtitles", {}).keys())
            }
        except Exception:
            pass
    return None

# Limitar aos 45 primeiros mais promissores para ser rapido
to_check = filtered[:45]
verified = []
with ThreadPoolExecutor(max_workers=8) as ex:
    for res in ex.map(check_meta, to_check):
        if res:
            verified.append(res)

# Ordenar por data de upload decrescente
verified.sort(key=lambda x: x.get("upload_date") or "00000000", reverse=True)

recent_5d = [v for v in verified if (v.get("upload_date") or "0") >= "20261128"]
print(f"\n=== VÍDEOS VERIFICADOS DOS ÚLTIMOS 5 DIAS (>= 20261128): {len(recent_5d)} ===")
for v in recent_5d:
    print(f"[{v['upload_date']}] [{v['id']}] ({v['duration']}s | {v['view_count']} views | lang={v['language']}) {v['uploader']} - {v['title']}")

with open("data/research_lab/candidatos_5dias_verificados.json", "w", encoding="utf-8") as f:
    json.dump(verified, f, indent=2, ensure_ascii=False)
