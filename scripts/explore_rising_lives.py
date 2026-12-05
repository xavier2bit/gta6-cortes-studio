import os
import subprocess
import json

QUERIES = [
    "gta 6 ao vivo",
    "gta vi live gameplay",
    "gta rp servidor leonida live",
    "gta 6 gameplay brasil streamer",
    "gta 6 react live streamer pequeno",
]

def search_candidates():
    candidates = []
    seen_ids = set()
    
    # Carregar blacklist
    blacklist = []
    if os.path.exists("scripts/blacklist_ids.json"):
        with open("scripts/blacklist_ids.json", "r", encoding="utf-8") as f:
            blacklist = json.load(f)
    seen_ids.update(blacklist)

    print(f"=== BUSCANDO LIVES DESCONHECIDAS E EM ASCENSÃO (GTA 6 / RP) ===")
    print(f"Blacklist carregada com {len(seen_ids)} IDs bloqueados.\n")

    for q in QUERIES:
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
                sub_count = data.get("channel_follower_count") or data.get("subscriber_count") or 0
                views = data.get("view_count") or 0
                duration = data.get("duration") or 0
                upload_date = data.get("upload_date") or ""
                
                # Critério: criadores desconhecidos / em ascensão
                # Filtro: canais com conteúdo recente
                candidates.append({
                    "id": vid,
                    "title": title,
                    "channel": channel,
                    "subscribers": sub_count,
                    "views": views,
                    "duration_sec": duration,
                    "upload_date": upload_date,
                    "url": f"https://www.youtube.com/watch?v={vid}"
                })
                seen_ids.add(vid)
                print(f"  + Encontrado: [{channel}] {title[:60]}... ({views:,} views)")
            except Exception:
                continue

    out_file = "data/research_lab/exploracao_lives_em_ascensao.json"
    os.makedirs(os.path.dirname(out_file), exist_ok=True)
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(candidates, f, indent=2, ensure_ascii=False)

    print(f"\n[OK] Total de referências em ascensão mineradas: {len(candidates)}")
    print(f"Salvo em: {out_file}")

if __name__ == "__main__":
    search_candidates()
