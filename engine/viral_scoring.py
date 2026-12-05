"""
GTA VI VIRAL METADATA ENGINE — Sistema de Ranqueamento e Viral Scoring
Localização: engine/viral_scoring.py

Mede o potencial de viralidade de clipes e YouTube Shorts com base em
métricas reais observáveis, separando rigorosamente dados factuais de estimativas.
"""

import math
import re
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

# Termos que elevam o potencial narrativo de retenção (ganchos de curiosidade e ação)
NARRATIVE_HIGH_RETENTION_TERMS = [
    r'\b(olha o que|veja o que|deu ruim|nao faca isso|não faça isso|inacreditavel|inacreditável)\b',
    r'\b(policia|polícia|fuga|perseguicao|perseguição|swat|busted|6 estrelas|wasted)\b',
    r'\b(segredo|vazou|easter egg|misterio|mistério|local secreto|descobriu|descobri)\b',
    r'\b(fisica|física|quebrou|bug|glitch|voou|acidente|explosao|explosão|colisao|colisão)\b',
    r'\b(lucia|jason|vice city|leonida|final|plot twist)\b'
]
COMPILED_NARRATIVE = [re.compile(p, re.IGNORECASE) for p in NARRATIVE_HIGH_RETENTION_TERMS]


class ViralScorer:
    """
    Motor de Scoring de Viralidade.
    Combina velocidade observável, taxa de engajamento real e potencial narrativo.
    """

    def __init__(self):
        pass

    def score(self, metadata: Dict[str, Any], historical_snapshots: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        """
        Calcula os índices de viralidade a partir dos metadados normalizados.
        """
        reais = metadata.get("metricas_reais", {})
        view_count = reais.get("view_count")
        like_count = reais.get("like_count")
        comment_count = reais.get("comment_count")
        timestamp_utc = reais.get("timestamp_utc")
        sub_count = metadata.get("channel_follower_count")

        now_utc = datetime.now(timezone.utc).timestamp()
        
        # 1. Cálculo de Idade do Vídeo (horas)
        if timestamp_utc:
            age_hours = max(1.0, (now_utc - timestamp_utc) / 3600.0)
        else:
            age_hours = 24.0 # Fallback neutro de 1 dia se não houver timestamp

        views = view_count if view_count is not None else 0

        # 2. Métricas Reais Observadas
        metricas_reais = {
            "view_count": view_count,
            "like_count": like_count,
            "comment_count": comment_count,
            "channel_subscribers": sub_count,
            "video_age_hours": round(age_hours, 1),
            "tem_historico_coletas": bool(historical_snapshots and len(historical_snapshots) >= 2)
        }

        # 3. Índice de Qualidade e Confiabilidade dos Dados
        campos_presentes = sum([
            1 if view_count is not None else 0,
            1 if like_count is not None else 0,
            1 if comment_count is not None else 0,
            1 if sub_count is not None else 0,
            1 if timestamp_utc is not None else 0
        ])
        qualidade_dados_pct = round((campos_presentes / 5.0) * 100, 1)

        # 4. Velocidade de Crescimento Real vs Média Histórica
        media_historica_vph = round(views / age_hours if age_hours > 0 else 0.0, 2)
        
        # Velocidade de crescimento REAL é calculada EXCLUSIVAMENTE a partir de snapshots temporais (Regra 6)
        delta_views_per_hour = None
        variacao_absoluta_views = None
        variacao_percentual = None
        intervalo_horas = None

        if historical_snapshots and len(historical_snapshots) >= 2:
            s_sorted = sorted(historical_snapshots, key=lambda x: x.get("timestamp_utc") or x.get("timestamp") or 0)
            first, last = s_sorted[0], s_sorted[-1]
            t_first = first.get("timestamp_utc") or first.get("timestamp") or 0
            t_last = last.get("timestamp_utc") or last.get("timestamp") or 0
            t_diff = (t_last - t_first) / 3600.0

            if t_diff >= 0.05: # Pelo menos 3 minutos entre coletas
                v_first = first.get("view_count") or first.get("views") or 0
                v_last = last.get("view_count") or last.get("views") or 0
                v_diff = max(0, v_last - v_first)
                variacao_absoluta_views = v_diff
                intervalo_horas = round(t_diff, 2)
                delta_views_per_hour = round(v_diff / t_diff, 2)
                if v_first > 0:
                    variacao_percentual = round((v_diff / v_first) * 100.0, 2)

        # 5. Taxa de Engajamento Observável (Likes + Comentários / Views)
        engagement_rate = None
        if views > 100 and like_count is not None:
            comments = comment_count or 0
            engagement_rate = round((like_count + comments) / views, 4)

        # 6. Relação Views / Inscritos (quando disponível)
        views_to_subs_ratio = None
        if sub_count and sub_count > 0 and views > 0:
            views_to_subs_ratio = round(views / sub_count, 3)

        # 7. Avaliação do Potencial Narrativo (0 a 100)
        corpus = f"{metadata.get('title', '')} {metadata.get('description', '')} {' '.join(metadata.get('tags', []))}"
        narrative_hits = 0
        for pat in COMPILED_NARRATIVE:
            if pat.search(corpus):
                narrative_hits += 1
        narrative_score = min(100, 30 + (narrative_hits * 18))

        # 8. Relevância Semântica para GTA VI
        is_relevant = metadata.get("is_gta6_relevant", True)
        relevance_score = 100.0 if is_relevant else 20.0

        # 9. Pontuações Normalizadas por Dimensão (0 a 100)
        # Volume de Visualizações (Logarítmico: <1k=20pts, 10k=50pts, 100k=75pts, 1M+=95pts)
        if views > 0:
            volume_score = min(100.0, max(10.0, (math.log10(views) / 6.0) * 95.0))
        else:
            volume_score = 5.0

        # Score de Velocidade (usando delta real se houver medido por snapshots)
        has_multi_snapshots = bool(historical_snapshots and len(historical_snapshots) >= 2 and delta_views_per_hour is not None)
        if has_multi_snapshots and delta_views_per_hour > 0:
            velocity_score = min(100.0, max(15.0, 25.0 + (math.log10(delta_views_per_hour + 1) * 20.0)))
            confianca_score_oportunidade = 0.95
            vel_ausente = False
            vel_motivo = f"Velocidade real comprovada de {delta_views_per_hour:.1f} views/h medida em {intervalo_horas:.2f}h entre coletas."
        elif media_historica_vph > 0:
            # Sem snapshots: velocidade real é NÃO DISPONÍVEL. Capped em 55pts e confiança reduzida para 70%
            velocity_score = min(55.0, max(10.0, 15.0 + (math.log10(media_historica_vph + 1) * 12.0)))
            confianca_score_oportunidade = 0.70
            vel_ausente = True
            vel_motivo = f"Velocidade cronológica não confirmada por snapshots (coleta única). Baseada na média histórica ({media_historica_vph:.1f} v/h) com teto conservador de 55.0 pts."
        else:
            velocity_score = 10.0
            confianca_score_oportunidade = 0.50
            vel_ausente = True
            vel_motivo = "Sem histórico de visualizações ou visualizações zeradas."

        # Score de Engajamento (calibrado para padrões reais do YouTube: 1.5% = 38pts, 3.5% = 62pts, 5%+ = 80-100pts)
        if engagement_rate is not None:
            engagement_score = min(100.0, max(15.0, 20.0 + ((engagement_rate / 0.05) * 60.0)))
        else:
            engagement_score = 45.0 # Neutro quando likes estão ocultos

        # Score de Superação de Canal
        if views_to_subs_ratio is not None:
            channel_score = min(100.0, max(20.0, (views_to_subs_ratio / 1.5) * 75.0))
            chan_ausente = False
            chan_motivo = f"Razão views/inscritos confirmada em {views_to_subs_ratio:.2f}x ({views:,} views / {sub_count:,} inscritos)."
        else:
            channel_score = 40.0 # Conservador neutro sem bonificação indevida
            chan_ausente = True
            chan_motivo = "Inscritos do canal não disponíveis publicamente (atribuída pontuação neutra de 40.0 pts)."

        # Score de Recência (idade do vídeo em dias)
        age_days = age_hours / 24.0
        if timestamp_utc is not None:
            rec_ausente = False
            rec_motivo = f"Publicado há {age_days:.1f} dias ({int(age_hours)}h decorridas)."
            if age_days <= 2.0:
                recency_score = 100.0
            elif age_days <= 7.0:
                recency_score = 85.0
            elif age_days <= 14.0:
                recency_score = 70.0
            elif age_days <= 30.0:
                recency_score = 55.0
            elif age_days <= 60.0:
                recency_score = 35.0
            else:
                recency_score = 20.0
        else:
            rec_ausente = True
            recency_score = 50.0 # Fallback neutro sem bonificação indevida
            rec_motivo = "Data de upload não disponível na fonte (atribuída pontuação neutra de fallback de 50.0 pts)."

        # Qualidade de dados motivo
        qual_ausente = (qualidade_dados_pct < 100.0)
        qual_motivo = f"{campos_presentes}/5 campos essenciais confirmados ({qualidade_dados_pct:.0f}% preenchimento)."

        # Relevância motivo
        rel_ausente = False
        rel_motivo = f"Relevância temática para GTA VI confirmada ({relevance_score:.0f} pts)." if is_relevant else "Menções a GTA VI não detectadas nos metadados textuais (penalidade aplicada)."

        # =========================================================================
        # 10. DOIS RANKINGS INDEPENDENTES E BREAKDOWN AUDITÁVEL (Fase 1.2.1)
        # =========================================================================

        # RANKING A — POPULARIDADE (Volume Acumulado + Engajamento Público)
        raw_popularity = (volume_score * 0.70) + (engagement_score * 0.30)
        popularity_score = round(min(100.0, max(5.0, raw_popularity)), 1)

        # RANKING B — OPORTUNIDADE EDITORIAL COM BREAKDOWN DOS 5 COMPONENTES
        # Pesos: 25% Recência + 25% Superação de Canal + 20% Velocidade + 15% Relevância + 15% Qualidade dos Dados
        score_components_breakdown = {
            "recencia": {
                "nome": "Recência Temporal",
                "pontuacao_base": round(recency_score, 1),
                "peso": 0.25,
                "contribuicao_ponderada": round(recency_score * 0.25, 2),
                "informacao_ausente": rec_ausente,
                "motivo": rec_motivo
            },
            "superacao_canal": {
                "nome": "Superação da Base de Inscritos",
                "pontuacao_base": round(channel_score, 1),
                "peso": 0.25,
                "contribuicao_ponderada": round(channel_score * 0.25, 2),
                "informacao_ausente": chan_ausente,
                "motivo": chan_motivo
            },
            "velocidade": {
                "nome": "Velocidade de Crescimento Observada",
                "pontuacao_base": round(velocity_score, 1),
                "peso": 0.20,
                "contribuicao_ponderada": round(velocity_score * 0.20, 2),
                "informacao_ausente": vel_ausente,
                "motivo": vel_motivo
            },
            "relevancia": {
                "nome": "Relevância Semântica GTA VI",
                "pontuacao_base": round(relevance_score, 1),
                "peso": 0.15,
                "contribuicao_ponderada": round(relevance_score * 0.15, 2),
                "informacao_ausente": rel_ausente,
                "motivo": rel_motivo
            },
            "qualidade_dados": {
                "nome": "Qualidade e Confiabilidade dos Dados",
                "pontuacao_base": round(qualidade_dados_pct, 1),
                "peso": 0.15,
                "contribuicao_ponderada": round(qualidade_dados_pct * 0.15, 2),
                "informacao_ausente": qual_ausente,
                "motivo": qual_motivo
            }
        }

        raw_opportunity = round(sum(comp["contribuicao_ponderada"] for comp in score_components_breakdown.values()), 1)

        # Penalidades aplicadas sobre a pontuação bruta de oportunidade
        penalidade_aplicada = None
        if not is_relevant:
            raw_opportunity = round(raw_opportunity * 0.4, 1)
            penalidade_aplicada = "Penalidade de 60% por baixa relevância semântica para GTA VI"
        if views < 500:
            raw_opportunity = min(raw_opportunity, 42.0)
            penalidade_aplicada = "Teto de 42.0 pts por volume ínfimo (< 500 views)"
        elif views < 2000:
            raw_opportunity = min(raw_opportunity, 58.0)
            penalidade_aplicada = "Teto de 58.0 pts por volume reduzido (< 2.000 views)"

        opportunity_score = round(min(100.0, max(5.0, raw_opportunity)), 1)
        composite_score = opportunity_score

        # =========================================================================
        # 11. ORDEM DE PRECEDÊNCIA EXPLÍCITA E OBRIGATÓRIA (FASE 1.2.1)
        # =========================================================================
        # 1. Destaque de crescimento:
        #    - Condição A: Velocidade real comprovada >= 1000 views/h (EXCLUSIVAMENTE com >= 2 snapshots temporais e delta_t >= 3min)
        #    OU
        #    - Condição B: Superação de canal comprovada (views_to_subs_ratio >= 3.0x E views >= 10.000)
        #    REGRA RESTRITIVA: Coleta única NUNCA é classificada como crescimento por velocidade!
        has_proven_velocity = (
            delta_views_per_hour is not None
            and delta_views_per_hour >= 1000.0
            and bool(historical_snapshots and len(historical_snapshots) >= 2)
        )
        has_channel_outperformance = (
            views_to_subs_ratio is not None
            and views_to_subs_ratio >= 3.0
            and views >= 10000
        )

        regra_determinante: str
        if has_proven_velocity:
            classificacao = "Destaque de crescimento"
            regra_determinante = f"Velocidade comprovada de {delta_views_per_hour:.1f} views/h (>= 1.000 v/h) com {len(historical_snapshots)} snapshots."
        elif has_channel_outperformance:
            classificacao = "Destaque de crescimento"
            regra_determinante = f"Superação de canal de {views_to_subs_ratio:.2f}x (>= 3.0x) com {views:,} views (>= 10.000)."
        elif composite_score >= 68.0 and views >= 15000:
            classificacao = "Alto desempenho observado"
            regra_determinante = f"Score de oportunidade {composite_score} (>= 68.0) e volume de {views:,} views (>= 15.000)."
        elif composite_score >= 45.0 and views >= 1000:
            classificacao = "Desempenho intermediário"
            regra_determinante = f"Score de oportunidade {composite_score} (>= 45.0) e volume de {views:,} views (>= 1.000)."
        else:
            classificacao = "Baixo desempenho observado"
            regra_determinante = f"Volume de {views:,} views (< 1.000) ou score de {composite_score} (< 45.0)."

        estimativas_calculadas = {
            "media_historica_views_hora": media_historica_vph,
            "views_per_hour_total": media_historica_vph, # Compatibilidade
            "delta_views_per_hour_medido": delta_views_per_hour,
            "variacao_absoluta_views": variacao_absoluta_views,
            "variacao_percentual": variacao_percentual,
            "intervalo_horas_coleta": intervalo_horas,
            "observable_engagement_rate": engagement_rate,
            "views_to_subscribers_ratio": views_to_subs_ratio,
            "qualidade_dados_pct": qualidade_dados_pct,
            "volume_score": round(volume_score, 1),
            "velocity_score": round(velocity_score, 1),
            "engagement_score": round(engagement_score, 1),
            "recency_score": round(recency_score, 1),
            "narrative_potential_score": round(narrative_score, 1),
            "channel_outperformance_score": round(channel_score, 1),
            "relevance_score": round(relevance_score, 1),
            "popularity_score": popularity_score,
            "opportunity_score": opportunity_score,
            "confianca_score_oportunidade": confianca_score_oportunidade,
            "status_crescimento_real": "CONFIRMADO_POR_SNAPSHOTS" if has_multi_snapshots else "NÃO_DISPONÍVEL_COLETA_ÚNICA",
            "viral_composite_score": composite_score,
            "classificacao_desempenho": classificacao,
            "classificacao_viral": classificacao, # Compatibilidade
            "regra_determinante_classificacao": regra_determinante,
            "score_components_breakdown": score_components_breakdown,
            "criterios_ranking": {
                "ranking_a_popularidade": {
                    "score": popularity_score,
                    "pesos": "70% Volume de Views + 30% Taxa de Engajamento",
                    "descricao": "Mede a escala absoluta e a validação social acumulada."
                },
                "ranking_b_oportunidade": {
                    "score": opportunity_score,
                    "pesos": "25% Recência + 25% Superação Canal + 20% Velocidade Observada + 15% Relevância GTA VI + 15% Qualidade Dados",
                    "descricao": "Mede o valor estratégico para criação de novos cortes adaptados para GG NO CHAT."
                }
            },
            "aviso_metodologico": "Métrica baseada exclusivamente em dados públicos observados. Não representa garantia de viralização futura."
        }

        # Justificativa editorial estritamente factual
        vel_desc = f"{delta_views_per_hour} views/h (medido entre coletas)" if delta_views_per_hour else "Requer 2+ snapshots para cálculo real de velocidade"
        resumo_editorial = (
            f"Oportunidade {opportunity_score}/100 | Popularidade {popularity_score}/100 [{classificacao}]. "
            f"Volume: {views:,} views. Média histórica: {media_historica_vph} v/h. "
            f"Velocidade recente: {vel_desc}. "
            f"Engajamento observável: {f'{engagement_rate*100:.1f}%' if engagement_rate else 'N/D'}."
        )

        return {
            "video_id": metadata.get("id"),
            "classificacao_desempenho": classificacao,
            "metricas_reais": metricas_reais,
            "estimativas_calculadas": estimativas_calculadas,
            "resumo_editorial": resumo_editorial
        }


# Alias para convenção de nomenclatura
ViralScoring = ViralScorer
