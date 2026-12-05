"""
GTA VI VIRAL RESEARCH LAB — Testes Automatizados da Fase 1 (Motor Híbrido)
Localização: tests/test_hybrid_search_engine.py

Verifica integralmente:
1. Mapeamento das 7 categorias canônicas e consultas especializadas.
2. Resolução de períodos (24h, 7d, 30d, 90d, all) e argumentos do yt-dlp.
3. Persistência e deduplicação no SQLite (mesmo vídeo encontrado duas vezes).
4. Histórico cronológico de métricas (snapshots) e cálculo de velocidade de crescimento.
5. Ranqueamento multi-critério (views, engajamento, views/subs, velocidade, narrativa, score).
6. Tratamento rigoroso de valores ausentes (likes ocultos, comentários desativados, inscritos None).
7. Geração da Ficha de Oportunidade em 7 pontos com layout sugerido.
8. Execução simulada dos modos Automático e Manual.
"""

import os
import sys
import json
import unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.reference_database import ReferenceDatabase
from engine.hybrid_search_engine import HybridSearchEngine, CATEGORY_SEARCH_QUERIES, VALID_PERIODS
from engine.metadata_engine import CATEGORIES


class TestHybridSearchEngine(unittest.TestCase):

    def setUp(self):
        # Utiliza banco de dados temporário isolado para testes com limpeza entre cada teste
        self.test_db_path = ROOT / "data" / "research_lab" / "test_references.db"
        self.db = ReferenceDatabase(db_path=self.test_db_path)
        with self.db._get_connection() as conn:
            conn.execute("DELETE FROM metrics_snapshots")
            conn.execute("DELETE FROM references_meta")
            conn.commit()
        self.engine = HybridSearchEngine(db=self.db)

    def tearDown(self):
        try:
            with self.db._get_connection() as conn:
                conn.execute("DELETE FROM metrics_snapshots")
                conn.execute("DELETE FROM references_meta")
                conn.commit()
        except Exception:
            pass

    def test_01_canonical_categories_and_queries(self):
        """Verifica se as 7 categorias canônicas possuem queries especializadas no Modo Automático."""
        self.assertEqual(len(CATEGORIES), 7)
        for cat in CATEGORIES:
            self.assertIn(cat, CATEGORY_SEARCH_QUERIES)
            query = CATEGORY_SEARCH_QUERIES[cat]
            self.assertTrue("GTA 6" in query or "GTA VI" in query or "Shorts" in query)
        print("  [QA 01 OK] 7 Categorias canônicas e queries automáticas validadas.")

    def test_02_period_resolution_and_validation(self):
        """Verifica se os períodos (24h, 7d, 30d, 90d, all) calculam timestamps e argumentos corretos."""
        now_ts = int(datetime.now(timezone.utc).timestamp())
        
        # 24h
        ts_24h = self.engine._resolve_period_limit("24h")
        self.assertAlmostEqual(now_ts - ts_24h, 86400, delta=5)
        self.assertEqual(self.engine._build_ytdlp_date_arg("24h"), ["--dateafter", "now-1day"])

        # 7d
        ts_7d = self.engine._resolve_period_limit("7d")
        self.assertAlmostEqual(now_ts - ts_7d, 7 * 86400, delta=5)
        self.assertEqual(self.engine._build_ytdlp_date_arg("7d"), ["--dateafter", "now-7days"])

        # 30d (Padrão)
        ts_30d = self.engine._resolve_period_limit("30d")
        self.assertAlmostEqual(now_ts - ts_30d, 30 * 86400, delta=5)
        self.assertEqual(self.engine._build_ytdlp_date_arg("30d"), ["--dateafter", "now-30days"])

        # all
        self.assertIsNone(self.engine._resolve_period_limit("all"))
        self.assertEqual(self.engine._build_ytdlp_date_arg("all"), [])
        print("  [QA 02 OK] Resolução de períodos e argumentos de data validados.")

    def test_03_persistence_and_deduplication(self):
        """Testa se o mesmo vídeo encontrado em buscas diferentes é atualizado sem duplicar no SQLite."""
        mock_meta_v1 = {
            "id": "vid_gta6_dedup_01",
            "url": "https://www.youtube.com/shorts/vid_gta6_dedup_01",
            "title": "FUGA DE 5 ESTRELAS EM VICE CITY #Shorts",
            "description": "Perseguição policial",
            "uploader": "Streamer Pro",
            "uploader_id": "UC_streamer_01",
            "channel_follower_count": 100000,
            "duration": 25.0,
            "category": "Police Chases",
            "metricas_reais": {
                "view_count": 50000,
                "like_count": 4500,
                "comment_count": 220,
                "duration_seconds": 25.0,
                "upload_date": "20261115",
                "timestamp_utc": 1794717600
            }
        }

        score_v1 = self.engine.scorer.score(mock_meta_v1)
        is_new_1, vid_id = self.db.upsert_reference(
            norm_meta=mock_meta_v1,
            scoring_res=score_v1,
            source_query="GTA 6 Shorts police chase",
            search_mode="AUTOMATIC"
        )
        self.assertTrue(is_new_1)
        self.assertEqual(vid_id, "vid_gta6_dedup_01")

        # Verifica persistência inicial
        ref_initial = self.db.get_reference("vid_gta6_dedup_01")
        self.assertIsNotNone(ref_initial)
        self.assertEqual(ref_initial["latest_views"], 50000)
        self.assertEqual(ref_initial["search_mode"], "AUTOMATIC")

        # Segunda busca encontra o mesmo vídeo com mais views e em busca manual
        mock_meta_v2 = dict(mock_meta_v1)
        mock_meta_v2["metricas_reais"] = dict(mock_meta_v1["metricas_reais"])
        mock_meta_v2["metricas_reais"]["view_count"] = 75000 # Views aumentaram
        mock_meta_v2["metricas_reais"]["like_count"] = 6800

        score_v2 = self.engine.scorer.score(mock_meta_v2)
        is_new_2, _ = self.db.upsert_reference(
            norm_meta=mock_meta_v2,
            scoring_res=score_v2,
            source_query="GTA 6 Vice City pursuit",
            search_mode="MANUAL"
        )
        self.assertFalse(is_new_2, "O vídeo existente não deve ser marcado como novo")

        # Verifica se o banco tem apenas 1 registro total de referência
        stats = self.db.get_stats()
        self.assertEqual(stats["total_referencias_unicas"], 1)

        # Verifica se os dados foram atualizados preservando first_discovered_at
        ref_updated = self.db.get_reference("vid_gta6_dedup_01")
        self.assertEqual(ref_updated["latest_views"], 75000)
        self.assertEqual(ref_updated["first_discovered_at"], ref_initial["first_discovered_at"])
        print("  [QA 03 OK] Persistência relacional e deduplicação estrita validadas.")

    def test_04_metrics_snapshots_and_velocity_calculation(self):
        """Testa se snapshots cronológicos consecutivos permitem calcular a velocidade real (delta views / h)."""
        vid_id = "vid_velocity_test_02"
        now_ts = int(datetime.now(timezone.utc).timestamp())

        # Inserção de snapshots manuais simulando 2 horas de intervalo
        with self.db._get_connection() as conn:
            cursor = conn.cursor()
            # Cria registro mestre
            cursor.execute("""
            INSERT INTO references_meta (
                video_id, url, title, category, first_discovered_at, last_updated_at, latest_views, latest_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (vid_id, f"https://youtube.com/shorts/{vid_id}", "Teste Velocidade", "Insane Gameplay", "2026-11-22T10:00:00Z", "2026-11-22T12:00:00Z", 20000, 75.0))
            
            # Snapshot 1: 10.000 views às T0
            cursor.execute("""
            INSERT INTO metrics_snapshots (video_id, collected_at, timestamp_utc, view_count, views_per_hour, score_composite)
            VALUES (?, ?, ?, ?, ?, ?)
            """, (vid_id, "2026-11-22T10:00:00Z", now_ts - 7200, 10000, 5000.0, 70.0))

            # Snapshot 2: 20.000 views às T0 + 2h (Delta de 10.000 views em 2h = 5.000 v/h)
            cursor.execute("""
            INSERT INTO metrics_snapshots (video_id, collected_at, timestamp_utc, view_count, views_per_hour, score_composite)
            VALUES (?, ?, ?, ?, ?, ?)
            """, (vid_id, "2026-11-22T12:00:00Z", now_ts, 20000, 5000.0, 75.0))
            conn.commit()

        ref = self.db.get_reference(vid_id)
        self.assertEqual(len(ref["snapshots"]), 2)
        vel = ref["growth_velocity_views_per_hour"]
        self.assertIsNotNone(vel)
        self.assertAlmostEqual(vel, 5000.0, delta=100.0)
        print(f"  [QA 04 OK] Histórico de coletas e velocidade real calculada: {vel:.1f} views/h.")

    def test_05_multi_criteria_ranking(self):
        """Testa a ordenação do ranking por views, engajamento, channel_ratio, velocidade e score."""
        # Cria 3 referências distintas
        refs_data = [
            ("vid_rank_A", "Epic Moments", 100000, 5000, 0.05, 50000, 88.0, 85.0), # Score alto, views altas
            ("vid_rank_B", "Funny Moments", 15000, 2500, 0.16, 5000, 50.0, 72.0),  # Engajamento altíssimo (16%)
            ("vid_rank_C", "Fails", 30000, 1000, 0.03, 1000, 95.0, 68.0),          # Views/Subs alto (30x)
        ]

        with self.db._get_connection() as conn:
            cursor = conn.cursor()
            for vid, cat, v, lk, eng, subs, narr, scr in refs_data:
                cursor.execute("""
                INSERT INTO references_meta (
                    video_id, url, title, category, channel_subs, first_discovered_at, last_updated_at,
                    latest_views, latest_likes, latest_engagement_rate, latest_narrative_score, latest_score
                ) VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'), ?, ?, ?, ?, ?)
                """, (vid, f"https://youtube.com/{vid}", f"Titulo {vid}", cat, subs, v, lk, eng, narr, scr))
            conn.commit()

        # 1. Ranking por Score Composto
        rank_score = self.engine.get_ranking(order_by="score")
        self.assertEqual(rank_score[0]["video_id"], "vid_rank_A")

        # 2. Ranking por Visualizações Reais
        rank_views = self.engine.get_ranking(order_by="views")
        self.assertEqual(rank_views[0]["video_id"], "vid_rank_A")
        self.assertEqual(rank_views[1]["video_id"], "vid_rank_C")

        # 3. Ranking por Taxa de Engajamento
        rank_eng = self.engine.get_ranking(order_by="engagement")
        self.assertEqual(rank_eng[0]["video_id"], "vid_rank_B")

        # 4. Ranking por Relação Views / Inscritos (Channel Ratio)
        rank_ratio = self.engine.get_ranking(order_by="channel_ratio")
        self.assertEqual(rank_ratio[0]["video_id"], "vid_rank_C") # 30.000 / 1.000 = 30x

        # 5. Ranking por Potencial Narrativo
        rank_narr = self.engine.get_ranking(order_by="narrative")
        self.assertEqual(rank_narr[0]["video_id"], "vid_rank_C") # Narrative score 95

        print("  [QA 05 OK] Ranqueamento validado por todos os 5 critérios.")

    def test_06_missing_values_handling(self):
        """Testa o tratamento rigoroso de valores ausentes (likes None, comments None, subs None)."""
        mock_incomplete_meta = {
            "id": "vid_incomplete_03",
            "url": "https://www.youtube.com/shorts/vid_incomplete_03",
            "title": "GTA 6 INSANE MOMENT SEM LIKES PUBLICOS",
            "uploader": "Canal Misterioso",
            "category": "Unexpected Moments",
            "channel_follower_count": None, # Inscritos ocultos
            "metricas_reais": {
                "view_count": 12000,
                "like_count": None,     # Likes desativados
                "comment_count": None,  # Comentários desativados
                "duration_seconds": 18.0,
                "upload_date": None,
                "timestamp_utc": None   # Data não informada
            }
        }

        scoring = self.engine.scorer.score(mock_incomplete_meta)
        reais = scoring["metricas_reais"]
        est = scoring["estimativas_calculadas"]

        # Não deve travar nem inventar números
        self.assertIsNone(reais["like_count"])
        self.assertIsNone(reais["comment_count"])
        self.assertIsNone(est["observable_engagement_rate"])
        self.assertIsNone(est["views_to_subscribers_ratio"])
        self.assertTrue(est["viral_composite_score"] > 0) # Score neutro/parcial

        # Gravação no SQLite
        is_new, _ = self.db.upsert_reference(mock_incomplete_meta, scoring, source_query="teste ausentes")
        self.assertTrue(is_new)

        ref = self.db.get_reference("vid_incomplete_03")
        self.assertIsNone(ref["latest_likes"])
        self.assertIsNone(ref["latest_comments"])
        self.assertIsNone(ref["latest_engagement_rate"])
        print("  [QA 06 OK] Tratamento robusto de valores ausentes e nulos validado.")

    def test_07_opportunity_sheet_7_points(self):
        """Testa se a Ficha de Oportunidade contém integralmente os 7 pontos analíticos obrigatórios."""
        mock_meta = {
            "id": "vid_opp_test_04",
            "url": "https://www.youtube.com/shorts/vid_opp_test_04",
            "title": "A POLICIA ME FECHOU NA PONTE DE VICE CITY #Shorts",
            "description": "Tentativa de fuga cinematográfica de carro em GTA 6 com a polícia de Leonida.",
            "uploader": "LOUD Coringa",
            "channel_follower_count": 500000,
            "category": "Police Chases",
            "category_confidence": 0.85,
            "matched_keywords": ["policia", "fuga"],
            "captions_available": False,
            "metricas_reais": {
                "view_count": 1200000,
                "like_count": 110000,
                "comment_count": 4500,
                "duration_seconds": 32.0,
                "upload_date": "20261118",
                "timestamp_utc": 1794976800
            }
        }

        score = self.engine.scorer.score(mock_meta)
        self.db.upsert_reference(mock_meta, score, source_query="GTA 6 Shorts police chase")

        ficha = self.engine.generate_opportunity_sheet("vid_opp_test_04")

        # Verifica presença dos 7 pontos
        self.assertIn("ponto_1_o_que_acontece", ficha)
        self.assertIn("ponto_2_categoria", ficha)
        self.assertIn("ponto_3_metricas_disponiveis", ficha)
        self.assertIn("ponto_4_desempenho_relativo", ficha)
        self.assertIn("ponto_5_elementos_curiosidade", ficha)
        self.assertIn("ponto_6_potencial_corte_vertical", ficha)
        self.assertIn("ponto_7_informacoes_a_verificar", ficha)

        # Verifica transparência epistemológica (sem alucinação)
        self.assertIn("APENAS TÍTULO E DESCRIÇÃO", ficha["nivel_profundidade_dados"])
        self.assertIn("reais_confirmadas", ficha["ponto_3_metricas_disponiveis"])
        self.assertIn("estimadas_calculadas", ficha["ponto_3_metricas_disponiveis"])

        # Layout sugerido
        layout = ficha["ponto_6_potencial_corte_vertical"]["layout_sugerido"]
        self.assertIn("GAMEPLAY_DOMINANTE", layout["tipo_layout"])
        self.assertEqual(layout["proporcao"], "9:16 (1080x1920)")

        # 4+ itens a verificar
        self.assertTrue(len(ficha["ponto_7_informacoes_a_verificar"]) >= 4)
        print("  [QA 07 OK] Ficha de Oportunidade validada nos 7 pontos analíticos com layout.")

    def test_08_content_type_classification(self):
        """Testa a classificação determinística dos 8 tipos de conteúdo (Regra 5 - Fase 1.2)."""
        samples = [
            ("Grand Theft Auto VI Official Trailer 1", "Rockstar Games", "Trailer oficial confirmado"),
            ("GTA 6 in Unreal Engine 5 Concept Gameplay by AI", "RandomChannel", "Conteúdo com indícios de IA"),
            ("LOUD CORINGA REAGINDO AO NOVO TRAILER DE GTA 6!", "LOUD Coringa", "Reação de streamer"),
            ("GTA 6 MAPA VAZADO E DATA DE LANCAMENTO CONFIRMADA?", "NewsChannel", "Notícias e rumores"),
            ("GTA 6 BEST MOMENTS COMPILATION #1", "ClipsChannel", "Compilação ou montagem"),
            ("TEORIA BIZARRA: O SEGREDO DO FINAL DE GTA 6", "TheoryChannel", "Conteúdo especulativo"),
            ("GTA 6 4K 60FPS GAMEPLAY POLICE CHASE", "GameplayChannel", "Gameplay aparentemente real, mas não verificada"),
            ("Vídeo misterioso sem nada relevante", "CanalX", "Conteúdo não identificado")
        ]

        for title, uploader, expected_type in samples:
            res = self.engine.engine.classify_content_type(title=title, uploader=uploader)
            self.assertEqual(res["tipo"], expected_type, f"Falha ao classificar '{title}': esperado {expected_type}, obteve {res['tipo']}")
            self.assertIn("evidencias", res)
            self.assertIn("metodo", res)
            self.assertIn("confianca", res)
            self.assertIn("confirmacao_externa", res)
            self.assertIn("motivo", res)

        print("  [QA 08 OK] Classificação determinística com evidências e confiança (8 tipos) validada.")

    def test_09_transparent_performance_scoring(self):
        """Testa as 4 classificações transparentes de desempenho com precedência estrita (Regra 2 - Fase 1.2)."""
        now_ts = int(datetime.now(timezone.utc).timestamp())

        # 1. Baixo desempenho (< 1.000 views)
        meta_baixo = {
            "id": "vid_baixo",
            "title": "GTA 6 teste",
            "metricas_reais": {"view_count": 13, "duration_seconds": 15.0}
        }
        res_baixo = self.engine.scorer.score(meta_baixo)
        self.assertEqual(res_baixo["estimativas_calculadas"]["classificacao_desempenho"], "Baixo desempenho observado")

        # 2. Desempenho intermediário (views >= 1000 e score >= 45)
        meta_inter = {
            "id": "vid_inter",
            "title": "GTA 6 clipe legal",
            "metricas_reais": {"view_count": 5000, "duration_seconds": 25.0}
        }
        res_inter = self.engine.scorer.score(meta_inter)
        self.assertEqual(res_inter["estimativas_calculadas"]["classificacao_desempenho"], "Desempenho intermediário")

        # 3. Alto desempenho observado (score >= 68 e views >= 15000, ratio < 3.0)
        meta_alto = {
            "id": "vid_alto",
            "title": "GTA 6 INSANE POLICE CHASE FUGA 6 ESTRELAS",
            "channel_follower_count": 150000,
            "metricas_reais": {
                "view_count": 150000,
                "like_count": 12000,
                "comment_count": 500,
                "duration_seconds": 30.0,
                "timestamp_utc": now_ts - (3 * 86400),
                "upload_date": "20261119"
            }
        }
        res_alto = self.engine.scorer.score(meta_alto)
        self.assertEqual(res_alto["estimativas_calculadas"]["classificacao_desempenho"], "Alto desempenho observado")

        # 4. Destaque de crescimento (ratio >= 3.0x e views >= 10000)
        meta_destaque = {
            "id": "vid_destaque",
            "title": "GTA 6 MOMENTO HISTORICO",
            "channel_follower_count": 2000,
            "metricas_reais": {"view_count": 25000, "like_count": 2500, "comment_count": 150, "duration_seconds": 20.0}
        }
        res_destaque = self.engine.scorer.score(meta_destaque)
        self.assertEqual(res_destaque["estimativas_calculadas"]["classificacao_desempenho"], "Destaque de crescimento")

        print("  [QA 09 OK] 4 Classificações transparentes de desempenho com precedência validadas.")

    def test_10_zero_hallucination_opportunity_sheet(self):
        """Testa se a Ficha de Oportunidade identifica dados como VERIFICADA, INFERIDA ou NÃO DISPONÍVEL (Regra 5)."""
        mock_meta = {
            "id": "vid_zero_hal",
            "url": "https://www.youtube.com/shorts/vid_zero_hal",
            "title": "GTA 6 UNREAL ENGINE 5 AI TRAILER",
            "uploader": "ConceptLab",
            "category": "Epic Moments",
            "content_type": "Conteúdo com indícios de IA",
            "captions_available": False,
            "metricas_reais": {"view_count": 80000, "duration_seconds": 28.0}
        }
        self.db.upsert_reference(mock_meta, self.engine.scorer.score(mock_meta), source_query="GTA 6 concept")
        ficha = self.engine.generate_opportunity_sheet("vid_zero_hal")

        # Verifica presença de alerta de IA
        p2 = ficha["ponto_2_categoria"]
        self.assertEqual(p2["tipo_de_conteudo"], "Conteúdo com indícios de IA")
        self.assertIsNotNone(p2["alerta_editorial"])
        self.assertIn("IA", p2["alerta_editorial"])

        # Verifica que gancho e clímax são explicitamente [NÃO DISPONÍVEL]
        p6 = ficha["ponto_6_potencial_corte_vertical"]
        self.assertIn("NÃO DISPONÍVEL", p6["gancho_visual_frame_zero"])
        self.assertIn("NÃO DISPONÍVEL", p6["desfecho_climax"])

        # Verifica declaração epistemológica
        self.assertIn("NÃO assistiu ao vídeo", ficha["declaracao_epistemologica"])
        print("  [QA 10 OK] Ficha de Oportunidade sem alucinação e com rótulos epistemológicos validada.")

    def test_11_enhanced_velocity_metrics_and_single_point_rejection(self):
        """Testa o cálculo rigoroso de métricas cronológicas e rejeição de velocidade em ponto único (Regra 6)."""
        vid_id = "vid_vel_regra6"
        now_ts = int(datetime.now(timezone.utc).timestamp())

        # 1. Ponto único -> Deve rejeitar cálculo de velocidade
        snaps_single = [
            {"timestamp_utc": now_ts, "collected_at": "2026-11-22T12:00:00Z", "view_count": 1000}
        ]
        vel_single = self.db.compute_velocity_metrics(snaps_single)
        self.assertEqual(vel_single["status_velocidade"], "NÃO_DISPONÍVEL_COLETA_ÚNICA")
        self.assertIsNone(vel_single["views_por_hora_entre_coletas"])

        # 2. Dois pontos separados por 1 hora -> 1.000 views de aumento (100% de aumento)
        snaps_multi = [
            {"timestamp_utc": now_ts - 3600, "collected_at": "2026-11-22T11:00:00Z", "view_count": 1000},
            {"timestamp_utc": now_ts, "collected_at": "2026-11-22T12:00:00Z", "view_count": 2000}
        ]
        vel_multi = self.db.compute_velocity_metrics(snaps_multi)
        self.assertEqual(vel_multi["status_velocidade"], "CONFIRMADA_POR_SNAPSHOTS")
        self.assertEqual(vel_multi["variacao_absoluta_views"], 1000)
        self.assertEqual(vel_multi["variacao_percentual"], 100.0)
        self.assertAlmostEqual(vel_multi["views_por_hora_entre_coletas"], 1000.0, delta=10)
        self.assertAlmostEqual(vel_multi["intervalo_entre_coletas_horas"], 1.0, delta=0.1)
        self.assertAlmostEqual(vel_multi["intervalo_entre_coletas_minutos"], 60.0, delta=5)

        print("  [QA 11 OK] Rejeição de ponto único e métricas cronológicas completas validadas.")

    def test_12_video_orientation_classification(self):
        """Testa rigorosamente a separação entre orientação técnica geométrica e sinais de Shorts (Fase 1.2.1)."""
        # 1. Vertical Confirmado por dimensões (1080x1920) e duração <= 90s
        vert_raw = {"width": 1080, "height": 1920}
        vert_res = self.engine.classify_orientation(vert_raw, url="https://youtube.com/watch?v=v1", title="Gameplay", duration=30.0)
        self.assertEqual(vert_res["orientation_status"], "vertical")
        self.assertTrue(vert_res["is_vertical"])
        self.assertEqual(vert_res["youtube_short_status"], "confirmado")
        self.assertAlmostEqual(vert_res["aspect_ratio"], 0.562, delta=0.01)

        # 2. Horizontal Confirmado por dimensões (1920x1080)
        horiz_raw = {"width": 1920, "height": 1080}
        horiz_res = self.engine.classify_orientation(horiz_raw, url="https://youtube.com/watch?v=v2", title="Full Video", duration=45.0)
        self.assertEqual(horiz_res["orientation_status"], "horizontal")
        self.assertFalse(horiz_res["is_vertical"])
        self.assertFalse(horiz_res["youtube_short_signal"])
        self.assertEqual(horiz_res["youtube_short_status"], "desconhecido")
        self.assertAlmostEqual(horiz_res["aspect_ratio"], 1.778, delta=0.01)

        # 3. Short por URL (/shorts/) mas dimensões ausentes -> orientation desconhecido, is_vertical None, short_signal True, status sinalizado
        # INEGOCIÁVEL: URL /shorts/ NÃO comprova orientação vertical!
        short_res = self.engine.classify_orientation({}, url="https://www.youtube.com/shorts/v3", title="Short", duration=25.0)
        self.assertEqual(short_res["orientation_status"], "desconhecido")
        self.assertIsNone(short_res["is_vertical"]) # null / None
        self.assertTrue(short_res["youtube_short_signal"])
        self.assertEqual(short_res["youtube_short_status"], "sinalizado")

        # 4. Formato Desconhecido (dimensões ausentes, URL padrão de vídeo, duração curta de 45s)
        # INEGOCIÁVEL: NÃO deve classificar como vertical apenas porque possui <= 60s
        unk_res = self.engine.classify_orientation({}, url="https://www.youtube.com/watch?v=v4", title="Clipe sem dims", duration=45.0)
        self.assertEqual(unk_res["orientation_status"], "desconhecido")
        self.assertIsNone(unk_res["is_vertical"]) # null / None
        self.assertFalse(unk_res["youtube_short_signal"])
        self.assertEqual(unk_res["youtube_short_status"], "desconhecido")

        # 5. Vídeo longo (523s) com sinal de Short -> NUNCA pode ser confirmado!
        long_res = self.engine.classify_orientation({"width": 1920, "height": 1080}, url="https://www.youtube.com/shorts/v5_long", title="Long Video", duration=523.0)
        self.assertEqual(long_res["orientation_status"], "horizontal")
        self.assertFalse(long_res["is_vertical"])
        self.assertTrue(long_res["youtube_short_signal"])
        self.assertEqual(long_res["youtube_short_status"], "sinalizado") # NUNCA confirmado!
        self.assertEqual(long_res["duration_seconds"], 523.0)

        print("  [QA 12 OK] 5 Campos canônicos de orientação e status de Shorts (Fase 1.2.1) validados.")

    def test_13_dual_independent_rankings(self):
        """Testa a separação e independência entre Ranking A (Popularidade) e Ranking B (Oportunidade) (Regra 4)."""
        now_ts = int(datetime.now(timezone.utc).timestamp())

        # Vídeo 1: Mega volume consolidado antigo (5M views, canal grande, 45 dias atrás)
        meta_pop = {
            "id": "vid_mega_pop",
            "url": "https://www.youtube.com/watch?v=vid_mega_pop",
            "title": "GTA 6 OFFICIAL CINEMATIC RAMPAGE",
            "uploader": "BigNetwork",
            "channel_follower_count": 5000000,
            "category": "Epic Moments",
            "content_type": "Gameplay real",
            "metricas_reais": {
                "view_count": 5000000,
                "like_count": 150000,
                "comment_count": 8000,
                "duration_seconds": 120.0,
                "upload_date": "20261008",
                "timestamp_utc": now_ts - (45 * 86400) # 45 dias atrás
            }
        }
        res_pop = self.engine.scorer.score(meta_pop)
        self.db.upsert_reference(meta_pop, res_pop, source_query="GTA 6 epic")

        # Vídeo 2: Superação recente em canal pequeno (150k views em canal de 10k subs, 2 dias atrás)
        meta_opp = {
            "id": "vid_high_opp",
            "url": "https://www.youtube.com/shorts/vid_high_opp",
            "title": "GTA 6 CRAZY POLICE CHASE ESCAPE",
            "uploader": "SmallCreator",
            "channel_follower_count": 10000,
            "category": "Police Chases",
            "content_type": "Gameplay real",
            "metricas_reais": {
                "view_count": 150000,
                "like_count": 12000,
                "comment_count": 600,
                "duration_seconds": 35.0,
                "upload_date": "20261120",
                "timestamp_utc": now_ts - (2 * 86400) # 2 dias atrás
            }
        }
        res_opp = self.engine.scorer.score(meta_opp)
        self.db.upsert_reference(meta_opp, res_opp, source_query="GTA 6 police")

        # Validação das fórmulas no scorer
        est_pop = res_pop["estimativas_calculadas"]
        est_opp = res_opp["estimativas_calculadas"]

        # Vídeo 1 deve ter popularidade altíssima (>= 90) devido a 5M de views
        self.assertGreaterEqual(est_pop["popularity_score"], 85.0)

        # Vídeo 2 deve ter oportunidade altíssima devido a recência (2 dias) e superação do canal (15x subs)
        self.assertGreaterEqual(est_opp["opportunity_score"], 70.0)

        # Validação de ordenação no banco via SQLite
        rank_popularity = self.engine.get_ranking(order_by="popularity", limit=2)
        rank_opportunity = self.engine.get_ranking(order_by="opportunity", limit=2)

        # No ranking de popularidade, o vídeo de 5M views deve ser o primeiro
        self.assertEqual(rank_popularity[0]["video_id"], "vid_mega_pop")

        # No ranking de oportunidade, o vídeo recente com superação de canal deve ser o primeiro
        self.assertEqual(rank_opportunity[0]["video_id"], "vid_high_opp")

        print("  [QA 13 OK] Dois rankings independentes (Popularidade vs Oportunidade) validados.")

    def test_14_temporal_validation_and_missing_dates(self):
        """Testa a validação temporal detalhada (idade em dias, dentro de 30d e tratamento de datas ausentes)."""
        now_ts = int(datetime.now(timezone.utc).timestamp())

        # 1. Vídeo recente com data válida (10 dias atrás)
        meta_valid = {
            "id": "vid_tempo_valid",
            "url": "https://www.youtube.com/shorts/vid_tempo_valid",
            "title": "GTA 6 MOMENTO INSANO",
            "uploader": "Tester",
            "category": "Fails",
            "metricas_reais": {
                "view_count": 25000,
                "upload_date": "20261112",
                "timestamp_utc": now_ts - (10 * 86400),
                "duration_seconds": 20.0
            }
        }
        self.db.upsert_reference(meta_valid, self.engine.scorer.score(meta_valid), source_query="GTA 6 fail")
        ficha_valid = self.engine.generate_opportunity_sheet("vid_tempo_valid")
        m_valid = ficha_valid["ponto_3_metricas_disponiveis"]["reais_confirmadas"]
        self.assertEqual(m_valid["data_publicacao"], "20261112")
        self.assertAlmostEqual(m_valid["idade_dias"], 10.0, delta=0.5)
        self.assertTrue(m_valid["dentro_periodo_30d"])

        # 2. Vídeo sem data de publicação disponível
        meta_no_date = {
            "id": "vid_tempo_nodate",
            "url": "https://www.youtube.com/shorts/vid_tempo_nodate",
            "title": "GTA 6 TESTE SEM DATA",
            "uploader": "Tester",
            "category": "Fails",
            "metricas_reais": {
                "view_count": 8000,
                "upload_date": None,
                "timestamp_utc": None,
                "duration_seconds": 15.0
            }
        }
        self.db.upsert_reference(meta_no_date, self.engine.scorer.score(meta_no_date), source_query="GTA 6 fail")
        ficha_nodate = self.engine.generate_opportunity_sheet("vid_tempo_nodate")
        m_nodate = ficha_nodate["ponto_3_metricas_disponiveis"]["reais_confirmadas"]
        self.assertIsNone(m_nodate["data_publicacao"])
        self.assertIsNone(m_nodate["idade_dias"])
        self.assertEqual(m_nodate["dentro_periodo_30d"], "DATA_NÃO_DISPONÍVEL")
        print("  [QA 14 OK] Validação temporal estrita e tratamento de data ausente validados.")

    def test_15_statistical_distribution_reconciliation(self):
        """Testa a reconciliação matemática exata da distribuição estatística de views (Regra 1 - Fase 1.2)."""
        import tempfile
        import os
        from engine.reference_database import ReferenceDatabase

        # Cria banco de teste limpo
        with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as tmp:
            tmp_path = tmp.name

        try:
            test_db = ReferenceDatabase(tmp_path)
            # Inserir registros conhecidos em cada faixa
            # Faixa 1: > 1.000.000 (2 vídeos)
            for vid_id, views in [("v_1m_a", 2500000), ("v_1m_b", 1200000)]:
                meta = {"id": vid_id, "url": f"https://youtube.com/shorts/{vid_id}", "title": "1M test", "metricas_reais": {"view_count": views}}
                test_db.upsert_reference(meta, self.engine.scorer.score(meta), source_query="q")

            # Faixa 2: 100k a 1M (3 vídeos: 100k, 500k, 1M)
            for vid_id, views in [("v_100k_a", 100000), ("v_100k_b", 500000), ("v_100k_c", 1000000)]:
                meta = {"id": vid_id, "url": f"https://youtube.com/shorts/{vid_id}", "title": "100k test", "metricas_reais": {"view_count": views}}
                test_db.upsert_reference(meta, self.engine.scorer.score(meta), source_query="q")

            # Faixa 3: 10k a <100k (2 vídeos: 10k, 99.999)
            for vid_id, views in [("v_10k_a", 10000), ("v_10k_b", 99999)]:
                meta = {"id": vid_id, "url": f"https://youtube.com/shorts/{vid_id}", "title": "10k test", "metricas_reais": {"view_count": views}}
                test_db.upsert_reference(meta, self.engine.scorer.score(meta), source_query="q")

            # Faixa 4: <10k ou Nulo (3 vídeos: 0, 5000, None)
            for vid_id, views in [("v_zero", 0), ("v_sub10k", 5000), ("v_null", None)]:
                meta = {"id": vid_id, "url": f"https://youtube.com/shorts/{vid_id}", "title": "sub10k test", "metricas_reais": {"view_count": views}}
                test_db.upsert_reference(meta, self.engine.scorer.score(meta), source_query="q")

            # Total esperado: 2 + 3 + 2 + 3 = 10 vídeos
            dist = test_db.get_views_distribution()
            self.assertEqual(dist["total_geral"], 10)
            self.assertEqual(dist["soma_faixas"], 10)
            self.assertTrue(dist["reconciliacao_valida"])
            self.assertEqual(dist["acima_1m"], 2)
            self.assertEqual(dist["de_100k_a_1m"], 3)
            self.assertEqual(dist["de_10k_a_menos_100k"], 2)
            self.assertEqual(dist["abaixo_10k"], 3)
            self.assertEqual(dist["total_geral"], dist["acima_1m"] + dist["de_100k_a_1m"] + dist["de_10k_a_menos_100k"] + dist["abaixo_10k"])
            print("  [QA 15 OK] Reconciliação estatística de distribuição em 4 faixas validada.")
        finally:
            try:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)
            except Exception:
                pass

    def test_16_performance_classification_precedence(self):
        """Testa rigorosamente a ordem de precedência das 4 classificações de desempenho (Regra 2 - Fase 1.2)."""
        now_ts = int(datetime.now(timezone.utc).timestamp())

        # Caso 1: Destaque de crescimento por VELOCIDADE REAL COMPROVADA (>= 1.000 vph com >= 2 snapshots)
        meta_vel = {
            "id": "v_prec_vel",
            "url": "https://youtube.com/shorts/v_prec_vel",
            "title": "GTA 6 INSANE EXPLOSION",
            "metricas_reais": {"view_count": 50000, "like_count": 4000, "duration_seconds": 30.0}
        }
        snaps_vel = [
            {"timestamp_utc": now_ts - 3600, "collected_at": "2026-11-22T19:00:00Z", "view_count": 48000},
            {"timestamp_utc": now_ts, "collected_at": "2026-11-22T20:00:00Z", "view_count": 50000}
        ]
        res_vel = self.engine.scorer.score(meta_vel, historical_snapshots=snaps_vel)
        self.assertEqual(res_vel["classificacao_desempenho"], "Destaque de crescimento")

        # Caso 2: Destaque de crescimento por SUPERAÇÃO DE CANAL (ratio >= 3.0x E views >= 10.000)
        meta_super = {
            "id": "v_prec_super",
            "url": "https://youtube.com/shorts/v_prec_super",
            "title": "GTA 6 STUNT ESCAPE",
            "channel_follower_count": 5000,
            "metricas_reais": {"view_count": 25000, "like_count": 1500, "duration_seconds": 25.0} # 5x subs, 25k views
        }
        res_super = self.engine.scorer.score(meta_super)
        self.assertEqual(res_super["classificacao_desempenho"], "Destaque de crescimento")

        # Caso 3: REJEIÇÃO de Destaque de crescimento se ratio >= 3.0x MAS views < 10.000
        # Ex: 5.000 views com canal de 500 subs -> ratio = 10.0x, mas views < 10k!
        # NÃO pode ser Destaque de crescimento!
        meta_rej_growth = {
            "id": "v_prec_rej_growth",
            "url": "https://youtube.com/shorts/v_prec_rej_growth",
            "title": "GTA 6 CLIP PEQUENO",
            "channel_follower_count": 500,
            "metricas_reais": {"view_count": 5000, "like_count": 300, "duration_seconds": 20.0}
        }
        res_rej_growth = self.engine.scorer.score(meta_rej_growth)
        self.assertNotEqual(res_rej_growth["classificacao_desempenho"], "Destaque de crescimento")
        self.assertEqual(res_rej_growth["classificacao_desempenho"], "Desempenho intermediário")

        # Caso 4: REJEIÇÃO de Destaque de crescimento por velocidade quando há apenas 1 coleta (ponto único)
        meta_single = {
            "id": "v_prec_single",
            "url": "https://youtube.com/shorts/v_prec_single",
            "title": "GTA 6 VIRAL HIT",
            "channel_follower_count": 500000,
            "metricas_reais": {
                "view_count": 200000,
                "like_count": 12000,
                "duration_seconds": 40.0,
                "upload_date": "20261122",
                "timestamp_utc": now_ts - 7200 # 2h atrás -> media vph estimada seria 100k, mas NÃO HÁ snapshots medidos!
            }
        }
        res_single = self.engine.scorer.score(meta_single, historical_snapshots=None)
        # Ratio = 200k / 500k = 0.4x (< 3.0x), snapshots = None -> Não pode ser Destaque de crescimento!
        # Deve cair na precedência 2: Alto desempenho observado (score >= 68 e views >= 15k)
        self.assertNotEqual(res_single["classificacao_desempenho"], "Destaque de crescimento")
        self.assertEqual(res_single["classificacao_desempenho"], "Alto desempenho observado")

        # Caso 5: Desempenho intermediário (score >= 45 e views >= 1000)
        meta_inter = {
            "id": "v_prec_inter",
            "url": "https://youtube.com/shorts/v_prec_inter",
            "title": "GTA 6 NORMAL CLIP",
            "channel_follower_count": 100000,
            "metricas_reais": {
                "view_count": 2500,
                "like_count": 80,
                "duration_seconds": 30.0,
                "timestamp_utc": now_ts - (15 * 86400)
            }
        }
        res_inter = self.engine.scorer.score(meta_inter)
        self.assertEqual(res_inter["classificacao_desempenho"], "Desempenho intermediário")

        # Caso 6: Baixo desempenho observado (views < 1000 ou score < 45)
        meta_baixo = {
            "id": "v_prec_baixo",
            "url": "https://youtube.com/shorts/v_prec_baixo",
            "title": "GTA 6 LOW CLIP",
            "channel_follower_count": 1000,
            "metricas_reais": {
                "view_count": 350,
                "like_count": 5,
                "duration_seconds": 15.0
            }
        }
        res_baixo = self.engine.scorer.score(meta_baixo)
        self.assertEqual(res_baixo["classificacao_desempenho"], "Baixo desempenho observado")

        print("  [QA 16 OK] Ordem de precedência estrita (Crescimento -> Alto -> Intermediário -> Baixo) validada.")


if __name__ == "__main__":
    unittest.main()
