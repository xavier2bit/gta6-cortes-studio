"""
SUÍTE DE TESTES AUTOMATIZADOS: FASE 1.2.1 — CORREÇÃO FINAL DE INTEGRIDADE E CONFIABILIDADE
Localização: tests/test_phase121_hardening.py

Valida os 5 campos canônicos de orientação e YouTube Shorts, a precedência estrita
de desempenho (incluindo o caso BgO-5PVOj5c e 2lWZvbJq7iw), a auditabilidade do
Opportunity Score (breakdown dos 5 componentes) e a fidelidade epistemológica.
"""

import sys
import unittest
import tempfile
import sqlite3
from pathlib import Path
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.metadata_engine import MetadataEngine
from engine.viral_scoring import ViralScoring
from engine.reference_database import ReferenceDatabase
from engine.hybrid_search_engine import HybridSearchEngine


class TestPhase121Hardening(unittest.TestCase):

    def setUp(self):
        self.meta_engine = MetadataEngine()
        self.scorer = ViralScoring()
        self.temp_db_file = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self.temp_db_file.close()
        self.db = ReferenceDatabase(db_path=self.temp_db_file.name)
        self.engine = HybridSearchEngine(db=self.db)

    def tearDown(self):
        try:
            Path(self.temp_db_file.name).unlink(missing_ok=True)
        except Exception:
            pass

    # =========================================================================
    # 1. TESTES DE ORIENTAÇÃO TÉCNICA E YOUTUBE SHORTS (5 CAMPOS CANÔNICOS)
    # =========================================================================

    def test_01_short_url_with_horizontal_video(self):
        """URL /shorts/ com vídeo horizontal (1920x1080) -> orientation_status='horizontal', is_vertical=False, short_signal=True, status='sinalizado'."""
        raw = {"width": 1920, "height": 1080, "duration": 45.0}
        res = self.meta_engine.classify_video_orientation(
            raw=raw,
            url="https://www.youtube.com/shorts/abc123horiz",
            title="GTA 6 Horizontal Clip in Shorts URL",
            duration=45.0
        )
        self.assertEqual(res["orientation_status"], "horizontal")
        self.assertFalse(res["is_vertical"])
        self.assertTrue(res["youtube_short_signal"])
        self.assertEqual(res["youtube_short_status"], "sinalizado")
        self.assertEqual(res["duration_seconds"], 45.0)
        self.assertEqual(res["width"], 1920)
        self.assertEqual(res["height"], 1080)
        self.assertAlmostEqual(res["aspect_ratio"], 1.778, places=3)
        print("  [PHASE 1.2.1 - 01 OK] URL /shorts/ com dimensões horizontais não gera falso positivo de verticalidade.")

    def test_02_short_hashtag_with_horizontal_video(self):
        """Hashtag #shorts no título com vídeo horizontal -> orientation_status='horizontal', is_vertical=False, short_signal=True, status='sinalizado'."""
        raw = {"width": 3840, "height": 2160, "duration": 50.0}
        res = self.meta_engine.classify_video_orientation(
            raw=raw,
            url="https://www.youtube.com/watch?v=def456tag",
            title="GTA 6 BEST MOMENTS #shorts #gameplay",
            duration=50.0
        )
        self.assertEqual(res["orientation_status"], "horizontal")
        self.assertFalse(res["is_vertical"])
        self.assertTrue(res["youtube_short_signal"])
        self.assertEqual(res["youtube_short_status"], "sinalizado")
        self.assertEqual(res["duration_seconds"], 50.0)
        print("  [PHASE 1.2.1 - 02 OK] Hashtag #shorts com dimensões horizontais classificada corretamente como 'sinalizado' e 'horizontal'.")

    def test_03_missing_dimensions_gives_none_vertical(self):
        """Vídeo sem dimensões (width=None, height=None) -> orientation_status='desconhecido', is_vertical=None (null)."""
        raw = {"width": None, "height": None, "duration": 25.0}
        res_with_signal = self.meta_engine.classify_video_orientation(
            raw=raw,
            url="https://www.youtube.com/shorts/ghi789nodims",
            title="GTA 6 Quick Clip",
            duration=25.0
        )
        self.assertEqual(res_with_signal["orientation_status"], "desconhecido")
        self.assertIsNone(res_with_signal["is_vertical"]) # Estritamente None / null
        self.assertTrue(res_with_signal["youtube_short_signal"])
        self.assertEqual(res_with_signal["youtube_short_status"], "sinalizado")

        res_no_signal = self.meta_engine.classify_video_orientation(
            raw=raw,
            url="https://www.youtube.com/watch?v=jkl012nosignal",
            title="GTA 6 Normal Video",
            duration=25.0
        )
        self.assertEqual(res_no_signal["orientation_status"], "desconhecido")
        self.assertIsNone(res_no_signal["is_vertical"]) # Estritamente None / null
        self.assertFalse(res_no_signal["youtube_short_signal"])
        self.assertEqual(res_no_signal["youtube_short_status"], "desconhecido")
        print("  [PHASE 1.2.1 - 03 OK] Sem dimensões de pixel, is_vertical é estritamente None (null em JSON), nunca True ou False.")

    def test_04_long_video_never_confirmed_short(self):
        """Vídeos longos (> 90s, ex: 523s, 128s, 688s) NUNCA podem ser classificados como Short confirmado."""
        long_durations = [128.0, 523.0, 688.0]
        for dur in long_durations:
            raw = {"width": 1080, "height": 1920, "duration": dur} # Mesmo se tivesse aspecto vertical
            res = self.meta_engine.classify_video_orientation(
                raw=raw,
                url=f"https://www.youtube.com/shorts/long_{int(dur)}",
                title=f"GTA 6 Long Play {int(dur)}s #shorts",
                duration=dur
            )
            self.assertEqual(res["orientation_status"], "vertical")
            self.assertTrue(res["is_vertical"])
            self.assertTrue(res["youtube_short_signal"])
            self.assertNotEqual(res["youtube_short_status"], "confirmado", f"Vídeo de {dur}s nunca pode ser Short confirmado!")
            self.assertEqual(res["youtube_short_status"], "sinalizado")
            self.assertEqual(res["duration_seconds"], dur)
        print("  [PHASE 1.2.1 - 04 OK] Vídeos longos de 128s, 523s e 688s NUNCA são classificados como Short confirmado.")

    def test_05_confirmed_vertical_short(self):
        """Vídeo vertical (1080x1920) com duração <= 90s -> Short Confirmado."""
        raw = {"width": 1080, "height": 1920, "duration": 35.0}
        res = self.meta_engine.classify_video_orientation(
            raw=raw,
            url="https://www.youtube.com/shorts/confirmed_short",
            title="GTA 6 True Short 1080x1920",
            duration=35.0
        )
        self.assertEqual(res["orientation_status"], "vertical")
        self.assertTrue(res["is_vertical"])
        self.assertTrue(res["youtube_short_signal"])
        self.assertEqual(res["youtube_short_status"], "confirmado")
        self.assertEqual(res["duration_seconds"], 35.0)
        print("  [PHASE 1.2.1 - 05 OK] Vídeo 1080x1920 com duração 35s classificado com 'confirmado' e 'vertical'.")

    # =========================================================================
    # 2. TESTES DE PRECEDÊNCIA E AUDITORIA ESPECÍFICA (CASOS REAIS)
    # =========================================================================

    def test_06_bgo_and_2lw_reclassification_audit(self):
        """
        Audita especificamente os casos:
        - BgO-5PVOj5c: Views 495.514, Subs 235k -> Ratio 2.11x (< 3.0x), snapshots = 1 -> NÃO é Destaque de crescimento!
          Deve ser: 'Alto desempenho observado' (score >= 68 e views >= 15.000).
        - 2lWZvbJq7iw: Views 237.658, Subs 235k -> Ratio 1.01x (< 3.0x), snapshots = 1 -> NÃO é Destaque de crescimento!
          Deve ser: 'Alto desempenho observado' (score >= 68 e views >= 15.000).
        """
        now_ts = int(datetime.now(timezone.utc).timestamp())

        # Caso BgO-5PVOj5c
        meta_bgo = {
            "id": "BgO-5PVOj5c",
            "url": "https://www.youtube.com/watch?v=BgO-5PVOj5c",
            "title": "GTA 6 POLICE HELICOPTER CRASH",
            "uploader": "GamerChannel",
            "channel_follower_count": 235000,
            "category": "Police Chases",
            "is_gta6_relevant": True,
            "metricas_reais": {
                "view_count": 495514,
                "like_count": 3615,
                "comment_count": 429,
                "duration_seconds": 45.0,
                "upload_date": "20261118",
                "timestamp_utc": now_ts - (4 * 86400) # 4 dias atrás
            }
        }
        score_bgo = self.scorer.score(meta_bgo, historical_snapshots=None) # Coleta única de pesquisa
        est_bgo = score_bgo["estimativas_calculadas"]
        self.assertNotEqual(est_bgo["classificacao_desempenho"], "Destaque de crescimento")
        self.assertEqual(est_bgo["classificacao_desempenho"], "Alto desempenho observado")
        self.assertAlmostEqual(est_bgo["views_to_subscribers_ratio"], 2.109, places=2)
        self.assertGreaterEqual(est_bgo["opportunity_score"], 68.0)
        self.assertGreaterEqual(meta_bgo["metricas_reais"]["view_count"], 15000)

        # Caso 2lWZvbJq7iw
        meta_2lw = {
            "id": "2lWZvbJq7iw",
            "url": "https://www.youtube.com/watch?v=2lWZvbJq7iw",
            "title": "GTA 6 CAR CHASE ESCAPE",
            "uploader": "GamerChannel",
            "channel_follower_count": 235000,
            "category": "Police Chases",
            "is_gta6_relevant": True,
            "metricas_reais": {
                "view_count": 237658,
                "like_count": 1995,
                "comment_count": 302,
                "duration_seconds": 38.0,
                "upload_date": "20261119",
                "timestamp_utc": now_ts - (3 * 86400) # 3 dias atrás
            }
        }
        score_2lw = self.scorer.score(meta_2lw, historical_snapshots=None)
        est_2lw = score_2lw["estimativas_calculadas"]
        self.assertNotEqual(est_2lw["classificacao_desempenho"], "Destaque de crescimento")
        self.assertEqual(est_2lw["classificacao_desempenho"], "Alto desempenho observado")
        self.assertAlmostEqual(est_2lw["views_to_subscribers_ratio"], 1.011, places=2)
        self.assertGreaterEqual(est_2lw["opportunity_score"], 68.0)
        self.assertGreaterEqual(meta_2lw["metricas_reais"]["view_count"], 15000)

        print("  [PHASE 1.2.1 - 06 OK] BgO-5PVOj5c e 2lWZvbJq7iw auditados e classificados como 'Alto desempenho observado'.")

    def test_07_channel_outperformance_rule_for_destaque(self):
        """
        Audita referências com ratio >= 3.0x e views >= 10.000 (Regra de Superação de Canal):
        - pEXMP0apxDc: Views 935.931, Subs 235k -> Ratio 3.98x (>= 3.0x) -> Destaque de crescimento!
        - dUYIMa2ifWM: Views 4.237.922, Subs 411k -> Ratio 10.31x (>= 3.0x) -> Destaque de crescimento!
        - GMZzFJsf844: Views 3.497.946, Subs 411k -> Ratio 8.51x (>= 3.0x) -> Destaque de crescimento!
        """
        now_ts = int(datetime.now(timezone.utc).timestamp())
        cases = [
            ("pEXMP0apxDc", 935931, 235000, 3.98),
            ("dUYIMa2ifWM", 4237922, 411000, 10.31),
            ("GMZzFJsf844", 3497946, 411000, 8.51)
        ]
        for vid, views, subs, expected_ratio in cases:
            meta = {
                "id": vid,
                "url": f"https://www.youtube.com/shorts/{vid}",
                "title": f"GTA 6 VIRAL HIT {vid}",
                "uploader": "ChannelTester",
                "channel_follower_count": subs,
                "category": "Epic Moments",
                "is_gta6_relevant": True,
                "metricas_reais": {
                    "view_count": views,
                    "like_count": int(views * 0.04),
                    "comment_count": int(views * 0.005),
                    "duration_seconds": 30.0,
                    "upload_date": "20261120",
                    "timestamp_utc": now_ts - (2 * 86400)
                }
            }
            score_res = self.scorer.score(meta, historical_snapshots=None)
            est = score_res["estimativas_calculadas"]
            self.assertEqual(est["classificacao_desempenho"], "Destaque de crescimento")
            self.assertAlmostEqual(est["views_to_subscribers_ratio"], expected_ratio, places=1)
            self.assertIn("Superação de canal", est["regra_determinante_classificacao"])
        print("  [PHASE 1.2.1 - 07 OK] pEXMP0apxDc, dUYIMa2ifWM e GMZzFJsf844 validados como 'Destaque de crescimento' por superação de canal.")

    def test_08_growth_highlight_by_measured_velocity(self):
        """Valida que Destaque de crescimento por velocidade EXIGE >= 2 snapshots, delta_t >= 3min e delta_vph >= 1000."""
        now_ts = int(datetime.now(timezone.utc).timestamp())
        meta = {
            "id": "v_vel_test",
            "url": "https://www.youtube.com/shorts/v_vel_test",
            "title": "GTA 6 EXPLOSIVE CHASE",
            "channel_follower_count": 500000, # Ratio será 30k / 500k = 0.06x (< 3.0x)
            "metricas_reais": {
                "view_count": 30000,
                "like_count": 1500,
                "comment_count": 100,
                "duration_seconds": 25.0,
                "upload_date": "20261121",
                "timestamp_utc": now_ts - 86400
            }
        }
        # 1. Sem snapshots: rejeição de destaque por velocidade
        score_single = self.scorer.score(meta, historical_snapshots=None)
        self.assertNotEqual(score_single["estimativas_calculadas"]["classificacao_desempenho"], "Destaque de crescimento")

        # 2. Com 2 snapshots comprovando 2.500 views/h
        snaps = [
            {"collected_at": "2026-11-22T20:00:00Z", "timestamp_utc": now_ts - 3600, "view_count": 27500},
            {"collected_at": "2026-11-22T21:00:00Z", "timestamp_utc": now_ts, "view_count": 30000}
        ]
        score_multi = self.scorer.score(meta, historical_snapshots=snaps)
        est_multi = score_multi["estimativas_calculadas"]
        self.assertEqual(est_multi["classificacao_desempenho"], "Destaque de crescimento")
        self.assertAlmostEqual(est_multi["delta_views_per_hour_medido"], 2500.0, places=1)
        self.assertIn("Velocidade comprovada", est_multi["regra_determinante_classificacao"])
        print("  [PHASE 1.2.1 - 08 OK] Destaque de crescimento por velocidade comprovada (2.500 v/h) validado.")

    # =========================================================================
    # 3. TESTES DE AUDITABILIDADE DO OPPORTUNITY SCORE (5 COMPONENTES)
    # =========================================================================

    def test_09_opportunity_score_audit_breakdown(self):
        """Valida que o Opportunity Score expõe os 5 componentes com soma ponderada exata e identificação de dados ausentes."""
        now_ts = int(datetime.now(timezone.utc).timestamp())
        meta = {
            "id": "v_audit_opp",
            "url": "https://www.youtube.com/shorts/v_audit_opp",
            "title": "GTA 6 POLICE ESCAPE #shorts",
            "uploader": "AuditChannel",
            "channel_follower_count": 50000,
            "category": "Police Chases",
            "is_gta6_relevant": True,
            "metricas_reais": {
                "view_count": 100000,
                "like_count": 5000,
                "comment_count": 250,
                "duration_seconds": 30.0,
                "upload_date": "20261121",
                "timestamp_utc": now_ts - 86400 # 1 dia atrás (recência alta)
            }
        }
        score_res = self.scorer.score(meta)
        est = score_res["estimativas_calculadas"]
        breakdown = est["score_components_breakdown"]

        # 1. Presença dos 5 componentes
        expected_keys = ["recencia", "superacao_canal", "velocidade", "relevancia", "qualidade_dados"]
        for k in expected_keys:
            self.assertIn(k, breakdown)
            comp = breakdown[k]
            self.assertIn("nome", comp)
            self.assertIn("pontuacao_base", comp)
            self.assertIn("peso", comp)
            self.assertIn("contribuicao_ponderada", comp)
            self.assertIn("informacao_ausente", comp)
            self.assertIn("motivo", comp)
            self.assertGreaterEqual(comp["pontuacao_base"], 0.0)
            self.assertLessEqual(comp["pontuacao_base"], 100.0)

        # 2. Pesos somam exatamente 1.00 (25% + 25% + 20% + 15% + 15%)
        sum_weights = sum(c["peso"] for c in breakdown.values())
        self.assertAlmostEqual(sum_weights, 1.00, places=4)

        # 3. Soma das contribuições ponderadas confere com o score bruto
        sum_weighted = round(sum(c["contribuicao_ponderada"] for c in breakdown.values()), 1)
        self.assertAlmostEqual(est["opportunity_score"], sum_weighted, places=1)

        # 4. Velocidade em coleta única deve ter informacao_ausente = True
        self.assertTrue(breakdown["velocidade"]["informacao_ausente"])
        self.assertFalse(breakdown["recencia"]["informacao_ausente"])
        self.assertFalse(breakdown["superacao_canal"]["informacao_ausente"])
        print("  [PHASE 1.2.1 - 09 OK] Breakdown dos 5 componentes do Opportunity Score auditado com precisão matemática.")

    def test_10_missing_data_does_not_reward(self):
        """Valida que dados ausentes (likes None, subs None, timestamp None) não recebem bonificação positiva indevida."""
        meta_incomplete = {
            "id": "v_incomplete_opp",
            "url": "https://www.youtube.com/shorts/v_incomplete_opp",
            "title": "GTA 6 MOMENT DESCONHECIDO",
            "uploader": "HiddenCreator",
            "channel_follower_count": None, # Inscritos ausentes
            "category": "Fails",
            "is_gta6_relevant": True,
            "metricas_reais": {
                "view_count": 12000,
                "like_count": None,     # Likes ocultos
                "comment_count": None,
                "duration_seconds": 22.0,
                "upload_date": None,
                "timestamp_utc": None   # Data ausente
            }
        }
        score_res = self.scorer.score(meta_incomplete)
        est = score_res["estimativas_calculadas"]
        breakdown = est["score_components_breakdown"]

        # Recência ausente -> informacao_ausente=True, base=50.0 (neutro)
        self.assertTrue(breakdown["recencia"]["informacao_ausente"])
        self.assertEqual(breakdown["recencia"]["pontuacao_base"], 50.0)

        # Superação de canal ausente -> informacao_ausente=True, base=40.0 (conservador neutro)
        self.assertTrue(breakdown["superacao_canal"]["informacao_ausente"])
        self.assertEqual(breakdown["superacao_canal"]["pontuacao_base"], 40.0)

        # Qualidade de dados < 100%
        self.assertTrue(breakdown["qualidade_dados"]["informacao_ausente"])
        self.assertLess(breakdown["qualidade_dados"]["pontuacao_base"], 100.0)

        print("  [PHASE 1.2.1 - 10 OK] Tratamento ético de dados ausentes validado (zero bonificação indevida).")

    # =========================================================================
    # 4. TESTES DE PERSISTÊNCIA RELACIONAL E FICHA DE OPORTUNIDADE
    # =========================================================================

    def test_11_sqlite_persistence_of_five_fields(self):
        """Valida a persistência dos 5 campos canônicos no SQLite e recuperação fiel."""
        meta = {
            "id": "v_db_five_fields",
            "url": "https://www.youtube.com/shorts/v_db_five_fields",
            "title": "GTA 6 DB TEST",
            "uploader": "DBTester",
            "category": "Insane Gameplay",
            "orientation_status": "vertical",
            "is_vertical": True,
            "youtube_short_signal": True,
            "youtube_short_status": "confirmado",
            "duration_seconds": 33.0,
            "width": 1080,
            "height": 1920,
            "metricas_reais": {
                "view_count": 55000,
                "like_count": 3000,
                "comment_count": 150,
                "duration_seconds": 33.0
            }
        }
        score_res = self.scorer.score(meta)
        self.db.upsert_reference(meta, score_res, source_query="GTA 6 insane")

        ref = self.db.get_reference("v_db_five_fields")
        self.assertIsNotNone(ref)
        self.assertEqual(ref["orientation_status"], "vertical")
        self.assertTrue(ref["is_vertical"])
        self.assertTrue(ref["youtube_short_signal"])
        self.assertEqual(ref["youtube_short_status"], "confirmado")
        self.assertEqual(ref["duration_seconds"], 33.0)

        # Teste com vídeo horizontal sem sinal
        meta_horiz = {
            "id": "v_db_horiz",
            "url": "https://www.youtube.com/watch?v=v_db_horiz",
            "title": "GTA 6 HORIZ TEST",
            "uploader": "DBTester",
            "category": "Epic Moments",
            "orientation_status": "horizontal",
            "is_vertical": False,
            "youtube_short_signal": False,
            "youtube_short_status": "desconhecido",
            "duration_seconds": 120.0,
            "width": 1920,
            "height": 1080,
            "metricas_reais": {
                "view_count": 20000,
                "duration_seconds": 120.0
            }
        }
        self.db.upsert_reference(meta_horiz, self.scorer.score(meta_horiz), source_query="GTA 6 epic")
        ref_h = self.db.get_reference("v_db_horiz")
        self.assertEqual(ref_h["orientation_status"], "horizontal")
        self.assertFalse(ref_h["is_vertical"])
        self.assertFalse(ref_h["youtube_short_signal"])
        self.assertEqual(ref_h["youtube_short_status"], "desconhecido")
        self.assertEqual(ref_h["duration_seconds"], 120.0)

        print("  [PHASE 1.2.1 - 11 OK] Persistência relacional dos 5 campos no SQLite validada.")

    def test_12_opportunity_sheet_breakdown_and_status(self):
        """Valida que a Ficha de Oportunidade exibe o breakdown dos 5 componentes e os 5 campos canônicos."""
        meta = {
            "id": "v_sheet_test",
            "url": "https://www.youtube.com/shorts/v_sheet_test",
            "title": "GTA 6 POLICE CHASE INSANE #shorts",
            "uploader": "SheetTester",
            "category": "Police Chases",
            "channel_follower_count": 20000,
            "orientation_status": "vertical",
            "is_vertical": True,
            "youtube_short_signal": True,
            "youtube_short_status": "confirmado",
            "duration_seconds": 28.0,
            "width": 1080,
            "height": 1920,
            "metricas_reais": {
                "view_count": 100000,
                "like_count": 4500,
                "comment_count": 220,
                "duration_seconds": 28.0,
                "upload_date": "20261121",
                "timestamp_utc": int(datetime.now(timezone.utc).timestamp()) - 86400
            }
        }
        self.db.upsert_reference(meta, self.scorer.score(meta), source_query="GTA 6 police")
        ficha = self.engine.generate_opportunity_sheet("v_sheet_test")

        # Ponto 3: 5 campos
        p3 = ficha["ponto_3_metricas_disponiveis"]["reais_confirmadas"]
        self.assertEqual(p3["orientation_status"], "vertical")
        self.assertTrue(p3["is_vertical"])
        self.assertTrue(p3["youtube_short_signal"])
        self.assertEqual(p3["youtube_short_status"], "confirmado")
        self.assertEqual(p3["duracao_segundos"], 28.0)

        # Ponto 4: breakdown auditável
        p4 = ficha["ponto_4_desempenho_relativo"]
        self.assertIn("opportunity_score_audit", p4)
        self.assertEqual(len(p4["opportunity_score_audit"]), 5)
        for line in p4["opportunity_score_audit"]:
            self.assertTrue(line.startswith("[STATUS: VERIFICADO]") or line.startswith("[STATUS: NÃO DISPONÍVEL]"))

        # Ponto 6: 5 campos
        p6 = ficha["ponto_6_potencial_corte_vertical"]
        self.assertEqual(p6["orientation_status"], "vertical")
        self.assertTrue(p6["is_vertical"])
        self.assertTrue(p6["youtube_short_signal"])
        self.assertEqual(p6["youtube_short_status"], "confirmado")

        print("  [PHASE 1.2.1 - 12 OK] Ficha de Oportunidade com auditoria dos 5 componentes e 5 campos canônicos validada.")


if __name__ == "__main__":
    unittest.main()
