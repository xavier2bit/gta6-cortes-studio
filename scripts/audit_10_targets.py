"""
Script de Auditoria dos 10 Vídeos Alvo do GTA VI Viral Research Lab (Fase 1.2)
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.reference_database import ReferenceDatabase
from engine.hybrid_search_engine import HybridSearchEngine

def audit_targets():
    db = ReferenceDatabase()
    engine = HybridSearchEngine(db=db)
    target_ids = [
        '8-DRGbQ1IXc',
        'dUYIMa2ifWM',
        'JEaW9KnTijQ',
        'GMZzFJsf844',
        'IO9NlaC1yGw',
        'pEXMP0apxDc',
        '9UIQS0Cimdg',
        'IRRkHoSqtr4',
        'yux8s3lwLss',
        '7AuuyNkhVSo'
    ]

    results = []
    for tid in target_ids:
        ref = db.get_reference(tid)
        if not ref:
            results.append({"video_id": tid, "status": "NOT_FOUND"})
            continue
        raw = json.loads(ref['raw_json'])
        # Re-score com o motor atualizado da Fase 1.2
        snaps = ref.get('snapshots', [])
        score_res = engine.scorer.score(raw, historical_snapshots=snaps)
        content_res = engine.engine.classify_content_type(
            title=ref.get('title', ''),
            description=ref.get('description', ''),
            uploader=ref.get('channel', '')
        )
        est = score_res['estimativas_calculadas']

        # Atualiza no banco para refletir as novas classificações persistidas
        db.upsert_reference(raw, score_res, source_query=ref.get('source_query', ''))

        item = {
            "video_id": tid,
            "titulo": ref.get('title'),
            "canal": ref.get('channel'),
            "canal_subs": ref.get('channel_subs'),
            "visualizacoes": ref.get('latest_views'),
            "likes": ref.get('latest_likes'),
            "comentarios": ref.get('latest_comments'),
            "upload_date": ref.get('upload_date'),
            "timestamp_utc": ref.get('timestamp_utc'),
            "duracao_segundos": ref.get('duration_seconds'),
            "orientacao_status": ref.get('orientation_status'),
            "largura": ref.get('width'),
            "altura": ref.get('height'),
            "ratio_views_subs": est.get('views_to_subscribers_ratio'),
            "total_snapshots": len(snaps),
            "status_velocidade": est.get('status_crescimento_real'),
            "classificacao_desempenho_recalculada": est.get('classificacao_desempenho'),
            "classificacao_anterior": "Destaque de crescimento (sem snapshots)" if tid in ['JEaW9KnTijQ', 'IO9NlaC1yGw', '9UIQS0Cimdg', 'IRRkHoSqtr4', 'yux8s3lwLss', '7AuuyNkhVSo'] else "Destaque de crescimento",
            "justificativa_precedencia": (
                f"Ratio views/subs = {est.get('views_to_subscribers_ratio')}x (>= 3.0x) e views = {ref.get('latest_views'):,} (>= 10.000) -> Destaque de crescimento"
                if est.get('views_to_subscribers_ratio') and est.get('views_to_subscribers_ratio') >= 3.0 and (ref.get('latest_views') or 0) >= 10000
                else (
                    f"Score composto = {est.get('opportunity_score')} (>= 68) e views = {ref.get('latest_views'):,} (>= 15.000) -> Alto desempenho observado"
                    if (est.get('opportunity_score') or 0) >= 68 and (ref.get('latest_views') or 0) >= 15000
                    else f"Score composto = {est.get('opportunity_score')} e views = {ref.get('latest_views'):,} -> {est.get('classificacao_desempenho')}"
                )
            ),
            "tipo_conteudo_recalculado": content_res['tipo'],
            "tipo_conteudo_evidencias": content_res['evidencias'],
            "tipo_conteudo_metodo": content_res['metodo'],
            "tipo_conteudo_confianca": content_res['confianca'],
            "tipo_conteudo_confirmacao_externa": content_res['confirmacao_externa'],
            "popularity_score": est.get('popularity_score'),
            "opportunity_score": est.get('opportunity_score'),
            "confianca_score_oportunidade": est.get('confianca_score_oportunidade')
        }
        results.append(item)

    print(json.dumps(results, ensure_ascii=False, indent=2))
    return results

if __name__ == "__main__":
    audit_targets()
