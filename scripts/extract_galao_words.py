import json
from faster_whisper import WhisperModel

def extract():
    model = WhisperModel("tiny", device="cpu", compute_type="int8")
    segments, _ = model.transcribe("temp/corte_galao_audio_pt.m4a", language="pt", word_timestamps=True)
    
    words_data = []
    for s in segments:
        for w in s.words:
            words_data.append({
                "word": w.word.strip(),
                "start": round(w.start, 2),
                "end": round(w.end, 2),
                "startMs": int(w.start * 1000),
                "endMs": int(w.end * 1000)
            })
            
    out = [{"words": words_data}]
    with open("temp/galao_segments.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f"Extracted {len(words_data)} word timestamps to temp/galao_segments.json")

if __name__ == "__main__":
    extract()
