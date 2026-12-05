import subprocess
import os

clips = [
    {"name": "02_pedagio_raw.mp4", "start": 1310, "end": 1332},
    {"name": "03_policia_raw.mp4", "start": 808, "end": 832},
    {"name": "04_motoqueiro_raw.mp4", "start": 1250, "end": 1272}
]

out_dir = r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\01_ORIGINAIS"

for c in clips:
    target = os.path.join(out_dir, c["name"])
    if not os.path.exists(target):
        print(f"Downloading {c['name']} ({c['start']}s - {c['end']}s)...")
        cmd = [
            "yt-dlp",
            "--download-sections", f"*{c['start']}-{c['end']}",
            "-f", "bestvideo[height<=1080]+bestaudio/best",
            "--merge-output-format", "mp4",
            "--force-keyframes-at-cuts",
            "-o", target,
            "https://www.youtube.com/watch?v=dMfN68hBoc8"
        ]
        subprocess.run(cmd, check=True)
        print(f"Finished {c['name']}")
print("All raw 1080p clips downloaded!")
