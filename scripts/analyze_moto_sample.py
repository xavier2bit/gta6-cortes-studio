import cv2
import os
from faster_whisper import WhisperModel

video_path = "cortes 20 novos/RAW/paulinho_moto_inspect.mp4"
model = WhisperModel("base", device="cpu", compute_type="int8")

print("Transcrevendo a amostra de 90s...")
segments, _ = model.transcribe(video_path, language="pt")

print("\n--- TRANSCRIÇÃO COM TIMESTAMPS RELATIVOS (A partir de 06:50) ---")
for s in segments:
    # 06:50 eh 410 segundos
    orig_start = 410 + s.start
    m = int(orig_start // 60)
    sec = orig_start % 60
    print(f"[{s.start:05.1f}s - {s.end:05.1f}s] (Orig: {m:02d}:{sec:04.1f}) -> {s.text}")

# Extrair frames de amostra a cada 10s para conferir visualmente
cap = cv2.VideoCapture(video_path)
fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

os.makedirs("cortes 20 novos/RAW/moto_frames", exist_ok=True)
for sec in range(0, int(total_frames/fps), 10):
    cap.set(cv2.CAP_PROP_POS_FRAMES, int(sec * fps))
    ret, frame = cap.read()
    if ret:
        cv2.imwrite(f"cortes 20 novos/RAW/moto_frames/frame_{sec:02d}s.jpg", frame)

cap.release()
print("Frames extraidos para cortes 20 novos/RAW/moto_frames/")
