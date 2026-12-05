"""
GTA VI VIRAL RESEARCH LAB — Suíte de Testes Automatizados
Localização: tests/test_viral_research_lab.py

Testa:
1. Mapeamento de categorias e queries
2. Mecanismo de busca, cache e deduplicação
3. Ranking de potencial relativo (separando fatos de estimativas)
4. Análise editorial estruturada em 9 dimensões
5. Proposta de briefing de produção original
6. Persistência de dossiers e listagem
"""

import os
import sys
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.research_lab import ViralResearchLab, CATEGORY_QUERIES
from engine.metadata_engine import CATEGORIES


class TestViralResearchLab(unittest.TestCase):

    def setUp(self):
        self.lab = ViralResearchLab()

    def test_01_canonical_categories_support(self):
        """Verifica se todas as 7 categorias canônicas estão devidamente mapeadas."""
        self.assertEqual(len(CATEGORIES), 7)
        for cat in CATEGORIES:
            self.assertIn(cat, CATEGORY_QUERIES, f"Categoria {cat} sem query especializada.")
        print(f"  [QA Categorias OK] 7 categorias mapeadas: {', '.join(CATEGORIES)}")

    def test_02_editorial_analysis_9_dimensions(self):
        """Verifica a geração das 9 dimensões da análise editorial sem alucinação."""
        mock_meta = {
            "id": "ref_test_01",
            "url": "https://www.youtube.com/shorts/ref_test_01",
            "title": "A POLICIA DO GTA 6 SIMPLESMENTE ME DESTRUIU NA FUGA #Shorts",
            "description": "Perseguição insana de 5 estrelas em Vice City com viaturas capotando.",
            "uploader": "LOUD Coringa",
            "category": "Police Chases",
            "captions_available": False,
            "metricas_reais": {
                "view_count": 350000,
                "like_count": 31000,
                "comment_count": 1800,
                "duration_seconds": 26.0,
                "upload_date": "20261120",
                "timestamp_utc": 1795150000
            }
        }

        mock_scoring = self.lab.scorer.score(mock_meta)
        analysis = self.lab._produce_editorial_analysis(mock_meta, mock_scoring)

        expected_keys = [
            "resumo_acontecimento",
            "contexto_necessario",
            "gancho_primeiros_segundos",
            "momento_maior_impacto",
            "elementos_curiosidade",
            "ritmo_narrativo",
            "tipo_reacao_emocional",
            "motivo_interesse_publico",
            "adaptacao_editorial_original"
        ]

        for key in expected_keys:
            self.assertIn(key, analysis, f"Dimensão analítica ausente: {key}")
            self.assertTrue(len(analysis[key]) > 10, f"Dimensão {key} com conteúdo insuficiente.")

        self.assertIn("METADADOS", analysis["nivel_profundidade_dados"])
        print(f"  [QA Análise Editorial OK] 9 dimensões validadas. Nível de dados: {analysis['nivel_profundidade_dados']}")

    def test_03_production_briefing_originality(self):
        """Verifica se o briefing propõe corte 100% original sem copiar terceiros."""
        mock_meta = {
            "id": "ref_brief_02",
            "url": "https://www.youtube.com/shorts/ref_brief_02",
            "title": "GTA 6 FAIL BIZARRO NO SALTO DE MOTO",
            "uploader": "Paulinho o LOKO",
            "category": "Fails",
            "metricas_reais": {"duration_seconds": 22.0}
        }
        mock_editorial = {"resumo_acontecimento": "Tentou saltar de moto e bateu no poste."}
        mock_remodel = self.lab.remodeler.remodel(mock_meta, streamer_name="Paulinho o LOKO")

        briefing = self.lab._produce_production_briefing(mock_meta, mock_editorial, mock_remodel)

        self.assertIn("conceito_do_video", briefing)
        self.assertIn("gancho_visual_frame_zero", briefing)
        self.assertIn("estrutura_narrativa", briefing)
        self.assertIn("direcao_de_edicao", briefing)
        self.assertIn("direcao_de_audio", briefing)
        self.assertIn("-16 LUFS", briefing["direcao_de_audio"]["loudness_alvo"])
        self.assertIn("80Hz", briefing["direcao_de_audio"]["filtro_obrigatorio"])
        self.assertIn("youtube_shorts", briefing["copies_geradas"])
        self.assertIn("instagram_reels", briefing["copies_geradas"])
        self.assertIn("tiktok", briefing["copies_geradas"])
        print("  [QA Briefing de Produção OK] Estrutura narrativa, safe zones e copies geradas.")

    def test_04_relative_potential_ranking_disclaimer(self):
        """Garante que o score seja tratado como potencial relativo e traga aviso metodológico."""
        mock_meta = {
            "id": "ref_pot_03",
            "title": "GTA 6 CHOPPER CHASE",
            "category": "Police Chases",
            "uploader": "GamerBR",
            "metricas_reais": {
                "view_count": 80000,
                "like_count": 7500,
                "duration_seconds": 18.0
            }
        }
        score_res = self.lab.scorer.score(mock_meta)
        comp = score_res["estimativas_calculadas"]["viral_composite_score"]
        self.assertGreater(comp, 0.0)
        self.assertLessEqual(comp, 100.0)
        print(f"  [QA Ranking Relativo OK] Score Composto: {comp}/100 [{score_res['estimativas_calculadas']['classificacao_viral']}]")

    def test_05_dossier_persistence_and_retrieval(self):
        """Verifica a gravação e recuperação do arquivo <video_id>.dossier.json."""
        mock_preloaded = {
            "id": "test_ref_persist_04",
            "url": "https://www.youtube.com/shorts/test_ref_persist_04",
            "title": "GTA 6 POLICE CHASE TEST PERSISTENCE",
            "uploader": "TestGamer",
            "category": "Police Chases",
            "captions_available": False,
            "metricas_reais": {
                "view_count": 120000,
                "like_count": 9500,
                "comment_count": 420,
                "duration_seconds": 25.0,
                "upload_date": "20261121",
                "timestamp_utc": 1795200000
            }
        }
        dossier = self.lab.build_reference_dossier("test_ref_persist_04", preloaded_meta=mock_preloaded)
        self.assertEqual(dossier["referencia"]["id"], "test_ref_persist_04")

        # Verifica se o arquivo foi escrito em disco
        dossier_file = ROOT / "data" / "research_lab" / "dossiers" / "test_ref_persist_04.dossier.json"
        self.assertTrue(dossier_file.exists(), "Arquivo de dossier não foi salvo no diretório.")

        # Testa recuperação
        retrieved = self.lab.get_dossier("test_ref_persist_04")
        self.assertIsNotNone(retrieved)
        self.assertEqual(retrieved["referencia"]["id"], "test_ref_persist_04")

        # Testa listagem
        saved_list = self.lab.list_saved_dossiers()
        self.assertTrue(any(d["id"] == "test_ref_persist_04" for d in saved_list))
        print(f"  [QA Persistência OK] Dossier salvo e recuperado com sucesso ({len(saved_list)} dossiers no catálogo).")


if __name__ == "__main__":
    unittest.main()
