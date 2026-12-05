import json

with open("temp/transcript_detalhes.json", "r", encoding="utf-8") as f:
    data = json.load(f)

print(f"Total segments: {len(data)}")
for i, item in enumerate(data):
    # Print segments with interesting keywords or every 4th segment
    t = item["text"]
    print(f"[{i:3d}] {item['start']:6.1f}s - {item['end']:6.1f}s: {t}")
