"""
CLI Bridge para o Motor de Inteligência Audiovisual (Fase 2)
Localização: engine/run_audiovisual_pipeline.py
"""

import sys
import json
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.audiovisual_intelligence import AudiovisualIntelligenceEngine

def main():
    parser = argparse.ArgumentParser(description="Executa o pipeline de inteligência audiovisual da Fase 2.")
    parser.add_argument("--video", type=str, required=True, help="Caminho do arquivo de vídeo autorizado.")
    parser.add_argument("--max-duration", type=float, default=None, help="Duração máxima em segundos a ser analisada.")
    parser.add_argument("--no-cache", action="store_true", help="Desativa o cache e força reprocessamento.")

    args = parser.parse_args()

    engine = AudiovisualIntelligenceEngine()
    try:
        result = engine.process_video(
            video_path=args.video,
            max_duration=args.max_duration,
            use_cache=not args.no_cache
        )
        print("\nJSON_OUTPUT_START")
        print(json.dumps(result, ensure_ascii=False, indent=2))
        print("JSON_OUTPUT_END")
    except Exception as e:
        print(f"ERRO_AUDIOVISUAL: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
