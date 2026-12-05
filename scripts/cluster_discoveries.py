import json
import re

with open('data/research_lab/descobertas_keywords_mined.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

def time_to_sec(t_str):
    parts = t_str.split(':')
    if len(parts) == 3:
        h, m, s = parts
        return int(h)*3600 + int(m)*60 + float(s)
    elif len(parts) == 2:
        m, s = parts
        return int(m)*60 + float(s)
    return float(t_str)

def sec_to_time(s):
    h = int(s // 3600)
    m = int((s % 3600) // 60)
    sec = s % 60
    return f"{h:02d}:{m:02d}:{sec:06.3f}"

candidates = []

for creator in data:
    vid = creator['vid']
    name = creator['name']
    matches = creator['matches']
    
    # Agrupar matches que estao a menos de 45s de distancia
    clusters = []
    current_cluster = []
    
    for m in matches:
        t_sec = time_to_sec(m['start'])
        m['sec'] = t_sec
        if not current_cluster:
            current_cluster.append(m)
        else:
            if t_sec - current_cluster[-1]['sec'] < 25: # menos de 25s de diferenca = mesmo assunto
                current_cluster.append(m)
            else:
                if len(current_cluster) >= 2: # pelo menos 2 mencoes de keywords
                    clusters.append(current_cluster)
                current_cluster = [m]
    if len(current_cluster) >= 2:
        clusters.append(current_cluster)
        
    print(f"\n==================== {name} ({vid}) ====================")
    print(f"Total clusters relevantes: {len(clusters)}")
    
    for idx, c in enumerate(clusters[:12]):
        start_sec = max(0, c[0]['sec'] - 3) # folga de 3s antes do gancho
        end_sec = c[-1]['sec'] + 15         # folga de 15s para fecho
        duration = end_sec - start_sec
        if 25 <= duration <= 60:
            texts = [x['text'] for x in c]
            full_txt = " ".join(texts)
            kws = list(set([kw for x in c for kw in x['keywords']]))
            cand = {
                'creator': name,
                'vid': vid,
                'start_sec': round(start_sec, 2),
                'end_sec': round(end_sec, 2),
                'duration': round(duration, 2),
                'start_time': sec_to_time(start_sec),
                'end_time': sec_to_time(end_sec),
                'keywords': kws,
                'sample_text': full_txt[:180]
            }
            candidates.append(cand)
            print(f"[{cand['start_time']} -> {cand['end_time']}] ({cand['duration']}s) KWs: {kws}")
            print(f"  Fala: {cand['sample_text']}...")

with open('data/research_lab/candidatos_cortes_descobertas.json', 'w', encoding='utf-8') as f:
    json.dump(candidates, f, indent=2, ensure_ascii=False)
print(f"\nTotal candidatos filtrados: {len(candidates)}")
