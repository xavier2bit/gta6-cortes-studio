import os
import subprocess
import json
import re

SEARCH_QUERIES = [
    "gta 6 descobertas live",
    "gta 6 segredos ao vivo",
    "gta 6 easter eggs live brasil",
    "gta 6 misterios mapa live",
    "gta vi descobertas gameplay ao vivo",
    "gta 6 detalhes insanos live",
    "gta 6 segredos escondidos live",
    "paulinho o loko gta 6 segredos",
    "davy jones gta 6 descobertas",
    "alanzoka gta 6 segredos live"
]

def load_blacklist():
    if os.path.exists("scripts/blacklist_ids.json"):
        with open("scripts/blacklist_ids.json", "r", encoding="utf-8") as f:
            return set(json.load(f))
    return set()

def main():
    blacklist = load_blacklist()
    print(f"=== BUSCA DE LIVES BRASILEIRAS RECENTES — DESCOBERTAS GTA VI ===")
    print(f"Blacklist carregada com {len(blacklist)} IDs bloqueados.\n")
    
    candidates = []
    seen_ids = set(blacklist)
    
    for q in SEARCH_QUERIES:
        print(f"[SEARCH] Query: '{q}'...")
        cmd = [
            "yt-dlp",
            f"ytsearch10:{q}",
            "--dump-json",
            "--no-playlist",
            "--ignore-errors"
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
        for line in res.stdout.strip().split("\n"):
            if not line:
                continue
            try:
                data = json.loads(line)
                vid = data.get("id")
                if not vid or vid in seen_ids:
                    continue
                
                title = data.get("title", "")
                channel = data.get("uploader", "")
                views = data.get("view_count") or 0
                duration = data.get("duration") or 0
                upload_date = data.get("upload_date") or ""
                description = data.get("description", "")[:200]
                
                # Critério: foco em descobertas, segredos, easter eggs, mistérios, detalhes
                # Filtro léxico
                text_combined = (title + " " + description).lower()
                is_discovery = any(k in text_combined for k in [
                    "descobert", "segredo", "easter egg", "mistér", "detalhe", "escondid",
                    "bizar", "mapa", "física", "curiosidad", "revel", "explor", "proibido", "bug"
                ])
                
                candidate = {
                    "id": vid,
                    "title": title,
                    "channel": channel,
                    "views": views,
                    "duration_sec": duration,
                    "upload_date": upload_date,
                    "is_discovery": is_discovery,
                    "url": f"https://www.youtube.com/watch?v={vid}"
                }
                candidates.append(candidate)
                seen_ids.add(vid)
                print(f"  + [{channel}] {title[:60]}... ({views:,} views | Date: {upload_date})")
            except Exception as e:
                continue
                
    out_file = "data/research_lab/candidatos_descobertas_recents.json"
    os.makedirs(os.path.dirname(out_file), exist_ok=True)
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(candidates, f, indent=2, ensure_ascii=False)
        
    print(f"\n[SUCESSO] Total de candidatos únicos minerados: {len(candidates)}")
    print(f"Salvo em: {out_file}")

if __name__ == "__main__":
    main()
