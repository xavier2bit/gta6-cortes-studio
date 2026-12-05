"""
Script de Validação Real: Pesquisa em 5 Categorias (Fase 1.1)
Localização: scripts/run_validation_search.py
"""

import sys
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.hybrid_search_engine import HybridSearchEngine

def main():
    engine = HybridSearchEngine()
    cats = ['Epic Moments', 'Funny Moments', 'Police Chases', 'Unexpected Moments', 'Fails']
    print("Iniciando busca real de validação em 5 categorias (período 30d)...")
    res = engine.search_automatic(
        period="30d",
        limit_per_category=2,
        categories=cats,
        only_vertical=False,
        extract_details=True
    )

    print("\n=== RESUMO GERAL DA BUSCA DE VALIDAÇÃO ===")
    print(f"Tempo decorrido: {res['elapsed_seconds']}s")
    print(f"Total de Referências Únicas no Banco: {res['total_referencias_unicas']}")
    print(f"Novos Inseridos: {res['total_novos_inseridos']} | Atualizados: {res['total_atualizados_deduplicados']}")
    print(f"Total Descartados: {res['total_descartados']}")

    print("\n=== CONSULTAS REALIZADAS E RESUMO POR CATEGORIA ===")
    for cat, s in res['resumo_categorias'].items():
        print(f"- Categoria: {cat}")
        print(f"  Query: {s.get('query_utilizada')}")
        print(f"  Brutos: {s.get('brutos')} | Descartados: {s.get('descartados')} | Válidos: {s.get('validos')}")

    print("\n=== MOTIVOS DE DESCARTES OBSERVADOS ===")
    if res.get('descartados_amostra'):
        for d in res['descartados_amostra']:
            print(f"  * [{d.get('id')}] {d.get('titulo')[:50]} -> Motivo: {d.get('motivo')}")
    else:
        print("  Nenhum descarte na amostra (todos os itens atenderam aos critérios).")

    print("\n=== DISTRIBUIÇÃO DE VISUALIZAÇÕES ===")
    for k, v in res['distribuicao_visualizacoes'].items():
        print(f"  {k}: {v} vídeos")

    print("\n=== DISTRIBUIÇÃO POR TIPO DE CONTEÚDO ===")
    for k, v in res['distribuicao_tipo_conteudo'].items():
        print(f"  {k}: {v} vídeos")

    print("\n=== TOP 10 REFERÊNCIAS NO BANCO DE DADOS (POR VIEWS) ===")
    ranking = engine.get_ranking(order_by='views', limit=10)
    for idx, r in enumerate(ranking, 1):
        v_str = f"{r['views']:,}" if r['views'] is not None else "N/D"
        print(f"{idx:2d}. [{v_str} views] [Score: {r['score_composto']}/100 - {r['classificacao_desempenho']}] [{r['categoria']} | {r['content_type']}]")
        print(f"    Título: {r['titulo'][:65]}")
        print(f"    Canal: {r['canal']} | Engajamento: {r['engagement_rate']} | Views/Subs: {r['views_to_subs_ratio']} | ID: {r['video_id']}")

if __name__ == "__main__":
    main()
