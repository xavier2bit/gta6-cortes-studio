import json

with open('data/research_lab/descobertas_keywords_mined.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

for creator in data:
    name = creator['name']
    vid = creator['vid']
    print(f"\n=================== {name} ({vid}) ===================")
    for m in creator['matches']:
        txt = m['text'].lower()
        if any(w in txt for w in ['cellerica', 'alien', 'et', 'vice city', 'easter egg', 'segredo', 'tempestade', 'chiliad']):
            print(f"[{m['start']} -> {m['end']}] KWs: {m['keywords']}")
            print(f"   {m['text']}")
