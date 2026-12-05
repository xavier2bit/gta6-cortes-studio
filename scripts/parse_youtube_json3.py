import json
import re
from pathlib import Path

def parse_json3(json3_path, output_path):
    with open(json3_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    events = data.get('events', [])
    frases = []
    
    current_text = []
    start_time = None
    end_time = None

    for ev in events:
        t_start = ev.get('tStartMs', 0) / 1000.0
        duration = ev.get('dDurationMs', 0) / 1000.0
        t_end = t_start + duration
        segs = ev.get('segs', [])

        line = ''.join([s.get('utf8', '') for s in segs]).replace('\n', ' ').strip()
        if not line:
            continue

        if start_time is None:
            start_time = t_start
        end_time = t_end
        current_text.append(line)

        # Break into sentence when punctuation is encountered or length exceeds 8 words
        full_chunk = ' '.join(current_text)
        if any(full_chunk.endswith(p) for p in ['.', '!', '?', '...']) or len(full_chunk.split()) >= 10:
            clean_t = re.sub(r'\s+', ' ', full_chunk).strip()
            if clean_t:
                frases.append({
                    's': round(start_time, 2),
                    'e': round(end_time, 2),
                    't': clean_t
                })
            current_text = []
            start_time = None

    if current_text and start_time is not None:
        clean_t = re.sub(r'\s+', ' ', ' '.join(current_text)).strip()
        if clean_t:
            frases.append({
                's': round(start_time, 2),
                'e': round(end_time, 2),
                't': clean_t
            })

    result = {
        'completa': True,
        'versao': 2,
        'lingua': 'pt',
        'total_frases': len(frases),
        'frases': frases
    }

    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=1)

    print(f"Parsed {len(frases)} sentences from json3 -> {output_path}")

if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description='Parse YouTube json3 subtitles to transcricao.json')
    parser.add_argument('--input', required=False, help='Path to .json3 file')
    parser.add_argument('--output', required=False, help='Path to output transcricao.json')
    args = parser.parse_args()

    input_path = args.input or 'lives/cxuF5siTUQw/cxuF5siTUQw.pt-orig.json3'
    output_path = args.output or 'lives/cxuF5siTUQw/transcricao.json'
    parse_json3(input_path, output_path)
