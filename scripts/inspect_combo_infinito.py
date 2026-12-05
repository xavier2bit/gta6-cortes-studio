import json

with open('data/research_lab/descobertas_keywords_mined.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

for creator in data:
    if creator['name'] == 'Combo_Infinito':
        print(f"=== {creator['name']} ===")
        for m in creator['matches'][:25]:
            print(f"[{m['start']} -> {m['end']}] KWs: {m['keywords']}")
            print(f"   {m['text']}")
