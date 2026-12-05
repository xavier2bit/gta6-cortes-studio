import subprocess
import os

# Testar render de 5 segundos do corte_07 com DUAS WEBCAMS LADO A LADO no topo!
# Topo = 1080x640:
# Cam 1 (SanInPlay): crop=360:340:1550:140,scale=540:640:force_original_aspect_ratio=increase,crop=540:640
# Cam 2 (Davy Jones): crop=360:340:1550:490,scale=540:640:force_original_aspect_ratio=increase,crop=540:640
# hstack=inputs=2 -> 1080x640!
# Base = 1080x1280:
# Gameplay: crop=910:1080:505:0,scale=1080:1280
# vstack=inputs=2 -> 1080x1920!

raw_path = "cortes quinta dia 26/RAW/corte_07.mp4"
ass_path = "cortes quinta dia 26/ASS/corte_07.ass".replace("\\", "/").replace(":", "\\:")
header_pill = "assets/brand/processed/header_pill_clean.png"
out_test = "temp/test_dual_webcam_corte07.mp4"

filter_complex = (
    "[0:v]crop=360:340:1550:140,scale=540:640:force_original_aspect_ratio=increase,crop=540:640[cam1];"
    "[0:v]crop=360:340:1550:490,scale=540:640:force_original_aspect_ratio=increase,crop=540:640[cam2];"
    "[cam1][cam2]hstack=inputs=2[cam_top];"
    "[0:v]crop=910:1080:505:0,scale=1080:1280[game_bot];"
    "[cam_top][game_bot]vstack=inputs=2[stacked];"
    f"[stacked][1:v]overlay=(W-w)/2:25[with_hdr];"
    f"[with_hdr]ass='{ass_path}'[v_out]"
)

cmd = [
    "ffmpeg", "-y",
    "-ss", "5",
    "-t", "5",
    "-i", raw_path,
    "-i", header_pill,
    "-filter_complex", filter_complex,
    "-map", "[v_out]",
    "-map", "0:a?",
    "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
    "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
    "-movflags", "+faststart",
    out_test
]

print("Renderizando teste de webcam dupla lado a lado...")
res = subprocess.run(cmd, capture_output=True, text=True)
if os.path.exists(out_test):
    print(f"Sucesso! Gerado {out_test} ({os.path.getsize(out_test)/1024/1024:.2f} MB)")
    # Extrair frame aos 2s para inspecionar
    subprocess.run(["ffmpeg", "-y", "-i", out_test, "-ss", "2", "-vframes", "1", "temp/test_dual_webcam_frame.jpg"])
    print("Frame de teste salvo em temp/test_dual_webcam_frame.jpg!")
else:
    print("Erro:", res.stderr[-400:])
