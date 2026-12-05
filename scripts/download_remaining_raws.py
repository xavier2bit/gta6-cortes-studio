import json
import subprocess
import os

with open('cortes quinta dia 26/especificacao_cortes_descobertas.json', 'r', encoding='utf-8') as f:
    cortes = json.load(f)

def hms_to_sec(hms):
    parts = [int(p) for p in hms.split(':')]
    if len(parts) == 3:
        return parts[0]*3600 + parts[1]*60 + parts[2]
    return parts[0]*60 + parts[1]

def sec_to_hms(s):
    h = int(s // 3600)
    m = int((s % 3600) // 60)
    sec = int(s % 60)
    return f"{h:02d}:{m:02d}:{sec:02d}"

for c in cortes:
    corte_id = c['id']
    vid = c['video_id']
    seek_start = c['seek_start']
    duration = c['duration']
    
    start_s = hms_to_sec(seek_start)
    end_s = start_s + duration
    section = f"*{sec_to_hms(start_s)}-{sec_to_hms(end_s)}"
    out_path = f"cortes quinta dia 26/RAW/{corte_id}.mp4"
    
    if os.path.exists(out_path) and os.path.getsize(out_path) > 5000000:
        print(f"[{corte_id}] Ja existe ({os.path.getsize(out_path)/1024/1024:.2f} MB). Pulando.")
        continue
        
    print(f"\n==================== Baixando {corte_id} ({c['channel']}) ====================")
    print(f"Section: {section} ({duration}s)")
    cmd = [
        "yt-dlp",
        "--force-overwrites",
        "--download-sections", section,
        "-f", "bv*[height<=1080]+ba/b[height<=1080]/best",
        "--merge-output-format", "mp4",
        "-o", out_path,
        f"https://www.youtube.com/watch?v={vid}"
    ]
    res = subprocess.run(cmd)
    if os.path.exists(out_path):
        print(f"[{corte_id}] Sucesso: {os.path.getsize(out_path)/1024/1024:.2f} MB")
    else:
        print(f"[{corte_id}] Falha ao baixar!")

print("\nTodos os downloads de RAW foram concluidos!")
