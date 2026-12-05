import json
import subprocess
import os

with open('cortes quinta dia 26/especificacao_cortes_descobertas.json', 'r', encoding='utf-8') as f:
    cortes = json.load(f)

os.makedirs('cortes quinta dia 26/RAW', exist_ok=True)

def sec_to_hms(s):
    h = int(s // 3600)
    m = int((s % 3600) // 60)
    sec = int(s % 60)
    return f"{h:02d}:{m:02d}:{sec:02d}"

def hms_to_sec(hms):
    parts = [int(p) for p in hms.split(':')]
    if len(parts) == 3:
        return parts[0]*3600 + parts[1]*60 + parts[2]
    return parts[0]*60 + parts[1]

for c in cortes:
    corte_id = c['id']
    vid = c['video_id']
    seek_start = c['seek_start']
    duration = c['duration']
    
    start_s = hms_to_sec(seek_start)
    end_s = start_s + duration
    
    section = f"*{sec_to_hms(start_s)}-{sec_to_hms(end_s)}"
    output_path = f"cortes quinta dia 26/RAW/{corte_id}.mp4"
    
    if os.path.exists(output_path) and os.path.getsize(output_path) > 1000000:
        print(f"[{corte_id}] Ja existe e valido ({os.path.getsize(output_path):,} bytes). Pulando.")
        continue
        
    print(f"\n==================== Baixando {corte_id} ({c['channel']}) ====================")
    print(f"URL: https://www.youtube.com/watch?v={vid} | Secao: {section} ({duration}s)")
    
    cmd = [
        'yt-dlp',
        '--force-overwrites',
        '--download-sections', section,
        '-f', 'bestvideo[height<=1080]+bestaudio/best[height<=1080]/best',
        '--merge-output-format', 'mp4',
        '-o', output_path,
        f'https://www.youtube.com/watch?v={vid}'
    ]
    
    res = subprocess.run(cmd, capture_output=True, text=True, errors='ignore')
    if res.returncode == 0 and os.path.exists(output_path):
        size_mb = os.path.getsize(output_path) / (1024 * 1024)
        print(f"[{corte_id}] Sucesso! Tamanho: {size_mb:.2f} MB")
    else:
        print(f"[{corte_id}] Erro no download: {res.stderr[:300]}")

print("\nVerificando downloads:")
for c in cortes:
    p = f"cortes quinta dia 26/RAW/{c['id']}.mp4"
    if os.path.exists(p):
        print(f"  {c['id']}: {os.path.getsize(p) / 1024 / 1024:.2f} MB")
    else:
        print(f"  {c['id']}: FALTANDO!")
