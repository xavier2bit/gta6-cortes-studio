"""
GTA VI VIRAL METADATA ENGINE — Suíte de Testes Automatizados e Auditoria de Conformidade
Localização: tests/test_viral_metadata_engine.py

Verifica integralmente:
1. Extração e normalização de metadados
2. Classificação determinística nas 7 categorias canônicas
3. Sistema de Viral Scoring e separação de métricas reais vs calculadas
4. Remodelagem multiplataforma (Shorts, Reels, TikTok)
5. Higienização técnica com FFmpeg e injeção atômica com Mutagen
6. Integridade estrutural do MP4 final via FFprobe
"""

import os
import sys
import json
import unittest
from pathlib import Path

# Adiciona diretório raiz ao path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.metadata_engine import MetadataEngine, CATEGORIES
from engine.viral_scoring import ViralScorer
from engine.metadata_remodeler import MetadataRemodeler
from engine.metadata_sanitizer import MetadataSanitizer


class TestViralMetadataEngine(unittest.TestCase):

    def setUp(self):
        self.engine = MetadataEngine()
        self.scorer = ViralScorer()
        self.remodeler = MetadataRemodeler()
        self.sanitizer = MetadataSanitizer()

    def test_01_classification_across_all_7_categories(self):
        """Verifica a classificação nas 7 categorias canônicas sem desvio."""
        test_cases = [
            ("FUGA ALUCINANTE DA POLICIA E SWAT COM 5 ESTRELAS", "Police Chases"),
            ("TENTOU FAZER A MANOBRA MAS BATEU E MORREU WASTED FAIL", "Fails"),
            ("MOMENTO MAIS ENGRAÇADO DO STREAMER COM NPC LOUCO KKKK", "Funny Moments"),
            ("OLHA O QUE ACONTECEU DO NADA UM GLITCH BIZARRO WTF", "Unexpected Moments"),
            ("TIROTEIO EM MASSA GUERRA DE RPG E DESTRUIÇÃO TOTAL", "GTA VI Chaos"),
            ("PRO PLAYER COM MIRA INSANA FAZENDO MANOBRA DE DRIFT IMPOSSÍVEL", "Insane Gameplay"),
            ("CENA EPICA DO FINAL DO TRAILER DE JASON E LUCIA", "Epic Moments")
        ]

        for text, expected_cat in test_cases:
            res = self.engine.classify_category(text)
            self.assertEqual(
                res["category"],
                expected_cat,
                f"Texto '{text}' classificado incorretamente como '{res['category']}' (esperado: '{expected_cat}')"
            )
            self.assertGreaterEqual(res["confidence"], 0.60)
            print(f"  [QA Categoria OK] '{expected_cat}': {res['matched_keywords']}")

    def test_02_metadata_normalization_and_real_metrics(self):
        """Verifica se os dados reais são preservados sem adulteração ou alucinação."""
        mock_raw = {
            "id": "short_test_99",
            "title": "GTA 6 - POLICE CHASE INSANE MOMENT #SHORTS",
            "description": "Epic pursuit in Vice City with cop cars crashing.",
            "uploader": "TestPlayer",
            "channel_follower_count": 120000,
            "view_count": 550000,
            "like_count": 42000,
            "comment_count": 3100,
            "duration": 22.0,
            "upload_date": "20261118",
            "timestamp": 1795000000,
            "tags": ["gta6", "police", "chase"]
        }

        norm = self.engine.normalize_metadata(mock_raw)
        reais = norm["metricas_reais"]

        self.assertEqual(norm["id"], "short_test_99")
        self.assertEqual(reais["view_count"], 550000)
        self.assertEqual(reais["like_count"], 42000)
        self.assertEqual(reais["comment_count"], 3100)
        self.assertEqual(norm["category"], "Police Chases")
        self.assertIn("metricas_reais", norm)
        print("  [QA Normalização OK] Métricas reais preservadas com precisão.")

    def test_03_viral_scoring_separation(self):
        """Testa o cálculo do viral score e a estrita separação entre fatos e estimativas."""
        mock_norm = {
            "id": "short_viral_01",
            "title": "A POLÍCIA VEIO COM TUDO NO GTA 6! DEU RUIM DEMAIS 💀",
            "description": "Perseguição insana com viatura capotando.",
            "tags": ["gta6", "policia", "fuga"],
            "channel_follower_count": 100000,
            "metricas_reais": {
                "view_count": 300000,
                "like_count": 28000,
                "comment_count": 1800,
                "duration_seconds": 25.0,
                "upload_date": "20261120",
                "timestamp_utc": 1795150000
            }
        }

        score = self.scorer.score(mock_norm)
        est = score["estimativas_calculadas"]

        self.assertIn("viral_composite_score", est)
        self.assertGreater(est["viral_composite_score"], 60.0)
        self.assertIn(est["classificacao_viral"], ["ALTO_POTENCIAL", "ULTRA_VIRAL"])
        self.assertIsNotNone(est["observable_engagement_rate"])
        self.assertGreater(est["narrative_potential_score"], 40.0)
        print(f"  [QA Scoring OK] Composite Score: {est['viral_composite_score']} | Classe: {est['classificacao_viral']}")

    def test_04_metadata_remodeling_multiplatform(self):
        """Verifica a geração de 5 opções de títulos e copies para Shorts, Reels e TikTok."""
        mock_norm = {
            "id": "abc12345",
            "title": "TOP 10 INSANE COP CHASE CRASH MOMENT GTA 6",
            "category": "Police Chases",
            "uploader": "LOUD Coringa",
            "tags": ["gta6", "gtavi"]
        }

        remodel = self.remodeler.remodel(mock_norm, streamer_name="LOUD Coringa")

        self.assertEqual(len(remodel["titulos_disponiveis"]), 5)
        self.assertIn("youtube_shorts", remodel["plataformas"])
        self.assertIn("instagram_reels", remodel["plataformas"])
        self.assertIn("tiktok", remodel["plataformas"])
        self.assertIn("#ggnochat", remodel["hashtags"])
        self.assertIn("#gta6police", remodel["hashtags"])

        # Verifica limite de caracteres do YouTube Shorts
        yt_title = remodel["plataformas"]["youtube_shorts"]["titulo"]
        self.assertLessEqual(len(yt_title), 100)
        self.assertIn("#Shorts", yt_title)
        print(f"  [QA Remodeler OK] 5 títulos gerados. Título 1: '{yt_title}'")

    def test_05_technical_sanitization_and_mutagen_embedding(self):
        """Testa a higienização com FFmpeg, injeção com Mutagen e validação com FFprobe em arquivo real."""
        test_source = ROOT / "output" / "novos_masters" / "coringa_corte_01_fuga_moto.mp4"
        if not test_source.exists():
            # Fallback para qualquer outro MP4 existente se o lote estiver em outro caminho
            candidates = list(ROOT.glob("output/**/*.mp4"))
            if not candidates:
                self.skipTest("Nenhum MP4 de teste encontrado para teste de sanitização.")
            test_source = candidates[0]

        test_out = ROOT / "temp" / "test_sanitized_master.mp4"
        test_out.parent.mkdir(parents=True, exist_ok=True)
        if test_out.exists():
            test_out.unlink()

        editorial = {
            "titulo_recomendado": "CORINGA EM FUGA ALUCINANTE DE MOTO NO GTA 6",
            "categoria": "Police Chases",
            "essencia_editorial": "Fuga na contramão em Vice City com cerco policial.",
            "plataformas": {
                "youtube_shorts": {"titulo": "CORINGA EM FUGA #Shorts", "descricao": "...", "tags_formatadas": "gta6"},
                "instagram_reels": {"legenda": "Coringa no GTA 6..."},
                "tiktok": {"legenda": "Coringa insano no GTA 6..."}
            }
        }

        companion = self.sanitizer.sanitize_and_sign_mp4(
            input_mp4=str(test_source),
            output_mp4=str(test_out),
            editorial_package=editorial,
            source_provenance={
                "source_id": "dMfN68hBoc8",
                "source_uploader": "LOUD Coringa",
                "time_range": "00:10-00:35"
            }
        )

        self.assertTrue(test_out.exists(), "O arquivo MP4 sanitizado não foi criado.")
        self.assertTrue(test_source.exists(), "O arquivo original de entrada foi violado/deletado!")
        self.assertNotEqual(test_source, test_out, "Entrada e saída não podem ser idênticas.")

        # Verifica integridade do contêiner com FFprobe
        probe = self.sanitizer._probe_video(str(test_out))
        self.assertGreater(probe["duration"], 0.0)
        self.assertEqual(probe["width"], 1080)
        self.assertEqual(probe["height"], 1920)

        # Inspeciona tags atômicas injetadas com Mutagen
        from mutagen.mp4 import MP4
        mp4_tags = MP4(str(test_out))

        self.assertIn("\xa9nam", mp4_tags, "Tag de título '\\xa9nam' não encontrada no MP4.")
        self.assertEqual(mp4_tags["\xa9nam"][0], editorial["titulo_recomendado"])
        self.assertIn("\xa9ART", mp4_tags, "Tag de artista '\\xa9ART' não encontrada.")
        self.assertIn("@ggnochat", mp4_tags["\xa9ART"][0])
        self.assertIn("cprt", mp4_tags, "Tag de copyright 'cprt' não encontrada.")
        self.assertIn("\xa9cmt", mp4_tags, "Tag de proveniência '\\xa9cmt' não encontrada.")
        self.assertIn("dMfN68hBoc8", mp4_tags["\xa9cmt"][0])

        # Verifica o JSON companheiro
        companion_path = test_out.with_suffix(".mp4.meta.json")
        self.assertTrue(companion_path.exists(), "O JSON companheiro .meta.json não foi gerado.")
        
        with open(companion_path, "r", encoding="utf-8") as f:
            comp_data = json.load(f)
        self.assertEqual(comp_data["sha256"], companion["sha256"])
        self.assertTrue(comp_data["higienizado"])
        print(f"  [QA Sanitização & Mutagen OK] MP4 assinado e validado: {test_out.name} (SHA256: {companion['sha256'][:16]}...)")


if __name__ == "__main__":
    unittest.main()
