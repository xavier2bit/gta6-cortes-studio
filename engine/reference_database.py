"""
GTA VI VIRAL RESEARCH LAB — Banco de Dados de Referências (SQLite)
Localização: engine/reference_database.py

Gerencia a persistência relacional do laboratório em SQLite (embutido no Python, zero dependência externa):
- Tabela `references_meta`: Registro único de cada vídeo pelo ID do YouTube, deduplicação e metadados.
- Tabela `metrics_snapshots`: Histórico cronológico de métricas (snapshots) para medir velocidade real de crescimento.
"""

import os
import sys
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple, Union

ROOT = Path(__file__).resolve().parent.parent
DB_DIR = ROOT / "data" / "research_lab"
DB_PATH = DB_DIR / "references.db"


class ReferenceDatabase:
    """Gerenciador do banco de dados SQLite para o GTA VI Viral Research Lab."""

    def __init__(self, db_path: Optional[Union[Path, str]] = None):
        self.db_path = Path(db_path) if db_path else DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.init_db()

    def _get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        return conn

    def init_db(self):
        """Inicializa as tabelas e índices relacionais."""
        with self._get_connection() as conn:
            cursor = conn.cursor()

            # 1. Tabela Principal de Referências (registro único por ID)
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS references_meta (
                video_id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                channel TEXT,
                channel_id TEXT,
                channel_subs INTEGER,
                upload_date TEXT,
                timestamp_utc INTEGER,
                duration_seconds REAL,
                category TEXT NOT NULL,
                content_type TEXT DEFAULT 'Tipo não identificado',
                is_gta6_relevant BOOLEAN DEFAULT 1,
                source_query TEXT,
                search_mode TEXT,
                is_vertical BOOLEAN,
                orientation_status TEXT DEFAULT 'desconhecido',
                youtube_short_signal BOOLEAN DEFAULT 0,
                youtube_short_status TEXT DEFAULT 'desconhecido',
                width INTEGER,
                height INTEGER,
                popularity_score REAL DEFAULT 0.0,
                opportunity_score REAL DEFAULT 0.0,
                thumbnail_url TEXT,
                captions_available BOOLEAN DEFAULT 0,
                raw_json TEXT,
                first_discovered_at TEXT NOT NULL,
                last_updated_at TEXT NOT NULL,
                editorial_status TEXT DEFAULT 'PENDING',
                latest_score REAL DEFAULT 0.0,
                latest_views INTEGER,
                latest_likes INTEGER,
                latest_comments INTEGER,
                latest_engagement_rate REAL,
                latest_narrative_score REAL,
                performance_classification TEXT DEFAULT 'Baixo desempenho observado'
            )
            """)

            # Migração dinâmica de colunas para bancos existentes
            cursor.execute("PRAGMA table_info(references_meta)")
            existing_cols = [row["name"] for row in cursor.fetchall()]
            if "content_type" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN content_type TEXT DEFAULT 'Tipo não identificado'")
            if "is_gta6_relevant" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN is_gta6_relevant BOOLEAN DEFAULT 1")
            if "orientation_status" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN orientation_status TEXT DEFAULT 'FORMATO_DESCONHECIDO'")
            if "width" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN width INTEGER")
            if "height" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN height INTEGER")
            if "popularity_score" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN popularity_score REAL DEFAULT 0.0")
            if "opportunity_score" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN opportunity_score REAL DEFAULT 0.0")
            if "performance_classification" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN performance_classification TEXT DEFAULT 'Baixo desempenho observado'")
            if "youtube_short_signal" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN youtube_short_signal BOOLEAN DEFAULT 0")
            if "youtube_short_status" not in existing_cols:
                cursor.execute("ALTER TABLE references_meta ADD COLUMN youtube_short_status TEXT DEFAULT 'desconhecido'")

            # 2. Tabela de Snapshots Históricos (não sobrescreve o passado)
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS metrics_snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                video_id TEXT NOT NULL,
                collected_at TEXT NOT NULL,
                timestamp_utc INTEGER NOT NULL,
                view_count INTEGER,
                like_count INTEGER,
                comment_count INTEGER,
                views_per_hour REAL,
                engagement_rate REAL,
                views_to_subs_ratio REAL,
                score_composite REAL,
                FOREIGN KEY (video_id) REFERENCES references_meta(video_id)
            )
            """)

            # 3. Índices de Otimização
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_refs_category ON references_meta(category);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_refs_score ON references_meta(latest_score);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_refs_views ON references_meta(latest_views);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_refs_popularity ON references_meta(popularity_score);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_refs_opportunity ON references_meta(opportunity_score);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_refs_discovered ON references_meta(first_discovered_at);")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_snapshots_vid ON metrics_snapshots(video_id, timestamp_utc);")
            
            conn.commit()

    def upsert_reference(self,
                         norm_meta: Dict[str, Any],
                         scoring_res: Dict[str, Any],
                         source_query: str,
                         search_mode: str = "MANUAL",
                         is_vertical: Optional[bool] = None) -> Tuple[bool, str]:
        """
        Insere ou atualiza uma referência no banco e adiciona um snapshot histórico.
        Retorna (is_new, video_id).
        """
        video_id = norm_meta["id"]
        now_iso = datetime.now(timezone.utc).isoformat()
        now_ts = int(datetime.now(timezone.utc).timestamp())

        reais = norm_meta.get("metricas_reais", {})
        est = scoring_res.get("estimativas_calculadas", {})

        views = reais.get("view_count")
        likes = reais.get("like_count")
        comments = reais.get("comment_count")
        score = est.get("viral_composite_score", 0.0)
        popularity_score = est.get("popularity_score") or (score if score else 0.0)
        opportunity_score = est.get("opportunity_score") or (score if score else 0.0)

        # 5 Campos canônicos de orientação e Shorts (Fase 1.2.1)
        is_vert_val = norm_meta.get("is_vertical") if "is_vertical" in norm_meta else is_vertical
        if is_vert_val is True:
            is_vertical_db = 1
        elif is_vert_val is False:
            is_vertical_db = 0
        else:
            is_vertical_db = None

        orientation_status = norm_meta.get("orientation_status") or ("vertical" if is_vert_val is True else ("horizontal" if is_vert_val is False else "desconhecido"))
        youtube_short_signal = 1 if norm_meta.get("youtube_short_signal") else 0
        youtube_short_status = norm_meta.get("youtube_short_status") or "desconhecido"
        dur_sec = reais.get("duration_seconds") if reais.get("duration_seconds") is not None else norm_meta.get("duration_seconds", 0.0)

        width = norm_meta.get("width")
        height = norm_meta.get("height")
        eng_rate = est.get("observable_engagement_rate")
        narrative_score = est.get("narrative_potential_score", 0.0)

        content_type = norm_meta.get("content_type", "Tipo não identificado")
        is_relevant = 1 if norm_meta.get("is_gta6_relevant", True) else 0

        with self._get_connection() as conn:
            cursor = conn.cursor()

            # Verifica se já existe
            cursor.execute("SELECT video_id, first_discovered_at FROM references_meta WHERE video_id = ?", (video_id,))
            existing = cursor.fetchone()

            is_new = existing is None
            first_discovered = existing["first_discovered_at"] if existing else now_iso

            # Grava/Atualiza registro canônico
            perf_class = est.get("classificacao_desempenho") or scoring_res.get("classificacao_desempenho", "Baixo desempenho observado")
            cursor.execute("""
            INSERT INTO references_meta (
                video_id, url, title, description, channel, channel_id, channel_subs,
                upload_date, timestamp_utc, duration_seconds, category, content_type,
                is_gta6_relevant, source_query, search_mode, is_vertical, orientation_status,
                youtube_short_signal, youtube_short_status,
                width, height, popularity_score, opportunity_score, performance_classification, thumbnail_url,
                captions_available, raw_json, first_discovered_at, last_updated_at, latest_score,
                latest_views, latest_likes, latest_comments, latest_engagement_rate, latest_narrative_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(video_id) DO UPDATE SET
                title = excluded.title,
                description = excluded.description,
                channel = excluded.channel,
                channel_subs = excluded.channel_subs,
                category = excluded.category,
                content_type = excluded.content_type,
                is_gta6_relevant = excluded.is_gta6_relevant,
                duration_seconds = excluded.duration_seconds,
                is_vertical = excluded.is_vertical,
                orientation_status = excluded.orientation_status,
                youtube_short_signal = excluded.youtube_short_signal,
                youtube_short_status = excluded.youtube_short_status,
                width = excluded.width,
                height = excluded.height,
                popularity_score = excluded.popularity_score,
                opportunity_score = excluded.opportunity_score,
                performance_classification = excluded.performance_classification,
                last_updated_at = excluded.last_updated_at,
                latest_score = excluded.latest_score,
                latest_views = excluded.latest_views,
                latest_likes = excluded.latest_likes,
                latest_comments = excluded.latest_comments,
                latest_engagement_rate = excluded.latest_engagement_rate,
                latest_narrative_score = excluded.latest_narrative_score
            """, (
                video_id,
                norm_meta.get("url"),
                norm_meta.get("title", ""),
                norm_meta.get("description", ""),
                norm_meta.get("uploader", "Desconhecido"),
                norm_meta.get("uploader_id"),
                norm_meta.get("channel_follower_count"),
                reais.get("upload_date"),
                reais.get("timestamp_utc"),
                dur_sec,
                norm_meta.get("category", "GTA VI Chaos"),
                content_type,
                is_relevant,
                source_query,
                search_mode,
                is_vertical_db,
                orientation_status,
                youtube_short_signal,
                youtube_short_status,
                width,
                height,
                popularity_score,
                opportunity_score,
                perf_class,
                norm_meta.get("thumbnail_url"),
                1 if norm_meta.get("captions_available") else 0,
                json.dumps(norm_meta, ensure_ascii=False),
                first_discovered,
                now_iso,
                score,
                views,
                likes,
                comments,
                eng_rate,
                narrative_score
            ))

            # Adiciona snapshot cronológico (se passou pelo menos 5 minutos do último snapshot)
            cursor.execute("""
            SELECT timestamp_utc FROM metrics_snapshots
            WHERE video_id = ? ORDER BY timestamp_utc DESC LIMIT 1
            """, (video_id,))
            last_snap = cursor.fetchone()

            if not last_snap or (now_ts - last_snap["timestamp_utc"] >= 300):
                cursor.execute("""
                INSERT INTO metrics_snapshots (
                    video_id, collected_at, timestamp_utc, view_count, like_count,
                    comment_count, views_per_hour, engagement_rate, views_to_subs_ratio, score_composite
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    video_id,
                    now_iso,
                    now_ts,
                    views,
                    likes,
                    comments,
                    est.get("views_per_hour_total"),
                    eng_rate,
                    est.get("views_to_subscribers_ratio"),
                    score
                ))

            conn.commit()

        return is_new, video_id

    def get_reference(self, video_id: str) -> Optional[Dict[str, Any]]:
        """Recupera uma referência completa com seus snapshots."""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM references_meta WHERE video_id = ?", (video_id,))
            row = cursor.fetchone()
            if not row:
                return None

            ref = dict(row)
            if "is_vertical" in ref:
                ref["is_vertical"] = True if ref["is_vertical"] == 1 else (False if ref["is_vertical"] == 0 else None)
            if "youtube_short_signal" in ref:
                ref["youtube_short_signal"] = bool(ref["youtube_short_signal"])

            # Carrega snapshots
            cursor.execute("""
            SELECT * FROM metrics_snapshots WHERE video_id = ? ORDER BY timestamp_utc ASC
            """, (video_id,))
            snaps = [dict(r) for r in cursor.fetchall()]
            ref["snapshots"] = snaps
            vel_metrics = self.compute_velocity_metrics(snaps)
            ref["velocity_metrics"] = vel_metrics
            ref["growth_velocity_views_per_hour"] = vel_metrics.get("views_por_hora_entre_coletas")
            return ref

    def compute_velocity_metrics(self, snaps: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Calcula as métricas de velocidade cronológica entre snapshots (Regra 6 - Fase 1.1):
        - Variação absoluta de visualizações
        - Variação percentual
        - Views por hora entre duas coletas
        - Intervalo entre coletas (horas e minutos)
        """
        if len(snaps) < 2:
            return {
                "status_velocidade": "NÃO_DISPONÍVEL_COLETA_ÚNICA",
                "motivo": "Requer no mínimo 2 coletas com intervalo temporal para cálculo real de velocidade. Não é permitida inferência a partir de coleta única.",
                "total_snapshots": len(snaps),
                "variacao_absoluta_views": None,
                "variacao_percentual": None,
                "views_por_hora_entre_coletas": None,
                "intervalo_entre_coletas_horas": None,
                "intervalo_entre_coletas_minutos": None
            }

        first, last = snaps[0], snaps[-1]
        delta_sec = max(0, last["timestamp_utc"] - first["timestamp_utc"])
        delta_hours = delta_sec / 3600.0

        if delta_hours < 0.05: # Menos de 3 minutos
            return {
                "status_velocidade": "INTERVALO_MUITO_CURTO",
                "motivo": f"Intervalo de {round(delta_sec/60.0, 1)} min insuficiente para amostragem estatística estável.",
                "total_snapshots": len(snaps),
                "variacao_absoluta_views": None,
                "variacao_percentual": None,
                "views_por_hora_entre_coletas": None,
                "intervalo_entre_coletas_horas": round(delta_hours, 2),
                "intervalo_entre_coletas_minutos": round(delta_sec / 60.0, 1)
            }

        v_first = first.get("view_count") or 0
        v_last = last.get("view_count") or 0
        v_diff = max(0, v_last - v_first)
        pct_diff = round((v_diff / v_first) * 100.0, 2) if v_first > 0 else None
        vph = round(v_diff / delta_hours, 2)

        return {
            "status_velocidade": "CONFIRMADA_POR_SNAPSHOTS",
            "total_snapshots": len(snaps),
            "variacao_absoluta_views": v_diff,
            "variacao_percentual": pct_diff,
            "views_por_hora_entre_coletas": vph,
            "intervalo_entre_coletas_horas": round(delta_hours, 2),
            "intervalo_entre_coletas_minutos": round(delta_sec / 60.0, 1),
            "primeira_coleta_utc": first.get("collected_at"),
            "ultima_coleta_utc": last.get("collected_at")
        }

    def _compute_velocity_from_snaps(self, snaps: List[Dict[str, Any]]) -> Optional[float]:
        """Calcula a velocidade real observada (delta views / horas) entre coletas."""
        metrics = self.compute_velocity_metrics(snaps)
        return metrics.get("views_por_hora_entre_coletas")

    def query_ranking(self,
                      order_by: str = "score",
                      category: Optional[str] = None,
                      period: Optional[str] = None,
                      min_views: int = 0,
                      limit: int = 50) -> List[Dict[str, Any]]:
        """
        Executa consultas e ranqueamentos ordenados por métricas reais ou scores.
        Opções de order_by: 'score', 'views', 'engagement', 'channel_ratio', 'growth_velocity', 'narrative'
        """
        # Mapeamento estrito de ordenação
        order_clauses = {
            "score": "latest_score DESC",
            "popularity": "popularity_score DESC, latest_views DESC",
            "popularidade": "popularity_score DESC, latest_views DESC",
            "opportunity": "opportunity_score DESC, latest_score DESC",
            "oportunidade": "opportunity_score DESC, latest_score DESC",
            "views": "latest_views DESC",
            "engagement": "latest_engagement_rate DESC",
            "channel_ratio": "(CAST(latest_views AS REAL) / NULLIF(channel_subs, 0)) DESC",
            "narrative": "latest_narrative_score DESC",
            "recent": "timestamp_utc DESC"
        }
        order_sql = order_clauses.get(order_by, "latest_score DESC")

        clauses = []
        params = []

        if category:
            clauses.append("category = ?")
            params.append(category)

        if min_views > 0:
            clauses.append("latest_views >= ?")
            params.append(min_views)

        # Filtro de Período (calculado a partir de timestamp_utc)
        if period and period != "all":
            now_ts = int(datetime.now(timezone.utc).timestamp())
            period_seconds = {
                "24h": 24 * 3600,
                "7d": 7 * 24 * 3600,
                "30d": 30 * 24 * 3600,
                "90d": 90 * 24 * 3600
            }.get(period, 30 * 24 * 3600)

            min_timestamp = now_ts - period_seconds
            clauses.append("(timestamp_utc >= ? OR timestamp_utc IS NULL)")
            params.append(min_timestamp)

        where_sql = ("WHERE " + " AND ".join(clauses)) if clauses else ""
        query = f"SELECT * FROM references_meta {where_sql} ORDER BY {order_sql} LIMIT ?"
        params.append(limit)

        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(query, tuple(params))
            rows = cursor.fetchall()

            results = []
            for r in rows:
                item = dict(r)
                # Anexa velocidade de crescimento se houver snapshots
                cursor.execute("""
                SELECT timestamp_utc, view_count FROM metrics_snapshots WHERE video_id = ? ORDER BY timestamp_utc ASC
                """, (item["video_id"],))
                snaps = [dict(s) for s in cursor.fetchall()]
                item["growth_velocity_views_per_hour"] = self._compute_velocity_from_snaps(snaps)
                results.append(item)

            # Caso a ordenação seja especificamente por velocidade de crescimento observada
            if order_by == "growth_velocity":
                results.sort(key=lambda x: (x.get("growth_velocity_views_per_hour") or 0.0), reverse=True)

            return results

    def get_views_distribution(self) -> Dict[str, Any]:
        """
        Calcula a distribuição estatística real de visualizações diretamente via SQL no SQLite (Fase 1.2).
        Critérios exatos solicitados:
        - Acima de 1 milhão (> 1.000.000)
        - 100 mil até 1 milhão (>= 100.000 e <= 1.000.000)
        - 10 mil até menos de 100 mil (>= 10.000 e < 100.000)
        - Abaixo de 10 mil (< 10.000 ou nulo)
        Garante reconciliação exata: a soma das faixas é matematicamente idêntica ao total de referências únicas.
        """
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
            SELECT
                COUNT(DISTINCT video_id) AS total_referencias,
                SUM(CASE WHEN latest_views > 1000000 THEN 1 ELSE 0 END) AS acima_1m,
                SUM(CASE WHEN latest_views >= 100000 AND latest_views <= 1000000 THEN 1 ELSE 0 END) AS de_100k_a_1m,
                SUM(CASE WHEN latest_views >= 10000 AND latest_views < 100000 THEN 1 ELSE 0 END) AS de_10k_a_menos_100k,
                SUM(CASE WHEN latest_views < 10000 OR latest_views IS NULL THEN 1 ELSE 0 END) AS abaixo_10k
            FROM references_meta
            """)
            row = cursor.fetchone()
            total = row["total_referencias"] or 0
            acima_1m = row["acima_1m"] or 0
            de_100k_a_1m = row["de_100k_a_1m"] or 0
            de_10k_a_100k = row["de_10k_a_menos_100k"] or 0
            abaixo_10k = row["abaixo_10k"] or 0

            soma = acima_1m + de_100k_a_1m + de_10k_a_100k + abaixo_10k
            reconciliado = (soma == total)

            return {
                "total_geral": total,
                "total_referencias_analisadas": total,
                "acima_1m": acima_1m,
                "de_100k_a_1m": de_100k_a_1m,
                "de_10k_a_menos_100k": de_10k_a_100k,
                "abaixo_10k": abaixo_10k,
                "soma_faixas": soma,
                "soma_das_faixas": soma,
                "reconciliacao_valida": reconciliado,
                "faixas_formatadas": {
                    "Acima de 1 milhão": acima_1m,
                    "100 mil até 1 milhão": de_100k_a_1m,
                    "10 mil até menos de 100 mil": de_10k_a_100k,
                    "Abaixo de 10 mil": abaixo_10k
                }
            }

    def get_stats(self) -> Dict[str, Any]:
        """Estatísticas globais da base de referências reconciliadas com SQLite."""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) AS total_refs FROM references_meta")
            total_refs = cursor.fetchone()["total_refs"]

            cursor.execute("SELECT COUNT(*) AS total_snaps FROM metrics_snapshots")
            total_snaps = cursor.fetchone()["total_snaps"]

            cursor.execute("SELECT category, COUNT(*) as count FROM references_meta GROUP BY category")
            by_category = {r["category"]: r["count"] for r in cursor.fetchall()}

            dist_views = self.get_views_distribution()

            return {
                "total_referencias_unicas": total_refs,
                "total_snapshots_historicos": total_snaps,
                "distribuicao_por_categoria": by_category,
                "distribuicao_visualizacoes": dist_views,
                "banco_path": str(self.db_path)
            }
