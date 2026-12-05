import json
from faster_whisper import WhisperModel

model = WhisperModel("small", device="cpu", compute_type="int8")
segments, info = model.transcribe(
    r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\01_ORIGINAIS\01_guindaste_raw.mp4",
    word_timestamps=True
)

subs = []
for s in segments:
    words = []
    if s.words:
        for w in s.words:
            words.append({"word": w.word, "start": round(w.start, 2), "end": round(w.end, 2)})
    subs.append({
        "start": round(s.start, 2),
        "end": round(s.end, 2),
        "text": s.text.strip(),
        "words": words
    })

print("Detected language:", info.language)
print(json.dumps(subs, indent=2, ensure_ascii=False))

with open(r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\02_ANALISE\01_guindaste_subs.json", "w", encoding="utf-8") as f:
    json.dump({"language": info.language, "segments": subs}, f, indent=2, ensure_ascii=False)
