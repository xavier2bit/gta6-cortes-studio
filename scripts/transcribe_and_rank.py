import os
import sys
import json
import time
from faster_whisper import WhisperModel

def main():
    audio_path = "temp/video_audio.m4a"
    if not os.path.exists(audio_path):
        print(f"Error: {audio_path} not found")
        return

    print(f"Starting faster-whisper transcription on {audio_path}...")
    t0 = time.time()
    
    # Use tiny or base model with int8 on CPU
    model = WhisperModel("tiny", device="cpu", compute_type="int8")
    segments, info = model.transcribe(
        audio_path,
        language="pt",
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=500)
    )
    
    results = []
    print(f"Detected language: {info.language} (prob: {info.language_probability:.2f})")
    
    for seg in segments:
        results.append({
            "start": round(seg.start, 2),
            "end": round(seg.end, 2),
            "duration": round(seg.end - seg.start, 2),
            "text": seg.text.strip()
        })
        if len(results) % 25 == 0:
            print(f"[{seg.start:.1f}s - {seg.end:.1f}s]: {seg.text.strip()}")

    t_elapsed = time.time() - t0
    print(f"\nCompleted in {t_elapsed:.2f}s! Total segments: {len(results)}")
    
    out_file = "temp/transcript_detalhes.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    print(f"Saved full transcription to {out_file}")

if __name__ == "__main__":
    main()
