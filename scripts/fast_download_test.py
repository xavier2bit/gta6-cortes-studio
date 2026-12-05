import subprocess
import os
import time

vid = "brXgNItnqkM"
start = "00:26:58"
dur = 40
out = "cortes quinta dia 26/RAW/corte_02.mp4"

print(f"Obtendo URLs diretas para {vid}...")
t0 = time.time()
cmd_get = [
    "yt-dlp",
    "-g",
    "-f", "bestvideo[height<=1080]+bestaudio/best[height<=1080]/best",
    f"https://www.youtube.com/watch?v={vid}"
]
res = subprocess.run(cmd_get, capture_output=True, text=True)
urls = [u.strip() for u in res.stdout.strip().split('\n') if u.strip()]
print(f"URLs obtidas em {time.time()-t0:.2f}s! Total de streams: {len(urls)}")

if len(urls) >= 2:
    v_url, a_url = urls[0], urls[1]
    cmd_ff = [
        "ffmpeg", "-y",
        "-ss", start,
        "-i", v_url,
        "-ss", start,
        "-i", a_url,
        "-t", str(dur),
        "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
        "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart",
        out
    ]
elif len(urls) == 1:
    v_url = urls[0]
    cmd_ff = [
        "ffmpeg", "-y",
        "-ss", start,
        "-i", v_url,
        "-t", str(dur),
        "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
        "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart",
        out
    ]
else:
    print("Nenhuma URL obtida!")
    exit(1)

print("Baixando trecho com FFmpeg...")
t1 = time.time()
res_ff = subprocess.run(cmd_ff, capture_output=True, text=True)
if os.path.exists(out):
    print(f"Concluido em {time.time()-t1:.2f}s! Tamanho: {os.path.getsize(out)/1024/1024:.2f} MB")
else:
    print("Erro:", res_ff.stderr[-300:])
