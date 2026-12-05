import subprocess
import os

raw_path = "cortes quinta dia 26/RAW/corte_01.mp4"
ass_path = "cortes quinta dia 26/ASS/corte_01.ass".replace("\\", "/").replace(":", "\\:")
header_pill = "assets/brand/processed/header_pill_clean.png"
out_test = "temp/test_single_webcam_maxmrm.mp4"

# MaxMRM: webcam no canto superior direito
# A janela da webcam é 420x420 em x=1480, y=100
# Escalada para 1080x640 preenchendo o topo de forma nítida e centralizada:
filter_complex = (
    "[0:v]crop=420:420:1480:100,scale=1080:640:force_original_aspect_ratio=increase,crop=1080:640[cam_top];"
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

print("Renderizando teste de webcam unica MaxMRM...")
res = subprocess.run(cmd, capture_output=True, text=True)
if os.path.exists(out_test):
    print(f"Sucesso! Gerado {out_test} ({os.path.getsize(out_test)/1024/1024:.2f} MB)")
    subprocess.run(["ffmpeg", "-y", "-i", out_test, "-ss", "2", "-vframes", "1", "temp/test_single_webcam_frame.jpg"])
    print("Frame salvo em temp/test_single_webcam_frame.jpg!")
else:
    print("Erro:", res.stderr[-400:])
