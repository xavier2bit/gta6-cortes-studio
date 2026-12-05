import os
import subprocess
import json

moments_to_check = [
    {"id": "corte_01", "name": "Skyscraper Crane Drop", "time": 298.0, "start": 290.0, "end": 305.0},
    {"id": "corte_02", "name": "Helicopter Police Chaos", "time": 466.0, "start": 458.0, "end": 476.0},
    {"id": "corte_03", "name": "Speedboat Beach Crash", "time": 815.5, "start": 807.0, "end": 825.0},
    {"id": "corte_04", "name": "Supercar Bridge Jump", "time": 1259.0, "start": 1250.0, "end": 1269.0},
    {"id": "corte_05", "name": "Alligator Attack in Swamp", "time": 1318.0, "start": 1310.0, "end": 1328.0},
    {"id": "corte_06", "name": "Gas Station Chain Explosion", "time": 1560.0, "start": 1550.0, "end": 1570.0},
    {"id": "corte_07", "name": "Insane Police Chase Highway", "time": 1740.0, "start": 1730.0, "end": 1750.0},
    {"id": "corte_08", "name": "Bizarre NPC Bug Glitch", "time": 2128.0, "start": 2120.0, "end": 2138.0},
    {"id": "corte_09", "name": "Train Collision Derby", "time": 2342.0, "start": 2334.0, "end": 2352.0},
    {"id": "corte_10", "name": "Impossible Jet Underpass Stunt", "time": 2734.5, "start": 2724.0, "end": 2744.0}
]

out_dir = r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\02_ANALISE\preview_candidates"
os.makedirs(out_dir, exist_ok=True)

for m in moments_to_check:
    clip_file = os.path.join(out_dir, f"{m['id']}.mp4")
    frame_file = os.path.join(out_dir, f"{m['id']}_frame.jpg")
    
    if not os.path.exists(clip_file):
        print(f"Downloading {m['id']} ({m['start']}s - {m['end']}s)...")
        cmd = [
            "yt-dlp",
            "--download-sections", f"*{m['start']}-{m['end']}",
            "-f", "18/b",
            "--force-keyframes-at-cuts",
            "-o", clip_file,
            "https://www.youtube.com/watch?v=dMfN68hBoc8"
        ]
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        
    if os.path.exists(clip_file) and not os.path.exists(frame_file):
        ff_cmd = [
            "ffmpeg", "-y",
            "-ss", str(m['time'] - m['start']),
            "-i", clip_file,
            "-vframes", "1",
            "-q:v", "2",
            frame_file
        ]
        subprocess.run(ff_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print(f"Captured frame for {m['id']}")

print("Candidate preview generation complete!")
