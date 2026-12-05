"""
scripts/audit_audio_peaks.py
Auditoria Acústica Detalhada dos Masters: Diferenciação entre Sample Peak (dBFS) e True Peak (dBTP)
GTA VI Cortes Studio / GG NO CHAT — Fase 3.3
"""

import subprocess
import json
import re
from pathlib import Path

FFMPEG = r"C:\Users\Admin\AppData\Local\Microsoft\WinGet\Packages\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-N-127043-g5a54fcf75e-win64-gpl\bin\ffmpeg.exe"

MASTERS = [
    {
        "id": "asset_f3637f668850_brief_asset_f3637f668850_2_funny_moments",
        "nome": "Master 1 (Paulinho Ferrari no Poste)",
        "caminho": Path("output/audiovisual_masters/asset_f3637f668850_brief_asset_f3637f668850_2_funny_moments.mp4")
    },
    {
        "id": "asset_87415fc52c2b_brief_asset_87415fc52c2b_1_insane_gameplay",
        "nome": "Master 2 (Coringa Tiroteio e Fuga Moto)",
        "caminho": Path("output/audiovisual_masters/asset_87415fc52c2b_brief_asset_87415fc52c2b_1_insane_gameplay.mp4")
    }
]

def analyze_audio(master):
    path = master["caminho"]
    assert path.exists(), f"Arquivo não encontrado: {path}"

    # 1. Medição EBU R128 (Loudness integrado, LRA e True Peak inter-amostral)
    cmd_ebu = [
        FFMPEG, "-i", str(path),
        "-af", "ebur128=peak=true",
        "-f", "null", "-"
    ]
    res_ebu = subprocess.run(cmd_ebu, capture_output=True, text=True, encoding="utf-8")
    err_ebu = res_ebu.stderr

    i_match = re.search(r"Integrated loudness:\s+I:\s+([-\d.]+)\s+LUFS", err_ebu, re.IGNORECASE)
    lra_match = re.search(r"LRA:\s+([-\d.]+)\s+LU", err_ebu, re.IGNORECASE)
    # FFmpeg imprime 'True peak: Peak: X dBFS', mas fisicamente corresponde a dBTP conforme ITU-R BS.1770
    tp_match = re.search(r"True peak:\s+Peak:\s+([-\d.]+)\s+dBFS", err_ebu, re.IGNORECASE)

    integrated_lufs = float(i_match.group(1)) if i_match else None
    lra_lu = float(lra_match.group(1)) if lra_match else None
    true_peak_dbtp = float(tp_match.group(1)) if tp_match else None

    # 2. Medição de Sample Peak com volumedetect (pico discreto das amostras PCM reais)
    cmd_vol = [
        FFMPEG, "-i", str(path),
        "-af", "volumedetect",
        "-f", "null", "-"
    ]
    res_vol = subprocess.run(cmd_vol, capture_output=True, text=True, encoding="utf-8")
    err_vol = res_vol.stderr

    sp_match = re.search(r"max_volume:\s+([-\d.]+)\s+dB", err_vol, re.IGNORECASE)
    mean_vol_match = re.search(r"mean_volume:\s+([-\d.]+)\s+dB", err_vol, re.IGNORECASE)

    sample_peak_dbfs = float(sp_match.group(1)) if sp_match else None
    mean_volume_dbfs = float(mean_vol_match.group(1)) if mean_vol_match else None

    # Diferença inter-amostral (True Peak vs Sample Peak)
    inter_sample_delta = round(true_peak_dbtp - sample_peak_dbfs, 2) if (true_peak_dbtp is not None and sample_peak_dbfs is not None) else None

    return {
        "id": master["id"],
        "nome": master["nome"],
        "integrated_lufs": integrated_lufs,
        "lra_lu": lra_lu,
        "sample_peak_dbfs": sample_peak_dbfs,
        "true_peak_dbtp": true_peak_dbtp,
        "inter_sample_delta_db": inter_sample_delta,
        "mean_volume_dbfs": mean_volume_dbfs,
        "ffmpeg_printed_tp_string": f"{true_peak_dbtp} dBFS (FFmpeg f_ebur128 label)"
    }

if __name__ == "__main__":
    print("=========================================================================")
    print("  AUDITORIA ACÚSTICA RIGOROSA — SAMPLE PEAK (dBFS) vs TRUE PEAK (dBTP)")
    print("=========================================================================\n")

    results = []
    for m in MASTERS:
        res = analyze_audio(m)
        results.append(res)
        print(f"[{res['nome']}]")
        print(f"  • Loudness Integrado:     {res['integrated_lufs']} LUFS (Alvo: -16.0 LUFS)")
        print(f"  • Faixa Dinâmica (LRA):    {res['lra_lu']} LU")
        print(f"  • Sample Peak:            {res['sample_peak_dbfs']} dBFS (Pico discreto de amostras)")
        print(f"  • True Peak:              {res['true_peak_dbtp']} dBTP (Inter-amostral 4x oversampling)")
        print(f"  • Variação Inter-amostra: {res['inter_sample_delta_db']} dB")
        print(f"  • Volume Médio:           {res['mean_volume_dbfs']} dBFS")
        print(f"  • Conformidade EBU R128:  {'TOTAL (Aprovado)' if res['true_peak_dbtp'] <= -1.0 and abs(res['integrated_lufs'] - -16.0) <= 1.0 else 'FORA DE PADRÃO'}")
        print()

    out_json = Path("data/phase33_audio_metrics_audit.json")
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"✓ Resultados salvos em: {out_json}")
