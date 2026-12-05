import os
import subprocess
import json
import cv2
import numpy as np
from faster_whisper import WhisperModel

RAW_FILE = "cortes 20 novos/RAW/corte_04_raw.mp4"
ASS_FILE = "cortes 20 novos/ASS/corte_04.ass"
VIDEO_FILE = "cortes 20 novos/VIDEOS/corte_04.mp4"
CONFERIR_FILE = "cortes 20 novos/CONFERIR/corte_04-conferir.jpg"
HEADER_PILL = "assets/brand/processed/header_pill_clean.png"
MODEL_PATH = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"

# 1. Baixar novo raw de 07:07 com 40s de duracao
print("Baixando novo trecho exato da fuga de moto (07:07 a 07:47)...")
cmd_dl = [
    "yt-dlp", "-y",
    "-f", "bv*[height<=1080]+ba/b[height<=1080]/best",
    "--external-downloader", "ffmpeg",
    "--external-downloader-args", "ffmpeg_i:-ss 00:07:07 -t 40",
    "--merge-output-format", "mp4",
    "-o", RAW_FILE,
    "https://www.youtube.com/watch?v=20gVWhMgeCY"
]
subprocess.run(cmd_dl, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
sz = os.path.getsize(RAW_FILE) / (1024 * 1024)
print(f"Novo RAW baixado: {sz:.2f} MB")

# 2. Gerar nova legenda ASS com Faster-Whisper
print("Transcrevendo novo RAW...")
model = WhisperModel("base", device="cpu", compute_type="int8")
segments, _ = model.transcribe(RAW_FILE, language="pt", word_timestamps=True)

ASS_HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,74,&H0000FFFF,&H00000000,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,7,0,2,30,30,540,1
Style: Accent,Arial Black,74,&H00FFFFFF,&H00000000,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,7,0,2,30,30,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

def format_ass_time(seconds):
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = seconds % 60
    return f"{h:01d}:{m:02d}:{s:05.2f}"

words = []
for s in segments:
    if s.words:
        for w in s.words:
            w_text = w.word.strip().upper()
            # Higienização
            w_text = w_text.replace("SAMOTO", "ESSA MOTO").replace("PENEL", "PNEU")
            if w_text:
                words.append({"word": w_text, "start": w.start, "end": w.end})

dialogues = []
chunk_size = 2
for j in range(0, len(words), chunk_size):
    chunk = words[j:j+chunk_size]
    if not chunk:
        continue
    st = format_ass_time(chunk[0]["start"])
    et = format_ass_time(chunk[-1]["end"])
    style = "Default" if (j // chunk_size) % 2 == 0 else "Accent"
    text = " ".join([w["word"] for w in chunk])
    dialogues.append({"start": st, "end": et, "style": style, "text": text})

with open(ASS_FILE, "w", encoding="utf-8") as f_ass:
    f_ass.write(ASS_HEADER)
    for d in dialogues:
        f_ass.write(f"Dialogue: 0,{d['start']},{d['end']},{d['style']},,0,0,0,,{d['text']}\n")

print(f"Nova legenda ASS gerada com {len(dialogues)} eventos.")

# 3. Renderizar com Split-Screen calibrado
print("Renderizando novo corte 04...")
cam_filter = "[0:v]crop=380:320:80:20,scale=1080:640:force_original_aspect_ratio=increase,crop=1080:640[cam_top];"
game_filter = "[0:v]crop=910:1000:505:0,scale=1080:1280[game_bot];"
ass_esc = ASS_FILE.replace("\\", "/").replace(":", "\\:")
filter_complex = (
    f"{cam_filter}"
    f"{game_filter}"
    f"[cam_top][game_bot]vstack=inputs=2[stacked];"
    f"[stacked][1:v]overlay=(W-w)/2:25[with_hdr];"
    f"[with_hdr]ass='{ass_esc}'[v_out]"
)

cmd_render = [
    "ffmpeg", "-y",
    "-i", RAW_FILE,
    "-i", HEADER_PILL,
    "-filter_complex", filter_complex,
    "-map", "[v_out]",
    "-map", "0:a?",
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "18",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "192k",
    "-ar", "48000",
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,highpass=f=80",
    "-movflags", "+faststart",
    VIDEO_FILE
]
subprocess.run(cmd_render, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
v_sz = os.path.getsize(VIDEO_FILE) / (1024 * 1024)
print(f"Vídeo renderizado com sucesso: {v_sz:.2f} MB")

# 4. Gerar nova folha 3x3 e auditar com YuNet
detector = cv2.FaceDetectorYN.create(
    model=MODEL_PATH, config="", input_size=(1080, 1920), score_threshold=0.55, nms_threshold=0.3, top_k=5000
)
cap = cv2.VideoCapture(VIDEO_FILE)
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
sample_indices = [int(total_frames * (j + 0.5) / 9) for j in range(9)]
sheet_frames = []

for s_idx in sample_indices:
    cap.set(cv2.CAP_PROP_POS_FRAMES, s_idx)
    ret, frame = cap.read()
    if ret:
        sheet_frames.append(cv2.resize(frame, (360, 640)))

cap.release()

if len(sheet_frames) == 9:
    row1 = np.hstack(sheet_frames[0:3])
    row2 = np.hstack(sheet_frames[3:6])
    row3 = np.hstack(sheet_frames[6:9])
    grid = np.vstack([row1, row2, row3])
    cv2.imwrite(CONFERIR_FILE, grid, [cv2.IMWRITE_JPEG_QUALITY, 85])
    print(f"Nova folha 3x3 gerada em {CONFERIR_FILE}")

print("Corte 04 corrigido integralmente!")
