import subprocess
import os
import re
import json

vids = [
    ('brXgNItnqkM', 'MaxMRM'),
    ('Fy8dYhFU0Ss', 'Combo_Infinito'),
    ('11v3efiywJ0', 'Flow_Games'),
    ('4NXIxo3n6E8', 'Tonhao_da_Silva')
]

os.makedirs('temp/subs', exist_ok=True)

keywords = [
    'segredo', 'easter egg', 'descobr', 'olha isso', 'chiliad', 
    'mistério', 'bizarro', 'caramba', 'cellerica', 'vice city', 
    'alien', 'fantasma', 'navio', 'tempestade', 'monte', 'mapa', 'inacreditável',
    'loucura', 'rockstar', 'escondido', 'achou', 'achei', 'ilha', 'submarino'
]

def parse_vtt(filepath):
    items = []
    with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
        lines = f.readlines()
    
    current_time = None
    current_text = []
    
    time_pattern = re.compile(r'(\d{2}:\d{2}:\d{2}\.\d{3}|\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}\.\d{3}|\d{2}:\d{2}\.\d{3})')
    
    for line in lines:
        line_clean = line.strip()
        m = time_pattern.search(line_clean)
        if m:
            if current_time and current_text:
                items.append({'start': current_time[0], 'end': current_time[1], 'text': ' '.join(current_text)})
            current_time = (m.group(1), m.group(2))
            current_text = []
        elif current_time and line_clean:
            # remove tags como <c> ou <00:00:00.000>
            clean = re.sub(r'<[^>]+>', '', line_clean)
            if clean and not clean.startswith('NOTE') and not clean.startswith('STYLE'):
                current_text.append(clean)
                
    if current_time and current_text:
        items.append({'start': current_time[0], 'end': current_time[1], 'text': ' '.join(current_text)})
    return items

findings = []

for vid, name in vids:
    sub_prefix = f'temp/subs/{vid}'
    # verificar se ja existe algum vtt
    actual_file = None
    for f in os.listdir('temp/subs'):
        if f.startswith(vid) and f.endswith('.vtt'):
            actual_file = os.path.join('temp/subs', f)
            break
            
    if not actual_file:
        print(f"Baixando auto-sub para {name} ({vid})...")
        cmd = [
            'yt-dlp',
            '--write-auto-sub',
            '--sub-lang', 'pt',
            '--skip-download',
            '--sub-format', 'vtt',
            '-o', f'temp/subs/{vid}.%(ext)s',
            f'https://www.youtube.com/watch?v={vid}'
        ]
        subprocess.run(cmd, capture_output=True, text=True, errors='ignore')
        for f in os.listdir('temp/subs'):
            if f.startswith(vid) and f.endswith('.vtt'):
                actual_file = os.path.join('temp/subs', f)
                break
                
    if actual_file and os.path.exists(actual_file):
        print(f"Lendo {actual_file}...")
        parsed = parse_vtt(actual_file)
        print(f"Total de legendas em {name}: {len(parsed)}")
        matches = []
        for p in parsed:
            txt = p['text'].lower()
            matched_kw = [kw for kw in keywords if kw in txt]
            if matched_kw:
                matches.append({
                    'start': p['start'],
                    'end': p['end'],
                    'text': p['text'],
                    'keywords': matched_kw
                })
        print(f"Correspondencias em {name}: {len(matches)}")
        findings.append({
            'vid': vid,
            'name': name,
            'total_captions': len(parsed),
            'matches': matches
        })
    else:
        print(f"Nenhum auto-sub disponivel para {name} ({vid})")

with open('data/research_lab/descobertas_keywords_mined.json', 'w', encoding='utf-8') as f:
    json.dump(findings, f, indent=2, ensure_ascii=False)
print("Mineracao de legendas concluida com sucesso!")
