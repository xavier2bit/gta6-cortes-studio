"""
GTA VI VIRAL RESEARCH LAB — FASE 1: Motor de Pesquisa Híbrida
Localização: engine/hybrid_search_engine.py

Mecanismo central de busca e inteligência de referências virais de GTA VI:
- Modo A (Automático): Varredura nas 7 categorias canônicas com consultas especializadas.
- Modo B (Manual): Busca livre por palavras-chave com seletor de período (24h, 7d, 30d, 90d, all).
- Extração precisa de dados reais via yt-dlp sem baixar streams de vídeo.
- Persistência relacional e deduplicação via SQLite (ReferenceDatabase).
- Histórico cronológico de métricas para cálculo de velocidade real (delta views / h).
- Filtragem e Ranqueamento multi-critério (views, engajamento, views/subs, velocidade, narrativa, score composto).
- Geração da Ficha de Oportunidade em 7 pontos analíticos com layout sugerido.
"""

import os
import sys
import json
import time
import argparse
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.metadata_engine import MetadataEngine, CATEGORIES
from engine.viral_scoring import ViralScorer
from engine.metadata_remodeler import MetadataRemodeler
from engine.reference_database import ReferenceDatabase

# Mapeamento expandido e qualificado de consultas (Regra 2 - Fase 1.1)
# Utiliza termos de alto impacto em inglês e português para capturar referências legítimas
CATEGORY_SEARCH_QUERIES = {
    "Epic Moments": "GTA 6 viral moments gameplay highlights",
    "Funny Moments": "GTA 6 funny moments wtf clips",
    "Police Chases": "GTA 6 police chase 6 star wanted pursuit",
    "Unexpected Moments": "GTA 6 unexpected moments glitches crazy physics",
    "GTA VI Chaos": "GTA VI insane moments chaos shootout",
    "Fails": "GTA 6 epic fails wasted car crashes stunts",
    "Insane Gameplay": "GTA 6 insane stunt drift gameplay pro highlights"
}

# Banco de consultas recomendadas para busca manual e expansão de descoberta (Regra 2)
DISCOVERY_QUERY_BANK = [
    "GTA 6 viral moments",
    "GTA VI insane moments",
    "GTA 6 funny clips",
    "GTA 6 police chase",
    "GTA 6 crazy physics",
    "GTA 6 unexpected moments",
    "GTA 6 streamer reaction",
    "GTA 6 gameplay highlights",
    "GTA 6 NPC moments",
    "GTA 6 epic fails",
    "GTA 6 momentos virais",
    "GTA 6 fuga policia",
    "GTA 6 reacao streamer",
    "GTA 6 momentos mais engracados"
]

# Períodos suportados e limites de timestamp
VALID_PERIODS = ["24h", "7d", "30d", "90d", "all"]


class HybridSearchEngine:
    """
    Motor de Pesquisa Híbrida do GTA VI Viral Research Lab.
    Combina busca automática pelas 7 categorias com busca manual por termos livres,
    armazenando histórico e gerando fichas analíticas de oportunidade.
    """

    def __init__(self, db: Optional[ReferenceDatabase] = None, brand_handle: str = "@ggnochat", brand_name: str = "GG NO CHAT"):
        self.db = db or ReferenceDatabase()
        self.engine = MetadataEngine()
        self.scorer = ViralScorer()
        self.remodeler = MetadataRemodeler(brand_handle=brand_handle, brand_name=brand_name)

    def _resolve_period_limit(self, period: str) -> Optional[int]:
        """Calcula o timestamp Unix mínimo para filtragem estrita pelo período escolhido."""
        if period == "all" or not period:
            return None
        now_ts = int(datetime.now(timezone.utc).timestamp())
        mapping = {
            "24h": 24 * 3600,
            "7d": 7 * 24 * 3600,
            "30d": 30 * 24 * 3600,
            "90d": 90 * 24 * 3600
        }
        delta_sec = mapping.get(period, 30 * 24 * 3600)
        return now_ts - delta_sec

    def _build_ytdlp_date_arg(self, period: str) -> List[str]:
        """Gera argumentos de data para o yt-dlp."""
        if period == "all" or not period:
            return []
        mapping = {
            "24h": "now-1day",
            "7d": "now-7days",
            "30d": "now-30days",
            "90d": "now-90days"
        }
        arg_val = mapping.get(period, "now-30days")
        return ["--dateafter", arg_val]

    def classify_orientation(self, raw_or_entry: Dict[str, Any], url: str = "", title: str = "", duration: Optional[float] = None) -> Dict[str, Any]:
        """Classifica orientação através do motor de metadados sem inferir verticalidade apenas por duração curta."""
        return self.engine.classify_video_orientation(raw=raw_or_entry, url=url, title=title, duration=duration)

    def _is_vertical_video(self, duration: Optional[float], url: str, title: str, description: str = "", raw: Optional[Dict[str, Any]] = None) -> bool:
        """
        Determina se o vídeo é estritamente vertical ou Short confirmado (Regra 3 - Final QA).
        Diferencia os 4 estados técnicos sem assumir que vídeos <= 60s são verticais.
        """
        info = self.classify_orientation(raw or {}, url=url, title=title, duration=duration)
        return info["is_vertical"]

    def search_manual(self,
                      query: str,
                      period: str = "30d",
                      limit: int = 10,
                      min_views: int = 0,
                      only_vertical: bool = False,
                      extract_details: bool = True,
                      target_category: Optional[str] = None) -> Dict[str, Any]:
        """
        MODO B — Pesquisa Manual:
        Pesquisa livre por qualquer palavra-chave ou combinação de termos,
        com filtro de período (24h, 7d, 30d, 90d, all).
        """
        period_clean = period if period in VALID_PERIODS else "30d"
        start_time = time.time()
        search_target = f"ytsearch{limit * 2}:{query}" # Busca margem para pós-filtragem

        extra_args = ["-J", "--flat-playlist"]
        # Adiciona argumento de data se suportado
        extra_args += self._build_ytdlp_date_arg(period_clean)
        extra_args.append(search_target)

        try:
            raw_res = self.engine._exec_ytdlp_cli(extra_args, timeout=60)
            entries = raw_res.get("entries", [])
        except Exception as e:
            return {
                "success": False,
                "mode": "MANUAL",
                "query": query,
                "period": period_clean,
                "error": str(e),
                "total_found": 0,
                "results": []
            }

        min_timestamp = self._resolve_period_limit(period_clean)
        results = []
        descartados = []
        new_count = 0
        updated_count = 0

        for entry in entries:
            vid_id = entry.get("id")
            if not vid_id:
                continue

            title = entry.get("title", "").strip()
            duration = entry.get("duration")
            url = entry.get("url") or f"https://www.youtube.com/shorts/{vid_id}"
            orientation_info = self.classify_orientation(entry, url=url, title=title, duration=duration)
            is_vert = orientation_info["is_vertical"]

            if only_vertical and not is_vert:
                descartados.append({
                    "id": vid_id,
                    "titulo": title,
                    "motivo": f"Formato não vertical ({orientation_info['orientation_status']}) quando solicitado estritamente vertical"
                })
                continue

            # Se deve extrair detalhes completos (para obter likes, data precisa e views)
            if extract_details:
                try:
                    norm_meta = self.engine.extract_metadata(vid_id, preferred_category=target_category)
                except Exception:
                    # Fallback com dados da flat-playlist
                    norm_meta = self._make_synthetic_metadata(entry, query, vid_id, is_vert, preferred_category=target_category)
            else:
                norm_meta = self._make_synthetic_metadata(entry, query, vid_id, is_vert, preferred_category=target_category)

            # Confirmação pós-extração detalhada da orientação
            if norm_meta.get("orientation_status"):
                is_vert = norm_meta.get("is_vertical", is_vert)
                if only_vertical and not is_vert:
                    descartados.append({
                        "id": vid_id,
                        "titulo": title,
                        "motivo": f"Extração detalhada confirmou formato não vertical ({norm_meta.get('orientation_status')})"
                    })
                    continue

            # Filtro de Relevância para GTA VI (Regra 2)
            if not norm_meta.get("is_gta6_relevant", True):
                descartados.append({
                    "id": vid_id,
                    "titulo": title,
                    "motivo": "Conteúdo irrelevante sem menção semântica identificável de GTA VI"
                })
                continue

            # Filtro de Período estrito
            ts = norm_meta.get("metricas_reais", {}).get("timestamp_utc")
            if min_timestamp and ts and ts < min_timestamp:
                descartados.append({
                    "id": vid_id,
                    "titulo": title,
                    "motivo": f"Publicação anterior ao período solicitado ({period_clean})"
                })
                continue

            # Filtro de Views
            v_count = norm_meta.get("metricas_reais", {}).get("view_count") or 0
            if min_views > 0 and v_count < min_views:
                descartados.append({
                    "id": vid_id,
                    "titulo": title,
                    "motivo": f"Visualizações ({v_count:,}) abaixo do mínimo exigido ({min_views:,})"
                })
                continue

            # Scoring
            scoring_res = self.scorer.score(norm_meta)

            # Persistência e Deduplicação no SQLite
            is_new, _ = self.db.upsert_reference(
                norm_meta=norm_meta,
                scoring_res=scoring_res,
                source_query=query,
                search_mode="MANUAL",
                is_vertical=is_vert
            )

            if is_new:
                new_count += 1
            else:
                updated_count += 1

            record = self.db.get_reference(vid_id)
            if record:
                results.append(record)

            if len(results) >= limit:
                break

        elapsed = round(time.time() - start_time, 2)
        return {
            "success": True,
            "mode": "MANUAL",
            "query": query,
            "period": period_clean,
            "elapsed_seconds": elapsed,
            "total_brutos": len(entries),
            "total_processados": len(entries),
            "total_descartados": len(descartados),
            "descartados_detalhes": descartados[:10],
            "novos_inseridos": new_count,
            "atualizados_deduplicados": updated_count,
            "total_retornados": len(results),
            "total_validos": len(results),
            "results": results
        }

    def search_automatic(self,
                         period: str = "30d",
                         limit_per_category: int = 4,
                         categories: Optional[List[str]] = None,
                         min_views: int = 0,
                         only_vertical: bool = True,
                         extract_details: bool = True) -> Dict[str, Any]:
        """
        MODO A — Pesquisa Automática Qualificada (Regra 2 - Fase 1.1):
        Varre sistematicamente as categorias canônicas utilizando termos otimizados de alto impacto,
        persistindo e deduplicando no SQLite com métricas de distribuição e qualidade.
        """
        period_clean = period if period in VALID_PERIODS else "30d"
        selected_cats = [c for c in (categories or CATEGORIES) if c in CATEGORIES]
        start_time = time.time()

        summary_by_category = {}
        all_results = []
        all_descartados = []
        total_new = 0
        total_updated = 0

        for cat in selected_cats:
            cat_query = CATEGORY_SEARCH_QUERIES.get(cat, f"GTA 6 {cat} viral moments")
            res = self.search_manual(
                query=cat_query,
                period=period_clean,
                limit=limit_per_category,
                min_views=min_views,
                only_vertical=only_vertical,
                extract_details=extract_details,
                target_category=cat
            )

            if res.get("success"):
                cat_results = res.get("results", [])
                summary_by_category[cat] = {
                    "categoria": cat,
                    "query_utilizada": cat_query,
                    "total_brutos": res.get("total_brutos", 0),
                    "aprovados_filtros": res.get("total_validos", 0),
                    "total_descartados": res.get("total_descartados", 0),
                    "descartes_detalhes": res.get("descartados_detalhes", []),
                    "novos_inseridos": res.get("novos_inseridos", 0),
                    "atualizados_existentes": res.get("atualizados_deduplicados", 0),
                    "top_5": cat_results[:5]
                }
                total_new += res.get("novos_inseridos", 0)
                total_updated += res.get("atualizados_deduplicados", 0)
                all_results.extend(cat_results)
                all_descartados.extend(res.get("descartados_detalhes", []))
            else:
                summary_by_category[cat] = {
                    "categoria": cat,
                    "query_utilizada": cat_query,
                    "error": res.get("error", "Falha na busca")
                }

        # Deduplica lista agregada por video_id
        unique_results = {}
        for r in all_results:
            vid = r["video_id"]
            if vid not in unique_results:
                unique_results[vid] = r

        # Estatísticas de distribuição de visualizações reconciliadas via SQL no SQLite (Fase 1.2)
        dist_views = self.db.get_views_distribution()
        with self.db._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT content_type, COUNT(*) as c FROM references_meta GROUP BY content_type")
            dist_content_type = {row["content_type"]: row["c"] for row in cursor.fetchall()}

        elapsed = round(time.time() - start_time, 2)
        return {
            "success": True,
            "mode": "AUTOMATIC",
            "period": period_clean,
            "elapsed_seconds": elapsed,
            "categorias_pesquisadas": selected_cats,
            "resumo_categorias": summary_by_category,
            "distribuicao_visualizacoes": dist_views,
            "distribuicao_tipo_conteudo": dist_content_type,
            "total_novos_inseridos": total_new,
            "total_atualizados_deduplicados": total_updated,
            "total_descartados": len(all_descartados),
            "descartados_amostra": all_descartados[:10],
            "total_referencias_unicas": len(unique_results),
            "results": list(unique_results.values())
        }

    def _make_synthetic_metadata(self, entry: Dict[str, Any], query: str, vid_id: str, is_vert: Optional[bool] = None, preferred_category: Optional[str] = None) -> Dict[str, Any]:
        """Cria metadados normalizados a partir do resumo flat-playlist sem chamadas adicionais."""
        title = entry.get("title", "").strip()
        cat_info = self.engine.classify_category(title, preferred_category=preferred_category)
        v_count = entry.get("view_count")
        url_actual = entry.get("url") or f"https://www.youtube.com/shorts/{vid_id}"
        dur = float(entry.get("duration") or 0.0)
        orient = self.classify_orientation(entry, url=url_actual, title=title, duration=dur)

        uploader = entry.get("uploader") or entry.get("channel") or "Desconhecido"
        content_type_info = self.engine.classify_content_type(title=title, uploader=uploader)
        relevance_info = self.engine.check_gta6_relevance(title=title)

        return {
            "id": vid_id,
            "url": url_actual,
            "title": title,
            "description": entry.get("description") or "",
            "uploader": uploader,
            "uploader_id": entry.get("uploader_id"),
            "uploader_url": None,
            "channel_follower_count": None,
            "duration": dur,
            "duration_seconds": orient["duration_seconds"],
            "tags": [],
            "category": cat_info["category"],
            "category_confidence": cat_info["confidence"],
            "matched_keywords": cat_info["matched_keywords"],
            "content_type": content_type_info["tipo"],
            "content_type_confidence": content_type_info["confianca"],
            "content_type_motivo": content_type_info["motivo"],
            "content_type_evidencias": content_type_info.get("evidencias", []),
            "content_type_confirmacao_externa": content_type_info.get("confirmacao_externa", False),
            "content_type_metodo": content_type_info.get("metodo", "REGRAS_LEXICAS_METADADOS_TEXTUAIS"),
            "is_gta6_relevant": relevance_info["is_relevant"],
            "relevance_score": relevance_info["relevance_score"],
            "orientation_status": orient["orientation_status"],
            "is_vertical": orient["is_vertical"],
            "youtube_short_signal": orient["youtube_short_signal"],
            "youtube_short_status": orient["youtube_short_status"],
            "aspect_ratio": orient["aspect_ratio"],
            "width": orient["width"],
            "height": orient["height"],
            "orientation_motivo": orient["motivo"],
            "captions_available": False,
            "metricas_reais": {
                "view_count": v_count,
                "like_count": None,
                "comment_count": None,
                "duration_seconds": orient["duration_seconds"],
                "upload_date": None,
                "timestamp_utc": None,
                "width": orient["width"],
                "height": orient["height"],
                "aspect_ratio": orient["aspect_ratio"],
                "orientation_status": orient["orientation_status"],
                "is_vertical": orient["is_vertical"],
                "youtube_short_signal": orient["youtube_short_signal"],
                "youtube_short_status": orient["youtube_short_status"]
            },
            "extracted_at": datetime.now(timezone.utc).isoformat()
        }

    def generate_opportunity_sheet(self, url_or_id: str) -> Dict[str, Any]:
        """
        ETAPA 5 — Ficha de Oportunidade Inicial Sem Alucinações (Regra 5 - Fase 1.1):
        Identifica categoricamente cada informação como VERIFICADA, INFERIDA ou NÃO DISPONÍVEL.
        1. O que acontece (metadados/transcrição, declarando limitação estrita)
        2. Categoria e Tipo de Conteúdo (separando IA de gameplay real)
        3. Métricas disponíveis (reais vs estimadas)
        4. Desempenho relativo
        5. Elementos de curiosidade identificáveis
        6. Potencial para corte vertical (layout sugerido; ganchos/clímax como NÃO DISPONÍVEL)
        7. Informações a verificar antes da produção
        """
        vid_id = url_or_id.split("v=")[-1].split("/")[-1].split("?")[0]
        
        # 1. Recupera do banco ou extrai agora
        ref = self.db.get_reference(vid_id)
        if ref and ref.get("raw_json"):
            norm_meta = json.loads(ref["raw_json"])
        else:
            norm_meta = self.engine.extract_metadata(url_or_id)
            vid_id = norm_meta["id"]

        scoring = self.scorer.score(norm_meta)
        reais = norm_meta.get("metricas_reais", {})
        est = scoring.get("estimativas_calculadas", {})

        # PONTO 1: O que acontece (Regra 5: Transparência estrita sem alucinação)
        has_subtitles = norm_meta.get("captions_available", False)
        title = norm_meta.get("title", "")
        desc = norm_meta.get("description", "")
        source_data_level = "TRANSCRIÇÃO E METADADOS" if has_subtitles else "APENAS TÍTULO E DESCRIÇÃO (METADADOS PÚBLICOS)"

        if has_subtitles:
            acontecimento = f"[STATUS: VERIFICADA] Momento com legendas/transcrição disponíveis. Título: '{title}'."
        else:
            acontecimento = (
                f"[STATUS: INFERIDA] Registro baseado estritamente no texto do título ('{title}') e descrição pública. "
                f"AVISO: O stream de vídeo NÃO foi baixado nem assistido frame a frame. "
                f"Nenhuma ação de tela ou reação foi observada diretamente."
            )

        # PONTO 2: Categoria e Tipo de Conteúdo (Regra 3)
        categoria = norm_meta.get("category", "GTA VI Chaos")
        cat_conf = norm_meta.get("category_confidence", 0.5)
        content_type = norm_meta.get("content_type") or (ref.get("content_type") if ref else "Tipo não identificado")
        content_conf = norm_meta.get("content_type_confidence", 0.7)
        content_motivo = norm_meta.get("content_type_motivo", "Tipificação baseada em regras léxicas.")

        alerta_tipo = None
        if content_type in ("Conteúdo com indícios de IA", "Conceito criado com IA"):
            alerta_tipo = "ALERTA CRÍTICO: Conteúdo identificado com fortes indícios de geração por IA. NÃO tratar como gameplay oficial de GTA VI."
        elif content_type in ("Notícias e rumores", "Conteúdo especulativo"):
            alerta_tipo = "AVISO EDITORIAL: Conteúdo noticioso ou especulativo. Tratar como especulação da comunidade, não como fato confirmado."

        # PONTO 3: Métricas Disponíveis (Separação Rigorosa)
        vel_snapshots = ref.get("growth_velocity_views_per_hour") if ref else None
        now_ts = int(datetime.now(timezone.utc).timestamp())
        ts_utc = reais.get("timestamp_utc")
        age_days = round((now_ts - ts_utc) / 86400.0, 1) if ts_utc else None
        in_30d = (age_days <= 30.0) if age_days is not None else "DATA_NÃO_DISPONÍVEL"

        metricas = {
            "reais_confirmadas": {
                "visualizacoes": reais.get("view_count"),
                "curtidas": reais.get("like_count"),
                "comentarios": reais.get("comment_count"),
                "duracao_segundos": norm_meta.get("duration_seconds", reais.get("duration_seconds", 0.0)),
                "inscritos_canal": norm_meta.get("channel_follower_count"),
                "data_publicacao": reais.get("upload_date"),
                "timestamp_utc": ts_utc,
                "idade_dias": age_days,
                "dentro_periodo_30d": in_30d,
                "orientation_status": norm_meta.get("orientation_status", "desconhecido"),
                "is_vertical": norm_meta.get("is_vertical"),
                "youtube_short_signal": norm_meta.get("youtube_short_signal", False),
                "youtube_short_status": norm_meta.get("youtube_short_status", "desconhecido"),
                "largura_pixel": norm_meta.get("width"),
                "altura_pixel": norm_meta.get("height"),
                "aspect_ratio": norm_meta.get("aspect_ratio")
            },
            "estimadas_calculadas": {
                "score_oportunidade": est.get("opportunity_score") or est.get("viral_composite_score"),
                "score_popularidade": est.get("popularity_score"),
                "score_desempenho_relativo": est.get("viral_composite_score"),
                "classificacao_desempenho": est.get("classificacao_desempenho"),
                "regra_determinante_classificacao": est.get("regra_determinante_classificacao"),
                "score_components_breakdown": est.get("score_components_breakdown", {}),
                "pesos_oportunidade": "25% Recência + 25% Superação Canal + 20% Velocidade + 15% Relevância + 15% Qualidade",
                "pesos_popularidade": "70% Volume Views + 30% Taxa Engajamento",
                "taxa_engajamento_observavel": est.get("observable_engagement_rate"),
                "razao_views_por_inscrito": est.get("views_to_subscribers_ratio"),
                "media_historica_views_hora": est.get("media_historica_views_hora"),
                "velocidade_crescimento_real_vph": vel_snapshots or "NÃO DISPONÍVEL (requer 2+ snapshots)",
                "qualidade_dados_pct": est.get("qualidade_dados_pct")
            },
            "dados_ausentes_na_fonte": [
                k for k, v in {
                    "curtidas": reais.get("like_count"),
                    "comentarios": reais.get("comment_count"),
                    "inscritos": norm_meta.get("channel_follower_count"),
                    "data_exata": reais.get("timestamp_utc"),
                    "dimensoes_pixel": norm_meta.get("width")
                }.items() if v is None
            ]
        }

        # PONTO 4: Desempenho Relativo e Auditoria dos 5 Componentes do Opportunity Score (Fase 1.2.1)
        ratio = est.get("views_to_subscribers_ratio")
        views = reais.get("view_count") or 0
        if ratio is not None:
            if ratio >= 3.0:
                rel_canal = f"[STATUS: VERIFICADO] Superação expressiva do canal ({ratio:.2f}x inscritos). Alcance factual além da base habitual."
            elif ratio >= 1.0:
                rel_canal = f"[STATUS: VERIFICADO] Desempenho proporcional à base habitual do canal ({ratio:.2f}x inscritos)."
            else:
                rel_canal = f"[STATUS: VERIFICADO] Desempenho abaixo da base de inscritos ({ratio:.2f}x)."
        elif views > 50000:
            rel_canal = f"[STATUS: INFERIDO] Volume de {views:,} views expressivo. Base de inscritos omitida pelo canal."
        else:
            rel_canal = f"[STATUS: INFERIDO] Volume observado de {views:,} views. Sem amostragem de inscritos para razão relativa."

        breakdown = est.get("score_components_breakdown", {})
        detalhes_audit = []
        for k, comp in breakdown.items():
            status_comp = "[STATUS: NÃO DISPONÍVEL]" if comp.get("informacao_ausente") else "[STATUS: VERIFICADO]"
            detalhes_audit.append(
                f"{status_comp} {comp['nome']}: Base {comp['pontuacao_base']}/100 x Peso {comp['peso']} = +{comp['contribuicao_ponderada']} pts ({comp['motivo']})"
            )

        desempenho_relativo = {
            "diagnostico_canal": rel_canal,
            "regra_determinante": f"[STATUS: VERIFICADO] {est.get('regra_determinante_classificacao', 'N/D')}",
            "opportunity_score_audit": detalhes_audit
        }

        # PONTO 5: Elementos de Curiosidade
        keywords = norm_meta.get("matched_keywords", [])
        dur_sec = reais.get('duration_seconds', 0) or 0.0
        dur_diag = (
            f"[STATUS: VERIFICADA] Duração de {dur_sec:.0f}s compatível com formato curto (Shorts/Reels/TikTok)"
            if dur_sec <= 90
            else f"[STATUS: VERIFICADA] Duração longa de {dur_sec:.0f}s ({dur_sec/60.0:.1f} min). Requer decupagem/seleção de trecho de 20-60s para formato vertical."
        )
        elementos_curiosidade = [
            f"[STATUS: INFERIDA] Gatilhos léxicos identificados no título: {', '.join(keywords)}" if keywords else "[STATUS: INFERIDA] Curiosidade focada na marca GTA VI",
            "[STATUS: INFERIDA] Promessa textual de clímax ou novidade no nicho de gameplay",
            dur_diag
        ]

        # PONTO 6: Potencial para Corte Vertical e Layout Sugerido (Regra 5)
        uploader = norm_meta.get("uploader", "Streamer")

        # Regra do AGENTS.md: A história governa o layout
        if "cam" in desc.lower() or "facecam" in desc.lower() or "streamer" in desc.lower() or content_type == "Gameplay com reação de streamer":
            layout_sugerido = {
                "tipo_layout": "SPLIT_WEBCAM_GAMEPLAY",
                "proporcao": "9:16 (1080x1920)",
                "estrutura": "Webcam no terço superior (30%), Gameplay dominante nos dois terços inferiores (70%) com crop dinâmico.",
                "justificativa": f"A presença da reação do streamer ({uploader}) agrega valor de entretenimento ao clipe."
            }
        else:
            layout_sugerido = {
                "tipo_layout": "GAMEPLAY_DOMINANTE_9_16",
                "proporcao": "9:16 (1080x1920)",
                "estrutura": "Gameplay 100% vertical com blur estético nas barras laterais ou crop centralizado no ponto focal da ação.",
                "justificativa": "Sem webcam identificada: foco total no visual e no impacto do gameplay de GTA VI sem obstrução."
            }

        gancho_visual_zero = "[STATUS: NÃO DISPONÍVEL] Gancho visual no frame zero requer download e decodificação dos frames reais."
        desfecho_climax = "[STATUS: NÃO DISPONÍVEL] Desfecho exato e clímax da cena não verificáveis sem inspeção direta do vídeo."

        # PONTO 7: Informações que precisam ser verificadas antes da produção
        pontos_a_verificar = [
            "Download do stream e inspeção visual do frame zero para determinar gancho real",
            "Checagem visual para confirmar ausência de marcas d'água de terceiros invasivas",
            "Verificação de procedência e licença: assegurar que o conteúdo pode ser adaptado editorialmente",
            "Avaliação da trilha de áudio (substituição obrigatória de músicas com copyright por SFX procedural)",
            "Confirmação de que o clímax anunciado no título ocorre de fato no vídeo"
        ]

        # Ficha Estruturada
        ficha = {
            "id": vid_id,
            "url": norm_meta.get("url"),
            "titulo_original": title,
            "canal": uploader,
            "nivel_profundidade_dados": source_data_level,
            "declaracao_epistemologica": (
                "Esta ficha é estritamente preliminar baseada em metadados públicos da API. "
                "O modelo NÃO assistiu ao vídeo. Fatos visuais e sonoros exigem decodificação de frames."
            ),
            "ponto_1_o_que_acontece": acontecimento,
            "ponto_2_categoria": {
                "categoria_atribuida": categoria,
                "confianca": cat_conf,
                "tipo_de_conteudo": content_type,
                "confianca_tipo": content_conf,
                "motivo_tipo": content_motivo,
                "alerta_editorial": alerta_tipo,
                "palavras_chave_detectadas": keywords
            },
            "ponto_3_metricas_disponiveis": metricas,
            "ponto_4_desempenho_relativo": desempenho_relativo,
            "ponto_5_elementos_curiosidade": elementos_curiosidade,
            "ponto_6_potencial_corte_vertical": {
                "classificacao_desempenho": est.get("classificacao_desempenho"),
                "regra_determinante": est.get("regra_determinante_classificacao"),
                "score_oportunidade": est.get("opportunity_score") or est.get("viral_composite_score"),
                "score_popularidade": est.get("popularity_score"),
                "orientation_status": norm_meta.get("orientation_status", "desconhecido"),
                "is_vertical": norm_meta.get("is_vertical"),
                "youtube_short_signal": norm_meta.get("youtube_short_signal", False),
                "youtube_short_status": norm_meta.get("youtube_short_status", "desconhecido"),
                "duration_seconds": norm_meta.get("duration_seconds", reais.get("duration_seconds", 0.0)),
                "dimensoes_pixel": f"{norm_meta.get('width')}x{norm_meta.get('height')}" if norm_meta.get('width') and norm_meta.get('height') else "NÃO DISPONÍVEL (extração flat)",
                "layout_sugerido": layout_sugerido,
                "gancho_visual_frame_zero": gancho_visual_zero,
                "desfecho_climax": desfecho_climax
            },
            "ponto_7_informacoes_a_verificar": pontos_a_verificar,
            "gerado_em_utc": datetime.now(timezone.utc).isoformat()
        }

        # Salva ficha como artefato analítico JSON
        fiche_file = ROOT / "data" / "research_lab" / "dossiers" / f"{vid_id}.opportunity.json"
        fiche_file.parent.mkdir(parents=True, exist_ok=True)
        try:
            fiche_file.write_text(json.dumps(ficha, ensure_ascii=False, indent=2), encoding="utf-8")
        except Exception:
            pass

        return ficha

    def get_ranking(self,
                    order_by: str = "score",
                    category: Optional[str] = None,
                    period: Optional[str] = None,
                    min_views: int = 0,
                    only_vertical: bool = False,
                    limit: int = 20) -> List[Dict[str, Any]]:
        """
        ETAPA 4 — Filtragem e Ranqueamento multi-critério (Regra 4 e 6 - Fase 1.1):
        order_by: 'score', 'views', 'engagement', 'channel_ratio', 'growth_velocity', 'narrative', 'recent'
        """
        raw_items = self.db.query_ranking(
            order_by=order_by,
            category=category,
            period=period,
            min_views=min_views,
            limit=limit * 2 # Margem para filtro vertical
        )

        filtered = []
        for item in raw_items:
            if only_vertical and not item.get("is_vertical"):
                continue
            
            views = item.get("latest_views")
            likes = item.get("latest_likes")
            eng = item.get("latest_engagement_rate")
            subs = item.get("channel_subs")
            ratio = round(views / subs, 2) if (subs and subs > 0 and views) else None

            # Determina classificação transparente
            score = item.get("latest_score", 0.0)
            if views and views >= 50000 and score >= 68.0:
                classificacao = "Alto desempenho observado"
            elif views and views >= 2000 and score >= 45.0:
                classificacao = "Desempenho intermediário"
            else:
                classificacao = "Baixo desempenho observado"

            entry = {
                "video_id": item["video_id"],
                "titulo": item["title"],
                "canal": item["channel"],
                "categoria": item["category"],
                "content_type": item.get("content_type", "Tipo não identificado"),
                "is_vertical": bool(item.get("is_vertical")),
                "orientation_status": item.get("orientation_status") or ("FORMATO_VERTICAL_CONFIRMADO" if item.get("is_vertical") else "FORMATO_DESCONHECIDO"),
                "width": item.get("width"),
                "height": item.get("height"),
                "views": views,
                "likes": likes,
                "engagement_rate": f"{eng*100:.1f}%" if eng is not None else "N/D",
                "views_to_subs_ratio": f"{ratio}x" if ratio is not None else "N/D",
                "growth_velocity_views_per_hour": item.get("growth_velocity_views_per_hour") or "N/D (requer snapshots)",
                "narrative_score": item.get("latest_narrative_score"),
                "popularity_score": item.get("popularity_score") or score,
                "opportunity_score": item.get("opportunity_score") or score,
                "score_composto": score,
                "classificacao_desempenho": classificacao,
                "upload_date": item.get("upload_date"),
                "timestamp_utc": item.get("timestamp_utc"),
                "primeira_descoberta": item.get("first_discovered_at"),
                "url": item["url"]
            }
            filtered.append(entry)
            if len(filtered) >= limit:
                break

        return filtered


def main():
    parser = argparse.ArgumentParser(description="GTA VI VIRAL RESEARCH LAB — Motor de Pesquisa Híbrida")
    subparsers = parser.add_subparsers(dest="command", help="Comando a executar")

    # Comando Auto
    cmd_auto = subparsers.add_parser("auto", help="Executa busca automática nas 7 categorias canônicas")
    cmd_auto.add_argument("--period", choices=VALID_PERIODS, default="30d", help="Janela de tempo (padrão: 30d)")
    cmd_auto.add_argument("--limit-per-cat", type=int, default=3, help="Máximo de referências por categoria")
    cmd_auto.add_argument("--min-views", type=int, default=0, help="Filtro de views mínimas")
    cmd_auto.add_argument("--only-vertical", action="store_true", help="Apenas Shorts/Verticais")
    cmd_auto.add_argument("--json", action="store_true", help="Saída estrita em JSON")

    # Comando Search (Manual)
    cmd_search = subparsers.add_parser("search", help="Executa busca manual por palavra-chave")
    cmd_search.add_argument("query", type=str, help="Termo de pesquisa livre")
    cmd_search.add_argument("--period", choices=VALID_PERIODS, default="30d", help="Janela de tempo (padrão: 30d)")
    cmd_search.add_argument("--limit", type=int, default=10, help="Limite de resultados")
    cmd_search.add_argument("--min-views", type=int, default=0, help="Filtro de views mínimas")
    cmd_search.add_argument("--only-vertical", action="store_true", help="Apenas Shorts/Verticais")
    cmd_search.add_argument("--json", action="store_true", help="Saída estrita em JSON")

    # Comando Ranking
    cmd_rank = subparsers.add_parser("ranking", help="Exibe ranking persistido no SQLite")
    cmd_rank.add_argument("--order-by", choices=["score", "popularity", "popularidade", "opportunity", "oportunidade", "views", "engagement", "channel_ratio", "growth_velocity", "narrative", "recent"], default="score")
    cmd_rank.add_argument("--category", choices=CATEGORIES, default=None)
    cmd_rank.add_argument("--period", choices=VALID_PERIODS, default=None)
    cmd_rank.add_argument("--min-views", type=int, default=0)
    cmd_rank.add_argument("--limit", type=int, default=15)
    cmd_rank.add_argument("--only-vertical", action="store_true")
    cmd_rank.add_argument("--json", action="store_true")

    # Comando Opportunity
    cmd_opp = subparsers.add_parser("opportunity", help="Gera Ficha de Oportunidade em 7 pontos")
    cmd_opp.add_argument("target", type=str, help="URL ou ID do vídeo")
    cmd_opp.add_argument("--json", action="store_true")

    # Comando Stats
    cmd_stats = subparsers.add_parser("stats", help="Estatísticas globais do banco de dados")
    cmd_stats.add_argument("--json", action="store_true")

    args = parser.parse_args()
    engine = HybridSearchEngine()

    if args.command == "auto":
        res = engine.search_automatic(
            period=args.period,
            limit_per_category=args.limit_per_cat,
            min_views=args.min_views,
            only_vertical=args.only_vertical
        )
        if args.json:
            print(json.dumps(res, ensure_ascii=False, indent=2))
        else:
            print(f"\n=== PESQUISA AUTOMÁTICA CONCLUÍDA ({res['elapsed_seconds']}s) ===")
            print(f"Período: {res['period']} | Categorias: {len(res['categorias_pesquisadas'])}")
            print(f"Novos Inseridos: {res['total_novos_inseridos']} | Atualizados/Deduplicados: {res['total_atualizados_deduplicados']}")
            print(f"Total de Referências Únicas: {res['total_referencias_unicas']}\n")
            for cat, s in res["resumo_categorias"].items():
                print(f" - [{cat}]: {s.get('retornados', 0)} retornados (Novos: {s.get('novos', 0)})")

    elif args.command == "search":
        res = engine.search_manual(
            query=args.query,
            period=args.period,
            limit=args.limit,
            min_views=args.min_views,
            only_vertical=args.only_vertical
        )
        if args.json:
            print(json.dumps(res, ensure_ascii=False, indent=2))
        else:
            print(f"\n=== PESQUISA MANUAL: '{args.query}' ({res['elapsed_seconds']}s) ===")
            print(f"Período: {res['period']} | Encontrados: {res['total_retornados']} (Novos: {res['novos_inseridos']}, Atualizados: {res['atualizados_deduplicados']})\n")
            for idx, r in enumerate(res["results"], 1):
                print(f"{idx}. [{r.get('category')}] {r.get('title')} (ID: {r.get('video_id')})")
                print(f"   Canal: {r.get('channel')} | Views: {r.get('latest_views'):,} | Score: {r.get('latest_score')}/100")
                print(f"   URL: {r.get('url')}\n")

    elif args.command == "ranking":
        rank = engine.get_ranking(
            order_by=args.order_by,
            category=args.category,
            period=args.period,
            min_views=args.min_views,
            only_vertical=args.only_vertical,
            limit=args.limit
        )
        if args.json:
            print(json.dumps(rank, ensure_ascii=False, indent=2))
        else:
            print(f"\n=== RANKING DE REFERÊNCIAS (Ordenado por: {args.order_by.upper()}) ===")
            print(f"Total listado: {len(rank)}\n")
            for idx, r in enumerate(rank, 1):
                c_type = r.get('content_type', 'N/D')
                c_perf = r.get('classificacao_desempenho', 'N/D')
                orient = r.get('orientation_status', 'N/D')
                pop = r.get('popularity_score', 0.0)
                opp = r.get('opportunity_score', 0.0)
                views_val = f"{r['views']:,}" if r.get('views') is not None else "N/D"
                print(f"{idx:2d}. [Oportunidade: {opp}/100 | Popularidade: {pop}/100] [{c_perf}] [{r['categoria']} | {c_type}]")
                print(f"    Título: {r['titulo'][:65]}...")
                print(f"    Canal: {r['canal']} | Views: {views_val} | Engajamento: {r['engagement_rate']} | Views/Subs: {r['views_to_subs_ratio']}")
                print(f"    Orientação: {orient} | Velocidade: {r['growth_velocity_views_per_hour']} | ID: {r['video_id']}\n")

    elif args.command == "opportunity":
        ficha = engine.generate_opportunity_sheet(args.target)
        if args.json:
            print(json.dumps(ficha, ensure_ascii=False, indent=2))
        else:
            print(f"\n================ FICHA DE OPORTUNIDADE ================")
            print(f"ID: {ficha['id']} | URL: {ficha['url']}")
            print(f"Título: {ficha['titulo_original']}")
            print(f"Canal: {ficha['canal']}")
            print(f"Profundidade dos Dados: {ficha['nivel_profundidade_dados']}")
            print(f"Declaração Epistemológica: {ficha['declaracao_epistemologica']}\n")
            print(f"1. O QUE ACONTECE:\n   {ficha['ponto_1_o_que_acontece']}\n")
            p2 = ficha['ponto_2_categoria']
            print(f"2. CATEGORIA & TIPO DE CONTEÚDO:")
            print(f"   Categoria: {p2['categoria_atribuida']} (Confiança: {p2['confianca']})")
            print(f"   Tipo de Conteúdo: {p2['tipo_de_conteudo']} (Confiança: {p2['confianca_tipo']})")
            print(f"   Motivo da Classificação: {p2['motivo_tipo']}")
            if p2.get('alerta_editorial'):
                print(f"   ⚠️ {p2['alerta_editorial']}")
            print(f"   Palavras-chave: {p2['palavras_chave_detectadas']}\n")
            print(f"3. MÉTRICAS DISPONÍVEIS:")
            m_reais = ficha['ponto_3_metricas_disponiveis']['reais_confirmadas']
            m_est = ficha['ponto_3_metricas_disponiveis']['estimadas_calculadas']
            print(f"   - Fatos Reais: Views: {m_reais['visualizacoes']:,} | Likes: {m_reais['curtidas']} | Comentários: {m_reais['comentarios']}")
            print(f"   - Estimativas: Score: {m_est['score_desempenho_relativo']}/100 | Desempenho: {m_est['classificacao_desempenho']}")
            print(f"   - Velocidade Real Observada: {m_est['velocidade_crescimento_real_vph']}")
            print(f"   - Dados Ausentes: {ficha['ponto_3_metricas_disponiveis']['dados_ausentes_na_fonte']}\n")
            print(f"4. DESEMPENHO RELATIVO:\n   {ficha['ponto_4_desempenho_relativo']}\n")
            print(f"5. ELEMENTOS DE CURIOSIDADE:")
            for elem in ficha['ponto_5_elementos_curiosidade']:
                print(f"   - {elem}")
            p6 = ficha['ponto_6_potencial_corte_vertical']
            print(f"\n6. POTENCIAL PARA CORTE VERTICAL: [{p6['classificacao_desempenho']}]")
            lay = p6['layout_sugerido']
            print(f"   Layout: {lay['tipo_layout']} ({lay['proporcao']})")
            print(f"   Estrutura: {lay['estrutura']}")
            print(f"   Justificativa: {lay['justificativa']}")
            print(f"   Gancho Frame 0: {p6['gancho_visual_frame_zero']}")
            print(f"   Desfecho/Clímax: {p6['desfecho_climax']}\n")
            print(f"7. INFORMAÇÕES A VERIFICAR ANTES DA PRODUÇÃO:")
            for info in ficha['ponto_7_informacoes_a_verificar']:
                print(f"   [ ] {info}")
            print(f"=======================================================\n")

    elif args.command == "stats":
        st = engine.db.get_stats()
        if args.json:
            print(json.dumps(st, ensure_ascii=False, indent=2))
        else:
            print("\n=== ESTATÍSTICAS DA BASE DE REFERÊNCIAS (SQLite) ===")
            print(f"Total de Referências Únicas: {st['total_referencias_unicas']}")
            print(f"Total de Snapshots Históricos: {st['total_snapshots_historicos']}")
            print(f"Arquivo do Banco: {st['banco_path']}")
            print("Distribuição por Categoria:")
            for cat, cnt in st["distribuicao_por_categoria"].items():
                print(f"  - {cat}: {cnt}")
            print()
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
