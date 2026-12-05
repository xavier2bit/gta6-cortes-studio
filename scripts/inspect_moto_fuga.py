import subprocess
import os

url = "https://www.youtube.com/watch?v=20gVWhMgeCY"
out_sample = "cortes 20 novos/RAW/paulinho_moto_inspect.mp4"

cmd = [
    "yt-dlp",
    "-f", "bv*[height<=1080]+ba/b[height<=1080]/best",
    "--external-downloader", "ffmpeg",
    "--external-downloader-args", "ffmpeg_i:-ss 00:06:50 -t 00:01:30",
    "--merge-output-format", "mp4",
    "-o", out_sample,
    url
]
print("Baixando 90s a partir de 00:06:50...")
subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
if os.path.exists(out_sample):
    print(f"Amostra baixada: {os.path.getsize(out_sample)/(1024*1024):.2f} MB")
else:
    print("Erro ao baixar amostra!")
