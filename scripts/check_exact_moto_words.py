import cv2
import os
from faster_whisper import WhisperModel

video_path = "cortes 20 novos/RAW/paulinho_moto_inspect.mp4"
model = WhisperModel("base", device="cpu", compute_type="int8")

segments, _ = model.transcribe(video_path, language="pt", word_timestamps=True)

print("--- FALAS ENTRE 15s e 60s DA AMOSTRA (07:05 a 07:50 DO VIDEO) ---")
for s in segments:
    for w in s.words:
        if 15.0 <= w.start <= 60.0:
            orig = 410 + w.start
            print(f"[{w.start:.2f}s - {w.end:.2f}s] (Orig: {int(orig//60):02d}:{orig%60:04.1f}) -> {w.word}")
