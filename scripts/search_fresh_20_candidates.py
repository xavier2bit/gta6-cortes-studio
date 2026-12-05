import subprocess
import json
import os
import sys

with open('scripts/blacklist_ids.json', 'r', encoding='utf-8') as f:
    blacklist = set(json.load(f))

queries = [
    ("Paulinho o Loko", "ytsearch25:Paulinho o LOKO GTA 6"),
    ("Paulinho o Loko", "ytsearch25:Paulinho o Loko GTA VI gameplay"),
    ("Sidao Games", "ytsearch25:Sidao Games GTA 6 analise"),
    ("Sidao Games", "ytsearch25:Sidao do Game GTA VI"),
    ("Davy Jones", "ytsearch25:Gameplayrj Davy Jones GTA 6"),
    ("Davy Jones", "ytsearch25:Davy Jones GTA VI gameplay")
]

candidates = []
seen_ids = set(blacklist)

print(f"[SEARCH] Iniciando busca com {len(blacklist)} IDs bloqueados na blacklist...")

for creator, q in queries:
    cmd = [
        "yt-dlp",
        "--dump-json",
        "--flat-playlist",
        "--default-search", "ytsearch",
        q
    ]
    try:
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="ignore")
        for line in proc.stdout:
            line = line.strip()
            if not line: continue
            try:
                data = json.loads(line)
                vid_id = data.get("id")
                title = data.get("title", "")
                duration = data.get("duration", 0)
                
                if vid_id and vid_id not in seen_ids:
                    seen_ids.add(vid_id)
                    candidates.append({
                        "creator": creator,
                        "id": vid_id,
                        "title": title,
                        "duration": duration,
                        "url": f"https://www.youtube.com/watch?v={vid_id}"
                    })
            except:
                pass
        proc.wait()
    except Exception as e:
        print(f"Erro na query {q}: {e}")

print(f"[RESULT] Total de novos candidatos encontrados: {len(candidates)}")
with open('scripts/novos_20_candidatos.json', 'w', encoding='utf-8') as out:
    json.dump(candidates, out, indent=2, ensure_ascii=False)
print("Salvo em scripts/novos_20_candidatos.json")
