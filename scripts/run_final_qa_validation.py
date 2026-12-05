"""
GTA VI VIRAL RESEARCH LAB — FINAL QA VALIDATION EXECUTION SCRIPT
Localização: scripts/run_final_qa_validation.py

Executa a varredura real completa nas 7 categorias canônicas (janela de 30 dias),
audita datas, orientação técnica de vídeo, rankings independentes e descartes.
"""

import sys
import json
import time
from pathlib import Path
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.hybrid_search_engine import HybridSearchEngine, CATEGORY_SEARCH_QUERIES
from engine.metadata_engine import CATEGORIES
from engine.reference_database import ReferenceDatabase

def run_qa_validation():
    print("=" * 80)
    print("GTA VI VIRAL RESEARCH LAB — FINAL QA VALIDATION (7 CATEGORIAS / 30 DIAS)")
    print("=" * 80)

    db = ReferenceDatabase()
    engine = HybridSearchEngine(db=db)
    now_utc = datetime.now(timezone.utc)
    now_ts = int(now_utc.timestamp())

    # 1. Executa busca nas 7 categorias
    print("\n[ETAPA 1] Executando busca automática real nas 7 categorias canônicas (period=30d)...")
    res_auto = engine.search_automatic(
        period="30d",
        limit_per_category=3,
        categories=CATEGORIES,
        min_views=0,
        only_vertical=False, # Não filtra apenas vertical para auditoria completa de formato
        extract_details=True
    )

    print(f"\nBusca automática concluída em {res_auto['elapsed_seconds']}s.")
    print(f"Total de Referências Únicas Processadas: {res_auto['total_referencias_unicas']}")
    print(f"Novos Inseridos: {res_auto['total_novos_inseridos']} | Atualizados/Deduplicados: {res_auto['total_atualizados_deduplicados']}")

    # 2. Análise detalhada por categoria
    results_by_category = {cat: [] for cat in CATEGORIES}
    sem_data_publicacao = []
    
    for r in res_auto.get("results", []):
        cat = r.get("category")
        if cat not in results_by_category:
            results_by_category[cat] = []

        ts = r.get("timestamp_utc")
        pub_date = r.get("upload_date")
        age_days = round((now_ts - ts) / 86400.0, 1) if ts else None
        in_30d = (age_days <= 30.0) if age_days is not None else None

        item_audit = {
            "video_id": r.get("video_id"),
            "url": r.get("url"),
            "titulo": r.get("title"),
            "canal": r.get("channel"),
            "categoria": cat,
            "tipo_conteudo": r.get("content_type"),
            "data_publicacao": pub_date or "NÃO DISPONÍVEL",
            "data_coleta_utc": r.get("last_updated_at"),
            "timestamp_utc": ts,
            "idade_dias": age_days if age_days is not None else "NÃO DISPONÍVEL",
            "dentro_janela_30d": in_30d if in_30d is not None else "INDETERMINADO_SEM_DATA",
            "orientacao_status": r.get("orientation_status"),
            "largura_pixel": r.get("width"),
            "altura_pixel": r.get("height"),
            "is_vertical": bool(r.get("is_vertical")),
            "views": r.get("latest_views"),
            "likes": r.get("latest_likes"),
            "comments": r.get("latest_comments"),
            "popularity_score": r.get("popularity_score"),
            "opportunity_score": r.get("opportunity_score"),
            "classificacao_desempenho": r.get("classificacao_desempenho")
        }

        results_by_category[cat].append(item_audit)
        if ts is None and not pub_date:
            sem_data_publicacao.append(item_audit)

    # 3. Top 10 Popularidade e Top 10 Oportunidade do Banco Completo
    print("\n[ETAPA 2] Extraindo Rankings Independentes do Banco SQLite...")
    top10_pop = engine.get_ranking(order_by="popularity", limit=10)
    top10_opp = engine.get_ranking(order_by="opportunity", limit=10)

    # 4. Compilação do Relatório
    report = {
        "timestamp_utc": now_utc.isoformat(),
        "resumo_execucao": {
            "periodo": "30d",
            "categorias_pesquisadas": CATEGORIES,
            "queries_por_categoria": CATEGORY_SEARCH_QUERIES,
            "elapsed_seconds": res_auto["elapsed_seconds"],
            "total_referencias_unicas_encontradas": res_auto["total_referencias_unicas"],
            "novos_inseridos": res_auto["total_novos_inseridos"],
            "atualizados_deduplicados": res_auto["total_atualizados_deduplicados"],
            "total_descartados_no_processamento": res_auto["total_descartados"]
        },
        "resultados_por_categoria": results_by_category,
        "videos_sem_data_publicacao": sem_data_publicacao,
        "descartes_detalhes": res_auto.get("descartados_amostra", []),
        "top_10_popularidade": top10_pop,
        "top_10_oportunidade": top10_opp,
        "distribuicao_visualizacoes": res_auto.get("distribuicao_visualizacoes", {}),
        "distribuicao_tipo_conteudo": res_auto.get("distribuicao_tipo_conteudo", {})
    }

    out_file = ROOT / "data" / "research_lab" / "final_qa_report.json"
    out_file.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n[SUCESSO] Relatório de Validação Salvo em: {out_file}")

    # Exibição resumida no terminal
    print("\n" + "=" * 80)
    print("RESUMO DE RESULTADOS POR CATEGORIA (7 CATEGORIAS):")
    print("=" * 80)
    for cat in CATEGORIES:
        items = results_by_category.get(cat, [])
        print(f"\n📂 CATEGORIA: {cat} ({len(items)} referências)")
        for it in items:
            v_str = f"{it['views']:,}" if it['views'] is not None else "N/D"
            print(f"  • [{it['video_id']}] {it['titulo'][:50]}... | Canal: {it['canal']}")
            print(f"    Pub: {it['data_publicacao']} (Idade: {it['idade_dias']}d | 30d? {it['dentro_janela_30d']})")
            print(f"    Formato: {it['orientacao_status']} ({it['largura_pixel']}x{it['altura_pixel']})")
            print(f"    Views: {v_str} | Pop: {it['popularity_score']}/100 | Opp: {it['opportunity_score']}/100 [{it['tipo_conteudo']}]")

    print("\n" + "=" * 80)
    print("TOP 10 POPULARIDADE (Volume + Engajamento Acumulado):")
    print("=" * 80)
    for idx, r in enumerate(top10_pop, 1):
        v_str = f"{r['views']:,}" if r['views'] is not None else "N/D"
        print(f"{idx:2d}. [Pop: {r['popularity_score']}/100 | Opp: {r['opportunity_score']}/100] Views: {v_str} | Likes: {r['likes']}")
        print(f"    {r['titulo'][:65]}... (Canal: {r['canal']} | {r['orientation_status']})")

    print("\n" + "=" * 80)
    print("TOP 10 OPORTUNIDADE (Recência + Superação Canal + Velocidade + Relevância):")
    print("=" * 80)
    for idx, r in enumerate(top10_opp, 1):
        v_str = f"{r['views']:,}" if r['views'] is not None else "N/D"
        print(f"{idx:2d}. [Opp: {r['opportunity_score']}/100 | Pop: {r['popularity_score']}/100] Views: {v_str} | Views/Subs: {r['views_to_subs_ratio']}")
        print(f"    {r['titulo'][:65]}... (Canal: {r['canal']} | {r['categoria']} | {r['content_type']})")

    return report

if __name__ == "__main__":
    run_qa_validation()
