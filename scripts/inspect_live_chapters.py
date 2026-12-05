import subprocess
import json

videos = [
    ('brXgNItnqkM', 'MaxMRM GAMEPLAY'),
    ('a5UIwiT_RF0', 'n4noFPS'),
    ('Fy8dYhFU0Ss', 'Combo Infinito'),
    ('11v3efiywJ0', 'Flow Games'),
    ('4NXIxo3n6E8', 'Tonhao da Silva')
]

results = []

for vid, channel in videos:
    cmd = ['yt-dlp', '--dump-json', '--skip-download', f'https://www.youtube.com/watch?v={vid}']
    res = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='ignore')
    if res.returncode == 0:
        d = json.loads(res.stdout)
        info = {
            'id': vid,
            'channel': channel,
            'title': d.get('title'),
            'duration': d.get('duration'),
            'chapters': d.get('chapters') or [],
            'description': d.get('description', '')
        }
        results.append(info)
        print(f"=== {channel} ({vid}) ===")
        print("Titulo:", d.get('title'))
        print("Duracao:", d.get('duration'), "s")
        if info['chapters']:
            print("Capitulos encontrados:")
            for c in info['chapters'][:10]:
                print(f"  {c.get('start_time')}s ({int(c.get('start_time')//60)}:{int(c.get('start_time')%60):02d}) - {c.get('title')}")
        else:
            print("Sem capitulos oficiais.")
            desc_lines = [l.strip() for l in (d.get('description') or '').split('\n') if any(c.isdigit() for c in l) and ':' in l]
            print("Timestamps na descricao:", desc_lines[:10])
    else:
        print(f"Erro ao obter {vid}: {res.stderr[:200]}")

with open('data/research_lab/inspecao_capitulos_descobertas.json', 'w', encoding='utf-8') as f:
    json.dump(results, f, indent=2, ensure_ascii=False)
print("Concluido e salvo em data/research_lab/inspecao_capitulos_descobertas.json")
