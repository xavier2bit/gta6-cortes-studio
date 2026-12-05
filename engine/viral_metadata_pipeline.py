"""
GTA VI VIRAL METADATA PIPELINE — Orquestrador Unificado do Motor de Metadados
Localização: engine/viral_metadata_pipeline.py

Interface central de execução e integração (CLI e Python) que conecta:
1. Extração de Metadados (MetadataEngine)
2. Viral Scoring (ViralScorer)
3. Remodelagem Multiplataforma (MetadataRemodeler)
4. Sanitização e Injeção de Tags (MetadataSanitizer)
"""

import os
import sys
import json
import argparse
from pathlib import Path
from typing import Dict, Any, Optional

# Garante acesso ao diretório raiz
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from engine.metadata_engine import MetadataEngine
from engine.viral_scoring import ViralScorer
from engine.metadata_remodeler import MetadataRemodeler
from engine.metadata_sanitizer import MetadataSanitizer


class ViralMetadataPipeline:
    """Orquestrador completo do GTA VI Viral Metadata Engine."""

    def __init__(self, brand_handle: str = "@ggnochat", brand_name: str = "GG NO CHAT"):
        self.brand_handle = brand_handle
        self.brand_name = brand_name
        self.engine = MetadataEngine()
        self.scorer = ViralScorer()
        self.remodeler = MetadataRemodeler(brand_handle=brand_handle, brand_name=brand_name)
        self.sanitizer = MetadataSanitizer(brand_handle=brand_handle, brand_name=brand_name)

    def analyze_source(self, url_or_id: str) -> Dict[str, Any]:
        """Extrai, classifica e pontua a viralidade de um vídeo ou Short de origem."""
        metadata = self.engine.extract_metadata(url_or_id)
        scoring = self.scorer.score(metadata)
        remodeling = self.remodeler.remodel(metadata)

        return {
            "metadados_extraidos": metadata,
            "viral_scoring": scoring,
            "pacote_remodelado": remodeling
        }

    def process_and_sanitize_cut(self,
                                 input_mp4: str,
                                 output_mp4: str,
                                 title: str,
                                 streamer_name: str = "Streamer",
                                 source_id: str = "GTA6_VOD",
                                 time_range: str = "00:00-00:30",
                                 category: Optional[str] = None,
                                 event_desc: Optional[str] = None) -> Dict[str, Any]:
        """
        Processa um corte master final:
        1. Classifica a categoria
        2. Remodela títulos e copies para Shorts/Reels/TikTok
        3. Sanitiza dados locais/privados com FFmpeg
        4. Injeta metadados autorais com Mutagen
        5. Salva <output>.meta.json e <output>-copy.txt
        """
        synth_meta = {
            "id": source_id,
            "title": title,
            "category": category or self.engine.classify_category(f"{title} {event_desc or ''}")["category"],
            "uploader": streamer_name,
            "description": event_desc or title,
            "tags": ["gta6", "gtavi", streamer_name.lower().replace(" ", "")]
        }

        remodel_pkg = self.remodeler.remodel(
            synth_meta,
            custom_event=event_desc or title,
            streamer_name=streamer_name
        )

        provenance = {
            "source_id": source_id,
            "source_uploader": streamer_name,
            "time_range": time_range
        }

        # Higienização e assinatura do MP4
        companion = self.sanitizer.sanitize_and_sign_mp4(
            input_mp4=input_mp4,
            output_mp4=output_mp4,
            editorial_package=remodel_pkg,
            source_provenance=provenance
        )

        # Geração do arquivo TXT de copy de publicação imediata
        copy_txt_path = Path(output_mp4).with_suffix(".copy.txt")
        yt = remodel_pkg["plataformas"]["youtube_shorts"]
        ig = remodel_pkg["plataformas"]["instagram_reels"]
        tk = remodel_pkg["plataformas"]["tiktok"]

        copy_content = f"""=== GG NO CHAT • METADADOS DE PUBLICAÇÃO ===
Master: {Path(output_mp4).name}
Categoria: {remodel_pkg['categoria']}
Streamer / Origem: {streamer_name} (ID: {source_id})
Timestamp Fonte: {time_range}
SHA-256 Master: {companion['sha256']}

--- OPÇÕES DE TÍTULOS ---
1. {remodel_pkg['titulos_disponiveis'][0]['titulo']}
2. {remodel_pkg['titulos_disponiveis'][1]['titulo']}
3. {remodel_pkg['titulos_disponiveis'][2]['titulo']}
4. {remodel_pkg['titulos_disponiveis'][3]['titulo']}
5. {remodel_pkg['titulos_disponiveis'][4]['titulo']}

--- 🔴 YOUTUBE SHORTS ---
Título: {yt['titulo']}
Descrição:
{yt['descricao']}
Tags: {yt['tags_formatadas']}

--- 📸 INSTAGRAM REELS ---
{ig['legenda']}

--- 🎵 TIKTOK ---
{tk['legenda']}

--- GANCHO DE RETENÇÃO (DIRETRIZ DE EDIÇÃO) ---
{remodel_pkg['gancho_visual_sugerido']['gatilho_visual']}
Texto no Topo: {remodel_pkg['gancho_visual_sugerido']['texto_topo']}
CTA Final: {remodel_pkg['gancho_visual_sugerido']['cta_final']}
"""
        copy_txt_path.write_text(copy_content, encoding="utf-8")
        companion["copy_txt_path"] = str(copy_txt_path)

        return companion


def main():
    parser = argparse.ArgumentParser(description="GTA VI Viral Metadata Pipeline CLI")
    subparsers = parser.add_subparsers(dest="command", help="Comandos disponíveis")

    # Comando 1: Extrair e analisar URL
    parser_analyze = subparsers.add_parser("analyze", help="Analisa um vídeo ou Short do YouTube")
    parser_analyze.add_argument("url", help="URL ou ID do YouTube Short/Vídeo")
    parser_analyze.add_argument("-o", "--output", help="Caminho do JSON de saída")

    # Comando 2: Pesquisar Shorts de GTA 6
    parser_search = subparsers.add_parser("search", help="Pesquisa Shorts virais de GTA VI")
    parser_search.add_argument("query", default="GTA 6 Shorts", nargs="?", help="Termo de busca")
    parser_search.add_argument("-n", "--limit", type=int, default=5, help="Quantidade de resultados")
    parser_search.add_argument("-o", "--output", help="Caminho do JSON de saída")

    # Comando 3: Processar e sanitizar um corte master MP4
    parser_process = subparsers.add_parser("sanitize", help="Higieniza e injeta metadados em um corte MP4")
    parser_process.add_argument("input", help="Caminho do vídeo MP4 de entrada")
    parser_process.add_argument("output", help="Caminho do vídeo MP4 sanitizado de saída")
    parser_process.add_argument("--title", required=True, help="Título do corte")
    parser_process.add_argument("--streamer", default="Streamer", help="Nome do streamer/fonte")
    parser_process.add_argument("--source-id", default="GTA6_VOD", help="ID do VOD original")
    parser_process.add_argument("--time-range", default="00:00-00:30", help="Intervalo de tempo no original")
    parser_process.add_argument("--category", help="Categoria canônica (opcional)")
    parser_process.add_argument("--desc", help="Descrição do acontecimento")

    args = parser.parse_args()

    pipeline = ViralMetadataPipeline()

    if args.command == "analyze":
        print(f"🛰️ Analisando metadados de: {args.url}...")
        res = pipeline.analyze_source(args.url)
        out_json = json.dumps(res, ensure_ascii=False, indent=2)
        if args.output:
            Path(args.output).write_text(out_json, encoding="utf-8")
            print(f"✅ Análise salva em: {args.output}")
        else:
            print(out_json)

    elif args.command == "search":
        print(f"🔍 Pesquisando Shorts: '{args.query}' (limite: {args.limit})...")
        shorts = pipeline.engine.search_gta6_shorts(query=args.query, max_results=args.limit)
        out_json = json.dumps(shorts, ensure_ascii=False, indent=2)
        if args.output:
            Path(args.output).write_text(out_json, encoding="utf-8")
            print(f"✅ Resultados salvos em: {args.output}")
        else:
            print(out_json)

    elif args.command == "sanitize":
        print(f"🛡️ Higienizando e assinando: {args.input} -> {args.output}...")
        res = pipeline.process_and_sanitize_cut(
            input_mp4=args.input,
            output_mp4=args.output,
            title=args.title,
            streamer_name=args.streamer,
            source_id=args.source_id,
            time_range=args.time_range,
            category=args.category,
            event_desc=args.desc
        )
        print(f"✅ Vídeo sanitizado com sucesso! SHA256: {res['sha256']}")
        print(f"📄 Metadados salvos em: {args.output}.meta.json")
        print(f"📝 Copy salva em: {res.get('copy_txt_path')}")

    else:
        parser.print_help()


if __name__ == "__main__":
    main()
