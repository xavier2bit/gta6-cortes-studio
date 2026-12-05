"""
GTA VI VIRAL RESEARCH LAB — Testes Automatizados da Fase 2: Motor Audiovisual
Localização: tests/test_audiovisual_intelligence.py

Testa rigorosamente:
1. Ingestão técnica e integridade de arquivo de vídeo.
2. Análise visual, detecção de cortes e eventos de movimento/HUD.
3. Análise acústica, picos de volume e pontos de silêncio.
4. Identificação de categorias canônicas e 7 sub-scores de highlight.
5. Identificação de arco narrativo (gancho, clímax, desfecho e faixas de duração).
6. Estrutura do Dossiê Editorial com os 18 pontos e rótulos epistemológicos.
7. Exportação de Brief de Produção estruturado.
"""

import os
import sys
import unittest
import tempfile
import numpy as np
import cv2
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.audiovisual_intelligence import (
    MediaIngestion,
    VisualIntelligenceDetector,
    AudioAndSpeechDetector,
    HighlightIntelligenceEngine,
    AudiovisualIntelligenceEngine,
    CANONICAL_CATEGORIES,
    SCORE_WEIGHTS
)

class TestAudiovisualIntelligence(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        # Localiza um vídeo real autorizado no workspace
        cls.sample_video = ROOT / "50_CORTES_AMANHA" / "RAW" / "01_paulinho_ferrari_contexto_raw.mp4"
        if not cls.sample_video.exists():
            cls.sample_video = ROOT / "temp" / "ferrari_full_minute.mp4"

    def test_01_media_ingestion_and_integrity(self):
        """Testa a extração técnica de metadados e validação de integridade via ffprobe (Etapa 2)."""
        self.assertTrue(self.sample_video.exists(), f"Vídeo de teste não encontrado: {self.sample_video}")
        meta = MediaIngestion.inspect_file(self.sample_video)

        self.assertIn("asset_id", meta)
        self.assertTrue(meta["asset_id"].startswith("asset_"))
        self.assertGreater(meta["duracao_segundos"], 0.0)
        self.assertEqual(meta["largura"], 1920)
        self.assertEqual(meta["altura"], 1080)
        self.assertAlmostEqual(meta["proporcao_aspecto"], 1.778, delta=0.01)
        self.assertFalse(meta["is_vertical"])
        self.assertEqual(meta["orientacao_status"], "FORMATO_HORIZONTAL_CONFIRMADO")
        self.assertEqual(meta["codec_video"], "h264")
        self.assertEqual(meta["codec_audio"], "aac")
        self.assertTrue(meta["integridade_verificada"])
        self.assertGreater(meta["tamanho_mb"], 1.0)
        print("  [FASE 2 - QA 01 OK] Ingestão técnica de mídia e integridade validadas.")

    def test_02_visual_intelligence_and_events(self):
        """Testa a análise visual com detecção de cortes e eventos (Etapa 3)."""
        detector = VisualIntelligenceDetector(sample_fps=2.0)
        # Analisa os primeiros 10 segundos
        res = detector.analyze_visual_stream(str(self.sample_video), duration_sec=10.0)

        self.assertIn("eventos_visuais", res)
        self.assertIn("cortes_cena", res)
        self.assertIn("timeline_amostrada", res)
        self.assertGreater(len(res["timeline_amostrada"]), 0)

        # Checa estrutura dos eventos
        for ev in res["eventos_visuais"]:
            self.assertIn("timestamp_inicio", ev)
            self.assertIn("timestamp_fim", ev)
            self.assertIn("tipo_evento", ev)
            self.assertIn("descricao", ev)
            self.assertIn("evidencia_observada", ev)
            self.assertIn("confianca", ev)
            self.assertGreaterEqual(ev["confianca"], 0.5)

        print("  [FASE 2 - QA 02 OK] Análise visual, amostragem e eventos estruturados validados.")

    def test_03_audio_acoustics_and_silence_detection(self):
        """Testa a análise acústica, picos de volume e silêncios (Etapa 4)."""
        detector = AudioAndSpeechDetector()
        res = detector.analyze_audio_and_speech(str(self.sample_video), duration_sec=12.0)

        self.assertTrue(res["audio_presente"])
        self.assertGreater(res["media_rms"], 0.0)
        self.assertIn("eventos_sonoros", res)
        self.assertIn("silence_points", res)

        # Cada evento sonoro deve conter evidência observada e confiança
        for ev in res["eventos_sonoros"]:
            self.assertIn("timestamp_inicio", ev)
            self.assertIn("timestamp_fim", ev)
            self.assertIn("evidencia_observada", ev)
            self.assertIn("confianca", ev)

        print("  [FASE 2 - QA 03 OK] Análise acústica, picos sonoros e pontos de pausa validados.")

    def test_04_highlight_scoring_and_7_subscores(self):
        """Testa o motor de detecção de highlights, 7 categorias canônicas e 7 sub-scores (Etapa 5)."""
        engine = HighlightIntelligenceEngine()
        meta = MediaIngestion.inspect_file(self.sample_video)

        # Dados sintéticos estruturados cobrindo um momento intenso
        vis_data = {
            "eventos_visuais": [
                {"timestamp_inicio": 4.0, "timestamp_fim": 7.0, "tipo_evento": "movimentacao_intensa", "confianca": 0.85},
                {"timestamp_inicio": 6.8, "timestamp_fim": 7.5, "tipo_evento": "tela_morte_wasted", "confianca": 0.90}
            ],
            "cortes_cena": [{"start": 0.0, "end": 10.0, "duration": 10.0}]
        }
        aud_data = {
            "eventos_sonoros": [
                {"timestamp_inicio": 6.5, "timestamp_fim": 8.0, "tipo_evento": "scream_or_shout", "confianca": 0.88}
            ],
            "silence_points": [1.5, 9.5],
            "falas_sincronizadas": [
                {"timestamp_inicio": 3.0, "timestamp_fim": 6.0, "texto": "Olha a velocidade dessa Ferrari mano!", "buzz_score": 0.7}
            ]
        }

        highlights = engine.identify_highlights(meta, vis_data, aud_data)
        self.assertGreater(len(highlights), 0)

        h = highlights[0]
        # Validação de categoria canônica
        self.assertIn(h["categoria"], CANONICAL_CATEGORIES)
        self.assertEqual(h["categoria"], "Fails") # Devido à tela WASTED

        # Validação dos 7 sub-scores independentes
        sub = h["sub_scores"]
        self.assertIn("intensidade_visual", sub)
        self.assertIn("intensidade_sonora", sub)
        self.assertIn("surpresa", sub)
        self.assertIn("clareza_narrativa", sub)
        self.assertIn("potencial_reacao", sub)
        self.assertIn("potencial_entretenimento", sub)
        self.assertIn("facilidade_compreensao_sem_contexto", sub)

        # Checa cálculo ponderado do highlight_score
        calculated_weighted = round(sum(sub[k] * SCORE_WEIGHTS[k] for k in SCORE_WEIGHTS), 1)
        self.assertAlmostEqual(h["highlight_score"], calculated_weighted, delta=0.5)

        print("  [FASE 2 - QA 04 OK] Ranqueamento com 7 sub-scores e pesos ponderados validado.")

    def test_05_narrative_arc_and_duration_tiers(self):
        """Testa a identificação de gancho, clímax, desfecho e faixas de duração (Etapa 6)."""
        engine = HighlightIntelligenceEngine()
        meta = MediaIngestion.inspect_file(self.sample_video)
        vis_data = {"eventos_visuais": [{"timestamp_inicio": 5.0, "timestamp_fim": 6.0, "tipo_evento": "movimentacao_intensa", "confianca": 0.8}], "cortes_cena": []}
        aud_data = {"eventos_sonoros": [{"timestamp_inicio": 5.5, "timestamp_fim": 6.5, "tipo_evento": "scream_or_shout", "confianca": 0.85}], "silence_points": [0.0, 15.0], "falas_sincronizadas": []}

        highlights = engine.identify_highlights(meta, vis_data, aud_data)
        self.assertGreater(len(highlights), 0)
        h = highlights[0]

        dossie = h["dossie_editorial"]
        self.assertIn("Clímax", dossie["7_climax"])
        self.assertIn("Resolução", dossie["8_desfecho"])

        # Checa as 4 faixas de duração no brief
        brief = h["production_brief"]
        faixas = brief["faixas_duracao"]
        self.assertIn("15_20s", faixas)
        self.assertIn("20_30s", faixas)
        self.assertIn("30_45s", faixas)
        self.assertIn("45_60s", faixas)

        print("  [FASE 2 - QA 05 OK] Identificação de gancho, clímax e faixas de duração validada.")

    def test_06_editorial_dossier_18_points(self):
        """Testa o Dossiê Editorial completo com os 18 pontos e rótulos epistemológicos (Etapa 7)."""
        engine = HighlightIntelligenceEngine()
        meta = MediaIngestion.inspect_file(self.sample_video)
        vis_data = {"eventos_visuais": [], "cortes_cena": []}
        aud_data = {"eventos_sonoros": [], "silence_points": [], "falas_sincronizadas": []}

        highlights = engine.identify_highlights(meta, vis_data, aud_data)
        self.assertGreater(len(highlights), 0)
        dossie = highlights[0]["dossie_editorial"]

        # Checa presença de todos os 18 pontos
        expected_keys = [
            "1_nome_do_momento", "2_categoria", "3_timestamp_inicial_final", "4_duracao_sugerida",
            "5_descricao_do_acontecimento", "6_gancho_recomendado", "7_climax", "8_desfecho",
            "9_falas_relevantes", "10_eventos_sonoros", "11_eventos_visuais", "12_highlight_score",
            "13_justificativa_da_pontuacao", "14_confianca_da_analise", "15_sugestao_de_enquadramento_vertical",
            "16_sugestao_de_ritmo_de_edicao", "17_sugestao_de_legenda_ou_texto_na_tela", "18_observacoes_para_o_editor"
        ]
        for key in expected_keys:
            self.assertIn(key, dossie, f"Chave ausente no dossiê: {key}")

        # Checa rotulagem epistemológica explícita
        self.assertIn("STATUS:", dossie["6_gancho_recomendado"])
        self.assertIn("STATUS:", dossie["7_climax"])
        self.assertIn("STATUS:", dossie["8_desfecho"])

        print("  [FASE 2 - QA 06 OK] Dossiê Editorial com 18 pontos e rotulagem epistemológica validado.")

    def test_07_production_brief_export(self):
        """Testa a exportação do Brief de Produção estruturado para o Studio V2 (Etapa 9)."""
        engine = HighlightIntelligenceEngine()
        meta = MediaIngestion.inspect_file(self.sample_video)
        vis_data = {"eventos_visuais": [], "cortes_cena": []}
        aud_data = {"eventos_sonoros": [], "silence_points": [], "falas_sincronizadas": []}

        highlights = engine.identify_highlights(meta, vis_data, aud_data)
        brief = highlights[0]["production_brief"]

        self.assertIn("brief_id", brief)
        self.assertIn("origem_autorizada", brief)
        self.assertIn("in_point", brief)
        self.assertIn("out_point", brief)
        self.assertIn("duration", brief)
        self.assertIn("highlight_score", brief)
        self.assertIn("orientacao_edicao", brief)
        self.assertEqual(brief["orientacao_edicao"]["safe_zone_bottom_px"], 380)

        print("  [FASE 2 - QA 07 OK] Exportação do Brief de Produção estruturado validada.")

if __name__ == "__main__":
    unittest.main()
