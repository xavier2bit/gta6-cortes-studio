import json

with open('scripts/novos_20_candidatos.json', encoding='utf-8') as f:
    items = json.load(f)

for i, item in enumerate(items[30:60]):
    print(f"{i+31:02d}. [{item['creator']}] {item['id']} - {item['title'][:65]} (dur: {item.get('duration')}s)")
