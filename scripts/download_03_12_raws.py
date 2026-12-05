import os
import subprocess
import json
from concurrent.futures import ThreadPoolExecutor

with open("cortes descobertas 03-12/especificacao_descobertas_03_12.json", "r", encoding="utf-8") as f:
    cortes = json.load(f)

raw_dir = "cortes descobertas 03-12/RAW"
os.makedirs(raw_dir, exist_ok=True)

def download_one(c):
    cid = c["id"]
    vid_id = c["video_id"]
    start = c["start"]
    dur = c["duration"]
    out_file = os.path.join(raw_dir, f"{cid}_raw.mp4")

    if os.path.exists(out_file) and os.path.getsize(out_file) > 1024 * 1024:
        print(f"[{cid}] Raw ja existe: {os.path.getsize(out_file)/(1024*1024):.2f} MB")
        return cid, True

    url = f"https://www.youtube.com/watch?v={vid_id}"
    print(f"[{cid}] Baixando ({c['criador']}) - Seek {start} dur {dur}s...")

    cmd = [
        "yt-dlp",
        "-f", "bv*[height<=1080]+ba/b[height<=1080]/best",
        "--external-downloader", "ffmpeg",
        "--external-downloader-args", f"ffmpeg_i:-ss {start} -t {dur}",
        "--merge-output-format", "mp4",
        "--no-warnings",
        "-o", out_file,
        url
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    if os.path.exists(out_file) and os.path.getsize(out_file) > 1024 * 1024:
        sz = os.path.getsize(out_file) / (1024 * 1024)
        print(f"[{cid}] SUCESSO: {sz:.2f} MB")
        return cid, True
    else:
        print(f"[{cid}] FALHA!")
        return cid, False

print("Iniciando download paralelo com 4 workers...")
with ThreadPoolExecutor(max_workers=4) as executor:
    results = list(executor.map(download_one, cortes))

ok_count = sum(1 for _, ok in results if ok)
print(f"Total baixado com sucesso: {ok_count} de {len(cortes)}")
