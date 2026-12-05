import os
import subprocess
import json

with open("cortes 20 novos/especificacao_20_cortes.json", "r", encoding="utf-8") as f:
    cortes = json.load(f)

raw_dir = "cortes 20 novos/RAW"
os.makedirs(raw_dir, exist_ok=True)

for c in cortes:
    cid = c["id"]
    vid_id = c["video_id"]
    start = c["start"]
    dur = c["duration"]
    out_file = os.path.join(raw_dir, f"{cid}_raw.mp4")
    
    if os.path.exists(out_file) and os.path.getsize(out_file) > 1024 * 1024:
        print(f"[{cid}] Raw ja existe: {os.path.getsize(out_file)/(1024*1024):.2f} MB")
        continue
        
    url = f"https://www.youtube.com/watch?v={vid_id}"
    print(f"Baixando [{cid}] ({c['criador']}) - Seek {start} dur {dur}s...")
    
    cmd = [
        "yt-dlp",
        "-f", "bv*[height<=1080]+ba/b[height<=1080]/best",
        "--external-downloader", "ffmpeg",
        "--external-downloader-args", f"ffmpeg_i:-ss {start} -t {dur}",
        "--merge-output-format", "mp4",
        "-o", out_file,
        url
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    if os.path.exists(out_file):
        sz = os.path.getsize(out_file) / (1024 * 1024)
        print(f"[{cid}] Concluido: {sz:.2f} MB")
    else:
        print(f"[{cid}] ERRO ao baixar!")

print("Processo de download finalizado!")
