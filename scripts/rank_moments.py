"""
rank_moments.py — Rankeador genérico de momentos virais para qualquer transcrição.
Uso: python scripts/rank_moments.py --input <transcricao.json> --output <momentos.json> [--top 12]
"""
import json
import re
import argparse

VIRAL_KEYWORDS = {
    # Excitação extrema / choque
    'meu deus': 15, 'caraca': 12, 'que isso': 12, 'olha isso': 14, 'mano': 8, 'velho': 6,
    'não acredito': 14, 'mentira': 12, 'pelo amor de deus': 16, 'nossa': 8, 'jesus': 10,
    'holy shit': 16, 'oh my god': 15, 'what the': 14, 'no way': 14, 'bro': 8,
    # Caos / Crime / Ação
    'polícia': 15, 'viatura': 14, 'bateu': 14, 'bate': 12, 'capotou': 16, 'explodiu': 18,
    'morri': 15, 'matou': 15, 'atropelou': 18, 'assalto': 16, 'tiro': 14, 'arma': 12,
    'fuga': 14, 'fugiu': 12, 'foge': 12, 'corre': 14, 'socorro': 16, 'ferrou': 15,
    'crash': 16, 'explode': 18, 'died': 15, 'killed': 15, 'run': 12, 'chase': 14,
    'police': 15, 'cops': 14, 'shot': 14, 'gun': 12, 'escape': 14,
    # Humor / Trolling
    'maluco': 12, 'doido': 12, 'imbecil': 12, 'idiota': 12, 'burro': 10, 'safado': 12,
    'corno': 14, 'vagabundo': 12, 'engraçado': 10, 'funny': 10, 'stupid': 10,
    # GTA VI específico
    'gta 6': 15, 'vice city': 14, 'lúcia': 14, 'lucia': 14, 'jason': 14,
    'gráfico': 12, 'física': 14, 'graphics': 12, 'physics': 14,
    'leonida': 12, 'rockstar': 10
}


def analyze(input_path, output_path, top_n=12):
    with open(input_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    frases = data['frases']
    n = len(frases)

    candidates = []

    # Janela deslizante de 3 a 12 sentenças (18s a 58s)
    for i in range(0, n - 4, 2):
        for length in range(4, 12):
            if i + length > n:
                break
            window = frases[i:i + length]
            dur = window[-1]['e'] - window[0]['s']
            if dur < 18 or dur > 58:
                continue

            full_text = ' '.join([w['t'] for w in window]).lower()
            score = 0

            # Score de keywords
            for kw, pts in VIRAL_KEYWORDS.items():
                count = len(re.findall(r'\b' + re.escape(kw) + r'\b', full_text))
                if count > 0:
                    score += pts * count

            # Exclamações e perguntas
            exclams = full_text.count('!') + full_text.count('?')
            score += min(20, exclams * 3)

            # Alta densidade de palavras (fala rápida / alta energia)
            words_count = len(full_text.split())
            wps = words_count / dur
            if wps > 2.5:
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

    # Deduplicar candidatos com overlap temporal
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
        if len(unique) >= top_n:
            break

    print(f"=== TOP {len(unique)} MOMENTOS VIRAIS ===")
    for idx, u in enumerate(unique, 1):
        m_start = int(u['start_s'] // 60)
        s_start = int(u['start_s'] % 60)
        m_end = int(u['end_s'] // 60)
        s_end = int(u['end_s'] % 60)
        time_str = f"{m_start:02d}:{s_start:02d} -> {m_end:02d}:{s_end:02d} ({u['dur']}s)"
        print(f"\n#{idx} [Score {u['score']}] Time: {time_str}")
        print(f"Texto: {u['text'][:200]}")

    output = {'total': len(unique), 'momentos': unique}
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    print(f"\nSalvo em: {output_path}")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Ranker de momentos virais para GTA 6 Cortes')
    parser.add_argument('--input', required=True, help='Caminho para transcricao.json')
    parser.add_argument('--output', required=True, help='Caminho para momentos.json de saída')
    parser.add_argument('--top', type=int, default=12, help='Número máximo de momentos (default: 12)')
    args = parser.parse_args()
    analyze(args.input, args.output, args.top)
