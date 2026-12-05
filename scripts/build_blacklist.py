import re
import os
import json

patterns = [
    r'watch\?v=([a-zA-Z0-9_-]{11})',
    r'youtu\.be/([a-zA-Z0-9_-]{11})',
    r'"id":\s*"([a-zA-Z0-9_-]{11})"',
    r"'id':\s*'([a-zA-Z0-9_-]{11})'"
]
used_ids = set()

target_dirs = ['scripts', '50_CORTES_AMANHA', 'output', 'memory', 'cortes terça dia 24']

for td in target_dirs:
    if not os.path.exists(td): continue
    for root, dirs, files in os.walk(td):
        for f in files:
            if f.endswith(('.js', '.py', '.json', '.md', '.txt')):
                p = os.path.join(root, f)
                try:
                    with open(p, encoding='utf-8', errors='ignore') as fp:
                        content = fp.read()
                        for pat in patterns:
                            for m in re.finditer(pat, content):
                                used_ids.add(m.group(1))
                except:
                    pass

print(f"Total IDs encontrados nas pastas de produção: {len(used_ids)}")
with open('scripts/blacklist_ids.json', 'w', encoding='utf-8') as out:
    json.dump(sorted(list(used_ids)), out, indent=2)

print("Blacklist salva em scripts/blacklist_ids.json")
