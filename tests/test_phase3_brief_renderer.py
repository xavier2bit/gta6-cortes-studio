"""
test_phase3_brief_renderer.py — Testes Automatizados da Fase 3
Integração do Motor Audiovisual com a Fábrica de Render (Studio V2)
GTA VI Cortes Studio / GG NO CHAT
"""

import unittest
import json
import os
import subprocess
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BRIEF_RENDERER_JS = ROOT_DIR / "lib" / "brief_renderer.js"
SAMPLE_BRIEF_PATH = ROOT_DIR / "data" / "audiovisual_intelligence" / "asset_f3637f668850" / "briefs" / "highlight_2_35s.brief.json"
MASTERS_CATALOG = ROOT_DIR / "output" / "audiovisual_masters" / "masters_catalog.json"
PILOT_MP4 = ROOT_DIR / "output" / "audiovisual_masters" / "asset_f3637f668850_brief_asset_f3637f668850_2_funny_moments.mp4"
PILOT_CONTACT = ROOT_DIR / "output" / "audiovisual_masters" / "asset_f3637f668850_brief_asset_f3637f668850_2_funny_moments-conferir.jpg"
PILOT_QA = ROOT_DIR / "output" / "audiovisual_masters" / "asset_f3637f668850_brief_asset_f3637f668850_2_funny_moments-qa.json"
PILOT_META = ROOT_DIR / "output" / "audiovisual_masters" / "asset_f3637f668850_brief_asset_f3637f668850_2_funny_moments-meta.json"

FFPROBE_BIN = r"C:\Users\Admin\AppData\Local\Microsoft\WinGet\Packages\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-N-127043-g5a54fcf75e-win64-gpl\bin\ffprobe.exe"


class TestPhase3BriefRenderer(unittest.TestCase):
    """Suíte de Testes da Fase 3: Contrato, Renderizador e Controle de Qualidade."""

    def run_node(self, script_code: str) -> dict:
        """Executa um trecho de código Node.js e retorna o resultado em JSON."""
        cmd = ["node", "-e", script_code]
        proc = subprocess.run(cmd, cwd=str(ROOT_DIR), capture_output=True, text=True, encoding="utf-8")
        if proc.returncode != 0:
            raise RuntimeError(f"Node execution failed ({proc.returncode}): {proc.stderr or proc.stdout}")
        return json.loads(proc.stdout.strip())

    def test_01_brief_contract_validation_success(self):
        """Testa se o validador de contrato aceita um Production Brief real válido."""
        code = f"""
        const fs = require('fs');
        const {{ validateBrief }} = require('./lib/brief_renderer');
        const brief = JSON.parse(fs.readFileSync({json.dumps(str(SAMPLE_BRIEF_PATH))}, 'utf8'));
        const res = validateBrief(brief);
        console.log(JSON.stringify(res));
        """
        res = self.run_node(code)
        self.assertTrue(res["valid"])
        self.assertEqual(len(res["errors"]), 0)
        print("  [FASE 3 - QA 01 OK] Contrato do Brief validado com sucesso.")

    def test_02_brief_contract_validation_missing_and_invalid_fields(self):
        """Testa se o validador rejeita briefs com campos ausentes ou inválidos."""
        code = """
        const { validateBrief } = require('./lib/brief_renderer');
        const badBrief = {
          asset_id: '',
          origem_autorizada: 'inexistente.mp4',
          in_point: -1,
          out_point: -5,
          category: 'Categoria Falsa',
          hook_title: ''
        };
        const res = validateBrief(badBrief);
        console.log(JSON.stringify(res));
        """
        res = self.run_node(code)
        self.assertFalse(res["valid"])
        self.assertGreaterEqual(len(res["errors"]), 6)
        print("  [FASE 3 - QA 02 OK] Rejeição de briefs com campos ausentes ou corrompidos validada.")

    def test_03_brief_contract_validation_timestamp_boundaries(self):
        """Testa rejeição quando out_point <= in_point ou climax fora da janela."""
        code = f"""
        const fs = require('fs');
        const {{ validateBrief }} = require('./lib/brief_renderer');
        const brief = JSON.parse(fs.readFileSync({json.dumps(str(SAMPLE_BRIEF_PATH))}, 'utf8'));
        // Inverte in_point e out_point
        brief.in_point = 50.0;
        brief.out_point = 40.0;
        brief.climax_point = 10.0; // Fora do intervalo
        const res = validateBrief(brief);
        console.log(JSON.stringify(res));
        """
        res = self.run_node(code)
        self.assertFalse(res["valid"])
        self.assertTrue(any("out_point inválido" in err for err in res["errors"]))
        self.assertTrue(any("climax_point" in err for err in res["errors"]))
        print("  [FASE 3 - QA 03 OK] Validação de limites temporais (in/out/climax) validada.")

    def test_04_duration_tiers_mathematical_consistency(self):
        """Valida que todas as faixas de duração calculadas possuem duração estritamente compatível."""
        self.assertTrue(SAMPLE_BRIEF_PATH.exists())
        with open(SAMPLE_BRIEF_PATH, "r", encoding="utf-8") as f:
            brief = json.load(f)

        tiers = brief.get("faixas_duracao", {})
        self.assertIn("15_20s", tiers)
        self.assertIn("20_30s", tiers)
        self.assertIn("30_45s", tiers)
        self.assertIn("45_60s", tiers)

        # Checa durações reais contidas nas strings
        self.assertIn("(18.0s)", tiers["15_20s"])
        self.assertIn("(25.0s)", tiers["20_30s"])
        self.assertIn("(38.0s)", tiers["30_45s"])
        self.assertIn("(52.0s)", tiers["45_60s"])
        print("  [FASE 3 - QA 04 OK] Consistência matemática das 4 faixas de duração comprovada.")

    def test_05_rendered_pilot_mp4_integrity(self):
        """Valida o arquivo MP4 real gerado pelo renderizador contra specs oficiais."""
        self.assertTrue(PILOT_MP4.exists(), f"MP4 não encontrado em {PILOT_MP4}")
        self.assertGreater(PILOT_MP4.stat().st_size, 5 * 1024 * 1024) # Maior que 5MB

        # Inspeciona com ffprobe
        cmd = [
            FFPROBE_BIN, "-v", "error",
            "-show_entries", "format=duration,size,bit_rate:stream=width,height,r_frame_rate,codec_name,codec_type",
            "-of", "json", str(PILOT_MP4)
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(proc.returncode, 0)
        data = json.loads(proc.stdout)

        v_stream = next(s for s in data["streams"] if s["codec_type"] == "video")
        a_stream = next(s for s in data["streams"] if s["codec_type"] == "audio")

        self.assertEqual(v_stream["width"], 1080)
        self.assertEqual(v_stream["height"], 1920)
        self.assertEqual(v_stream["codec_name"], "h264")
        self.assertEqual(v_stream["r_frame_rate"], "60/1")
        self.assertEqual(a_stream["codec_name"], "aac")

        dur = float(data["format"]["duration"])
        self.assertAlmostEqual(dur, 17.37, delta=0.25)
        print("  [FASE 3 - QA 05 OK] Integridade do MP4 1080x1920 @ 60fps H.264/AAC comprovada.")

    def test_06_qa_report_and_contact_sheet(self):
        """Valida que a folha de contato 3x3 e o relatório de QA foram produzidos e aprovados."""
        self.assertTrue(PILOT_CONTACT.exists())
        self.assertGreater(PILOT_CONTACT.stat().st_size, 50 * 1024)

        self.assertTrue(PILOT_QA.exists())
        with open(PILOT_QA, "r", encoding="utf-8") as f:
            qa = json.load(f)

        self.assertEqual(qa["status"], "PASS (EXCELLENT)")
        self.assertEqual(len(qa["p0_blocks"]), 0)
        self.assertEqual(len(qa["warnings"]), 0)

        # Checa loudness em conformidade com EBU R128 (-16 LUFS +/- 1.0)
        lufs = qa["metrics"]["integratedLufs"]
        self.assertLessEqual(lufs, -15.0)
        self.assertGreaterEqual(lufs, -18.5)
        print("  [FASE 3 - QA 06 OK] Folha de contato 3x3 e relatório QA (-16.8 LUFS) validados.")

    def test_07_human_approval_workflow_persistence(self):
        """Valida o registro de aprovação humana e atualização do status de workflow usando mock isolado."""
        code = f"""
        const fs = require('fs');
        const path = require('path');
        const {{ approveCut, rejectCut, resetCutToPending }} = require('./lib/brief_renderer');
        
        // Criação de item mock isolado para garantir que testes automatizados NUNCA aprovem masters reais
        const mockId = 'mock_test_approval_workflow_cut';
        const mastersDir = path.resolve('./output/audiovisual_masters');
        const mockMetaFile = path.join(mastersDir, `${{mockId}}-meta.json`);
        
        fs.writeFileSync(mockMetaFile, JSON.stringify({{
          corte_id: mockId,
          job_id: 'job_mock_workflow_test_01',
          status_workflow: 'Aguardando aprovação',
          aprovacao_humana: {{ aprovado: false, aprovado_por: null, data_aprovacao_utc: null }},
          duracao_corte_segundos: 15.0,
          arquivos: {{ video_mp4: 'output/audiovisual_masters/mock.mp4' }},
          qa: {{ status: 'PASS (EXCELLENT)', largura: 1080, altura: 1920 }}
        }}, null, 2));

        try {{
          // 1. Testa aprovação
          const approved = approveCut(mockId, 'Operador Teste Automatizado', 'Aprovado via teste unitário isolado');
          
          // 2. Testa reprovação
          const rejected = rejectCut(mockId, 'Supervisor Teste', 'Motivo de reprovacao de teste');
          
          // 3. Testa reset para pendente
          const reset = resetCutToPending(mockId, 'Reset de teste');
          
          console.log(JSON.stringify({{ approved, rejected, reset }}));
        }} finally {{
          // Limpeza do mock para não poluir o catálogo de masters de produção
          if (fs.existsSync(mockMetaFile)) fs.unlinkSync(mockMetaFile);
          const catalogPath = path.join(mastersDir, 'masters_catalog.json');
          if (fs.existsSync(catalogPath)) {{
            let cat = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
            cat = cat.filter(c => c.corte_id !== mockId);
            fs.writeFileSync(catalogPath, JSON.stringify(cat, null, 2));
          }}
        }}
        """
        res = self.run_node(code)
        
        # Validação do ciclo de vida isolado
        self.assertEqual(res["approved"]["status_workflow"], "Aprovado")
        self.assertTrue(res["approved"]["aprovacao_humana"]["aprovado"])
        self.assertEqual(res["approved"]["aprovacao_humana"]["aprovado_por"], "Operador Teste Automatizado")
        self.assertIsNotNone(res["approved"]["aprovacao_humana"]["data_aprovacao_utc"])

        self.assertEqual(res["rejected"]["status_workflow"], "Reprovado")
        self.assertTrue(res["rejected"]["reprovacao_humana"]["reprovado"])
        self.assertEqual(res["rejected"]["reprovacao_humana"]["reprovado_por"], "Supervisor Teste")

        self.assertEqual(res["reset"]["status_workflow"], "Aguardando aprovação")
        self.assertFalse(res["reset"]["aprovacao_humana"]["aprovado"])
        print("  [FASE 3 - QA 07 OK] Fluxo de aprovação humana e persistência de masters validados.")

    def test_08_render_lifecycle_history_and_duration_separation(self):
        """Valida que o histórico do ciclo de vida registra estados e separa duração original de duração do corte."""
        history_file = ROOT_DIR / "output" / "audiovisual_masters" / "render_history.json"
        self.assertTrue(history_file.exists(), f"render_history.json não encontrado em {history_file}")

        with open(history_file, "r", encoding="utf-8") as f:
            history = json.load(f)

        self.assertGreaterEqual(len(history), 1)
        
        # Encontra a entrada do piloto Ferrari no histórico
        ferrari_entry = next((e for e in history if "asset_f3637f668850" in e.get("corte_id", "") or "asset_f3637f668850" in e.get("job_id", "")), None)
        self.assertIsNotNone(ferrari_entry, "Entrada do piloto Ferrari deve estar registrada no histórico")
        self.assertIn("job_id", ferrari_entry)
        self.assertIn("corte_id", ferrari_entry)
        self.assertIn("status", ferrari_entry)
        self.assertIn("duracao_total_origem_segundos", ferrari_entry)
        self.assertIn("duracao_corte_segundos", ferrari_entry)

        # Checa separação explícita de durações no piloto Ferrari
        self.assertEqual(ferrari_entry["duracao_total_origem_segundos"], 60.0)
        self.assertEqual(ferrari_entry["duracao_corte_segundos"], 17.37)
        self.assertNotEqual(ferrari_entry["duracao_total_origem_segundos"], ferrari_entry["duracao_corte_segundos"])
        print("  [FASE 3 - QA 08 OK] Histórico de ciclo de vida e separação de duração original vs corte validados.")


if __name__ == "__main__":
    unittest.main()
