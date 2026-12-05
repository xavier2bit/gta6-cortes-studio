import os
import sys
import json

sys.path.insert(0, r"F:\GTA 6 CORTES")
from engine.analyzers.audio_analyzer import AudioAnalyzer

audio_path = r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\01_ORIGINAIS\dMfN68hBoc8_audio.mp3"
analyzer = AudioAnalyzer()
res = analyzer.analyze(audio_path, duration_sec=3014.0)

spikes = sorted(res.get("spikes", []), key=lambda x: x["excitement_score"], reverse=True)
print(f"Total spikes detected: {len(spikes)}")

top_spikes = []
for s in spikes:
    t = s["time"]
    m = int(t // 60)
    sec = int(t % 60)
    item = {
        "timestamp_sec": t,
        "timestamp_str": f"{m:02d}:{sec:02d}",
        "excitement_score": round(s["excitement_score"], 3),
        "vol_boost": round(s["vol_boost"], 2),
        "type": s["type"]
    }
    top_spikes.append(item)

out_file = r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\02_ANALISE\spikes_audio.json"
with open(out_file, "w", encoding="utf-8") as f:
    json.dump({"total": len(top_spikes), "spikes": top_spikes}, f, indent=2)

print(f"Saved analysis to {out_file}")
for s in top_spikes[:20]:
    print(f"[{s['timestamp_str']}] {s['timestamp_sec']}s | Score: {s['excitement_score']} | Boost: {s['vol_boost']}x | {s['type']}")
