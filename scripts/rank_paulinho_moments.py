import json
import re

VIRAL_KEYWORDS = {
    # Extreme excitement / shock
    'meu deus': 15, 'caraca': 12, 'que isso': 12, 'olha isso': 14, 'mano': 8, 'velho': 6,
    'não acredito': 14, 'mentira': 12, 'pelo amor de deus': 16, 'nossa': 8, 'jesus': 10,
    # Chaos / Crime / Action
    'polícia': 15, 'viatura': 14, 'bateu': 14, 'bate': 12, 'capotou': 16, 'explodiu': 18,
    'morri': 15, 'matou': 15, 'atropelou': 18, 'assalto': 16, 'tiro': 14, 'arma': 12,
    'fuga': 14, 'fugiu': 12, 'foge': 12, 'corre': 14, 'socorro': 16, 'ferrou': 15,
    # Humor / Trolling / Insults
    'maluco': 12, 'doido': 12, 'imbecil': 12, 'idiota': 12, 'burro': 10, 'safado': 12,
    'corno': 14, 'vagabundo': 12, 'anão': 10, 'gordo': 8, 'feio': 8, 'engraçado': 10,
    # GTA VI specific
    'gta 6': 15, 'vice city': 14, 'lúcia': 14, 'jason': 14, 'gráfico': 12, 'física': 14
}

def analyze():
    with open('lives/cxuF5siTUQw/transcricao.json', 'r', encoding='utf-8') as f:
        data = json.load(f)

    frases = data['frases']
    n = len(frases)

    candidates = []

    # Slide window of 3 to 12 sentences (20s to 55s)
    for i in range(0, n - 4, 2):
        for length in range(4, 12):
            if i + length > n:
                break
            window = frases[i : i + length]
            dur = window[-1]['e'] - window[0]['s']
            if dur < 18 or dur > 58:
                continue

            full_text = ' '.join([w['t'] for w in window]).lower()
            score = 0

            # Score keywords
            for kw, pts in VIRAL_KEYWORDS.items():
                count = len(re.findall(r'\b' + re.escape(kw) + r'\b', full_text))
                if count > 0:
                    score += pts * count

            # Exclamations and questions
            exclams = full_text.count('!') + full_text.count('?')
            score += min(20, exclams * 3)

            # High density of words (fast talking / high energy)
            words_count = len(full_text.split())
            wps = words_count / dur
            if wps > 2.5: # Fast energetic speech
                score += 15

            if score >= 35:
                candidates.append({
                    'start_s': window[0]['s'],
                    'end_s': window[-1]['e'],
                    'dur': round(dur, 1),
                    'score': score,
                    'text': ' '.join([w['t'] for w in window]),
                    'sample_text': full_text[:120] + '...'
                })

    # Deduplicate overlapping candidates
    candidates.sort(key=lambda x: -x['score'])
    unique = []
    for c in candidates:
        overlap = False
        for u in unique:
            if max(c['start_s'], u['start_s']) < min(c['end_s'], u['end_s']):
                overlap = True
                break
        if not overlap:
            unique.append(c)
        if len(unique) >= 12:
            break

    print(f"=== TOP {len(unique)} MOMENTOS VIRAL PAULINHO O LOKO (GTA 6) ===")
    for idx, u in enumerate(unique, 1):
        m_start = int(u['start_s'] // 60)
        s_start = int(u['start_s'] % 60)
        m_end = int(u['end_s'] // 60)
        s_end = int(u['end_s'] % 60)
        time_str = f"{m_start:02d}:{s_start:02d} -> {m_end:02d}:{s_end:02d} ({u['dur']}s)"
        print(f"\n#{idx} [Score {u['score']}] Time: {time_str}")
        print(f"Texto: {u['text']}")

    with open('lives/cxuF5siTUQw/momentos.json', 'w', encoding='utf-8') as f:
        json.dump({'momentos': unique}, f, ensure_ascii=False, indent=2)

if __name__ == '__main__':
    analyze()
