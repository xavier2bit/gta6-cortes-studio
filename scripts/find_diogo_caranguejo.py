import subprocess
import os
from faster_whisper import WhisperModel

audio_path = "data/research_lab/probe_5days/dfcgQz5VpO4_audio.mp3"
if not os.path.exists(audio_path):
    print("Baixando audio de dfcgQz5VpO4 (Diogo Matheus)...")
    cmd = [
        "yt-dlp", "-f", "ba/best", "-x", "--audio-format", "mp3",
        "--no-warnings", "-o", audio_path,
        "https://www.youtube.com/watch?v=dfcgQz5VpO4"
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

if os.path.exists(audio_path):
    print(f"Audio baixado: {os.path.getsize(audio_path)/(1024*1024):.2f} MB. Transcrevendo...")
    model = WhisperModel("base", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(audio_path, language="pt")
    for s in segments:
        txt = s.text.strip()
        low = txt.lower()
        if any(k in low for k in ["caranguejo", "gigante", "bicho", "monstro", "estranho", "olha", "meu deus", "segredo", "encontrei", "medo", "caverna", "agua", "mar"]):
            m = int(s.start // 60)
            sec = s.start % 60
            print(f"[{m:02d}:{sec:04.1f} - {int(s.end//60):02d}:{s.end%60:04.1f}] {txt}")
else:
    print("Falha ao baixar audio!")
