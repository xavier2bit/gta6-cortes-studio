import subprocess
import json

cmd = ['yt-dlp', '-J', '--skip-download', 'https://www.youtube.com/watch?v=cxuF5siTUQw']
res = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
data = json.loads(res.stdout)

print('ID:', data.get('id'))
print('Title:', data.get('title'))
print('Duration:', data.get('duration'))
heatmap = data.get('heatmap')
print('Heatmap points:', len(heatmap) if heatmap else 'No heatmap')
if heatmap:
    sorted_heat = sorted(heatmap, key=lambda x: -x['value'])[:10]
    for h in sorted_heat:
        print(f"  Start: {h['start_time']:.1f}s - End: {h['end_time']:.1f}s - Heat: {h['value']:.3f}")

chapters = data.get('chapters')
if chapters:
    print('Chapters:', len(chapters))
    for ch in chapters:
        print(f"  {ch['start_time']:.1f}s: {ch['title']}")
