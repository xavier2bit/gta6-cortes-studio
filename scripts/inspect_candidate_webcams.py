import os
import subprocess
import json

TARGETS = [
    {"id": "Fy8dYhFU0Ss", "channel": "Combo Infinito", "title": "GTA 6 Segredos em Leonida"},
    {"id": "11v3efiywJ0", "channel": "Flow Games", "title": "GTA 6 Segredos e Easter Eggs ft SanInPlay"},
    {"id": "brXgNItnqkM", "channel": "MaxMRM GAMEPLAY", "title": "O Segredo da Cellerica e Maior Tempestade"},
    {"id": "gEt_LlUVSKU", "channel": "Zero", "title": "Explorando Tudo do Mapa 4K"},
    {"id": "C8Dl7qGhtEY", "channel": "Zero", "title": "Descobrindo os Segredos do Mapa"},
    {"id": "4NXIxo3n6E8", "channel": "Tonhão da Silva", "title": "Jogar Vice City dentro do GTA 6"},
    {"id": "a5UIwiT_RF0", "channel": "n4noFPS", "title": "Rumo aos Easter Eggs"},
    {"id": "Xh_ehr3coa4", "channel": "Bassani", "title": "Caçando Easter Eggs em Leonida"},
]

OUT_DIR = os.path.abspath("temp/inspect_webcams")
os.makedirs(OUT_DIR, exist_ok=True)

for t in TARGETS:
    vid = t["id"]
    frame_path = os.path.join(OUT_DIR, f"{vid}_{t['channel'].replace(' ', '_')}.jpg")
    print(f"\n[INSPECT] {t['channel']} ({vid})...")
    
    # Baixar 1 frame do meio do vídeo (ex: seek 00:05:00)
    cmd = [
        "yt-dlp",
        "--download-sections", "*00:05:00-00:05:05",
        "-f", "bestvideo[height<=1080]/best",
        "--merge-output-format", "mp4",
        "-o", os.path.join(OUT_DIR, f"{vid}_temp.mp4"),
        f"https://www.youtube.com/watch?v={vid}"
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
    temp_mp4 = os.path.join(OUT_DIR, f"{vid}_temp.mp4")
    
    if os.path.exists(temp_mp4) and os.path.getsize(temp_mp4) > 10000:
        cmd_frame = [
            "ffmpeg", "-y",
            "-i", temp_mp4,
            "-ss", "00:00:01",
            "-vframes", "1",
            frame_path
        ]
        subprocess.run(cmd_frame, capture_output=True)
        try:
            os.remove(temp_mp4)
        except:
            pass
        if os.path.exists(frame_path):
            print(f"  + Frame extraído: {frame_path}")
        else:
            print(f"  - Falha ao extrair frame")
    else:
        print(f"  - Falha no download do trecho de teste")

print("\n[OK] Inspeção de webcams concluída!")
